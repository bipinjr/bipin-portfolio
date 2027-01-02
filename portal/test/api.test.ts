import { strict as assert } from 'node:assert'
import { asAdmin, asClient, mode, rows } from '../server/db.js'
import { outside } from '../server/fail.js'
import { handle } from '../server/index.js'
import { checkSites, remindRenewals, sendAlerts } from '../server/jobs.js'
import { checkLive, publish } from '../server/publish.js'
import { hash, seal, sha256, totpNow, totpStep, unseal } from '../server/secrets.js'
import { sniff } from '../server/photos.js'
import { check, normalPhone } from '../shared/fields.js'

const HOME = 'http://portal.test'
let passed = 0
const ok = (what: string) => { passed++; console.log('ok ', what) }

/** A browser of its own: it keeps its cookies. */
function browser(ip = '10.0.0.1') {
  let jar = ''
  const call = async (method: string, query: string, body?: unknown, headers: Record<string, string> = {}) => {
    const raw = body instanceof Uint8Array
    const r = await handle(new Request(`${HOME}/api/portal?${query}`, {
      method, headers: { ...(method === 'POST' ? { origin: HOME } : {}), cookie: jar, 'user-agent': 'test', ...headers },
      body: method === 'POST' ? (raw ? body as BodyInit : JSON.stringify(body ?? {})) : undefined,
    }), ip)
    const set = r.headers.get('set-cookie')
    if (set) jar = set.split(';')[0]
    const type = r.headers.get('content-type') ?? ''
    return { status: r.status, body: type.includes('json') ? await r.json() : await r.text(), headers: r.headers }
  }
  return { get: (q: string) => call('GET', q), post: (d: string, b?: unknown, h?: Record<string, string>) => call('POST', `do=${d}`, b, h) }
}
const good = (r: { status: number; body: any }, what: string) => { assert.ok(r.status < 300, `${what}: ${r.status} ${JSON.stringify(r.body)}`); return r.body }
const refused = (r: { status: number; body: any }, status: number, code: string, what: string) => { assert.deepEqual([r.status, r.body.error], [status, code], what); ok(what) }

const png = (() => { const b = new Uint8Array(64); b.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 40, 0, 0, 0, 20]); return b })()

/** Just enough of GitHub to hold one repository. */
function fakeGithub() {
  const blobs = new Map<string, string>(), trees = new Map<string, Record<string, string>>(), commits = new Map<string, any>()
  let n = 0, head = 'c0', down = false, beforeMove: (() => void) | null = null
  const id = (k: string) => `${k}${++n}`
  trees.set('t0', {}); commits.set('c0', { tree: 't0', parents: [] })
  const files = () => trees.get(commits.get(head).tree)!
  const reply = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status })
  const write = (path: string, text: string) => { const b = id('b'), t = id('t'), c = id('c'); blobs.set(b, text); trees.set(t, { ...files(), [path]: b }); commits.set(c, { tree: t, parents: [head] }); head = c }
  return {
    read: (p: string) => blobs.get(files()[p])!, files, write, log: () => { const l = []; for (let c = head; c; c = commits.get(c).parents[0]) l.push(commits.get(c)); return l },
    setDown: (v: boolean) => { down = v }, race: (f: () => void) => { beforeMove = f },
    fetch: (async (u: any, o: any = {}) => {
      const url = new URL(String(u)), p = url.pathname, b = o.body ? JSON.parse(o.body) : null
      if (down) return reply({}, 503)
      if (!p.startsWith('/repos/made-up/shop/')) return reply({}, 404)
      const rest = p.slice('/repos/made-up/shop/'.length)
      if (rest === 'git/ref/heads/main') return reply({ object: { sha: head } })
      if (rest.startsWith('git/commits/')) return reply({ tree: { sha: commits.get(rest.slice(12)).tree } })
      if (rest.startsWith('contents/')) {
        const path = decodeURIComponent(rest.slice(9)), t = trees.get(commits.get(url.searchParams.get('ref')!).tree)!
        if (t[path]) return reply({ content: Buffer.from(blobs.get(t[path])!).toString('base64') })
        const inside = Object.keys(t).filter((f) => f.startsWith(`${path}/`))
        return inside.length ? reply(inside.map((f) => ({ name: f.slice(path.length + 1) }))) : reply({}, 404)
      }
      if (rest === 'git/blobs') { const s = id('b'); blobs.set(s, b.content); return reply({ sha: s }, 201) }
      if (rest === 'git/trees') { const s = id('t'), t = { ...trees.get(b.base_tree)! }; for (const f of b.tree) { const k = f.sha ?? id('b'); if (!f.sha) blobs.set(k, f.content); t[f.path] = k } trees.set(s, t); return reply({ sha: s }, 201) }
      if (rest === 'git/commits') { const s = id('c'); commits.set(s, { ...b }); return reply({ sha: s }, 201) }
      if (rest === 'git/refs/heads/main') { beforeMove?.(); beforeMove = null; if (b.force || commits.get(b.sha).parents[0] !== head) return reply({}, 422); head = b.sha; return reply({}) }
      return reply({}, 500)
    }) as typeof fetch,
  }
}

export default async function run() {
  outside.fetch = (() => { throw new Error('a test tried to reach the internet') }) as any
  outside.recheckMs = 1
  const live = mode() === 'live'
  process.env.PORTAL_SECRET ||= 'a made-up secret that is only used by these tests'

  // ---- pieces
  assert.equal(normalPhone('98450 12345'), '+919845012345'); assert.equal(normalPhone('098450-12345'), '+919845012345'); assert.equal(normalPhone('+44 7700 900123'), '+447700900123'); assert.equal(normalPhone('12'), null)
  ok('phone numbers are understood however they are typed')
  assert.equal(check('link', {}, 'javascript:alert(1)').error, 'bad_link'); assert.equal(check('text', { max: 3 }, 'four').error, 'too_long')
  ok('unsafe links and text that is too long are refused')
  assert.deepEqual(sniff(png), { mime: 'image/png', ext: 'png', width: 40, height: 20 }); assert.equal(sniff(new TextEncoder().encode('<svg onload=alert(1)>'.padEnd(64))), null)
  ok('files are recognised by their bytes')
  const t = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', real = Date.now
  Date.now = () => 59_000; assert.equal(totpNow(t), '287082'); assert.equal(totpStep(t, '287082'), 1); assert.equal(totpStep(t, '000000'), null); Date.now = real
  ok('authenticator codes match the published standard')
  assert.equal(unseal(seal('hello')), 'hello')

  // ---- the one admin. The demo makes its own; a real database gets one the way the setup script does it.
  let password = 'island-demo'
  let secret = live ? '' : unseal((await asAdmin((q) => q('select totp_secret from portal.admins')))[0].totp_secret)
  if (live) {
    password = 'a long made-up password'
    // Made the way Bipin makes it on a hosted database: a ticket written by the owner, then the setup page.
    const { default: pg } = await import('pg'); const c = new pg.Client({ connectionString: process.env.OWNER_DB_URL }); await c.connect()
    await c.query("insert into portal.setup_tickets values ($1, now() + interval '1 day')", [sha256('made-up-ticket')]); await c.end()
    const first = browser('10.0.0.7')
    assert.equal(good(await first.get('do=status'), 'status').setup, true)
    refused(await first.post('admin.setup.start', { ticket: 'guess' }), 401, 'bad_ticket', 'setup needs the ticket')
    const k = good(await first.post('admin.setup.start', { ticket: 'made-up-ticket' }), 'start')
    const done = { ticket: 'made-up-ticket', email: 'owner@example.com', password, sealed: k.sealed }
    refused(await first.post('admin.setup.finish', { ...done, code: '000000' }), 401, 'bad_code', 'and a code from the app')
    refused(await first.post('admin.setup.finish', { ...done, password: 'short', code: totpNow(k.secret) }), 400, 'short_password', 'and a long password')
    secret = k.secret
    good(await first.post('admin.setup.finish', { ...done, code: totpNow(secret) }), 'finish'); good(await first.get('do=admin.home'), 'signed in')
    refused(await browser('10.0.0.6').post('admin.setup.start', { ticket: 'made-up-ticket' }), 401, 'bad_ticket', 'setup closes for good once the admin exists')
    assert.equal(good(await first.get('do=status'), 'status').setup, false); ok('the admin can be made once from a browser')
    // A code works once. Forget the one just used, so the sign-in checks below need not wait half a minute for the next.
    const o = new pg.Client({ connectionString: process.env.OWNER_DB_URL }); await o.connect(); await o.query('update portal.admins set totp_last = 0'); await o.end()
  }

  const boss = browser('10.0.0.9')
  refused(await boss.get('do=admin.home'), 401, 'signed_out', 'admin is closed without signing in')
  refused(await boss.post('admin.client.add', { name: 'x' }), 401, 'signed_out', 'admin actions are closed without signing in')
  refused(await boss.post('admin.signin', { password, code: '000000' }), 401, 'wrong', 'the password alone is not enough')
  refused(await boss.post('admin.signin', { password: 'guess', code: totpNow(secret) }), 401, 'wrong', 'the app code alone is not enough')
  good(await boss.post('admin.signin', { password, code: totpNow(secret) }), 'admin sign in')
  ok('password and app code together open admin')
  if (live) refused(await browser('10.0.0.8').post('admin.signin', { password, code: totpNow(secret) }), 401, 'wrong', 'the same app code does not work twice')

  // ---- two clients
  const a = good(await boss.post('admin.client.add', { name: 'Test Bakery', person: 'Meera', phone: '00000 00011', live_url: 'https://bakery.example' }), 'add A')
  const b = good(await boss.post('admin.client.add', { name: 'Test Garage', person: 'Joy', phone: '00000 00012', live_url: 'https://garage.example' }), 'add B')
  assert.match(a.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.ok(!JSON.stringify(good(await boss.get(`do=admin.client&id=${a.client}`), 'A')).includes(a.code))
  ok('a code is shown once and cannot be read again')
  refused(await boss.post('admin.login.add', { client: b.client, person: 'x', phone: '0000000011' }), 409, 'phone_taken', 'one number belongs to one person')
  const see = async (c: string) => good(await boss.get(`do=admin.client&id=${c}`), 'client')
  const siteA = (await see(a.client)).sites[0].id, siteB = (await see(b.client)).sites[0].id
  for (const s of [siteA, siteB]) for (const [label, kind] of [['Opening hours', 'text'], ['Main photo', 'photo'], ['Price list', 'rows']]) good(await boss.post('admin.field.add', { site: s, label, kind }), 'field')
  const fieldsA = (await see(a.client)).fields, fieldsB = (await see(b.client)).fields
  for (const f of [fieldsA[0], fieldsB[0]]) good(await boss.post('admin.field.value', { id: f.id, value: '9 to 5' }), 'value')
  refused(await boss.post('admin.site.save', { id: siteA, name: 'x', delivery: 'github', repo: 'made-up/shop', content_path: '../../etc' }), 400, 'bad_path', 'a path cannot climb out of the repository')
  refused(await boss.post('admin.client.save', { id: a.client, name: 'x', status: 'owner' }), 400, 'bad_choice', 'unknown choices are refused')

  // ---- signing in
  const A = browser('10.0.0.1'), B = browser('10.0.0.2'), X = browser('10.0.0.3')
  refused(await X.post('client.signin', { phone: '0000000011', code: 'WRONG234' }), 401, 'wrong', 'a wrong code is refused')
  refused(await X.post('client.signin', { phone: '0000000099', code: 'WRONG234' }), 401, 'wrong', 'an unknown number gets the same answer')
  good(await A.post('client.signin', { phone: '0000000011', code: a.code.toLowerCase() }), 'A in'); good(await B.post('client.signin', { phone: '+91 00000 00012', code: b.code }), 'B in')
  ok('clients sign in, in capitals or not')
  const burst = await Promise.all(Array.from({ length: 12 }, () => X.post('client.signin', { phone: '0000000012', code: 'WRONG234' })))
  assert.equal(burst.filter((r) => r.status === 401).length, 5)
  ok('of 12 tries sent together, 5 are looked at and the rest are locked out')
  refused(await X.post('client.signin', { phone: '0000000012', code: b.code }), 429, 'locked', 'while locked, even the right code is refused')
  good(await boss.post('admin.login.unlock', { id: (await see(b.client)).logins[0].id }), 'unlock')
  good(await X.post('client.signin', { phone: '0000000012', code: b.code }), 'after unlock'); ok('Bipin can unlock a number')
  refused(await A.post('client.save', {}, { origin: 'https://elsewhere.example' }), 403, 'bad_request', 'other websites cannot send anything in a client\'s name')
  refused(await A.get('do=admin.home'), 401, 'signed_out', 'a client cookie does not open admin')

  // ---- one client only
  const homeA = good(await A.get('do=client.home'), 'home'), text = JSON.stringify(homeA)
  assert.ok(text.includes('Test Bakery') && !text.includes('Garage') && !text.includes(siteB) && !text.includes(b.client)); ok('A\'s dashboard holds nothing of B\'s')
  assert.ok(!/scrypt|repo|notes|down_reason|0000000011/.test(text)); ok('no hashes, numbers, notes or repository names are sent to a client')
  refused(await A.post('client.save', { field: fieldsB[0].id, value: 'mine now' }), 404, 'not_found', 'A cannot edit B\'s item')
  refused(await A.post('client.send', { site: 'nonsense' }), 404, 'not_found', 'ids that are not ids are refused')
  const photoB = good(await B.post(`client.upload&site=${siteB}`, png), 'B photo').id, photoA = good(await A.post(`client.upload&site=${siteA}`, png), 'A photo').id
  refused(await A.post(`client.upload&site=${siteB}`, png), 404, 'not_found', 'A cannot add a photo to B\'s site')
  refused(await A.get(`photo=${photoB}`), 404, 'not_found', 'A cannot open B\'s photo')
  refused(await browser().get(`photo=${photoB}`), 404, 'not_found', 'nobody can open a photo without signing in')
  refused(await A.get(`photo=${photoA}&admin=1`), 404, 'not_found', 'asking as admin does not help')
  assert.equal((await A.get(`photo=${photoA}`)).status, 200); ok('A can open their own')
  refused(await A.post('client.save', { field: fieldsA[1].id, value: { photo: photoB } }), 400, 'bad_photo', 'A cannot use B\'s photo')
  refused(await A.post(`client.upload&site=${siteA}`, new TextEncoder().encode('<svg onload=alert(1)>'.padEnd(64))), 400, 'bad_photo', 'a file that is not a photo is refused')
  refused(await A.post('client.__proto__', {}), 404, 'not_found', 'made-up actions are refused')

  // ---- a change, all the way to the client's own site
  const waiting = async () => (await see(a.client)).waiting
  good(await A.post('client.save', { field: fieldsA[0].id, value: '9 to 8' }), 'save'); good(await A.post('client.save', { field: fieldsA[1].id, value: { photo: photoA, alt: 'Bread' } }), 'save')
  assert.equal((await waiting()).length, 0); ok('a draft is not shown to Bipin until it is sent')
  good(await A.post('client.send', { site: siteA }), 'send')
  let w = await waiting(); assert.equal(w.length, 2); assert.equal(w.find((c: any) => c.label === 'Opening hours').old_value, '9 to 5'); ok('Bipin sees before and after')
  refused(await boss.post('admin.approve', { site: siteB, changes: [w[0].id] }), 409, 'not_waiting', 'a change cannot be approved onto another site')

  const hub = fakeGithub(); let shown = 0
  hub.write('README.md', 'their site')
  outside.fetch = (async (u: any, o: any) => String(u).startsWith('https://api.github.com') ? hub.fetch(u, o) : String(u).startsWith('https://bakery.example/client-photos/version.json') ? new Response(JSON.stringify({ version: shown })) : new Response('', { status: 404 })) as any
  Object.assign(process.env, { PUBLISH_GITHUB_TOKEN: 'made-up', PUBLISH_NAME: 'Owner', PUBLISH_EMAIL: 'owner@example.com' })

  if (live) {
    good(await boss.post('admin.site.save', { id: siteA, name: 'Bakery', live_url: 'https://bakery.example', delivery: 'github', repo: 'https://github.com/made-up/shop' }), 'connect')
    good(await boss.post('admin.approve', { site: siteA, changes: w.map((c: any) => c.id) }), 'approve')
    const file = JSON.parse(hub.read('src/content/site.json'))
    assert.deepEqual([file.version, file.content.opening_hours, file.content.main_photo], [1, '9 to 8', { src: `/client-photos/${photoA}.png`, alt: 'Bread' }])
    assert.equal(hub.read(`public/client-photos/${photoA}.png`), Buffer.from(png).toString('base64')); assert.equal(hub.read('README.md'), 'their site')
    assert.equal(hub.log()[0].author.name, 'Owner'); assert.equal(hub.log().length, 3); ok('approving makes one commit with the text, the photo and the version, and touches nothing else')
    const state = async () => good(await A.get('do=client.home'), 'home').versions[0].status
    assert.equal(await state(), 'sent'); shown = 1; assert.equal(await state(), 'live'); ok('it says "on your site" only once the real site shows it')

    const change = async (value: string) => { good(await A.post('client.save', { field: fieldsA[0].id, value }), 'save'); good(await A.post('client.send', { site: siteA }), 'send'); return boss.post('admin.approve', { site: siteA, changes: (await waiting()).map((c: any) => c.id) }) }
    const newest = async () => (await see(a.client)).versions[0]
    hub.setDown(true); await change('10 to 8'); assert.deepEqual([(await newest()).status, (await newest()).error], ['failed', 'github_down']); ok('if GitHub is down the change is kept and marked as not sent')
    hub.setDown(false); good(await boss.post('admin.version.retry', { site: siteA }), 'retry'); assert.equal((await newest()).status, 'sent'); ok('trying again sends it')
    hub.race(() => hub.write('src/page.html', 'someone else pushed')); await change('10 to 9'); assert.equal((await newest()).error, 'try_again')
    good(await boss.post('admin.version.retry', { site: siteA }), 'retry'); assert.equal(hub.read('src/page.html'), 'someone else pushed'); assert.equal(JSON.parse(hub.read('src/content/site.json')).content.opening_hours, '10 to 9'); ok('if someone pushes at the same moment, their work is kept')
    const before = hub.log().length; await asAdmin((q) => q("update portal.site_versions set status = 'queued' where site_id = $1 and number = 3", [siteA])); await publish(siteA); assert.equal(hub.log().length, before); ok('sending the same version twice makes no second commit')
    const edited = JSON.parse(hub.read('src/content/site.json')); edited.content.opening_hours = 'typed by hand'; hub.write('src/content/site.json', JSON.stringify(edited))
    await change('11 to 9'); assert.equal((await newest()).error, 'edited_by_hand'); assert.ok(hub.read('src/content/site.json').includes('typed by hand')); ok('a file edited by hand is not overwritten')
    good(await boss.post('admin.version.retry', { site: siteA, force: true }), 'force'); assert.ok(hub.read('src/content/site.json').includes('11 to 9')); ok('unless Bipin says so')
    good(await boss.post('admin.restore', { site: siteA, number: 1 }), 'undo'); const back = JSON.parse(hub.read('src/content/site.json')); assert.deepEqual([back.version, back.content.opening_hours], [5, '9 to 8']); ok('undo sends the older content as a new version')
    shown = 5; await checkLive(); assert.deepEqual((await see(a.client)).versions.map((v: any) => v.status), ['live', 'superseded', 'superseded', 'superseded', 'live']); ok('older versions are closed once a newer one is live')
  } else {
    good(await boss.post('admin.approve', { site: siteA, changes: w.map((c: any) => c.id) }), 'approve')
    const v = (await see(a.client)).versions[0]; assert.equal(v.status, 'queued'); good(await boss.post('admin.version.done', { id: v.id }), 'done'); assert.equal((await see(a.client)).versions[0].status, 'live'); ok('a site that is not connected waits for "Mark as done"')
  }

  // ---- prices
  good(await A.post('client.save', { field: fieldsA[2].id, value: [['Bread', '40'], ['', '']] }), 'rows'); good(await A.post('client.send', { site: siteA }), 'send')
  w = await waiting(); assert.deepEqual(w[0].new_value, [['Bread', '40']])
  good(await boss.post('admin.change.price', { id: w[0].id, amount: '1,500' }), 'price')
  refused(await boss.post('admin.approve', { site: siteA, changes: [w[0].id] }), 409, 'not_agreed', 'a priced change waits for the client\'s yes')
  const price = good(await A.get('do=client.home'), 'home').charges[0]; assert.equal(price.amount_paise, 150000)
  refused(await B.post('client.price', { charge: price.id, agree: true }), 404, 'not_found', 'B cannot agree A\'s price')
  good(await A.post('client.price', { charge: price.id, agree: true }), 'agree'); good(await boss.post('admin.approve', { site: siteA, changes: [w[0].id] }), 'approve')
  assert.equal((await see(a.client)).charges[0].status, 'due'); ok('once agreed and approved, it becomes money owed')
  good(await A.post('client.ask', { site: siteA, body: 'An order form' }), 'ask'); const ask = (await see(a.client)).requests[0]
  good(await boss.post('admin.request.quote', { id: ask.id, label: 'Order form', amount: 5000 }), 'quote'); good(await boss.post('admin.request.quote', { id: ask.id, label: 'Order form', amount: 4000, detail: 'Two weeks' }), 'quote again')
  let h = good(await A.get('do=client.home'), 'home'); const quotes = h.charges.filter((c: any) => c.status === 'quoted'); assert.deepEqual([quotes.length, quotes[0].amount_paise, h.requests[0].status], [1, 400000, 'quoted']); ok('a second quote replaces the first')
  refused(await boss.post('admin.charge.set', { id: quotes[0].id, status: 'due' }), 404, 'not_found', 'a price the client has not agreed cannot become money owed')
  good(await A.post('client.price', { charge: quotes[0].id, agree: false }), 'no'); assert.equal((await see(a.client)).requests[0].status, 'declined'); ok('a client can say no to a quote')

  // ---- needed from the client
  good(await boss.post('admin.need.add', { site: siteA, title: 'Your logo' }), 'need'); const n = (await see(a.client)).needs[0]
  refused(await B.post(`client.upload&need=${n.id}`, png), 404, 'not_found', 'B cannot add a file to A\'s list')
  const f = good(await A.post(`client.upload&need=${n.id}&name=${encodeURIComponent('../logo".png')}`, png), 'file'); good(await A.post('client.answer', { need: n.id, answer: 'Here' }), 'answer')
  assert.equal((await see(a.client)).files[0].name, '..logo.png'); assert.equal((await boss.get(`file=${f.id}&admin=1`)).status, 200); refused(await B.get(`file=${f.id}`), 404, 'not_found', 'only A and Bipin can open that file')

  // ---- visits
  const visitor = browser('10.9.9.9'); for (let i = 0; i < 3; i++) await visitor.post('hit', { site: siteA, kind: 'visit' }, { origin: 'https://bakery.example' }); await visitor.post('hit', { site: siteA, kind: 'enquiry' }); await visitor.post('hit', { site: siteA, kind: 'visit' }, { 'user-agent': 'Googlebot' })
  h = good(await A.get('do=client.home'), 'home'); assert.deepEqual(h.stats.map((s: any) => [s.visits, s.enquiries]), [[1, 1]]); ok('one person is one visit a day, and robots are not counted')

  assert.match(String(h.stats[0].day), /^\d{4}-\d\d-\d\d/); ok('visits come with their day')

  // ---- site down, renewals, emails
  let up = true; const mail: any[] = []; let mailWorks = false
  outside.fetch = (async (u: any, o: any) => { if (String(u).includes('resend')) { mail.push({ key: o.headers['idempotency-key'], ...JSON.parse(o.body) }); return new Response('{}', { status: mailWorks ? 200 : 500 }) } return new Response('', { status: !up && String(u).includes('bakery') ? 503 : 200 }) }) as any
  const kinds = async () => (await asAdmin((q) => rows(q, 'select kind from portal.alerts where client_id = $1 and sent_at is null order by kind', [a.client]))).map((r) => r.kind)
  assert.deepEqual(await kinds(), ['agreed', 'answer', 'change', 'new_work', 'refused']); ok('each kind of news is queued once')
  await checkSites(); assert.ok(!(await kinds()).includes('site_down')); up = false; await checkSites(); await checkSites()
  assert.equal((await kinds()).filter((k) => k === 'site_down').length, 1); assert.equal(good(await boss.get('do=admin.home'), 'home').down.filter((d: any) => d.client_id === a.client).length, 1); ok('a site that goes down raises one alert')
  const day = (d: number) => new Date(Date.now() + 19_800_000 + d * 864e5).toISOString().slice(0, 10)
  good(await boss.post('admin.renewal.add', { site: siteA, kind: 'domain', label: 'bakery.example', renews_on: day(20), amount: 999 }), 'renewal')
  const reminded = async () => (await asAdmin((q) => rows(q, 'select reminded_at from portal.renewals where client_id = $1', [a.client])))[0].reminded_at
  await remindRenewals(); assert.equal(await reminded(), 30); await asAdmin((q) => q('update portal.renewals set renews_on = $2 where client_id = $1', [a.client, day(6)])); await remindRenewals(); await remindRenewals(); assert.equal(await reminded(), 7); ok('a renewal reminds at 30 days and again at 7')
  if (live) {
    Object.assign(process.env, { RESEND_API_KEY: 'made-up', ALERT_EMAIL: 'owner@example.com' })
    await sendAlerts(); assert.ok((await kinds()).length > 0); ok('if email fails, the news stays queued')
    mailWorks = true; await sendAlerts(); assert.equal((await kinds()).length, 0)
    const m = mail.filter((x) => x.subject.startsWith('Test Bakery')); assert.equal(m.length, 2); assert.equal(m[0].key, m[1].key); assert.equal(m[1].subject, 'Test Bakery: site is down'); assert.match(m[1].text, /bakery\.example renews on \d+ \w+ \d{4}, ₹999/); ok('then one email covers all of it')
  }

  // ---- saying what to change
  {
    const asked: any[] = []
    let say: (items: any[]) => object = () => ({ changes: [], note: '' }), stop = 'end_turn', status = 200
    const real = globalThis.fetch
    Object.assign(process.env, { ANTHROPIC_API_KEY: 'made-up', ANTHROPIC_BASE_URL: 'http://model.test', PORTAL_AI_DEMO: '1' })
    globalThis.fetch = (async (u: any, o: any) => {
      assert.ok(String(u).startsWith('http://model.test/'), `the model is never really called: ${u}`)
      const sent = JSON.parse(String(o.body)); asked.push(sent)
      const items = JSON.parse(sent.messages[0].content.split('Items:\n')[1].split('\n\n')[0])
      return new Response(JSON.stringify(status === 200 ? { id: 'msg_1', type: 'message', role: 'assistant', model: sent.model, content: [{ type: 'text', text: JSON.stringify(say(items)) }], stop_reason: stop, usage: { input_tokens: 1000, output_tokens: 500 } } : { type: 'error', error: { type: 'overloaded_error', message: 'busy' } }), { status, headers: { 'content-type': 'application/json' } })
    }) as typeof fetch
    const spent = async () => (await asAdmin((q) => rows(q, 'select status, cost_cents::float as c from portal.ai_turns where client_id = $1 order by created_at', [a.client])))
    const site = siteA, home = good(await A.get('do=client.home'), 'home')
    assert.equal(home.ai, true)
    const text = home.fields.find((f: any) => f.kind === 'text')
    say = (items) => ({ changes: [{ key: text.key, text: 'Open 8 to 9', rows: [] }, { key: 'not-theirs', text: 'x', rows: [] }], note: 'Done.' , seen: items.length })
    const out = good(await A.post('client.prompt', { site, prompt: 'we open at 8 now' }), 'prompt')
    assert.deepEqual([out.changed, out.note], [1, 'Done.'])
    const draft = good(await A.get('do=client.home'), 'home').changes.find((c: any) => c.field_id === text.id && c.status === 'draft')
    assert.equal(draft.new_value, 'Open 8 to 9'); ok('a sentence becomes an unsent draft, and an item that is not theirs is ignored')
    assert.equal(asked[0].model, 'claude-opus-5-6'); assert.equal(asked[0].fallbacks, 'default'); assert.deepEqual(await spent(), [{ status: 'done', c: 1.4 }]); ok('and the real cost is recorded')
    const before = asked.length
    refused(await B.post('client.prompt', { site, prompt: 'change their hours' }), 404, 'not_found', 'one client cannot point the helper at another client’s site')
    assert.equal(asked.length, before)
    say = () => ({ changes: [{ key: text.key, text: 'x'.repeat(5000), rows: [] }], note: 'ok' })
    assert.equal(good(await A.post('client.prompt', { site, prompt: 'make it very long' }), 'long').changed, 0); ok('a value that fails the usual check is not saved')
    stop = 'refusal'; refused(await A.post('client.prompt', { site, prompt: 'something' }), 422, 'ai_cannot', 'a refusal changes nothing'); stop = 'end_turn'
    status = 529; refused(await A.post('client.prompt', { site, prompt: 'something' }), 502, 'ai_down', 'a busy model is said plainly'); status = 200
    assert.equal((await spent()).at(-1)!.c, 0); ok('and a call that was turned away is not charged')
    await asAdmin((q) => q('update portal.clients set ai_limit_cents = 10 where id = $1', [a.client]))
    const calls = asked.length
    refused(await A.post('client.prompt', { site, prompt: 'one more' }), 429, 'ai_limit', 'the monthly limit stops it before any money is spent')
    assert.equal(asked.length, calls)
    good(await A.post('client.discard', { change: draft.id }), 'discard')
    delete process.env.PORTAL_AI_DEMO; delete process.env.ANTHROPIC_API_KEY; delete process.env.ANTHROPIC_BASE_URL; globalThis.fetch = real
    refused(await A.post('client.prompt', { site, prompt: 'x' }), 404, 'not_found', 'without a key the helper is off')
  }

  // ---- invoices
  {
    const pay = async (client: string, label: string, status: string) => {
      good(await boss.post('admin.charge.add', { client, label, amount: '1500', status }), 'charge')
      return (await see(client)).charges.find((c: any) => c.label === label).id
    }
    const first = await pay(a.client, 'First job', 'due'), other = await pay(b.client, 'Other job', 'due'), asked = await pay(a.client, 'Only a price', 'quoted')
    refused(await boss.post('admin.invoice.make', { charge: asked }), 409, 'no_invoice', 'a price nobody agreed to cannot be invoiced')
    good(await boss.post('admin.business.save', { name: 'Made Up Studio', pay_to: 'UPI: made@up' }), 'business')
    const one = good(await boss.post('admin.invoice.make', { charge: first }), 'invoice').invoice
    refused(await boss.post('admin.invoice.make', { charge: first }), 409, 'invoiced', 'one payment has one invoice')
    good(await boss.post('admin.invoice.make', { charge: other }), 'invoice B')
    const inv = async (c: string) => (await see(c)).invoices
    const [x] = await inv(a.client), [y] = await inv(b.client)
    assert.match(x.number, /^\d{4}-\d{2}\/\d{3}$/); assert.equal(+y.number.slice(-3), +x.number.slice(-3) + 1); assert.equal(x.data.from.name, 'Made Up Studio'); ok('invoices are numbered in one series, across clients')
    good(await boss.post('admin.business.save', { name: 'Renamed' }), 'rename')
    assert.equal((await inv(a.client))[0].data.from.name, 'Made Up Studio'); ok('an invoice keeps what it said when it was made')
    await assert.rejects(asAdmin((q) => q('update portal.invoices set number = $1', ['x'])), /permission denied/); await assert.rejects(asAdmin((q) => q('delete from portal.invoices')), /permission denied/); ok('and the server cannot edit or remove one')
    refused(await boss.post('admin.charge.set', { id: first, status: 'cancelled' }), 409, 'has_invoice', 'an invoiced payment is not cancelled behind the invoice')
    good(await boss.post('admin.invoice.cancel', { id: one, reason: 'Wrong name' }), 'cancel')
    refused(await boss.post('admin.invoice.cancel', { id: one, reason: 'again' }), 404, 'not_found', 'an invoice is cancelled once')
    good(await boss.post('admin.invoice.make', { charge: first }), 'replace')
    const [now, old] = await inv(a.client)
    assert.equal(old.number, x.number); assert.ok(old.cancelled_on); assert.equal(now.replaces, old.number); assert.equal(+now.number.slice(-3), +y.number.slice(-3) + 1); ok('a replacement gets a new number and the old one stays, marked cancelled')
    const mine = good(await A.get('do=client.home'), 'A').invoices, theirs = good(await B.get('do=client.home'), 'B').invoices
    assert.deepEqual([mine.length, theirs.length], [2, 1]); assert.ok(mine.every((i: any) => i.data.to.name === 'Test Bakery')); ok('each client gets only their own invoices')
    await assert.rejects(asClient('', (q) => q('select portal.issue_invoice($1)', [asked])), /permission denied/); ok('and a client cannot make one')
    refused(await A.post('client.invoice.make', { charge: asked }), 404, 'not_found', 'nor through the server')
  }

  // ---- offers and reviews
  {
    const site = (await see(a.client)).sites[0].id
    good(await boss.post('admin.field.add', { site, label: 'Festival offer', kind: 'offer' }), 'offer item')
    const field = (await see(a.client)).fields.find((f: any) => f.kind === 'offer').id
    refused(await A.post('client.save', { field, value: { text: 'Diwali offer', from: '2027-11-05', to: '2027-11-01' } }), 400, 'bad_date', 'an offer cannot end before it starts')
    good(await A.post('client.save', { field, value: { text: 'Diwali offer', from: '2027-11-01', to: '2027-11-05' } }), 'offer')
    assert.equal(good(await A.post('client.send', { site }), 'send').sent >= 1, true)
    const w = (await see(a.client)).waiting.find((c: any) => c.kind === 'offer'); assert.ok(w); ok('a festival offer waits for approval like any change')

    const shown = async () => good(await browser('10.0.0.9').get('do=reviews'), 'reviews').reviews.filter((r: any) => r.business === 'Test Bakery' || r.business === 'Test Garage')
    good(await A.post('client.review', { body: 'Made-up words from A', may_show: true }), 'review A'); good(await B.post('client.review', { body: 'Made-up words from B', may_show: false }), 'review B')
    assert.equal((await shown()).length, 0); ok('a review is not public until Bipin approves it')
    assert.deepEqual(good(await A.get('do=client.home'), 'A').reviews.map((r: any) => r.body), ['Made-up words from A']); ok('each client sees only their own words')
    for (const r of good(await boss.get('do=admin.home'), 'home').reviews.filter((r: any) => r.status === 'waiting')) good(await boss.post('admin.review.set', { id: r.id, status: 'approved' }), 'approve')
    assert.deepEqual((await shown()).map((r: any) => [r.business, r.person, r.body]), [['Test Bakery', 'Meera', 'Made-up words from A']]); ok('and one a client did not allow never shows')
    await assert.rejects(asAdmin((q) => q('update portal.reviews set body = $1', ['x'])), /permission denied/); ok('nor can a client’s words be edited')
  }

  // ---- WhatsApp and before-and-after
  {
    refused(await boss.post('admin.business.save', { name: 'Made Up Studio', whatsapp: 'call me' }), 400, 'bad_phone', 'the WhatsApp number has to be a number')
    good(await boss.post('admin.business.save', { name: 'Made Up Studio', whatsapp: '00000 00009' }), 'whatsapp')
    const mine = good(await A.get('do=client.home'), 'A')
    assert.equal(mine.whatsapp, '+910000000009'); ok('a client gets Bipin’s WhatsApp number and nothing else of his details')
    assert.equal(mine.business, undefined)
    assert.ok(mine.changes.every((c: any) => 'old_value' in c)); ok('a change carries what was there before')
  }

  // ---- closing the door
  good(await boss.post('admin.login.code', { id: (await see(a.client)).logins[0].id }), 'new code'); refused(await A.get('do=client.home'), 401, 'signed_out', 'a new code signs that person out everywhere')
  assert.ok((await see(a.client)).logins[0].last_in); ok('admin still sees when they last signed in, after they are signed out')
  good(await boss.post('admin.client.save', { id: b.client, name: 'Test Garage', status: 'paused' }), 'pause'); refused(await B.get('do=client.home'), 401, 'signed_out', 'pausing a client closes their dashboard at once')
  await assert.rejects(asClient('', (q) => q('select notes from portal.clients')), /permission denied/); await assert.rejects(asAdmin((q) => q('delete from portal.admins')), /permission denied/); ok('the server itself has no right to do either')
  refused(await browser().get('do=jobs'), 401, 'signed_out', 'the background jobs need their key')
  good(await boss.post('admin.signout'), 'out'); refused(await boss.get('do=admin.home'), 401, 'signed_out', 'signing out works')
  console.log(`\n${passed} checks passed on ${live ? 'Postgres' : 'the in-memory database'}`)
}
