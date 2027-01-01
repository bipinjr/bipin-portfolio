import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// Every query runs inside a transaction that first takes on one of the two limited roles.
// Nothing here ever works as the database owner, except while the demo database is being created.

export type Query = (sql: string, params?: unknown[]) => Promise<any[]>
type Run = <T>(role: 'portal_client' | 'portal_admin', session: string, work: (q: Query) => Promise<T>) => Promise<T>

/**
 * live  a real database is connected
 * demo  a throwaway database in memory with made-up clients, for previews and development only
 * off   nothing is connected, so the client area says it is not open yet
 */
export const mode = (): 'live' | 'demo' | 'off' =>
  process.env.CLIENT_DB_URL && process.env.ADMIN_DB_URL
    ? 'live'
    : process.env.VERCEL_ENV === 'preview' || (process.env.PORTAL_DEMO === '1' && process.env.VERCEL_ENV !== 'production')
      ? 'demo'
      : 'off'

const store = globalThis as { portalDb?: Promise<Run> }

async function live(): Promise<Run> {
  const { default: pg } = await import('pg')
  // Supabase signs its own certificates, so its root is kept here and the server's identity is still checked.
  const ca = await readFile(join(process.cwd(), 'portal/db/supabase-ca.crt'), 'utf8')
  const pool = (url = '') => new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000, ...(/\.supabase\.(com|co)[:/]/.test(url) ? { ssl: { ca } } : {}) })
  const pools = { portal_client: pool(process.env.CLIENT_DB_URL), portal_admin: pool(process.env.ADMIN_DB_URL) }
  return async (role, session, work) => {
    const c = await pools[role].connect()
    try {
      await c.query('begin')
      await c.query("select set_config('portal.session', $1, true)", [session])
      const out = await work(async (sql, params) => (await c.query(sql, params)).rows)
      await c.query('commit')
      return out
    } catch (e) {
      await c.query('rollback').catch(() => {})
      throw e
    } finally {
      c.release()
    }
  }
}

async function demo(): Promise<Run> {
  const { PGlite } = await import('@electric-sql/pglite')
  const db = new PGlite()
  await db.exec(await readFile(join(process.cwd(), 'portal/db/schema.sql'), 'utf8'))
  process.env.PORTAL_SECRET ||= 'made-up secret for the demo database only'
  const { seed } = await import('./demo.js')
  await seed(async (sql, params) => (await db.query(sql, params)).rows)
  return (role, session, work) =>
    db.transaction(async (tx) => {
      await tx.query(`set local role ${role}`)
      await tx.query("select set_config('portal.session', $1, true)", [session])
      return work(async (sql, params) => (await tx.query(sql, params)).rows)
    })
}

const open = () => {
  store.portalDb ??= (mode() === 'live' ? live() : demo()).catch((e) => {
    store.portalDb = undefined
    throw e
  })
  return store.portalDb
}

/** `session` is the hash of the sign-in cookie. The database works out the client from it. */
export const asClient = async <T>(session: string, work: (q: Query) => Promise<T>) => (await open())('portal_client', session, work)
export const asAdmin = async <T>(work: (q: Query) => Promise<T>) => (await open())('portal_admin', '', work)

/** Rows as plain JSON, so dates and numbers look the same whichever driver is used. */
export const rows = async (q: Query, sql: string, params: unknown[] = []): Promise<any[]> =>
  (await q(`select to_jsonb(x) as r from (${sql}) x`, params)).map((r) => r.r)
