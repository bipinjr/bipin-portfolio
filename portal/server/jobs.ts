import { asAdmin, mode, rows } from './db.js'
import { outside } from './fail.js'
import { checkLive, publish } from './publish.js'
import { sha256 } from './secrets.js'

// Work that happens without anyone asking: retries, the site down alert, renewal reminders, emails and tidying.
// One call every 15 minutes runs all of it. Each part is safe to repeat.

const siteUrl = () => process.env.PORTAL_URL || 'https://bipinjr.vercel.app'

export const alert = (q: any, client: string, kind: string) =>
  q('insert into portal.alerts (client_id, kind) values ($1, $2) on conflict do nothing', [client, kind])

/** Null when the site answers, otherwise the reason in a few words. */
async function trouble(url: string): Promise<string | null> {
  try {
    const r = await outside.fetch(url, { signal: AbortSignal.timeout(10_000), redirect: 'follow', headers: { 'user-agent': 'site-check' } })
    await r.body?.cancel()
    return r.status >= 400 ? `it answers with error ${r.status}` : null
  } catch (e) {
    return e instanceof Error && e.name === 'TimeoutError' ? 'it does not answer' : 'it cannot be reached'
  }
}

export async function checkSites() {
  const sites = await asAdmin((q) => rows(q, `select s.id, s.client_id, s.live_url, s.down_since from portal.sites s
    join portal.clients c on c.id = s.client_id where s.live_url is not null and c.status = 'active'`))
  const first = await Promise.all(sites.map((s) => trouble(s.live_url)))
  // One failed look is often just a hiccup, so a site counts as down only if a second look fails too.
  if (first.some(Boolean)) await new Promise((ok) => setTimeout(ok, outside.recheckMs))
  await Promise.all(sites.map(async (s, i) => {
    const reason = first[i] && (await trouble(s.live_url))
    await asAdmin(async (q) => {
      await q(`update portal.sites set checked_at = now(), down_reason = $2, down_since = case when $2::text is null then null else coalesce(down_since, now()) end where id = $1`, [s.id, reason])
      if (reason && !s.down_since) await alert(q, s.client_id, 'site_down')
      if (!reason && s.down_since) await alert(q, s.client_id, 'site_up')
    })
  }))
}

/** Reminds 30 days, 7 days and 1 day before. If a reminder was missed, the next run sends the one that fits now. */
export const remindRenewals = () =>
  asAdmin(async (q) => {
    const due = await rows(q, `select * from (
        select r.id, r.client_id, r.reminded_at, case when d <= 1 then 1 when d <= 7 then 7 when d <= 30 then 30 end as stage
          from (select *, renews_on - (now() at time zone 'Asia/Kolkata')::date as d from portal.renewals) r
          join portal.clients c on c.id = r.client_id and c.status = 'active') x
      where stage is not null and (reminded_at is null or reminded_at > stage)`)
    for (const r of due) {
      await q('update portal.renewals set reminded_at = $2 where id = $1', [r.id, r.stage])
      await alert(q, r.client_id, 'renewal')
    }
  })

const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`

export async function sendAlerts() {
  const key = process.env.RESEND_API_KEY, to = process.env.ALERT_EMAIL
  if (!key || !to || mode() !== 'live') return // they stay queued, and admin says so
  const list = await asAdmin((q) => rows(q, `select a.client_id, c.name, jsonb_agg(a.id order by a.id) as ids, jsonb_agg(a.kind order by a.id) as kinds,
      (select count(*) from portal.changes x where x.client_id = c.id and x.status = 'waiting') as waiting,
      (select jsonb_agg(jsonb_build_object('name', s.name, 'why', s.down_reason)) from portal.sites s where s.client_id = c.id and s.down_since is not null) as down,
      (select jsonb_agg(jsonb_build_object('label', r.label, 'on', to_char(r.renews_on, 'FMDD Month YYYY'), 'paise', r.amount_paise) order by r.renews_on)
         from portal.renewals r where r.client_id = c.id and r.renews_on <= current_date + 31) as renewals
    from portal.alerts a join portal.clients c on c.id = a.client_id where a.sent_at is null group by a.client_id, c.id`))
  for (const a of list) {
    const say: Record<string, string> = {
      change: `${a.waiting} ${a.waiting === 1 ? 'change is' : 'changes are'} waiting for you.`,
      edit: 'They sent a layout change for you to look at.',
      answer: 'They answered something you asked for.',
      new_work: 'They asked for something new.',
      agreed: 'They agreed to your price. You can start.',
      refused: 'They said no to your price.',
      site_down: (a.down ?? []).map((d: any) => `${d.name} is down: ${d.why}.`).join('\n') || 'Their site was down for a while and is back up.',
      site_up: 'Their site is back up.',
      renewal: (a.renewals ?? []).map((r: any) => `${r.label} renews on ${r.on.replace(/\s+/g, ' ')}${r.paise ? `, ${money(r.paise)}` : ''}.`).join('\n'),
    }
    const lines = [...new Set((a.kinds as string[]).map((k) => say[k]).filter(Boolean))]
    const ids = a.ids as number[]
    const sent = await outside.fetch('https://api.resend.com/emails', {
      method: 'POST',
      // The same alerts always carry the same key, so a retry after a lost answer does not send a second email.
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'idempotency-key': sha256(ids.join()) },
      body: JSON.stringify({
        from: process.env.ALERT_FROM || 'Client area <onboarding@resend.dev>',
        to: [to],
        subject: (a.kinds as string[]).includes('site_down') && a.down ? `${a.name}: site is down` : `${a.name}: ${lines[0].split('\n')[0]}`,
        text: `${lines.join('\n\n')}\n\n${siteUrl()}/client/admin#client/${a.client_id}\n`,
      }),
      signal: AbortSignal.timeout(8000),
    }).then((r) => r.ok, () => false)
    await asAdmin((q) => q(`update portal.alerts set tries = tries + 1, sent_at = case when $2 then now() end where id = any($1::bigint[])`, [ids, sent]))
  }
}

const tidy = () =>
  asAdmin(async (q) => {
    await q('delete from portal.sessions where expires_at < now()')
    await q('delete from portal.admin_sessions where expires_at < now()')
    await q("delete from portal.hits_seen where day < (now() at time zone 'Asia/Kolkata')::date")
    await q("delete from portal.login_tries where window_start < now() - interval '1 day' and (locked_until is null or locked_until < now())")
  })

export async function runJobs() {
  const queued = await asAdmin((q) => rows(q, `select distinct site_id from portal.site_versions
    where status = 'queued' or (status = 'sending' and touched_at < now() - interval '5 minutes')`))
  const parts: [string, () => Promise<unknown>][] = [
    ...queued.map((v): [string, () => Promise<unknown>] => ['publish', () => publish(v.site_id)]),
    ['live', () => checkLive()], ['sites', checkSites], ['renewals', remindRenewals], ['alerts', sendAlerts], ['tidy', tidy],
  ]
  const failed: string[] = []
  for (const [name, part] of parts) await part().catch((e) => { console.error('job', name, e); failed.push(name) })
  return { failed }
}
