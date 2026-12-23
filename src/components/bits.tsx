import BMark from './BMark'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import type { Line, Project } from '../data/projects'
import type { Offer } from '../data/profile'

/** Router link that always animates the page change. */
export const L = (props: LinkProps) => <Link viewTransition {...props} />

/** A clearly marked placeholder for details not filled in yet. */
export const Ph = ({ children }: { children: string }) => (
  <span className="ph" title="Placeholder. Fill this in under src/data/">
    {children}
  </span>
)

export const lineColor = (line: Line) => (line === 'startup' ? 'var(--purple)' : 'var(--green)')
export const lineName = (line: Line) => (line === 'startup' ? 'Startup line' : 'Local line')

/** The b. monogram, the same one as the header and the favicon. */
export const Mark = ({ size = 34 }: { size?: number }) => <BMark className="w-auto" style={{ height: size }} />

export const LineBadge = ({ line }: { line: Line }) => (
  <span className="inline-flex items-center gap-2 font-mono text-[0.8125rem]">
    <span className="h-3 w-3 rounded-full" style={{ background: lineColor(line) }} />
    {lineName(line)}
  </span>
)

export const Tags = ({ items }: { items: string[] }) =>
  items.length ? (
    <ul className="flex flex-wrap gap-2">
      {items.map((s) => (
        <li key={s} className="tag">
          {s}
        </li>
      ))}
    </ul>
  ) : null

/** Only links that exist are shown. With none, nothing is shown instead of dead buttons. */
export const ProjectLinks = ({ p }: { p: Project }) => {
  const { live, github, caseStudy } = p.links
  if (!live && !github && !caseStudy) return null
  const ext = { target: '_blank', rel: 'noreferrer' }
  return (
    <div className="flex flex-wrap gap-3">
      {live && (
        <a className="btn btn-solid" href={live} {...ext}>
          Open live demo
        </a>
      )}
      {github && (
        <a className="btn btn-line" href={github} {...ext}>
          View code on GitHub
        </a>
      )}
      {caseStudy && (
        <a className="btn btn-line" href={caseStudy} {...ext}>
          Read case study
        </a>
      )}
    </div>
  )
}

/** Shows a site, shrunk to fit, so the card feels alive. With `interactive` visitors can scroll and click inside it. */
export function LivePreview({ src, title, interactive = false, still }: { src: string; title: string; interactive?: boolean; still?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.3)
  const [ready, setReady] = useState(!still)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / 1280))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className="relative aspect-video w-full overflow-hidden rounded-lg border border-rule bg-card">
      {still ? (
        <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
      ) : (
        <p className="absolute inset-0 grid place-items-center font-mono text-sm text-muted">Loading the live site.</p>
      )}
      <iframe
        key={src}
        src={src}
        title={title}
        loading="lazy"
        sandbox="allow-scripts allow-same-origin"
        tabIndex={interactive ? 0 : -1}
        aria-hidden={interactive ? undefined : true}
        onLoad={() => setTimeout(() => setReady(true), still ? 1200 : 0)} // the site's own entrance plays behind the still
        className={`absolute top-0 left-0 origin-top-left border-0 transition-opacity duration-700 ${ready ? '' : 'opacity-0'} ${interactive ? '' : 'pointer-events-none'}`}
        style={{ width: 1280, height: 720, transform: `scale(${scale})` }}
      />
    </div>
  )
}

/** Project picture. On wide screens a live site that allows it plays in place; otherwise a still of it; without one, the project's name on its line colour. */
export const Shot = ({ p }: { p: Project }) => {
  const still = p.image ?? p.shot
  if (!p.image && p.links.live && p.embed !== false && matchMedia('(min-width: 768px)').matches)
    return <LivePreview src={p.links.live} title={`${p.name} live preview`} still={p.shot} />
  if (still)
    return <img src={still} alt={`${p.name}, its home screen`} loading="lazy" className="aspect-video w-full rounded-lg border border-rule object-cover object-top" />
  return (
    <div className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-lg border border-rule bg-card" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 320 180" preserveAspectRatio="none">
        <path d="M0 130H120L180 70H320" fill="none" stroke={lineColor(p.line)} strokeWidth="6" />
      </svg>
      <span className="display relative px-6 text-center text-3xl sm:text-4xl">{p.name}</span>
    </div>
  )
}

/** One kind of work on offer: how it looks (in a plain browser frame, or a demo passed as children), what it is for, and two ways on. */
export const OfferCard = ({ o, wide = false, children }: { o: Offer; wide?: boolean; children?: ReactNode }) => {
  const live = Boolean(o.preview) && matchMedia('(min-width: 768px)').matches
  return (
    <article className={`offer ${wide ? 'md:col-span-2' : ''}`}>
      {o.preview && live && (
        <div className="browser">
          <div className="browser-bar">
            <i />
            <i />
            <i />
            <span className="ml-2">live</span>
          </div>
          <LivePreview src={o.preview} title={`Sample ${o.title.toLowerCase()}`} interactive still={o.still} />
        </div>
      )}
      {o.still && !live && <img src={o.still} alt="" loading="lazy" className="aspect-video w-full object-cover object-top" />}
      <div className="p-5 sm:p-6">
        {live && <p className="mb-3 font-mono text-[0.8125rem] text-muted">Scroll inside the window to explore.</p>}
        <h3 className="display text-3xl sm:text-4xl">{o.title}</h3>
        <p className="mt-3 max-w-2xl text-lg">{o.usedFor}</p>
        <p className="mt-2 text-muted">Good for: {o.who}</p>
        {children && <div className="mt-6">{children}</div>}
        <div className="mt-5 flex flex-wrap gap-3">
          <L to={`/contact?for=${o.id}`} className="pill pill-dark">
            Ask about this
          </L>
          <L to={`/work/${o.id}`} className="pill pill-ghost">
            Open its door
          </L>
        </div>
      </div>
    </article>
  )
}
