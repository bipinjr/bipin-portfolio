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
type Save = { id: string; pieces: number }

// The cache can hand back an old copy of an entry that was overwritten a moment ago. So every save is a new entry with
// the next number, and a server only ever moves forward. `latest` is a hint for a server that has fallen far behind.
export class Shared {
  /** The save this server is on, and the newest one a browser says it has seen. */
  at = 0
  seen = 0
  private line: Promise<unknown> = Promise.resolve()
  constructor(private db: PGlite, private box: Box, private name: string) {}

  private save = async (n: number) => (await this.box.get(`${this.name}:${n}`).catch(() => null)) as Save | null

  /** The newest save after the one this server has, if there is one. */
  private async newer() {
    const [hint, next] = await Promise.all([this.box.get(`${this.name}:latest`).catch(() => null), this.save(this.at + 1)])
    let found = next && { n: this.at + 1, ...next }
    if (typeof hint === 'number' && hint > this.at + 1) { const s = await this.save(hint); if (s) found = { n: hint, ...s } }
    for (let s: Save | null; found && (s = await this.save(found.n + 1)); ) found = { n: found.n + 1, ...s }
    return found
  }

  /** Takes over what another server saved. */
  private async pull() {
    let save = await this.newer()
    // News takes a moment to reach every server. Wait for what this visitor already saw, up to three seconds.
    for (let i = 0; i < 30 && (save?.n ?? this.at) < this.seen; i++) { await new Promise((ok) => setTimeout(ok, 100)); save = await this.newer() }
    if ((save?.n ?? this.at) < this.seen) this.seen = 0
    if (!save) return
    const parts = await Promise.all(Array.from({ length: save.pieces }, (_, i) => this.box.get(`${this.name}:${save.id}:${i}`).catch(() => null)))
    // If a part is gone, what is in memory here counts, and the next save goes after this one.
    if (parts.some((p) => typeof p !== 'string')) { this.at = save.n; return }
    const tables = JSON.parse(gunzipSync(Buffer.from(parts.join(''), 'base64')).toString()) as Record<string, string[]>
    await this.db.transaction(async (q) => {
      await q.exec(`set local session_replication_role = replica; truncate ${Object.keys(tables).map((t) => `portal.${t}`).join(', ')}`)
      for (const [t, list] of Object.entries(tables)) if (list.length) await q.query(`insert into portal.${t} overriding system value select (r).* from (select x::portal.${t} as r from unnest($1::text[]) x offset 0) s`, [list])
      for (const t of ['alerts', 'activity']) await q.query(`select setval(pg_get_serial_sequence('portal.${t}', 'id'), greatest((select max(id) from portal.${t}), 1))`)
    })
    this.at = save.n
  }

  private async push(q: Transaction) {
    await q.exec('reset role')
    const names = (await q.query<{ t: string }>("select tablename as t from pg_tables where schemaname = 'portal' order by 1")).rows
    const tables: Record<string, string[]> = {}
    for (const { t } of names) tables[t] = (await q.query<{ r: string }>(`select x::text as r from portal.${t} x`)).rows.map((x) => x.r)
    const all = gzipSync(JSON.stringify(tables)).toString('base64'), id = randomUUID(), pieces = Math.ceil(all.length / PIECE)
    await Promise.all(Array.from({ length: pieces }, (_, n) => this.box.set(`${this.name}:${id}:${n}`, all.slice(n * PIECE, (n + 1) * PIECE), KEEP)))
    const n = this.at + 1
    if (await this.save(n)) throw new Behind()
    await this.box.set(`${this.name}:${n}`, { id, pieces } satisfies Save, KEEP)
    // Two servers can take the same number in the same instant. The one that was written over starts again.
    await new Promise((ok) => setTimeout(ok, 40))
    const mine = await this.save(n)
    if (mine && mine.id !== id) throw new Behind()
    await this.box.set(`${this.name}:latest`, n, KEEP)
    // The last ten stay for a server that is still reading one of them.
    const old = n > 10 ? await this.save(n - 10) : null
    if (old) for (let i = 0; i < old.pieces; i++) this.box.delete(`${this.name}:${old.id}:${i}`).catch(() => {})
    return n
  }

  /** Runs one transaction at a time on the newest rows, and saves them if it changed anything. */
  run<T>(work: (q: Transaction) => Promise<T>): Promise<T> {
    const go = async () => {
      for (let n = 0; ; n++) {
        await this.pull()
        let saved = 0
        try {
          const out = await this.db.transaction(async (q) => {
            const out = await work(q)
            const wrote = (await q.query<{ x: string | null }>('select pg_current_xact_id_if_assigned()::text as x')).rows[0].x
            if (wrote) saved = await this.push(q).catch((e) => { if (e instanceof Behind) throw e; console.error('demo', e); return 0 })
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
