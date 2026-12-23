import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useLocation } from 'react-router'
import { L } from './bits'
import CertDemo from './CertDemo'
import { calm } from './motion'
import { offers, openSource, profile, whatsappLink } from '../data/profile'
import { bySlug } from '../data/projects'
import { doorColour } from '../pages/Doors'

// The home page after the island: a signpost with two boards, one per kind of visitor.
// "/#hiring" and "/#build" open the page straight on that board, so either can be shared or put on a resume;
// "/#start" goes to the signpost without choosing.

type Who = 'build' | 'hiring'
const BOARDS: { id: Who; text: string }[] = [
  { id: 'build', text: 'I need something built' },
  { id: 'hiring', text: "I'm hiring" },
]
export const VISIT = ['#build', '#hiring', '#start']
const ext = { target: '_blank', rel: 'noreferrer' } as const

export const STEPS = [
  { title: 'You send a few lines', text: "I reply within a day with how I'd build it." },
  { title: 'We have a short call', text: 'You tell me what you need, in your own words.' },
  { title: 'You click a first version', text: 'A working one, early, so you can see it before it is finished.' },
  { title: 'We shape it from there', text: 'You say what to change, and I change it.' },
]

export function Steps() {
  return (
    <ol className="steps">
      {STEPS.map((s) => (
        <li key={s.title}>
          <p className="font-semibold">{s.title}</p>
          <p className="text-muted">{s.text}</p>
        </li>
      ))}
    </ol>
  )
}

function Build() {
  const wa = whatsappLink("Hi Bipin, I saw your portfolio and I'd like something built.")
  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
        <div>
          <h3 className="display text-3xl sm:text-4xl">What would help you most?</h3>
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {offers.map((o) => (
              <li key={o.id}>
                <L to={`/work/${o.id}`} className="offer-row" data-cursor="Open the door">
                  <span className="offer-row-door" style={{ background: doorColour(o.id) }} aria-hidden="true" />
                  <span>
                    <span className="block font-semibold">{o.title}</span>
                    <span className="block text-sm text-muted">For {o.who}</span>
                  </span>
                </L>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="display text-3xl sm:text-4xl">Try one now</h3>
          <p className="mt-2 mb-5 text-muted">I built the full version of this for a faculty programme: it puts each name on a certificate and emails it.</p>
          <CertDemo />
        </div>
      </div>
      <h3 className="display mt-16 text-3xl sm:text-4xl">What happens after you message me</h3>
      <Steps />
      <div className="mt-8 flex flex-wrap gap-3">
        {wa && (
          <a href={wa} {...ext} className="pill pill-dark">
            Message me on WhatsApp
          </a>
        )}
        <L to="/contact" className="pill pill-ghost">
          Write it in a form instead
        </L>
      </div>
    </>
  )
}

function Hiring() {
  const decodr = bySlug('scamdecoder')!
  const hackmarch = bySlug('hackmarch')!
  const merged = openSource.merged.flatMap((m) => m.prs.map((pr) => ({ ...pr, project: m.project, url: `${m.repo}/pull/${pr.n}` })))
  return (
    <>
      <div className="hire-card">
        {profile.photo && <img src={profile.photo} alt="Bipin A" width={600} height={600} loading="lazy" />}
        <div className="min-w-0 flex-1">
          <h3 className="display text-3xl sm:text-4xl">Bipin in half a minute</h3>
          <p className="mt-3 max-w-2xl text-lg">
            Full-stack and AI developer, finishing a BCA in Bengaluru in 2027. I work in React, TypeScript, Python, FastAPI and Supabase, and I've done six internships in full-stack and AI/ML.
          </p>
          <p className="mt-2 text-muted">Open to part-time roles and freelance projects, remote.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {profile.resume && (
              <a href={profile.resume} download className="pill pill-dark">
                Download resume
              </a>
            )}
            <L to="/contact?for=hiring" className="pill pill-ghost">
              Tell me about the role
            </L>
            <L to="/about" className="pill pill-ghost">
              The full story
            </L>
          </div>
        </div>
      </div>

      <article className="mt-14 grid items-center gap-6 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
        <img src="/images/linkedin/colossus.webp" alt="Team Zenith receiving the Best Technical Implementation award on stage at Colossus 3.0" width={1200} height={674} loading="lazy" className="w-full rounded-2xl" />
        <div>
          <h3 className="display text-3xl sm:text-4xl">Judges picked it</h3>
          <p className="mt-3 text-lg">DECODR tells you whether a message, voice note, screenshot, QR code or link is a scam, in 15 Indian languages.</p>
          <p className="mt-2 text-muted">Built with Team Zenith. It won Best Technical Implementation at Colossus 3.0, where 70 teams reached the final.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={decodr.links.live} {...ext} className="pill pill-dark">
              Try DECODR
            </a>
            <a href={decodr.links.github} {...ext} className="pill pill-ghost">
              Read the code
            </a>
          </div>
        </div>
      </article>

      <div className="mt-14 grid gap-12 lg:grid-cols-2">
        <article>
          <img src="/images/linkedin/hackmarch.webp" alt="Students at the registration desk at HackMarch 2.0" width={1155} height={864} loading="lazy" className="aspect-[16/10] w-full rounded-2xl object-cover" />
          <h3 className="display mt-5 text-3xl sm:text-4xl">It ran a real event</h3>
          <p className="mt-3">I led the tech team for HackMarch 2.0, my college's hackathon, and built and ran its site: registrations, check-in at the door and live updates.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <L to={`/projects/${hackmarch.slug}`} className="pill pill-ghost">
              See how it works
            </L>
          </div>
        </article>
        <article>
          <h3 className="display text-3xl sm:text-4xl">Other teams merged it</h3>
          <p className="mt-3">
            {merged.length} of my fixes are now in projects I don't own. Each line opens the pull request on GitHub.
          </p>
          <ul className="mt-5 divide-y divide-rule border-y border-rule">
            {merged.map((m) => (
              <li key={m.url}>
                <a href={m.url} {...ext} className="group block py-3">
                  <span className="block font-medium group-hover:text-terra group-hover:underline">{m.title}</span>
                  <span className="text-sm text-muted">
                    {m.project} #{m.n}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </>
  )
}

export default function Visitors() {
  const { hash, key } = useLocation()
  const [who, setWho] = useState<Who>(() => (hash === '#hiring' ? 'hiring' : 'build'))
  const sec = useRef<HTMLElement>(null)
  const tabs = useRef<Partial<Record<Who, HTMLButtonElement | null>>>({})
  const first = useRef(true)

  useEffect(() => {
    const opening = first.current
    first.current = false
    if (!VISIT.includes(hash)) return
    if (hash !== '#start') setWho(hash === '#hiring' ? 'hiring' : 'build')
    // from the hero, fly down past the island; on arrival or behind the gate, be there already
    const jump = opening || calm() || document.documentElement.dataset.intro === '1'
    const id = setTimeout(() => sec.current?.scrollIntoView({ behavior: jump ? 'instant' : 'smooth', block: 'start' }), jump ? 250 : 60)
    return () => clearTimeout(id)
  }, [hash, key])

  const arrows = (e: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const next: Who = who === 'build' ? 'hiring' : 'build'
    setWho(next)
    tabs.current[next]?.focus()
  }

  return (
    <section ref={sec} className="visit" aria-labelledby="visit-h">
      <div className="visit-top">
        <div>
          <h2 id="visit-h" className="display text-[clamp(2.4rem,6vw,4.6rem)]">
            What brings you up here?
          </h2>
          <p className="mt-3 max-w-md text-lg text-muted">Follow the sign that fits, and I'll keep it short.</p>
        </div>
        <div className="signpost" role="tablist" aria-label="What brings you here" onKeyDown={arrows}>
          {BOARDS.map((b) => (
            <button
              key={b.id}
              ref={(el) => void (tabs.current[b.id] = el)}
              type="button"
              role="tab"
              id={`tab-${b.id}`}
              aria-controls={`panel-${b.id}`}
              aria-selected={who === b.id}
              tabIndex={who === b.id ? 0 : -1}
              className={`signboard ${b.id}`}
              data-cursor="none"
              onClick={() => setWho(b.id)}
            >
              <span>{b.text}</span>
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" id="panel-build" aria-labelledby="tab-build" hidden={who !== 'build'} className="visit-panel">
        <Build />
      </div>
      <div role="tabpanel" id="panel-hiring" aria-labelledby="tab-hiring" hidden={who !== 'hiring'} className="visit-panel">
        <Hiring />
      </div>
    </section>
  )
}
