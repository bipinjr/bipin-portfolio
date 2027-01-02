import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { file } from './admin.js'
import { asAdmin, rows, type Query } from './db.js'
import { hash, newTotpSecret, seal, totpNow, unseal } from './secrets.js'

// Made-up clients for previews and development. This is never used once a real database is connected.
// Their numbers cannot exist: Indian mobile numbers start with 6 to 9.

const ADMIN_PASSWORD = 'island-demo'
const PEOPLE = { asha: { phone: '+910000000001', code: 'ASHA2345' }, ravi: { phone: '+910000000002', code: 'RAVI2345' } }

export async function demoSignIns() {
  const [a] = await asAdmin((q) => q('select totp_secret from portal.admins'))
  return { client: { phone: '00000 00001', code: 'ASHA-2345' }, admin: { password: ADMIN_PASSWORD, code: totpNow(unseal(a.totp_secret)) } }
}

export async function seed(q: Query) {
  await q("insert into portal.admins (name, email, password_hash, totp_secret) values ('Bipin', 'owner@example.com', $1, $2)", [await hash(ADMIN_PASSWORD), seal(newTotpSecret())])
  // The same ids every time: a preview runs on several servers, each with its own copy, and a link has to open on any of them.
  let n = 0
  const same = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`
  const add = async (name: string, person: string, who: { phone: string; code: string }, url: string, free: number | null) => {
    const [{ id: c }] = await q('insert into portal.clients (id, name, free_changes) values ($1, $2, $3) returning id', [same(), name, free])
    await q('insert into portal.client_logins (client_id, person_name, phone, code_hash) values ($1, $2, $3, $4)', [c, person, who.phone, await hash(who.code)])
    const [{ id: s }] = await q("insert into portal.sites (id, client_id, name, live_url, delivery, repo, checked_at) values ($1, $2, $3, $4, 'github', 'example/demo', now()) returning id", [same(), c, name, url])
    return [s as string, c as string]
  }
  const stages = (s: string, c: string, at: number) =>
    q(`insert into portal.site_stages (site_id, client_id, position, title, state, done_on)
       select $1, $2, n, t, case when n < $3 then 'done' when n = $3 then 'doing' else 'todo' end, case when n < $3 then current_date - 12 * ($3 - n)::int end
         from unnest(array['Plan','Design','Build','Review','Live']) with ordinality x(t, n)`, [s, c, at])
  const fields = async (s: string, c: string, list: [string, string, string, string, unknown, unknown, string?][]) => {
    for (const [i, [key, section, label, kind, value, rules, help]] of list.entries())
      await q('insert into portal.site_fields (site_id, client_id, key, section, label, kind, value, rules, help, position) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10)', [s, c, key, section, label, kind, JSON.stringify(value), JSON.stringify(rules ?? {}), help ?? '', i])
    await q(`insert into portal.site_versions (site_id, client_id, number, content, status, live_at) select $1, $2, 1, jsonb_object_agg(key, value), 'live', now() from portal.site_fields where site_id = $1`, [s, c])
  }

  const [s, c] = await add('Marigold Tailors', 'Asha', PEOPLE.asha, 'https://marigold.example', 5)
  await stages(s, c, 4)
  await fields(s, c, [
    ['headline', 'Top of the page', 'Headline', 'text', 'Blouses and alterations, ready in three days', { max: 70 }],
    ['about', 'Top of the page', 'About the shop', 'long_text', 'A family tailoring shop on the temple road since 1994. Bring your cloth, or choose from ours.', { max: 300 }],
    ['cover', 'Top of the page', 'Main photo', 'photo', { src: '/api/portal?demo=cloth', alt: 'Folded cloth on a shelf' }, null, 'A wide photo looks best'],
    ['hours', 'Visit', 'Opening hours', 'text', 'Monday to Saturday, 10 to 6', { max: 80 }],
    ['phone', 'Visit', 'Phone number', 'phone', '+91 00000 00001', null],
    ['prices', 'Prices', 'Price list', 'rows', [['Blouse stitching', '₹450'], ['Saree fall and pico', '₹120'], ['Trouser alteration', '₹150']], { columns: ['Work', 'Price'], max: 20 }],
    ['festival_offer', 'Offers', 'Festival offer', 'offer', { text: '', from: '', to: '' }, null],
  ])
  await q("insert into portal.site_updates (site_id, client_id, body, created_at) values ($1, $2, 'The home page is ready. Please check the prices and opening hours.', now() - interval '1 day')", [s, c])
  await q("insert into portal.needs (site_id, client_id, title, detail) values ($1, $2, 'Two or three photos of finished blouses', 'Phone photos are fine. Daylight, plain wall behind.')", [s, c])
  await q("insert into portal.renewals (site_id, client_id, kind, label, renews_on, amount_paise) values ($1, $2, 'domain', 'marigold.example', current_date + 24, 99900), ($1, $2, 'hosting', 'Hosting', current_date + 210, 240000)", [s, c])
  await q("insert into portal.charges (client_id, label, detail, amount_paise, status, paid_on) values ($1, 'Website, first half', '', 750000, 'paid', current_date - 30)", [c])
  await q("insert into portal.charges (client_id, label, detail, amount_paise, status, due_on) values ($1, 'Website, second half', '', 750000, 'due', current_date + 9)", [c])
  await q("update portal.business set address = '00 Example Street, Madeup Nagar, 560000', email = 'billing@example.com', pay_to = 'UPI: madeup@example'")
  await q("update portal.clients set address = '12 Temple Road, Madeup Town' where id = $1", [c])
  for (const h of await q('select id from portal.charges where client_id = $1 and status in (\'paid\', \'due\') order by label', [c])) await q('select portal.issue_invoice($1)', [h.id])
  const [{ id: r }] = await q("insert into portal.work_requests (site_id, client_id, body, status) values ($1, $2, 'Can customers book a fitting time on the site?', 'quoted') returning id", [s, c])
  await q("insert into portal.charges (client_id, site_id, label, detail, amount_paise, work_request_id) values ($1, $2, 'Booking page for fittings', 'A page where customers pick a day and time. You get each booking on WhatsApp. Ready about a week after you agree.', 400000, $3)", [c, s, r])
  await q("insert into portal.site_stats (site_id, client_id, day, visits, enquiries) select $1, $2, current_date - n, 6 + (n * 7) % 11, (n * 3) % 4 from generate_series(0, 27) n", [s, c])

  const [s2, c2] = await add('Blue Kite Tuition', 'Ravi', PEOPLE.ravi, 'https://bluekite.example', null)
  await stages(s2, c2, 2)
  await q("insert into portal.reviews (client_id, person, business, body, may_show, status, decided_at) values ($1, 'A made-up teacher', 'Blue Kite Tuition', 'An example review: parents can now find our class timings without calling.', true, 'approved', now())", [c2])
  await fields(s2, c2, [
    ['headline', 'Top of the page', 'Headline', 'text', 'Maths and science for classes 8 to 10', { max: 70 }],
    ['about', 'Top of the page', 'About the classes', 'long_text', 'Small evening batches of ten, with a test every second Saturday.', { max: 300 }],
    ['hours', 'Visit', 'Class timings', 'text', 'Weekdays, 5 to 8 in the evening', { max: 80 }],
    ['phone', 'Visit', 'Phone number', 'phone', '+91 00000 00002', null],
  ])
  const [f] = await q("select id from portal.site_fields where site_id = $1 and key = 'hours'", [s2])
  await q('insert into portal.changes (site_id, client_id, field_id, new_value) values ($1, $2, $3, $4::jsonb)', [s2, c2, f.id, '"Weekdays, 4 to 8 in the evening"'])
  await q('select portal.send_drafts($1)', [s2])
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Stands in for a client's real website, showing whichever version has gone live. */
export async function demoSite(siteId: string, origin: string) {
  const [v] = await asAdmin((q) => rows(q, `select v.content, v.number, s.name from portal.site_versions v join portal.sites s on s.id = v.site_id
    where v.site_id = $1 and (v.status = 'live' or v.live_at is not null) order by v.number desc limit 1`, [siteId]))
  if (!v) return null
  const c = v.content
  const inline = async (p: any) => {
    const f = p?.photo ? await file('photos', p.photo) : null
    if (f) return `data:${f.mime};base64,${Buffer.from(f.data).toString('base64')}`
    return p?.src?.endsWith('demo=cloth') ? `data:image/svg+xml;base64,${Buffer.from(cloth()).toString('base64')}` : String(p?.src ?? '')
  }
  const cover = c.cover ? esc(await inline(c.cover)) : ''
  const kit = await readFile(join(process.cwd(), 'portal/kit/site-kit.js'), 'utf8')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(v.name)}</title>
<style>*{box-sizing:border-box}body{margin:0;font:17px/1.55 Georgia,serif;color:#33201a;background:#fff8ec}header,section{max-width:60rem;margin:auto;padding:1.5rem}header{display:flex;justify-content:space-between;align-items:center;gap:1rem}
b{font-size:1.2rem}h1{font-size:clamp(2rem,7vw,3.6rem);line-height:1.08;margin:.3em 0;font-weight:500;max-width:14em}img{width:100%;height:clamp(12rem,42vw,24rem);object-fit:cover;display:block}a{color:#9a3412}
.two{display:grid;gap:1.5rem;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr))}h2{font-size:1rem;font-weight:400;color:#9a3412;margin:0 0 .3rem}td{padding:.6rem 0;border-bottom:1px solid #ecd9bd}td:last-child{text-align:right}table{width:100%;border-collapse:collapse}</style>
<header><b>${esc(v.name)}</b><a href="tel:${esc(String(c.phone).replace(/\s/g, ''))}" data-edit="phone">${esc(c.phone)}</a></header>
${c.festival_offer ? `<p data-edit="festival_offer" data-offer data-from="${esc(c.festival_offer.from)}" data-to="${esc(c.festival_offer.to)}" hidden style="margin:0;padding:.8rem 1.5rem;text-align:center;background:#9a3412;color:#fff">${esc(c.festival_offer.text)}</p>` : ''}
<section><h1 data-edit="headline">${esc(c.headline)}</h1><p data-edit="about" style="white-space:pre-line;max-width:38em">${esc(c.about)}</p></section>
${c.cover ? `<div data-edit="cover"><img src="${cover}" alt="${esc(c.cover.alt)}"></div>` : ''}
<section class="two"><div><h2>Open</h2><p data-edit="hours" style="margin:0">${esc(c.hours)}</p></div>
${Array.isArray(c.prices) ? `<div><h2>Prices</h2><table data-edit="prices">${c.prices.map((r: string[]) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}</section>
<script data-home="${esc(origin)}" data-site="${esc(siteId)}">${kit.replace(/<\//g, '<\\/')}</script></html>`
}

/** A drawn picture of folded cloth, so the demo needs no photo of a real shop. */
export const cloth = () => {
  const c = ['#c2410c', '#e9a23b', '#7c2d12', '#f3d9a4', '#9f1239', '#d97706', '#4d5d3a', '#f0c27a']
  const bar = (x: number, y: number, w: number, i: number) => `<rect x="${x}" y="${y}" width="${w}" height="44" rx="14" fill="${c[i % 8]}"/><path d="M${x + 14} ${y + 30}h${w - 28}" stroke="#0002" stroke-width="3"/>`
  let s = ''
  for (let col = 0; col < 4; col++) for (let n = 0; n < 5 + (col % 2); n++) s += bar(60 + col * 385 + (n % 2) * 8, 560 - n * 47, 330 - (n % 3) * 14, col * 3 + n * 5)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700"><rect width="1600" height="700" fill="#f6e3c5"/><rect y="604" width="1600" height="26" fill="#8a5a34"/><rect y="630" width="1600" height="70" fill="#e8cda4"/>${s}</svg>`
}
