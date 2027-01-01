import { achievements, certifications, internships, leadership, offers, openSource, participation, profile, research, services, skills, story } from '../data/profile'
import { bySlug, projects } from '../data/projects'
import { DEMO, HIRING, STEPS, mergedFixes } from '../data/visitors'

// A plain HTML copy of each page's main content, written into the built files so that crawlers and
// AI assistants that don't run scripts still read the page. The app replaces it as soon as it starts,
// so people with scripts on never see it. Everything here comes from the same data the pages use.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const a = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`
const p = (text: string) => `<p>${esc(text)}</p>`
const ul = (items: string[]) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '')
const realProjects = () => projects.filter((x) => !x.placeholder)

const nav = () =>
  `<nav aria-label="Main">${[
    ['/', 'Home'],
    ['/work', 'Work'],
    ['/projects', 'Projects'],
    ['/story', 'My story'],
    ['/services', 'Services'],
    ['/about', 'About'],
    ['/contact', 'Contact'],
  ]
    .map(([to, label]) => a(to, label))
    .join(' · ')}</nav>`

const footer = () =>
  `<footer>${p(`Bipin A is based in ${profile.city}, Karnataka. ${profile.availability}.`)}${ul(
    [
      a('/contact', 'Contact Bipin A'),
      profile.email ? a(`mailto:${profile.email}`, profile.email) : '',
      profile.linkedin ? a(profile.linkedin, 'LinkedIn: Bipin A') : '',
      a(profile.github, 'GitHub: bipinjr'),
    ].filter(Boolean),
  )}</footer>`

const offerList = () => ul(offers.map((o) => `${a(`/work/${o.id}`, o.title)}: ${esc(o.usedFor)} For ${esc(o.who)}.`))
const steps = () => `<h2>What happens after you message me</h2><ol>${STEPS.map((s) => `<li>${esc(`${s.title}. ${s.text}`)}</li>`).join('')}</ol>`
const projectList = (list = realProjects()) => ul(list.map((x) => `${a(`/projects/${x.slug}`, x.name)}: ${esc(x.problem)}`))

function body(path: string): string | null {
  if (path === '/')
    return [
      `<h1>${esc(profile.name)} (${esc(profile.otherNames)})</h1>`,
      p(profile.bio),
      p(profile.focus),
      p(`${profile.availability}.`),
      '<h2>I need something built: what I make for businesses and startups</h2>',
      offerList(),
      `<h3>Try one now: certificates from a list of names</h3>${p(DEMO)}`,
      steps(),
      "<h2>I'm hiring</h2>",
      p(HIRING.intro),
      p(HIRING.open),
      `<h3>Judges picked it</h3>${p(HIRING.decodr)}${p(HIRING.decodrWin)}`,
      `<h3>It ran a real event</h3>${p(HIRING.hackmarch)}`,
      `<h3>Other teams merged it</h3>${ul(mergedFixes.map((m) => `${a(m.url, m.title)} (${esc(m.project)})`))}`,
      ul([profile.resume ? a(profile.resume, 'Resume') : '', a('/contact?for=hiring', 'Tell me about the role')].filter(Boolean)),
      '<h2>Featured projects</h2>',
      projectList(realProjects().filter((x) => x.featured)),
      '<h2>Wins and awards</h2>',
      ul(achievements.map((x) => esc(`${x.title}, ${x.event} (${x.date})`))),
      '<h2>Open source</h2>',
      p(`${openSource.merged.reduce((n, m) => n + m.prs.length, 0)} merged pull requests to ${openSource.merged.map((m) => m.project).join(' and ')}. Contributor in ${openSource.programs.map((x) => x.name).join('; ')}.`),
      ul([a('/about', 'About Bipin A'), a('/projects', 'All projects'), a('/story', 'Education and internships'), a('/services', 'Freelance services')]),
    ].join('')
  if (path === '/about')
    return [
      `<h1>About ${esc(profile.name)} (${esc(profile.otherNames)})</h1>`,
      p(profile.bio),
      p(`Education: ${profile.education}.`),
      '<h2>Wins and awards</h2>',
      ul(achievements.map((x) => `${esc(`${x.title}, ${x.event} (${x.date}). ${x.detail}`)} ${a(x.url, 'LinkedIn post')}`)),
      '<h2>Leadership</h2>',
      ul(leadership.map((x) => esc(`${x.role}, ${x.org}${x.dates ? ` (${x.dates})` : ''}`))),
      '<h2>Open source</h2>',
      ul(openSource.programs.map((x) => (x.url ? `${a(x.url, x.name)}: ${esc(x.note)}` : esc(`${x.name}: ${x.note}`)))),
      p(`Merged pull requests to other people's projects:`),
      ul(openSource.merged.map((m) => `${a(m.repo, m.project)}: ${esc(m.about)} Merged: ${m.prs.map((pr) => esc(`#${pr.n} ${pr.title}`)).join('; ')}.`)),
      p(`GitHub achievements: ${openSource.achievements.join(', ')}.`),
      '<h2>Skills</h2>',
      ul(Object.entries(skills).map(([k, v]) => esc(`${k}: ${v.join(', ')}`))),
      '<h2>Research</h2>',
      ul(research.map((x) => (x.url ? `${a(x.url, x.title)}. ${esc(x.detail)}` : esc(`${x.title}. ${x.detail}`)))),
      '<h2>Internships</h2>',
      ul(internships.map((x) => esc([x.org, x.role, x.dates].filter(Boolean).join(', ')))),
      '<h2>Certifications</h2>',
      ul(certifications.map((x) => esc([x.title, x.issuer, x.date].filter(Boolean).join(', ')))),
      '<h2>Hackathons taken part in</h2>',
      ul(participation.map(esc)),
    ].join('')
  if (path === '/services' || path === '/work')
    return [
      `<h1>Freelance websites, web apps, AI tools and automations in Bengaluru, Karnataka</h1>`,
      p(`${profile.name} builds for businesses and startups across India and abroad, from ${profile.city}, Karnataka.`),
      ...Object.values(services).map((line) => `<h2>${esc(line.who)}</h2>${ul(line.stops.map((s) => esc(`${s.name}: ${s.detail}`)))}`),
      '<h2>Kinds of work</h2>',
      offerList(),
      steps(),
      ul([a('/contact', 'Start a project')]),
    ].join('')
  const offer = offers.find((o) => path === `/work/${o.id}`)
  if (offer)
    return [
      `<h1>${esc(offer.title)}</h1>`,
      p(offer.usedFor),
      p(`Suits ${offer.who}. Built by ${profile.name}, a freelance developer in ${profile.city}, Karnataka.`),
      offer.preview && !offer.preview.startsWith('/') ? p(`A live example: ${offer.preview}`).replace(esc(offer.preview), a(offer.preview, offer.preview)) : '',
      ul([a(`/contact?for=${offer.id}`, 'Ask about this'), a('/work', 'Other kinds of work')]),
    ].join('')
  if (path === '/projects') return [`<h1>Projects by ${esc(profile.name)}</h1>`, p('Each project starts with the problem, then what was built to fix it.'), projectList()].join('')
  const project = path.startsWith('/projects/') ? bySlug(path.slice('/projects/'.length)) : undefined
  if (project && !project.placeholder)
    return [
      `<h1>${esc(project.name)}</h1>`,
      p(`A ${project.event ? `${project.event.toLowerCase()} ` : ''}project by ${profile.name} (bipinjr).`),
      '<h2>The problem</h2>',
      p(project.problem),
      '<h2>What was built</h2>',
      p(project.built),
      p(`Built with ${project.stack.join(', ')}.`),
      ul([project.links.live ? a(project.links.live, 'Live site') : '', project.links.github ? a(project.links.github, 'Source code on GitHub') : '', a('/projects', 'All projects')].filter(Boolean)),
    ].join('')
  if (path === '/story')
    return [
      `<h1>${esc(profile.name)}'s story</h1>`,
      p(`${profile.education}.`),
      ...story.map((s) => `<h2>${esc(`${s.title}, ${s.org}`)}</h2>${p(s.range)}${ul(s.points.map(esc))}`),
    ].join('')
  if (path === '/contact')
    return [
      `<h1>Contact ${esc(profile.name)}</h1>`,
      p(`${profile.availability}. Send a few lines about your website, app, AI tool or automation.`),
      ul(
        [
          profile.email ? `Email: ${a(`mailto:${profile.email}`, profile.email)}` : '',
          profile.whatsapp ? `WhatsApp: ${a(`https://wa.me/${profile.whatsapp}`, `+${profile.whatsapp}`)}` : '',
          profile.linkedin ? `LinkedIn: ${a(profile.linkedin, 'Bipin A')}` : '',
          `GitHub: ${a(profile.github, 'bipinjr')}`,
        ].filter(Boolean),
      ),
    ].join('')
  return null
}

/** The plain copy of a page, or null for pages that have none. */
export function staticHtml(path: string): string | null {
  const main = body(path)
  return main ? `<div class="prerendered">${nav()}<main>${main}</main>${footer()}</div>` : null
}

/** Every address that gets its own built file. */
export const routes = (): string[] => [
  '/',
  '/about',
  '/story',
  '/projects',
  '/work',
  '/services',
  '/contact',
  '/crew',
  '/privacy',
  ...realProjects().map((x) => `/projects/${x.slug}`),
  ...offers.map((o) => `/work/${o.id}`),
]

/** Search data for a project page: what it is, who made it, and where it runs. */
export function projectJsonLd(path: string, site: string): object | null {
  const project = path.startsWith('/projects/') ? bySlug(path.slice('/projects/'.length)) : undefined
  if (!project || project.placeholder) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.name,
    description: `${project.problem} ${project.built}`,
    url: `${site}${path}`,
    author: { '@id': `${site}/#person` },
    creator: { '@id': `${site}/#person` },
    keywords: project.stack.join(', '),
    ...(project.image || project.shot ? { image: `${site}${project.image ?? project.shot}` } : {}),
    sameAs: [project.links.live, project.links.github].filter(Boolean),
  }
}

/** Breadcrumbs for inner pages, so search results can show where a page sits. */
export function breadcrumbJsonLd(path: string, site: string, title: string): object | null {
  if (path === '/') return null
  const parts = path.split('/').filter(Boolean)
  const names: Record<string, string> = { projects: 'Projects', work: 'Work', about: 'About', story: 'My story', services: 'Services', contact: 'Contact', crew: 'The crew', privacy: 'Privacy' }
  const items = [{ name: 'Bipin A', url: `${site}/` }]
  parts.forEach((part, i) => {
    const url = `${site}/${parts.slice(0, i + 1).join('/')}`
    items.push({ name: i === parts.length - 1 && parts.length > 1 ? title.split(' | ')[0] : (names[part] ?? part), url })
  })
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  }
}
