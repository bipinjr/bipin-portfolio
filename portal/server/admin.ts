import { check, isId, isLang, KINDS, limitOf, normalPhone, type Kind } from '../shared/fields.js'
import { asAdmin, mode, rows, type Query } from './db.js'
import { withAddress } from './client.js'
import { Fail, need } from './fail.js'
import { checkFile } from './photos.js'
import { markLive, publish } from './publish.js'
import { hash, newCode, showCode } from './secrets.js'
import { phoneKey } from './signin.js'

const id = (v: unknown) => (isId(v) ? v : need(null as string | null))
const words = (v: unknown, max: number) => {
  const t = typeof v === 'string' ? v.trim() : ''
  if (!t) throw new Fail(400, 'empty')
  if (t.length > max) throw new Fail(400, 'too_long')
  return t
}
const maybe = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const oneOf = <T extends string>(v: unknown, list: readonly T[]) => (list.includes(v as T) ? (v as T) : need(null as T | null, 'bad_choice', 400))
const day = (v: unknown) => (!v ? null : /^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !isNaN(Date.parse(String(v))) ? String(v) : need(null as string | null, 'bad_date', 400))
const web = (v: unknown) => {
  const t = maybe(v, 300)
  if (!t) return null
  const c = check('link', {}, t)
  if (c.error || !String(c.value).startsWith('https://')) throw new Fail(400, 'bad_link')
  return String(c.value).replace(/\/$/, '')
}
/** Rupees typed by Bipin, kept as paise. */
const paise = (v: unknown) => {
  const n = Math.round(Number(String(v ?? '').replace(/[₹,\s]/g, '')) * 100)
  if (!(n > 0) || n > 1e11) throw new Fail(400, 'bad_amount')
  return n
}
const count = (v: unknown, max: number) => {
  if (v === null || v === '' || v === undefined) return null
  const n = Number(v)
  if (!Number.isInteger(n) || n < 0 || n > max) throw new Fail(400, 'bad_amount')
  return n
}
const phone = (v: unknown) => need(normalPhone(v), 'bad_phone', 400)
const ownSite = async (q: Query, v: unknown) => need((await rows(q, 'select id, client_id from portal.sites where id = $1', [id(v)]))[0])
const done = (r: any[]) => void need(r.length > 0)
const note = (q: Query, client: string, action: string, detail: unknown = {}) =>
  q("insert into portal.activity (client_id, actor, action, detail) values ($1, 'admin', $2, $3::jsonb)", [client, action, JSON.stringify(detail)])

const WAITING = `select c.id, c.site_id, c.client_id, k.name as client, s.name as site, f.label, f.kind, f.rules, c.old_value, c.new_value, c.sent_at, c.is_free_eligible,
    (select jsonb_build_object('id', h.id, 'status', h.status, 'amount_paise', h.amount_paise) from portal.charges h where h.change_id = c.id and h.status <> 'cancelled' limit 1) as price,
    k.free_changes is not null and c.is_free_eligible and portal.free_used(c.client_id) >= k.free_changes as over_free
  from portal.changes c join portal.clients k on k.id = c.client_id join portal.sites s on s.id = c.site_id join portal.site_fields f on f.id = c.field_id
  where c.status = 'waiting'`

export const home = () =>
  asAdmin(async (q) => {
    const all = (sql: string) => rows(q, sql)
    return {
      reviews: await all("select id, client_id, person, business, body, may_show, status from portal.reviews where status <> 'declined' order by created_at desc"),
      business: (await all('select name, address, phone, email, pan, pay_to, whatsapp from portal.business'))[0],
      emailReady: !!(process.env.RESEND_API_KEY && process.env.ALERT_EMAIL),
      publishReady: mode() === 'demo' || !!process.env.PUBLISH_GITHUB_TOKEN,
      clients: await all(`select c.id, c.name, c.status,
          (select count(*) from portal.changes x where x.client_id = c.id and x.status = 'waiting') as waiting,
          (select s.title from portal.site_stages s where s.client_id = c.id and s.state = 'doing' order by position limit 1) as stage,
          exists (select 1 from portal.sites s where s.client_id = c.id and s.down_since is not null) as down
        from portal.clients c order by c.status = 'archived', lower(c.name)`),
      waiting: await all(`${WAITING} order by c.sent_at`),
      sending: await all(`select v.id, v.site_id, v.client_id, v.number, v.status, v.error, v.touched_at, s.delivery, s.name as site, c.name as client
        from portal.site_versions v join portal.sites s on s.id = v.site_id join portal.clients c on c.id = v.client_id
        where v.status in ('queued', 'sending', 'sent', 'failed') order by v.created_at`),
      answered: await all("select n.id, n.client_id, n.title, c.name as client from portal.needs n join portal.clients c on c.id = n.client_id where n.status = 'answered'"),
      requests: await all("select r.id, r.client_id, r.body, r.status, c.name as client from portal.work_requests r join portal.clients c on c.id = r.client_id where r.status in ('new', 'agreed') order by r.created_at"),
      down: await all('select s.id, s.client_id, s.name, s.live_url, s.down_since, s.down_reason, c.name as client from portal.sites s join portal.clients c on c.id = s.client_id where s.down_since is not null'),
      renewals: await all(`select r.id, r.client_id, r.label, r.renews_on, r.amount_paise, c.name as client from portal.renewals r join portal.clients c on c.id = r.client_id
        where c.status = 'active' and r.renews_on <= (now() at time zone 'Asia/Kolkata')::date + 30 order by r.renews_on`),
      unpaid: await all(`select h.id, h.client_id, h.label, h.amount_paise, h.due_on, c.name as client from portal.charges h join portal.clients c on c.id = h.client_id where h.status = 'due' order by h.due_on nulls last`),
    }
  })

export const client = (which: unknown) =>
  asAdmin(async (q) => {
    const c = id(which)
    const all = (sql: string) => rows(q, sql, [c])
    const [row] = await all('select *, portal.free_used(id) as free_used from portal.clients where id = $1')
    need(row)
    return {
      client: row,
      logins: await all('select id, person_name, phone, language, disabled_at, code_set_at, (select max(created_at) from portal.sessions s where s.login_id = l.id) as last_in from portal.client_logins l where client_id = $1 order by person_name'),
      sites: (await all(`select s.*, (select content from portal.site_versions v where v.site_id = s.id order by number desc limit 1)
          is distinct from (select jsonb_object_agg(key, value) from portal.site_fields f where f.site_id = s.id) as unpublished
        from portal.sites s where client_id = $1 order by name, id`)).map(withAddress),
      stages: await all('select id, site_id, title, state, done_on from portal.site_stages where client_id = $1 order by position'),
      updates: await all('select id, site_id, body, created_at from portal.site_updates where client_id = $1 order by created_at desc limit 30'),
      fields: await all('select id, site_id, key, label, help, section, position, kind, rules, value from portal.site_fields where client_id = $1 order by position, label'),
      waiting: await rows(q, `${WAITING} and c.client_id = $1 order by c.sent_at`, [c]),
      versions: await all('select id, site_id, number, status, error, content, restored_from, created_at, live_at, touched_at from portal.site_versions where client_id = $1 order by created_at desc limit 20'),
      needs: await all('select id, site_id, title, detail, status, answer, created_at from portal.needs where client_id = $1 order by status, created_at desc'),
      files: await all('select id, need_id, name, mime from portal.need_files where client_id = $1 order by created_at'),
      requests: await all('select id, site_id, body, status, reply, created_at from portal.work_requests where client_id = $1 order by created_at desc'),
      charges: await all('select id, label, detail, amount_paise, status, due_on, paid_on, change_id, work_request_id, created_at from portal.charges where client_id = $1 order by created_at desc'),
      invoices: await all('select id, charge_id, number, issued_on, data, replaces, cancelled_on, cancel_reason from portal.invoices where client_id = $1 order by fy desc, seq desc'),
      renewals: await all('select id, site_id, kind, label, renews_on, amount_paise from portal.renewals where client_id = $1 order by renews_on'),
      stats: await all(`select site_id, day, visits, enquiries from portal.site_stats where client_id = $1 and day > (now() at time zone 'Asia/Kolkata')::date - 30 order by day`),
    }
  })

const STAGES = ['Plan', 'Design', 'Build', 'Review', 'Live']

async function addSite(q: Query, clientId: string, b: any) {
  const [{ id: site }] = await q('insert into portal.sites (client_id, name, live_url) values ($1, $2, $3) returning id', [clientId, words(b.site, 120), web(b.live_url)])
  for (const [i, t] of STAGES.entries())
    await q('insert into portal.site_stages (site_id, client_id, position, title, state) values ($1, $2, $3, $4, $5)', [site, clientId, i, t, i ? 'todo' : 'doing'])
  return site as string
}
async function addLogin(q: Query, clientId: string, b: any) {
  const code = newCode(), number = phone(b.phone)
  if ((await q('select 1 from portal.client_logins where phone = $1', [number])).length) throw new Fail(409, 'phone_taken')
  const [{ id: login }] = await q('insert into portal.client_logins (client_id, person_name, phone, code_hash, language) values ($1, $2, $3, $4, $5) returning id',
    [clientId, words(b.person, 80), number, await hash(code), isLang(b.language) ? b.language : 'en'])
  return { login, code: showCode(code), phone: number, person: words(b.person, 80), language: b.language ?? 'en' }
}
/** The next place in a list, and a name for the content file made from the label. */
async function fieldKey(q: Query, site: string, label: string) {
  const root = (label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '_').replace(/^[^a-z]+|_+$/g, '') || 'item').slice(0, 50)
  const used = new Set((await q('select key from portal.site_fields where site_id = $1', [site])).map((r) => r.key))
  let key = root
  for (let n = 2; used.has(key); n++) key = `${root}_${n}`
  return key
}

type Action = (q: Query, b: any) => Promise<unknown>
const actions: Record<string, Action> = {
  // ---- clients, people and sites
  'client.add': async (q, b) => {
    const [{ id: c }] = await q('insert into portal.clients (name, address) values ($1, $2) returning id', [words(b.name, 120), maybe(b.address, 500)])
    await addSite(q, c, { site: b.site || b.name, live_url: b.live_url })
    await note(q, c, 'client added')
    return { client: c, ...(await addLogin(q, c, b)) }
  },
  'client.save': async (q, b) => done(await q('update portal.clients set name = $2, status = $3, notes = $4, free_changes = $5, address = $6 where id = $1 returning id',
    [id(b.id), words(b.name, 120), oneOf(b.status, ['active', 'paused', 'archived']), maybe(b.notes, 4000), count(b.free_changes, 1000), maybe(b.address, 500)])),
  'login.add': async (q, b) => addLogin(q, need((await q('select id from portal.clients where id = $1', [id(b.client)]))[0]).id, b),
  'login.code': async (q, b) => {
    const code = newCode()
    const [l] = await q('update portal.client_logins set code_hash = $2, code_set_at = now() where id = $1 returning person_name, phone, language, client_id', [id(b.id), await hash(code)])
    need(l)
    await q('select portal.clear_tries($1)', [phoneKey(l.phone)])
    await note(q, l.client_id, 'new code', { person: l.person_name })
    return { code: showCode(code), phone: l.phone, person: l.person_name, language: l.language }
  },
  'login.off': async (q, b) => done(await q('update portal.client_logins set disabled_at = case when $2 then now() end where id = $1 returning id', [id(b.id), b.off === true])),
  'login.unlock': async (q, b) => {
    const [l] = await q('select phone from portal.client_logins where id = $1', [id(b.id)])
    await q('select portal.clear_tries($1)', [phoneKey(need(l).phone)])
  },
  'site.add': async (q, b) => ({ site: await addSite(q, id(b.client), b) }),
  'site.save': async (q, b) => {
    const delivery = oneOf(b.delivery, ['github', 'manual'])
    const repo = maybe(b.repo, 140).replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, '') || null
    if (repo ? !/^[\w.-]+\/[\w.-]+$/.test(repo) : delivery === 'github') throw new Fail(400, 'bad_repo')
    const path = (v: unknown, usual: string) => {
      const p = maybe(v, 200).replace(/^\/+|\/+$/g, '') || usual
      if (!/^[\w./-]+$/.test(p) || p.split('/').some((x) => !x || x.startsWith('.'))) throw new Fail(400, 'bad_path')
      return p
    }
    done(await q('update portal.sites set name = $2, live_url = $3, preview_url = $4, delivery = $5, repo = $6, branch = $7, content_path = $8, photos_path = $9, down_since = case when live_url is distinct from $3 then null else down_since end where id = $1 returning id',
      [id(b.id), words(b.name, 120), web(b.live_url), web(b.preview_url), delivery, repo, path(b.branch, 'main'), path(b.content_path, 'src/content/site.json'), path(b.photos_path, 'public/client-photos')]))
  },
  // ---- progress
  'stage.save': async (q, b) => done(await q(`update portal.site_stages set title = $2, state = $3, done_on = case when $3 = 'done' then coalesce(done_on, (now() at time zone 'Asia/Kolkata')::date) end where id = $1 returning id`,
    [id(b.id), words(b.title, 60), oneOf(b.state, ['todo', 'doing', 'done'])])),
  'stage.add': async (q, b) => {
    const s = await ownSite(q, b.site)
    await q('insert into portal.site_stages (site_id, client_id, title, position) select $1, $2, $3, coalesce(max(position), 0) + 1 from portal.site_stages where site_id = $1', [s.id, s.client_id, words(b.title, 60)])
  },
  'stage.drop': async (q, b) => done(await q('delete from portal.site_stages where id = $1 returning id', [id(b.id)])),
  'update.add': async (q, b) => {
    const s = await ownSite(q, b.site)
    await q('insert into portal.site_updates (site_id, client_id, body) values ($1, $2, $3)', [s.id, s.client_id, words(b.body, 2000)])
  },
  'update.drop': async (q, b) => done(await q('delete from portal.site_updates where id = $1 returning id', [id(b.id)])),
  // ---- what the client may edit
  'field.add': async (q, b) => {
    const s = await ownSite(q, b.site), label = words(b.label, 80), kind = oneOf(b.kind, KINDS)
    await q(`insert into portal.site_fields (site_id, client_id, key, label, kind, position) select $1, $2, $3, $4, $5, coalesce(max(position), 0) + 1 from portal.site_fields where site_id = $1`,
      [s.id, s.client_id, await fieldKey(q, s.id, label), label, kind])
  },
  'field.save': async (q, b) => {
    const [f] = await rows(q, 'select kind, rules from portal.site_fields where id = $1', [id(b.id)])
    const rules: Record<string, unknown> = {}
    const max = count(b.max, 5000)
    if (max && max !== limitOf(need(f).kind, {})) rules.max = max
    if (f.kind === 'rows') rules.columns = (Array.isArray(b.columns) ? b.columns : []).map((c: unknown) => maybe(c, 40)).filter(Boolean).slice(0, 5)
    if (f.kind === 'rows' && !(rules.columns as string[]).length) rules.columns = ['Item', 'Price']
    done(await q('update portal.site_fields set label = $2, help = $3, section = $4, rules = $5::jsonb where id = $1 returning id', [b.id, words(b.label, 80), maybe(b.help, 200), maybe(b.section, 60), JSON.stringify(rules)]))
  },
  'field.value': async (q, b) => {
    const [f] = await rows(q, 'select kind, rules from portal.site_fields where id = $1', [id(b.id)])
    const c = check(need(f).kind as Kind, f.rules, b.value)
    if (c.error) throw new Fail(400, c.error)
    await q('update portal.site_fields set value = $2::jsonb where id = $1', [b.id, JSON.stringify(c.value)])
  },
  'field.drop': async (q, b) => {
    // Changes already approved keep their history in the versions.
    done(await q('delete from portal.site_fields where id = $1 returning id', [id(b.id)]))
  },
  // ---- approving
  'change.decline': async (q, b) => {
    const [c] = await q("update portal.changes set status = 'declined', decided_at = now(), reply = $2 where id = $1 and status = 'waiting' returning client_id", [id(b.id), maybe(b.reply, 1000)])
    await q("update portal.charges set status = 'cancelled' where change_id = $1 and status in ('quoted', 'agreed')", [b.id])
    await note(q, need(c, 'not_waiting', 409).client_id, 'change declined')
  },
  'change.price': async (q, b) => {
    const [c] = await rows(q, "select c.id, c.client_id, c.site_id, f.label from portal.changes c join portal.site_fields f on f.id = c.field_id where c.id = $1 and c.status = 'waiting'", [id(b.id)])
    need(c, 'not_waiting', 409)
    await q("update portal.charges set status = 'cancelled' where change_id = $1 and status = 'quoted'", [c.id])
    await q('insert into portal.charges (client_id, site_id, label, detail, amount_paise, change_id) values ($1, $2, $3, $4, $5, $6)', [c.client_id, c.site_id, c.label, maybe(b.detail, 1000), paise(b.amount), c.id])
    await q('update portal.changes set is_free_eligible = false where id = $1', [c.id])
  },
  'change.free': async (q, b) => {
    // "Don't count this one"
    await q("update portal.charges set status = 'cancelled' where change_id = $1 and status = 'quoted'", [id(b.id)])
    done(await q('update portal.changes set is_free_eligible = false where id = $1 returning id', [b.id]))
  },
  'version.done': async (q, b) => {
    const [v] = await q("select site_id, number, client_id from portal.site_versions where id = $1 and status in ('queued', 'sent', 'failed')", [id(b.id)])
    await markLive(q, need(v).site_id, v.number)
    await note(q, v.client_id, 'marked as done', { version: v.number })
  },
  // ---- needed from the client, and new work
  'need.add': async (q, b) => {
    const s = await ownSite(q, b.site)
    await q('insert into portal.needs (site_id, client_id, title, detail) values ($1, $2, $3, $4)', [s.id, s.client_id, words(b.title, 120), maybe(b.detail, 1000)])
  },
  'need.set': async (q, b) => done(await q('update portal.needs set status = $2 where id = $1 returning id', [id(b.id), oneOf(b.status, ['open', 'done'])])),
  'need.drop': async (q, b) => done(await q('delete from portal.needs where id = $1 returning id', [id(b.id)])),
  'request.quote': async (q, b) => {
    const [r] = await rows(q, "select id, client_id, site_id, body from portal.work_requests where id = $1 and status in ('new', 'quoted')", [id(b.id)])
    need(r, 'not_waiting', 409)
    await q("update portal.work_requests set status = 'new' where id = $1", [r.id]) // so cancelling the older quote does not read as a no
    await q("update portal.charges set status = 'cancelled' where work_request_id = $1 and status = 'quoted'", [r.id])
    await q('insert into portal.charges (client_id, site_id, label, detail, amount_paise, work_request_id) values ($1, $2, $3, $4, $5, $6)', [r.client_id, r.site_id, words(b.label, 200), maybe(b.detail, 2000), paise(b.amount), r.id])
    await q("update portal.work_requests set status = 'quoted', reply = $2 where id = $1", [r.id, maybe(b.reply, 2000)])
  },
  'request.set': async (q, b) => {
    const status = oneOf(b.status, ['declined', 'done'])
    done(await q('update portal.work_requests set status = $2, reply = case when $3 = $4 then reply else $3 end where id = $1 returning id', [id(b.id), status, maybe(b.reply, 2000), '']))
    if (status === 'declined') await q("update portal.charges set status = 'cancelled' where work_request_id = $1 and status = 'quoted'", [b.id])
  },
  // ---- money and renewals
  'charge.add': async (q, b) => {
    const [c] = await q('select id from portal.clients where id = $1', [id(b.client)])
    await q('insert into portal.charges (client_id, label, detail, amount_paise, status, due_on) values ($1, $2, $3, $4, $5, $6)', [need(c).id, words(b.label, 200), maybe(b.detail, 2000), paise(b.amount), oneOf(b.status, ['quoted', 'due']), day(b.due_on)])
  },
  'charge.set': async (q, b) => {
    const status = oneOf(b.status, ['due', 'paid', 'cancelled'])
    // A price the client has not answered can only be withdrawn. It cannot become money owed.
    done(await q(`update portal.charges set status = $2, due_on = coalesce($3::date, due_on), paid_on = case when $2 = 'paid' then coalesce($4::date, (now() at time zone 'Asia/Kolkata')::date) end
      where id = $1 and ($2 = 'cancelled' or status in ('agreed', 'due', 'paid')) returning id`, [id(b.id), status, day(b.due_on), day(b.paid_on)]))
  },
  'review.set': async (q, b) => done(await q('update portal.reviews set status = $2, decided_at = now() where id = $1 returning id', [id(b.id), oneOf(b.status, ['approved', 'declined'])])),
  // ---- invoices
  'invoice.make': async (q, b) => ({ invoice: (await q('select portal.issue_invoice($1) as id', [id(b.charge)]))[0].id }),
  'invoice.cancel': async (q, b) => need((await q('select portal.cancel_invoice($1, $2) as ok', [id(b.id), words(b.reason, 300)]))[0].ok || null),
  'business.save': async (q, b) => done(await q('update portal.business set name = $1, address = $2, phone = $3, email = $4, pan = $5, pay_to = $6, whatsapp = $7 returning one',
    [words(b.name, 120), maybe(b.address, 500), maybe(b.phone, 40), maybe(b.email, 120), maybe(b.pan, 20).toUpperCase(), maybe(b.pay_to, 500), maybe(b.whatsapp, 40) ? phone(b.whatsapp) : ''])),
  'renewal.add': async (q, b) => {
    const s = await ownSite(q, b.site)
    await q('insert into portal.renewals (site_id, client_id, kind, label, renews_on, amount_paise) values ($1, $2, $3, $4, $5, $6)',
      [s.id, s.client_id, oneOf(b.kind, ['domain', 'hosting', 'care', 'other']), words(b.label, 120), need(day(b.renews_on), 'bad_date', 400), b.amount ? paise(b.amount) : null])
  },
  'renewal.renewed': async (q, b) => done(await q("update portal.renewals set renews_on = (renews_on + interval '1 year')::date, reminded_at = null where id = $1 returning id", [id(b.id)])),
  'renewal.drop': async (q, b) => done(await q('delete from portal.renewals where id = $1 returning id', [id(b.id)])),
}

/** These save something and then send it to the client's site, outside the transaction. */
const publishing: Record<string, Action> = {
  approve: async (q, b) => {
    const list = Array.isArray(b.changes) ? b.changes.map(id) : []
    const s = await ownSite(q, b.site)
    await q('select portal.approve_changes($1, $2::uuid[])', [s.id, list])
    await q("update portal.charges set status = 'due' where change_id = any($1::uuid[]) and status = 'agreed'", [list])
    await note(q, s.client_id, 'approved', { changes: list.length })
  },
  restore: async (q, b) => {
    const s = await ownSite(q, b.site)
    await q('select portal.restore_version($1, $2)', [s.id, count(b.number, 1e6)])
    await note(q, s.client_id, 'went back', { version: b.number })
  },
  'site.publish': async (q, b) => {
    const s = await ownSite(q, b.site)
    if (!(await q('select 1 from portal.site_fields where site_id = $1', [s.id])).length) throw new Fail(400, 'empty')
    await q('select portal.new_version(s, null) from portal.sites s where id = $1', [s.id])
  },
  'version.retry': async (q, b) => {
    await ownSite(q, b.site)
    await q("update portal.site_versions set status = 'queued' where site_id = $1 and status = 'failed'", [b.site])
  },
}
export const adminActions = [...Object.keys(actions), ...Object.keys(publishing)]

export async function act(name: string, b: any) {
  if (!Object.hasOwn(publishing, name)) return (await asAdmin((q) => actions[name](q, b))) ?? {}
  await asAdmin((q) => publishing[name](q, b))
  await publish(b.site, name === 'version.retry' && b.force === true)
  return {}
}

export const upload = (site: string | null, bytes: Uint8Array) =>
  asAdmin(async (q) => {
    const f = checkFile(bytes), s = await ownSite(q, site)
    return (await q('insert into portal.photos (site_id, client_id, mime, bytes, width, height, data) values ($1, $2, $3, $4, $5, $6, $7) returning id', [s.id, s.client_id, f.mime, bytes.length, f.width, f.height, bytes]))[0]
  })
export const file = (kind: 'photos' | 'need_files', which: string) => asAdmin(async (q) => (await q(`select mime, data from portal.${kind} where id = $1`, [id(which)]))[0])
