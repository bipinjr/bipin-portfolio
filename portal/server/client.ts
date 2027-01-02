import { check, isId, type Kind, type Rules } from '../shared/fields.js'
import { asClient, mode, rows, type Query } from './db.js'
import { Fail, need } from './fail.js'
import { checkFile } from './photos.js'

// Everything a signed-in client can do. No query here filters by client, and none needs to:
// the database only ever shows this role the rows of whoever the cookie belongs to.

/** Where a site opens. The made-up sites of the demo are shown by this server. */
export const withAddress = (s: any) => ({ ...s, open_url: mode() === 'demo' && s.live_url?.endsWith('.example') ? `/api/portal?demo-site=${s.id}` : (s.live_url ?? s.preview_url) })

export async function home(s: string) {
  return asClient(s, async (q) => {
    const [client] = await rows(q, 'select id, name, free_changes, portal.free_changes_used() as free_used from portal.clients')
    need(client, 'signed_out', 401)
    const [me] = await rows(q, 'select * from portal.my_login()')
    const all = (sql: string) => rows(q, sql)
    return {
      client, me,
      sites: (await all('select id, name, live_url, preview_url, checked_at, down_since from portal.sites order by name, id')).map(withAddress),
      stages: await all('select id, site_id, title, state, done_on from portal.site_stages order by position'),
      updates: await all('select id, site_id, body, created_at from portal.site_updates order by created_at desc limit 20'),
      fields: await all('select id, site_id, key, label, help, section, kind, rules, value from portal.site_fields order by position, label'),
      changes: await all(`select id, site_id, field_id, old_value, new_value, status, reply, sent_at, decided_at, version_id from portal.changes
        where status in ('draft', 'waiting') or (status in ('approved', 'declined') and decided_at > now() - interval '30 days') order by created_at desc`),
      versions: await all('select id, site_id, number, status, live_at from portal.site_versions order by number desc limit 30'),
      needs: await all('select id, site_id, title, detail, status, answer from portal.needs order by created_at'),
      files: await all('select id, need_id, name from portal.need_files order by created_at'),
      requests: await all('select id, site_id, body, status, reply, created_at from portal.work_requests order by created_at desc limit 30'),
      charges: await all(`select id, label, detail, amount_paise, status, due_on, paid_on, change_id, work_request_id from portal.charges where status <> 'cancelled' order by created_at desc`),
      whatsapp: (await q('select portal.whatsapp() as n'))[0].n,
      reviews: await all('select body, may_show, status from portal.reviews'),
      invoices: await all('select id, charge_id, number, issued_on, data, replaces, cancelled_on, cancel_reason from portal.invoices order by fy desc, seq desc'),
      renewals: await all('select id, site_id, kind, label, renews_on, amount_paise from portal.renewals order by renews_on'),
      stats: await all(`select site_id, day, visits, enquiries from portal.site_stats
        where day > (now() at time zone 'Asia/Kolkata')::date - 30 order by day`),
    }
  })
}

const id = (v: unknown) => (isId(v) ? v : need(null as string | null))
const words = (v: unknown, max: number) => {
  const t = typeof v === 'string' ? v.trim() : ''
  if (!t) throw new Fail(400, 'empty')
  if (t.length > max) throw new Fail(400, 'too_long')
  return t
}
const done = (r: any[]) => void need(r.length > 0)

export async function save(q: Query, b: any) {
  const [f] = await rows(q, 'select id, site_id, client_id, kind, rules, value from portal.site_fields where id = $1', [id(b.field)])
  need(f)
  const c = check(f.kind as Kind, f.rules as Rules, b.value)
  if (c.error) throw new Fail(400, c.error)
  const value = JSON.stringify(c.value)
  const [same] = await q("select 1 from portal.site_fields where id = $1 and value = $2::jsonb and not exists (select 1 from portal.changes where field_id = $1 and status = 'waiting')", [f.id, value])
  if (same) return void (await q("delete from portal.changes where field_id = $1 and status = 'draft'", [f.id]))
  const had = await q("update portal.changes set new_value = $2::jsonb where field_id = $1 and status = 'draft' returning id", [f.id, value])
  if (!had.length) await q('insert into portal.changes (site_id, client_id, field_id, new_value) values ($1, $2, $3, $4::jsonb)', [f.site_id, f.client_id, f.id, value])
}

const actions: Record<string, (q: Query, b: any) => Promise<unknown>> = {
  save,
  discard: async (q, b) => {
    const gone = await q("delete from portal.changes where id = $1 and status = 'draft' returning id", [id(b.change)])
    if (!gone.length) done(await q("update portal.changes set status = 'withdrawn' where id = $1 and status = 'waiting' returning id", [b.change]))
  },
  send: async (q, b) => ({ sent: (await q('select portal.send_drafts($1) as n', [id(b.site)]))[0].n }),
  answer: async (q, b) => done(await q("update portal.needs set answer = $2, status = 'answered' where id = $1 and status <> 'done' returning id", [id(b.need), String(b.answer ?? '').trim().slice(0, 4000)])),
  ask: async (q, b) => {
    const [s] = await rows(q, 'select id, client_id from portal.sites where id = $1', [id(b.site)])
    await q('insert into portal.work_requests (site_id, client_id, body) values ($1, $2, $3)', [need(s).id, s.client_id, words(b.body, 4000)])
  },
  review: async (q, b) => void (await q('select portal.add_review($1, $2)', [words(b.body, 600), b.may_show === true])),
  price: async (q, b) => need((await q(`select portal.${b.agree === true ? 'agree' : 'refuse'}_charge($1) as ok`, [id(b.charge)]))[0].ok || null),
}
export const clientActions = Object.keys(actions)
/** Actions after which Bipin may be waiting for an email. */
export const tellsBipin = new Set(['send', 'answer', 'ask', 'price'])

export const act = (s: string, name: string, b: any) =>
  asClient(s, async (q) => {
    need((await q('select portal.me() as me'))[0].me, 'signed_out', 401)
    return (await actions[name](q, b)) ?? {}
  })

export const upload = (s: string, where: { site?: string | null; need?: string | null; name?: string | null }, bytes: Uint8Array) =>
  asClient(s, async (q) => {
    need((await q('select portal.me() as me'))[0].me, 'signed_out', 401)
    if (where.need) {
      const f = checkFile(bytes, true)
      const [n] = await rows(q, "select id, site_id, client_id from portal.needs where id = $1 and status <> 'done'", [id(where.need)])
      const [{ n: many }] = await rows(q, 'select count(*) as n from portal.need_files where need_id = $1', [need(n).id])
      if (many >= 20) throw new Fail(400, 'too_many')
      const name = (where.name ?? '').replace(/[\u0000-\u001f"\\/]/g, '').trim().slice(0, 120) || `file.${f.ext}`
      return (await q('insert into portal.need_files (need_id, site_id, client_id, name, mime, bytes, data) values ($1, $2, $3, $4, $5, $6, $7) returning id', [n.id, n.site_id, n.client_id, name, f.mime, bytes.length, bytes]))[0]
    }
    const f = checkFile(bytes)
    const [site] = await rows(q, 'select id, client_id from portal.sites where id = $1', [id(where.site)])
    // A daily limit, so one account cannot fill the database.
    const [{ n }] = await rows(q, "select count(*) as n from portal.photos where created_at > now() - interval '1 day'")
    if (n >= 100) throw new Fail(429, 'too_many')
    return (await q('insert into portal.photos (site_id, client_id, mime, bytes, width, height, data) values ($1, $2, $3, $4, $5, $6, $7) returning id', [need(site).id, site.client_id, f.mime, bytes.length, f.width, f.height, bytes]))[0]
  })

export const file = (s: string, kind: 'photos' | 'need_files', which: string) =>
  asClient(s, async (q) => (await q(`select mime, data from portal.${kind} where id = $1`, [id(which)]))[0])
