// After the app is built, write a plain HTML file for each page: its own title, description, address
// and a readable copy of its content, for crawlers and AI assistants that don't run scripts.
// The app replaces the copy as soon as it starts. Any error stops the build, so a broken copy never ships.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createServer } from 'vite'

const dist = join(process.cwd(), 'dist')
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
try {
  const { SITE, DEFAULT_DESCRIPTION, seoFor } = await server.ssrLoadModule('/src/seo/meta.ts')
  const { staticHtml, routes, projectJsonLd, breadcrumbJsonLd } = await server.ssrLoadModule('/src/seo/static.ts')
  const { placeFor } = await server.ssrLoadModule('/src/components/crew-looks.tsx')
  const { profile, offers } = await server.ssrLoadModule('/src/data/profile.ts')
  const { projects } = await server.ssrLoadModule('/src/data/projects.ts')

  const shell = readFileSync(join(dist, 'index.html'), 'utf8')
  // addresses the app doesn't know get the untouched app, which shows its own not-found page
  // every real page has its own file, so only unknown addresses reach this one: keep them out of search,
  // also for crawlers that don't run the app's not-found page
  writeFileSync(join(dist, 'app.html'), shell.replace('</title>', '</title>\n    <meta name="robots" content="noindex" />'))

  const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const swap = (html, re, value, label) => {
    if (!re.test(html)) throw new Error(`prerender: ${label} not found in index.html`)
    return html.replace(re, value)
  }

  for (const path of routes()) {
    const seo = seoFor(path)
    const place = placeFor(path)
    const title = seo?.title ?? `${place.page} · ${place.name} | Bipin A`
    const description = seo?.description ?? DEFAULT_DESCRIPTION
    const url = `${SITE}${path === '/' ? '/' : path}`
    let html = shell
    html = swap(html, /<title>[^<]*<\/title>/, `<title>${attr(title)}</title>`, 'title')
    html = swap(html, /(<meta name="description" content=")[^"]*(")/, `$1${attr(description)}$2`, 'description')
    html = swap(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${attr(title)}$2`, 'og:title')
    html = swap(html, /(<meta property="og:description" content=")[^"]*(")/, `$1${attr(description)}$2`, 'og:description')
    html = swap(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`, 'canonical')
    html = swap(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`, 'og:url')
    const extra = [projectJsonLd(path, SITE), breadcrumbJsonLd(path, SITE, title)]
      .filter(Boolean)
      .map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`)
      .join('\n    ')
    if (extra) html = html.replace('</head>', `    ${extra}\n  </head>`)
    const copy = staticHtml(path)
    if (copy) html = swap(html, /<div id="root"><\/div>/, `<div id="root">${copy}</div>`, 'root')
    const file = path === '/' ? join(dist, 'index.html') : join(dist, path.slice(1), 'index.html')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, html)
  }

  // a plain-text summary for AI assistants (llmstxt.org), built from the same data as the site
  const real = projects.filter((x) => !x.placeholder)
  const llms = [
    `# ${profile.name} (${profile.otherNames})`,
    '',
    `> ${profile.bio}`,
    '',
    `${profile.availability}. Based in ${profile.city}, Karnataka, India.`,
    '',
    '## Pages',
    `- [About](${SITE}/about): education, hackathon wins, leadership, open source, skills, research and certificates`,
    `- [Projects](${SITE}/projects): ${real.length} projects, each with the problem it solves and what was built`,
    `- [My story](${SITE}/story): BCA and internships`,
    `- [Services](${SITE}/services): freelance websites, web apps, AI tools and automations`,
    `- [Contact](${SITE}/contact)`,
    '',
    '## Freelance work',
    ...offers.map((o) => `- [${o.title}](${SITE}/work/${o.id}): ${o.usedFor}`),
    '',
    '## Projects',
    ...real.map((x) => `- [${x.name}](${SITE}/projects/${x.slug}): ${x.problem}`),
    '',
    '## Profiles',
    `- GitHub: ${profile.github}`,
    ...(profile.linkedin ? [`- LinkedIn: ${profile.linkedin}`] : []),
    '',
  ].join('\n')
  writeFileSync(join(dist, 'llms.txt'), llms)

  // the sitemap is kept by hand: warn when it and the pages drift apart
  const listed = new Set([...readFileSync(join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !u.endsWith('.jpg')))
  const built = new Set(routes().map((r) => `${SITE}${r === '/' ? '/' : r}`))
  for (const u of built) if (!listed.has(u)) console.warn(`prerender: ${u} is not in sitemap.xml`)
  for (const u of listed) if (!built.has(u)) console.warn(`prerender: sitemap.xml lists ${u}, which has no page`)
  console.log(`prerender: wrote ${routes().length} pages and llms.txt`)
} finally {
  await server.close()
}
