import { asAdmin, mode, rows, type Query } from './db.js'
import { outside } from './fail.js'
import { extOf } from './photos.js'

// Sends approved content to the client's own repository as one commit, then watches for it on the real site.
// The client's site never reads from here, so it keeps working whatever happens to this one.

type Site = { id: string; repo: string; branch: string; content_path: string; photos_path: string; live_url: string | null; delivery: string }
type Version = { id: string; number: number; content: Record<string, unknown> }

const base = () => process.env.GITHUB_API_URL || 'https://api.github.com'
async function github(path: string, body?: unknown, method = body ? 'POST' : 'GET') {
  const r = await outside.fetch(`${base()}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.PUBLISH_GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'client-area',
      'x-github-api-version': '2022-11-28',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`github ${r.status}`)
  return r.json()
}

/** The public address of a photo folder: public/client-photos becomes /client-photos. */
const publicPath = (s: Site) => `/${s.photos_path.replace(/^public\//, '')}`
const walk = (v: any, seen: (id: string) => unknown): any =>
  Array.isArray(v) ? v.map((x) => walk(x, seen)) : v && typeof v === 'object' ? (v.photo ? { src: seen(v.photo), alt: v.alt ?? '' } : v) : v
// jsonb and a file can hold the same thing with keys in a different order
const steady = (v: any): any =>
  Array.isArray(v) ? v.map(steady) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, steady(v[k])])) : v
const alike = (a: unknown, b: unknown) => JSON.stringify(steady(a)) === JSON.stringify(steady(b))

async function forSite(q: Query, s: Site, content: Record<string, unknown>) {
  const ids: string[] = []
  walk(Object.values(content), (id) => ids.push(id))
  const found = ids.length ? await rows(q, 'select id, mime from portal.photos where site_id = $1 and id = any($2::uuid[])', [s.id, ids]) : []
  const name = new Map<string, string>(found.map((p) => [p.id, `${p.id}.${extOf(p.mime)}`]))
  const out = Object.fromEntries(Object.entries(content).map(([k, v]) => [k, walk(v, (id) => `${publicPath(s)}/${name.get(id)}`)]))
  return { out, files: [...name] }
}

async function commit(s: Site, v: Version, force: boolean) {
  const repo = `/repos/${s.repo}`
  const ref = await github(`${repo}/git/ref/heads/${encodeURIComponent(s.branch)}`)
  if (!ref) throw new Error('no_repo')
  const parent = ref.object.sha as string
  const tree = (await github(`${repo}/git/commits/${parent}`)).tree.sha as string
  const now = await github(`${repo}/contents/${s.content_path}?ref=${parent}`)
  const { out, files } = await asAdmin((q) => forSite(q, s, v.content))
  if (now) {
    let old: any = null
    try { old = JSON.parse(Buffer.from(now.content, 'base64').toString('utf8')) } catch { /* not ours, or edited into something unreadable */ }
    if (typeof old?.version === 'number') {
      if (old.version === v.number && alike(old.content, out)) return parent // already there: an earlier try got through but its answer was lost
      if (old.version > v.number) return null
      const sent = await asAdmin(async (q) => {
        const [o] = await rows(q, 'select content from portal.site_versions where site_id = $1 and number = $2', [s.id, old.version])
        return o && (await forSite(q, s, o.content)).out
      })
      if (!force && !alike(old.content, sent)) throw new Error('edited_by_hand')
    } else if (!force && old === null) throw new Error('edited_by_hand')
  }
  const text = (path: string, body: unknown) => ({ path, mode: '100644', type: 'blob', content: `${JSON.stringify(body, null, 2)}\n` })
  const list: unknown[] = [text(s.content_path, { version: v.number, content: out }), text(`${s.photos_path}/version.json`, { version: v.number })]
  const there = new Set<string>(((await github(`${repo}/contents/${s.photos_path}?ref=${parent}`)) ?? []).map((f: any) => f.name))
  for (const [id, file] of files) {
    if (there.has(file)) continue
    const [p] = await asAdmin((q) => q('select data from portal.photos where id = $1', [id]))
    const blob = await github(`${repo}/git/blobs`, { content: Buffer.from(p.data).toString('base64'), encoding: 'base64' })
    list.push({ path: `${s.photos_path}/${file}`, mode: '100644', type: 'blob', sha: blob.sha })
  }
  const made = await github(`${repo}/git/trees`, { base_tree: tree, tree: list })
  const who = { name: process.env.PUBLISH_NAME, email: process.env.PUBLISH_EMAIL }
  const done = await github(`${repo}/git/commits`, { message: `Update site content (version ${v.number})`, tree: made.sha, parents: [parent], author: who, committer: who })
  // Never forced: if anyone pushed in the meantime GitHub refuses, and the next try starts from their work.
  await github(`${repo}/git/refs/heads/${encodeURIComponent(s.branch)}`, { sha: done.sha, force: false }, 'PATCH')
  return done.sha as string
}

const plain = (e: unknown) => {
  const m = e instanceof Error ? e.message : ''
  if (m === 'edited_by_hand' || m === 'no_repo' || m === 'not_set_up') return m
  if (/github (401|403)/.test(m)) return 'github_key'
  if (/github (409|422)/.test(m)) return 'try_again'
  return 'github_down'
}

/** Sends the newest waiting version of a site. Safe to call at any time and more than once. */
export async function publish(siteId: string, force = false) {
  const job = await asAdmin(async (q) => {
    const [s] = await rows(q, 'select * from portal.sites where id = $1', [siteId])
    if (!s || s.delivery === 'manual') return null
    const [v] = await q(`update portal.site_versions set status = 'sending', tries = tries + 1, error = null, touched_at = now()
         where site_id = $1 and (status = 'queued' or (status = 'sending' and touched_at < now() - interval '5 minutes'))
           and number = (select max(number) from portal.site_versions where site_id = $1)
        returning id, number, content`, [siteId])
    return v ? { s: s as Site, v: v as Version } : null
  })
  if (!job) return
  const { s, v } = job
  try {
    let sha: string | null
    if (mode() === 'demo') sha = 'demo'
    else if (!process.env.PUBLISH_GITHUB_TOKEN || !process.env.PUBLISH_NAME || !process.env.PUBLISH_EMAIL) throw new Error('not_set_up')
    else sha = await commit(s, v, force)
    await asAdmin((q) => q("update portal.site_versions set status = $2, commit_sha = $3, touched_at = now() where id = $1 and status = 'sending'", [v.id, sha ? 'sent' : 'superseded', sha]))
  } catch (e) {
    console.error('publish', s.id, v.number, e instanceof Error ? e.message : e)
    await asAdmin((q) => q("update portal.site_versions set status = 'failed', error = $2, touched_at = now() where id = $1 and status = 'sending'", [v.id, plain(e)]))
  }
}

export const markLive = (q: Query, siteId: string, number: number) =>
  q(`update portal.site_versions set status = case when number = $2 then 'live' else 'superseded' end,
        live_at = case when number = $2 then now() else live_at end, touched_at = now()
      where site_id = $1 and number <= $2 and status in ('queued', 'sending', 'sent', 'failed')`, [siteId, number])

/** Asks the real sites which version they are showing. `only` limits it to one client. */
export async function checkLive(only: string | null = null) {
  const sent = await asAdmin((q) =>
    rows(q, `select distinct on (v.site_id) v.site_id, v.number, s.live_url, s.photos_path, v.touched_at < now() - interval '4 seconds' as rested
               from portal.site_versions v join portal.sites s on s.id = v.site_id
              where v.status = 'sent' and ($1::uuid is null or v.client_id = $1) order by v.site_id, v.number desc`, [only]))
  await Promise.all(sent.map(async (v) => {
    let shown = 0
    if (mode() === 'demo') shown = v.rested ? v.number : 0
    else if (v.live_url) {
      try {
        const r = await outside.fetch(new URL(`${publicPath(v)}/version.json?${Date.now()}`, v.live_url), { signal: AbortSignal.timeout(5000), cache: 'no-store' })
        if (r.ok) shown = Number((await r.json()).version) || 0
      } catch { /* not up yet, so it stays "going up now" */ }
    }
    if (shown >= v.number) await asAdmin((q) => markLive(q, v.site_id, v.number))
  }))
}
