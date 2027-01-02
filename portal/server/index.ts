import { isId } from '../shared/fields.js'
import * as admin from './admin.js'
import * as client from './client.js'
import { waitUntil } from '@vercel/functions'
import { aiReady, asClient, caughtUpTo, lastSave, mode, wake } from './db.js'
import { Fail, need } from './fail.js'
import { runJobs, sendAlerts } from './jobs.js'
import { checkLive } from './publish.js'
import { keyed, same, sha256 } from './secrets.js'
import { adminSignIn, adminSignOut, clientSignIn, clientSignOut, isAdmin, needsAdmin, setupFinish, setupStart } from './signin.js'

// The one address behind /client and /client/admin: /api/portal?do=<area>.<action>

const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' }
const json = (body: unknown, status = 200, more: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json', ...more } })

const cookies = (r: Request) => Object.fromEntries((r.headers.get('cookie') ?? '').split(/;\s*/).filter(Boolean).map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]))
// The __Host- prefix makes browsers refuse a cookie planted by any other address. It needs https, which a local server does not have.
const nameOf = (who: 'client' | 'admin', https: boolean) => `${https ? '__Host-' : ''}${who}-area`
const cookie = (who: 'client' | 'admin', https: boolean, value: string, age: number) =>
  ({ 'set-cookie': `${nameOf(who, https)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${https ? '; Secure' : ''}` })

async function bytesOf(r: Request) {
  const b = new Uint8Array(await r.arrayBuffer())
  if (!b.length) throw new Fail(400, 'empty')
  return b
}
async function bodyOf(r: Request): Promise<any> {
  const t = await r.text()
  if (t.length > 200_000) throw new Fail(413, 'too_long')
  try {
    const b = t ? JSON.parse(t) : {}
    if (b && typeof b === 'object' && !Array.isArray(b)) return b
  } catch { /* falls through */ }
  throw new Fail(400, 'bad_request')
}

async function route(r: Request, url: URL, ip: string): Promise<Response> {
  const p = url.searchParams, what = p.get('do') ?? '', now = mode()
  const https = url.protocol === 'https:'
  const jar = cookies(r)
  const mine = jar[nameOf('client', https)], boss = jar[nameOf('admin', https)]

  // For the portfolio's own page: only words a client allowed and Bipin approved.
  if (what === 'reviews' && r.method === 'GET')
    return json(now === 'off' ? { reviews: [] } : { reviews: await asClient('', (q) => q('select * from portal.public_reviews()')), example: now === 'demo' })
  if (now === 'off') return what === 'status' ? json({ mode: now }) : json({ error: 'not_open' }, 503)

  if (r.method === 'GET') {
    if (what === 'status') {
      if (now !== 'demo') return json({ mode: now, setup: await needsAdmin() })
      waitUntil(wake()) // the made-up database gets ready while the sign-in page is being read
      return json({ mode: now, demo: (await import('./demo.js')).demoSignIns() })
    }
    if (what === 'jobs') {
      const key = process.env.CRON_SECRET
      if (!key || !same(r.headers.get('authorization') ?? '', `Bearer ${key}`)) return json({ error: 'signed_out' }, 401)
      const out = await runJobs()
      return json(out, out.failed.length ? 500 : 200)
    }
    if (now === 'demo' && (p.has('demo') || p.has('demo-site') || p.has('demo-photo'))) {
      const d = await import('./demo.js')
      if (p.get('demo') === 'cloth') return new Response(d.cloth(), { headers: { ...headers, 'content-type': 'image/svg+xml' } })
      if (isId(p.get('demo-photo'))) {
        const f = need(await admin.file('photos', p.get('demo-photo')!))
        return new Response(f.data, { headers: { ...headers, 'content-type': f.mime } })
      }
      const page = isId(p.get('demo-site')) && (await d.demoSite(p.get('demo-site')!, url.origin))
      return new Response(page || 'Not found', { status: page ? 200 : 404, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } })
    }
    if (p.has('photo') || p.has('file')) {
      const kind = p.has('photo') ? 'photos' : 'need_files', which = (p.get('photo') ?? p.get('file'))!
      const f = p.has('admin') ? (await isAdmin(boss)) && (await admin.file(kind, which)) : mine && (await client.file(sha256(mine), kind, which))
      need(f || null)
      return new Response(f.data, { headers: {
        ...headers, 'content-type': f.mime, 'cache-control': 'private, max-age=86400, immutable', 'content-security-policy': "default-src 'none'; sandbox",
        ...(f.mime === 'application/pdf' ? { 'content-disposition': 'attachment' } : {}),
      } })
    }
    if (what === 'client.home') {
      if (!mine) throw new Fail(401, 'signed_out')
      let h = await client.home(sha256(mine))
      if (h.versions.some((v) => v.status === 'sent')) { await checkLive(h.client.id); h = await client.home(sha256(mine)) }
      return json({ ...h, ai: aiReady() })
    }
    if (what.startsWith('admin.')) {
      if (!(await isAdmin(boss))) throw new Fail(401, 'signed_out')
      if (what === 'admin.home') { await checkLive(); return json(await admin.home()) }
      if (what === 'admin.client') { await checkLive(isId(p.get('id')) ? p.get('id') : null); return json(await admin.client(p.get('id'))) }
    }
    throw new Fail(404, 'not_found')
  }
  if (r.method !== 'POST') throw new Fail(405, 'not_found')

  if (what === 'hit') {
    const b = await bodyOf(r)
    if (isId(b.site) && ['visit', 'enquiry'].includes(b.kind) && !/bot|crawl|spider|preview/i.test(r.headers.get('user-agent') ?? '')) {
      // Changes every day and cannot be turned back into an address
      const day = new Date(Date.now() + 19_800_000).toISOString().slice(0, 10)
      await asClient('', (q) => q('select portal.count_hit($1, $2, $3)', [b.site, b.kind, keyed(`visit ${day}`, `${ip} ${r.headers.get('user-agent')}`)]))
    }
    return new Response(null, { status: 204, headers })
  }

  // Only our own pages may send anything else.
  if (r.headers.get('origin') !== url.origin) throw new Fail(403, 'bad_request')

  if (what === 'client.signin') {
    const b = await bodyOf(r)
    return json({}, 200, cookie('client', https, await clientSignIn(b.phone, b.code, ip), 30 * 86400))
  }
  if (what === 'admin.signin') {
    const b = await bodyOf(r)
    return json({}, 200, cookie('admin', https, await adminSignIn(b.password, b.code, ip), 12 * 3600))
  }
  if (what === 'admin.setup.start') return json(await setupStart((await bodyOf(r)).ticket, ip))
  if (what === 'admin.setup.finish') return json({}, 200, cookie('admin', https, await setupFinish(await bodyOf(r), ip), 12 * 3600))
  if (what === 'client.signout') { if (mine) await clientSignOut(mine); return json({}, 200, cookie('client', https, '', 0)) }
  if (what === 'admin.signout') { if (boss) await adminSignOut(boss); return json({}, 200, cookie('admin', https, '', 0)) }

  const [area, name] = [what.slice(0, what.indexOf('.')), what.slice(what.indexOf('.') + 1)]
  if (area === 'client') {
    if (!mine) throw new Fail(401, 'signed_out')
    if (name === 'upload') return json(await client.upload(sha256(mine), { site: p.get('site'), need: p.get('need'), name: p.get('name') }, await bytesOf(r)))
    if (name === 'prompt') return json(await (await import('./ask.js')).ask(sha256(mine), await bodyOf(r)))
    if (!client.clientActions.includes(name)) throw new Fail(404, 'not_found')
    const out = await client.act(sha256(mine), name, await bodyOf(r))
    if (client.tellsBipin.has(name)) await sendAlerts().catch((e) => console.error('alerts', e)) // it stays queued for the next run
    return json(out)
  }
  if (area === 'admin') {
    if (!(await isAdmin(boss))) throw new Fail(401, 'signed_out')
    if (name === 'upload') return json(await admin.upload(p.get('site'), await bytesOf(r)))
    if (!admin.adminActions.includes(name)) throw new Fail(404, 'not_found')
    return json(await admin.act(name, await bodyOf(r)))
  }
  throw new Fail(404, 'not_found')
}

// Refusals written in the database, in the words the pages know.
const fromDatabase: [RegExp, number, string][] = [
  [/no longer waiting/, 409, 'not_waiting'],
  [/not agreed the price/, 409, 'not_agreed'],
  [/unknown photo/, 400, 'bad_photo'],
  [/agreed price cannot/, 409, 'price_fixed'],
  [/nothing to invoice/, 409, 'no_invoice'],
  [/already invoiced/, 409, 'invoiced'],
  [/cancel the invoice first/, 409, 'has_invoice'],
  [/unknown version/, 404, 'not_found'],
  [/monthly limit reached/, 429, 'ai_limit'],
]

export async function handle(r: Request, ip: string): Promise<Response> {
  caughtUpTo(cookies(r)['__Host-demo-save'])
  const out = await answer(r, ip), save = lastSave()
  if (save) out.headers.append('set-cookie', `__Host-demo-save=${save}; Path=/; HttpOnly; Secure; SameSite=Lax`)
  return out
}

async function answer(r: Request, ip: string): Promise<Response> {
  try {
    return await route(r, new URL(r.url), ip)
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.code }, e.status)
    const m = e instanceof Error ? e.message : ''
    const known = fromDatabase.find(([t]) => t.test(m))
    if (known) return json({ error: known[2] }, known[1])
    console.error('portal', e)
    return json({ error: 'broken' }, 500)
  }
}
