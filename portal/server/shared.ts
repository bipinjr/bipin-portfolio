import { randomUUID } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import type { PGlite, Transaction } from '@electric-sql/pglite'

// A preview runs on several servers. Each has its own demo database in memory, so the rows are passed between them
// through Vercel's own cache: read before every piece of work, and saved with it. Only ever the made-up clients.

const PIECE = 1_400_000 // one entry holds 2 MB at most
const KEEP = { ttl: 7 * 86400, name: 'client area demo' }
// Ends the transaction, so the work is done again on top of what another server just saved.
class Behind extends Error {}

type Box = { get(key: string): Promise<unknown>; set(key: string, value: unknown, o?: object): Promise<unknown>; delete(key: string): Promise<unknown> }
type Head = { id: string; pieces: number; was?: { id: string; pieces: number } }

export class Shared {
  private at = ''
  private line: Promise<unknown> = Promise.resolve()
  constructor(private db: PGlite, private box: Box, private name: string) {}

  private head = async () => (await this.box.get(this.name).catch(() => null)) as Head | null

  /** Takes over what another server saved. False when there is nothing newer to take. */
  async pull(again = true): Promise<boolean> {
    const head = await this.head()
    if (!head || head.id === this.at) return false
    const parts = await Promise.all(Array.from({ length: head.pieces }, (_, n) => this.box.get(`${this.name}:${head.id}:${n}`).catch(() => null)))
    if (parts.some((p) => typeof p !== 'string')) {
      // Replaced while it was being read, so read the newer one. If it is simply gone, what is in memory here counts.
      if (again) return this.pull(false)
      this.at = head.id
      return false
    }
    const tables = JSON.parse(gunzipSync(Buffer.from(parts.join(''), 'base64')).toString()) as Record<string, string[]>
    await this.db.transaction(async (q) => {
      await q.exec(`set local session_replication_role = replica; truncate ${Object.keys(tables).map((t) => `portal.${t}`).join(', ')}`)
      for (const [t, list] of Object.entries(tables)) if (list.length) await q.query(`insert into portal.${t} overriding system value select (r).* from (select x::portal.${t} as r from unnest($1::text[]) x offset 0) s`, [list])
      for (const t of ['alerts', 'activity']) await q.query(`select setval(pg_get_serial_sequence('portal.${t}', 'id'), greatest((select max(id) from portal.${t}), 1))`)
    })
    this.at = head.id
    return true
  }

  private async push(q: Transaction) {
    await q.exec('reset role')
    const names = (await q.query<{ t: string }>("select tablename as t from pg_tables where schemaname = 'portal' order by 1")).rows
    const tables: Record<string, string[]> = {}
    for (const { t } of names) tables[t] = (await q.query<{ r: string }>(`select x::text as r from portal.${t} x`)).rows.map((x) => x.r)
    const all = gzipSync(JSON.stringify(tables)).toString('base64'), id = randomUUID(), pieces = Math.ceil(all.length / PIECE)
    await Promise.all(Array.from({ length: pieces }, (_, n) => this.box.set(`${this.name}:${id}:${n}`, all.slice(n * PIECE, (n + 1) * PIECE), KEEP)))
    const now = await this.head()
    if (now && now.id !== this.at) throw new Behind()
    await this.box.set(this.name, { id, pieces, was: now ? { id: now.id, pieces: now.pieces } : undefined } satisfies Head, KEEP)
    // The last one stays a little longer, for a server that is still reading it.
    if (now?.was) for (let n = 0; n < now.was.pieces; n++) this.box.delete(`${this.name}:${now.was.id}:${n}`).catch(() => {})
    return id
  }

  /** Runs one transaction at a time on the newest rows, and saves them if it changed anything. */
  run<T>(work: (q: Transaction) => Promise<T>): Promise<T> {
    const go = async () => {
      for (let n = 0; ; n++) {
        await this.pull()
        let saved = ''
        try {
          const out = await this.db.transaction(async (q) => {
            const out = await work(q)
            const wrote = (await q.query<{ x: string | null }>('select pg_current_xact_id_if_assigned()::text as x')).rows[0].x
            if (wrote) saved = await this.push(q).catch((e) => { if (e instanceof Behind) throw e; console.error('demo', e); return '' })
            return out
          })
          if (saved) this.at = saved
          return out
        } catch (e) {
          if (!(e instanceof Behind) || n >= 5) throw e
        }
      }
    }
    const mine = this.line.then(go, go)
    this.line = mine.catch(() => {})
    return mine
  }
}
