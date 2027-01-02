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

/** The prompt editor is off until the key is set. The demo is open to anyone with the link, so it never spends money unless a test asks. */
export const aiReady = () => !!process.env.ANTHROPIC_API_KEY && (mode() === 'live' || process.env.PORTAL_AI_DEMO === '1')

const store = globalThis as { portalDb?: Promise<Run>; portalShared?: { at: number; seen: number }; demoSeen?: number }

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

const one = () => ({ get: async () => null, set: async () => {}, delete: async () => {} })

async function demo(): Promise<Run> {
  const { PGlite } = await import('@electric-sql/pglite')
  const db = new PGlite()
  await db.exec(await readFile(join(process.cwd(), 'portal/db/schema.sql'), 'utf8'))
  const { seed } = await import('./demo.js')
  const { Shared } = await import('./shared.js')
  // On Vercel the servers share one set of rows, new for every version of the site. Anywhere else there is only one server.
  const box = process.env.VERCEL ? (await import('@vercel/functions')).getCache({ namespace: 'bipin-portfolio-client-area' }) : one()
  const shared = new Shared(db, box, `demo:${process.env.VERCEL_GIT_COMMIT_SHA ?? 'local'}`)
  if (process.env.VERCEL) { store.portalShared = shared; shared.seen = store.demoSeen ?? 0 }
  await shared.run(async (tx) => {
    const q: Query = async (sql, params) => (await tx.query(sql, params)).rows
    if (!(await q('select 1 from portal.admins')).length) await seed(q)
  })
  return (role, session, work) =>
    shared.run(async (tx) => {
      await tx.query(`set local role ${role}`)
      await tx.query("select set_config('portal.session', $1, true)", [session])
      return work(async (sql, params) => (await tx.query(sql, params)).rows)
    })
}

// On a preview the browser carries the number of the last save it saw, so the next server it reaches catches up first.
const version = () => (process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7)
export function caughtUpTo(cookie: string | undefined) {
  const [v, n] = (cookie ?? '').split('.')
  if (mode() === 'demo' && v === version() && /^\d{1,9}$/.test(n ?? '')) store.demoSeen = Math.max(store.demoSeen ?? 0, Number(n))
  if (store.portalShared && store.demoSeen) { store.portalShared.seen = Math.max(store.portalShared.seen, store.demoSeen); store.demoSeen = 0 }
}
export const lastSave = () => (mode() === 'demo' && store.portalShared?.at ? `${version()}.${store.portalShared.at}` : null)

/** Starts the database before anyone needs it, so signing in does not have to wait for it. */
export const wake = () => open().then(() => {}, () => {})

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
