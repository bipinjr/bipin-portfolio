import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { L } from './bits'
import { Cursor, calm, useReveal } from './motion'
import Bot from './Bot'
import Fall from './Fall'
import { placeFor } from './crew-looks'
import { offers, profile } from '../data/profile'
import { bySlug } from '../data/projects'
import BMark from './BMark'

// Page frame: top bar with links and the local time, the pull cord that switches day and dusk,
// and the dark closing section with the footer.

const SITE = 'https://bipinjr.vercel.app'
const DEFAULT_DESCRIPTION =
  "Bipin A (Bipin Anthony, bipinjr) is a BCA student (2024–2027) at KLE S. Nijalingappa College, Bengaluru, and a freelance full-stack and AI developer."

/** Search titles and descriptions for the pages people find through Google. Other pages keep their island names. */
function seoFor(path: string): { title: string; description: string } | null {
  if (path === '/') return { title: 'Bipin A (Bipin Anthony, bipinjr) | BCA student and full-stack developer, Bengaluru', description: DEFAULT_DESCRIPTION }
  if (path === '/services' || path === '/work')
    return {
      title: 'Freelance web developer in Bengaluru, Karnataka | Bipin A',
      description:
        'Hire Bipin A, a freelance web and AI developer in Bengaluru, Karnataka: business websites with bookings, event sign-up sites, automations, AI tools and MVP builds for businesses and startups across India and abroad.',
    }
  const offer = offers.find((o) => path === `/work/${o.id}`)
  if (offer)
    return {
      title: `${offer.title} | Freelance developer in Bengaluru, Karnataka | Bipin A`,
      description: `${offer.usedFor} Built by Bipin A, a freelance developer in Bengaluru, Karnataka, for ${offer.who}.`,
    }
  // each project page gets its own title and description, so Google doesn't see 14 pages with the home page's text
  const project = path.startsWith('/projects/') ? bySlug(path.slice('/projects/'.length).replace(/\/$/, '')) : undefined
  if (project) {
    const firstLine = project.built.split('. ')[0].replace(/\.$/, '')
    const description = `${project.problem} ${firstLine}.`
    return {
      title: `${project.name} | Project by Bipin A (bipinjr)`,
      description: description.length > 160 ? `${description.slice(0, 157).replace(/\s+\S*$/, '')}…` : description,
    }
  }
  if (path === '/about') return { title: 'About Bipin A (Bipin Anthony) | BCA student and full-stack developer, Bengaluru', description: DEFAULT_DESCRIPTION }
  if (path === '/contact')
    return {
      title: 'Hire a freelance developer in Bengaluru, Karnataka | Contact Bipin A',
      description: 'Send Bipin A a few lines about your website, app, AI tool or automation. Based in Bengaluru, Karnataka, working with clients across India and abroad.',
    }
  return null
}

function setMeta(selector: string, attr: string, value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value)
}

const links = [
  { to: '/', label: 'Home' },
  { to: '/work', label: 'Work' },
  { to: '/projects', label: 'Projects' },
  { to: '/story', label: 'My story' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

/** Pages opened by address all share the key "default", which made one open at another's scroll position. Name those by address. */
const scrollKey = (l: { key: string; pathname: string; hash: string }) => (l.key === 'default' ? l.pathname + l.hash : l.key)

/** Bengaluru time, refreshed twice a minute. */
function useLocalTime() {
  const read = () => {
    const now = new Date()
    const zone = { timeZone: 'Asia/Kolkata' } as const
    return {
      time: now.toLocaleTimeString('en-IN', { ...zone, hour: 'numeric', minute: '2-digit' }).replace(' ', ''),
      date: now.toLocaleDateString('en-GB', { ...zone, day: 'numeric', month: 'long', year: 'numeric' }),
    }
  }
  const [t, setT] = useState(read)
  useEffect(() => {
    const id = setInterval(() => setT(read()), 30000)
    return () => clearInterval(id)
  }, [])
  return t
}

/** A cord hanging from the top edge. Pull it to switch between the day and dusk look. */
function Cord() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  const [pulled, setPulled] = useState(false)
  const pull = () => {
    const next = dark ? 'light' : 'dark'
    setPulled(true)
    setTimeout(() => setPulled(false), 260)
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* private mode: the choice just won't be remembered */
    }
    setDark(!dark)
  }
  return (
    <button onClick={pull} aria-pressed={dark} aria-label={dark ? 'Pull the cord for the day look' : 'Pull the cord for the dusk look'} data-cursor={dark ? 'Day look' : 'Dusk look'} className="cord fixed top-0 right-[5vw] z-40 hidden w-11 flex-col items-center sm:flex" data-pulled={pulled}>
      <span className="h-36 w-[3px] rounded-b bg-[#7a5a3c]" />
      <span className="-mt-0.5 h-7 w-4 rounded-[50%_50%_50%_50%/38%_38%_62%_62%] bg-[#8a4f2a] shadow-[inset_-3px_-3px_0_rgb(0_0_0/.25),0_6px_10px_rgb(0_0_0/.25)]" />
    </button>
  )
}

export default function Shell() {
  const { time, date } = useLocalTime()
  useReveal()
  // each page gets its own tab title, named after its place on the island
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    const id = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400)
    return () => clearTimeout(id)
  }, [pathname, hash])
  useEffect(() => {
    const p = placeFor(pathname)
    const seo = seoFor(pathname)
    document.title = seo?.title ?? (p.id === 'plaza' ? 'Lost in the clouds | Bipin A' : `${p.page} · ${p.name} | Bipin A`)
    setMeta('meta[name="description"]', 'content', seo?.description ?? DEFAULT_DESCRIPTION)
    // each page names itself as the address search engines should list, so /services is not folded into the home page
    const url = `${SITE}${pathname === '/' ? '/' : pathname.replace(/\/$/, '')}`
    setMeta('link[rel="canonical"]', 'href', url)
    setMeta('meta[property="og:url"]', 'content', url)
  }, [pathname])
  // on phones the menu scrolls sideways: keep the current page's link in view
  const menu = useRef<HTMLElement>(null)
  useEffect(() => {
    const here = menu.current?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!menu.current || !here) return
    const m = menu.current.getBoundingClientRect()
    const l = here.getBoundingClientRect()
    menu.current.scrollBy({ left: l.left + l.width / 2 - (m.left + m.width / 2), behavior: calm() ? 'auto' : 'smooth' })
  }, [pathname])
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-rule bg-paper/95">
        <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-4 px-5 sm:px-10">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <NavLink to="/" viewTransition aria-label="Bipin A, home" className="flex min-h-14 shrink-0 items-center text-ink">
              <BMark className="h-7 w-auto" />
            </NavLink>
            <nav ref={menu} aria-label="Main" className="nav-scroll -mx-2 flex overflow-x-auto">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.to === '/'} viewTransition className="nav-link flex min-h-14 items-center px-2.5 text-[0.9375rem] whitespace-nowrap text-ink/75 hover:text-ink">
                  {l.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <p className="hidden shrink-0 items-center gap-2 rounded-full border border-rule px-4 py-1.5 text-sm lg:flex sm:mr-[9vw]">
            <span className="text-muted">In Bengaluru it is</span>
            <span className="font-semibold">{time}</span>
            <span className="sr-only">on {date}</span>
          </p>
        </div>
      </header>
      <Cord />
      <Cursor />
      <Bot />
      <Fall />

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-[#1a1818] text-[#e8e4e0]">
        <div className="mx-auto max-w-[88rem] px-5 pt-20 pb-10 sm:px-10">
          <h2 className="display text-[clamp(2.6rem,7.5vw,6.5rem)]">
            Tell me what{' '}
            <span className="block text-[#9a8f8f]">you're building.</span>
          </h2>
          <p className="mt-6 max-w-md text-[#cfc7c3]">I'm based in Bengaluru, Karnataka and work with founders and businesses across India and abroad. Send a few lines about the idea and I'll reply within a day with how I'd build it.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <L to="/contact" className="pill pill-light">
              Start a project
            </L>
            <L to="/work" className="pill border border-white/20 text-[#e8e4e0] hover:bg-white/10">
              See my work
            </L>
          </div>

          <div className="mt-20 grid gap-10 border-t border-white/10 pt-8 text-[0.9375rem] sm:grid-cols-[2fr_1fr_1fr]">
            <div>
              <p className="font-semibold text-[#9a8f8f]">Work</p>
              <ul className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {offers.map((o) => (
                  <li key={o.id}>
                    <L to={`/work/${o.id}`} className="hover:underline">
                      {o.label}
                    </L>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#9a8f8f]">Pages</p>
              <ul className="mt-3 grid gap-2">
                {links.slice(0, 1).concat(links.slice(2), [{ to: '/crew', label: 'The crew' }, { to: '/privacy', label: 'Privacy' }]).map((l) => (
                  <li key={l.to}>
                    <L to={l.to} className="hover:underline">
                      {l.label}
                    </L>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#9a8f8f]">Availability</p>
              <ul className="mt-3 grid gap-2">
                <li>Freelance and part-time</li>
                <li>Remote, any time zone</li>
                <li>{profile.city} time {time}</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-end justify-between gap-4 text-sm text-[#a89c9c]">
            <p>© {new Date().getFullYear()} {profile.name}. Designed and built by Bipin.</p>
            <p className="-rotate-3 font-sign text-5xl leading-none text-[#e8e4e0]" aria-hidden="true">
              Bipin
            </p>
          </div>
        </div>
      </footer>
      <ScrollRestoration getKey={scrollKey} />
    </div>
  )
}
