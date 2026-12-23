import { useEffect, useRef, useState } from 'react'
import PlaceHero from '../components/PlaceHero'
import { L } from '../components/bits'
import {
  achievements,
  certifications,
  internships,
  leadership,
  linkedinPosts,
  moments,
  openSource,
  participation,
  profile,
  research,
  skills,
  type Achievement,
  type Photo,
} from '../data/profile'

// Quick facts under the intro. Each one is counted from the data below, so it never drifts.
const awards = achievements.filter((a) => !a.title.startsWith('Runner-up')).length
const runnerUps = achievements.length - awards
const mergedCount = openSource.merged.reduce((n, m) => n + m.prs.length, 0)
const facts = [
  { n: internships.length, label: 'internships in full-stack and AI/ML', to: '/story' },
  { n: awards, label: `hackathon awards, plus ${runnerUps} runner-up finishes`, to: '#achievements' },
  { n: research.length, label: research.length === 1 ? 'published research paper' : 'published research papers', to: '#research' },
  { n: certifications.length, label: 'certifications', to: '#certifications' },
]

const ext = { target: '_blank', rel: 'noreferrer' } as const
const postAttrs = { ...ext, 'data-cursor': 'Read post' } as const

type Open = (photos: Photo[], index: number, caption: string) => void

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <path d="M4 10L10 4M5 4h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A cover photo with small thumbnails under it. The cover opens the photo large. */
function Gallery({ photos, caption, open, className = '' }: { photos: Photo[]; caption: string; open: Open; className?: string }) {
  const [i, setI] = useState(0)
  const p = photos[i]
  return (
    <div className={`gal ${className}`}>
      <button type="button" className="gal-main" onClick={() => open(photos, i, caption)} aria-label={`View photo larger: ${p.alt}`} data-cursor="View photo">
        <img key={p.src} src={p.src} alt={p.alt} loading="lazy" decoding="async" />
      </button>
      {photos.length > 1 && (
        <div className="gal-thumbs" role="group" aria-label={`Photos from ${caption}`}>
          {photos.map((t, k) => (
            <button key={t.src} type="button" aria-pressed={k === i} aria-label={`Show photo ${k + 1} of ${photos.length}`} onClick={() => setI(k)}>
              <img src={t.src} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function WinCard({ a, big, open }: { a: Achievement; big?: boolean; open: Open }) {
  return (
    <article className={`win-card ${big ? 'sm:col-span-2 lg:row-span-2' : ''}`}>
      <Gallery photos={a.photos} caption={`${a.event}, ${a.date}`} open={open} className={big ? 'gal-big' : ''} />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex items-center gap-2 text-sm text-muted">
          <span className="win-dot" aria-hidden="true" />
          {a.event} · {a.date}
        </p>
        <h3 className={`display mt-2 ${big ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{a.title}</h3>
        <p className="mt-2 text-muted">{a.detail}</p>
        <a href={a.url} {...postAttrs} className="mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-sm font-semibold text-terra hover:underline">
          See the post on LinkedIn <Arrow />
          <span className="sr-only">: {a.event}</span>
        </a>
      </div>
    </article>
  )
}

/** One dialog for every photo and certificate on the page. */
function Lightbox({ state, onClose }: { state: { photos: Photo[]; index: number; caption: string } | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [i, setI] = useState(0)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (state) {
      setI(state.index)
      if (!d.open) d.showModal()
    } else if (d.open) d.close()
  }, [state])
  const photos = state?.photos ?? []
  const p = photos[i]
  const step = (n: number) => setI((v) => (v + n + photos.length) % photos.length)
  return (
    <dialog
      ref={ref}
      className="lightbox"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (photos.length < 2) return
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
      aria-label={state?.caption ?? 'Photo'}
    >
      {p && (
        <figure>
          <img src={p.src} alt={p.alt} />
          <figcaption>
            <span>{state?.caption}</span>
            {photos.length > 1 && (
              <span className="tabular-nums opacity-75">
                {i + 1} / {photos.length}
              </span>
            )}
          </figcaption>
        </figure>
      )}
      <div className="lightbox-bar">
        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo">
              ←
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo">
              →
            </button>
          </>
        )}
        <button type="button" onClick={onClose} aria-label="Close" autoFocus>
          ×
        </button>
      </div>
    </dialog>
  )
}

export default function About() {
  const [first, ...rest] = achievements
  const [box, setBox] = useState<{ photos: Photo[]; index: number; caption: string } | null>(null)
  const open: Open = (photos, index, caption) => setBox({ photos, index, caption })
  const withImage = certifications.filter((c) => c.image)
  const withoutImage = certifications.filter((c) => !c.image)
  const certPhotos = withImage.map((c) => ({ src: c.image!, alt: `${c.title} certificate, ${c.issuer}` }))
  return (
    <>
      <PlaceHero id="house" title={<>About <span className="serif">me</span></>} lead="Who I am, what I have won, and what I have learnt so far." />

      <section className="about-intro" aria-label="Introduction">
        {profile.photo && (
          <img
            src={profile.photo}
            alt="Bipin A (Bipin Anthony, bipinjr), full-stack developer in Bengaluru, Karnataka"
            width={600}
            height={600}
            className="about-photo"
          />
        )}
        <div className="min-w-0">
          <p className="text-muted">
            I'm <strong className="text-ink">{profile.name}</strong>, also known as {profile.otherNames}.
          </p>
          <p className="mt-1 text-2xl font-medium text-balance sm:text-3xl">{profile.role}.</p>
          <p className="mt-3 max-w-prose">{profile.bio}</p>
          <p className="mt-3 text-muted">{profile.education}</p>
          <p className="mt-1 text-muted">{profile.focus}</p>
          <p className="mt-1 text-muted">{profile.availability}.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <L to="/contact" className="pill pill-dark">
              Start a project
            </L>
            {profile.resume && (
              <a href={profile.resume} className="pill about-ghost" download>
                Download resume
              </a>
            )}
          </div>
        </div>
      </section>

      <dl className="about-facts">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="sr-only">{f.label}</dt>
            <dd>
              {f.to.startsWith('#') ? (
                <a href={f.to} className="about-fact">
                  <span className="about-fact-n">{f.n}</span>
                  <span className="about-fact-l">{f.label}</span>
                </a>
              ) : (
                <L to={f.to} className="about-fact">
                  <span className="about-fact-n">{f.n}</span>
                  <span className="about-fact-l">{f.label}</span>
                </L>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <section id="achievements" className="mt-16 scroll-mt-24" aria-labelledby="ach-h">
        <h2 id="ach-h" className="display text-4xl sm:text-5xl">
          Wins and <span className="serif">awards</span>
        </h2>
        <p className="mt-2 max-w-xl text-muted">Hackathons I've won or placed in, with photos from the day. Tap a photo to see it larger.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <WinCard a={first} big open={open} />
          {rest.map((a) => (
            <WinCard key={`${a.event}-${a.title}`} a={a} open={open} />
          ))}
          {profile.linkedin && (
            <a href={profile.linkedin} {...ext} className="win-card win-card-cta">
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <p className="text-sm opacity-75">On LinkedIn</p>
                <p className="display mt-2 text-2xl">{profile.linkedinFollowers}+ people follow my work there.</p>
                <p className="mt-2 opacity-80">New wins, builds and talks go up there first.</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold">
                  Follow me on LinkedIn <Arrow />
                </span>
              </div>
            </a>
          )}
        </div>
      </section>

      <section className="mt-16" aria-labelledby="moments-h">
        <h2 id="moments-h" className="display text-4xl sm:text-5xl">
          On the <span className="serif">ground</span>
        </h2>
        <p className="mt-2 max-w-xl text-muted">Hackathons I ran, built at or travelled to.</p>
        <ul className="moments mt-6">
          {moments.map((m) => (
            <li key={m.title}>
              <article className="moment-card">
                <Gallery photos={m.photos} caption={`${m.title}, ${m.date}`} open={open} className="gal-tall" />
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-sm text-muted">{m.date}</p>
                  <h3 className="mt-1 text-lg font-semibold">{m.title}</h3>
                  <p className="mt-1 text-muted">{m.line}</p>
                  <a href={m.url} {...postAttrs} className="mt-auto inline-flex w-fit items-center gap-1.5 pt-3 text-sm font-semibold text-terra hover:underline">
                    See the post on LinkedIn <Arrow />
                    <span className="sr-only">: {m.title}</span>
                  </a>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16" aria-labelledby="lead-h">
        <h2 id="lead-h" className="display text-4xl sm:text-5xl">
          Leadership
        </h2>
        <p className="mt-2 text-muted">
          Roles where I bring other students along. My internships are on{' '}
          <L to="/story" className="font-semibold text-terra hover:underline">
            My story
          </L>
          .
        </p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {leadership.map((r) => (
            <li key={r.org} className="lead-card">
              <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">{r.role}</span>
                {r.dates && <span className="text-sm text-muted tabular-nums">{r.dates}</span>}
              </span>
              <span className="block text-muted">{r.org}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="open-source" className="mt-16 scroll-mt-24" aria-labelledby="oss-h">
        <h2 id="oss-h" className="display text-4xl sm:text-5xl">
          Open source
        </h2>
        <p className="mt-2 max-w-xl text-muted">{mergedCount} fixes merged into other people's projects, and the programs I contribute through.</p>
        <div className="oss-grid mt-6">
          <button
            type="button"
            className="cert-card cert-img oss-badge"
            onClick={() => open([openSource.badge], 0, 'Social Winter of Code, Season 7')}
            aria-label="View the Social Winter of Code badge larger"
            data-cursor="View"
          >
            <img src={openSource.badge.src} alt={openSource.badge.alt} loading="lazy" decoding="async" width={700} height={972} />
          </button>
          <div className="grid min-w-0 content-start gap-3 sm:grid-cols-2">
            {openSource.merged.map((m) => (
              <article key={m.project} className="lead-card">
                <h3 className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <a href={m.repo} {...ext} className="font-semibold hover:text-terra hover:underline">
                    {m.project}
                  </a>
                  <span className="text-sm text-muted tabular-nums">{m.prs.length} merged</span>
                </h3>
                <p className="text-muted">{m.about}</p>
                <ul className="mt-3 grid gap-2">
                  {m.prs.map((pr) => (
                    <li key={pr.n}>
                      <a href={`${m.repo}/pull/${pr.n}`} {...ext} className="hover:text-terra hover:underline">
                        {pr.title} <span className="text-sm text-muted tabular-nums">#{pr.n}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
            <div className="lead-card lead-card-accent sm:col-span-2">
              <h3 className="font-semibold">Programs</h3>
              <ul className="mt-1">
                {openSource.programs.map((p) => (
                  <li key={p.name}>
                    {p.url ? (
                      <a href={p.url} {...ext} className="hover:text-terra hover:underline">
                        {p.name}
                      </a>
                    ) : (
                      p.name
                    )}
                    <span className="text-muted">, {p.note}</span>
                  </li>
                ))}
              </ul>
              <h3 className="mt-4 font-semibold">GitHub badges</h3>
              <ul className="mt-2 flex flex-wrap items-center gap-1.5">
                {openSource.achievements.map((a) => (
                  <li key={a} className="chip">
                    {a}
                  </li>
                ))}
                <li>
                  <a href={openSource.achievementsUrl} {...ext} className="ml-1 inline-flex min-h-[30px] items-center gap-1.5 text-sm font-semibold text-terra hover:underline">
                    See them on GitHub <Arrow />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-16" aria-labelledby="skills-h">
        <h2 id="skills-h" className="display text-4xl sm:text-5xl">
          Skills
        </h2>
        <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(skills).map(([group, list]) => (
            <div key={group}>
              <dt className="font-semibold">{group}</dt>
              <dd className="mt-2 flex flex-wrap gap-1.5">
                {list.map((s) => (
                  <span key={s} className="chip">
                    {s}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="research" className="mt-16 scroll-mt-24" aria-labelledby="research-h">
        <h2 id="research-h" className="display text-4xl sm:text-5xl">
          Research
        </h2>
        <ul className="mt-6 grid gap-4">
          {research.map((r) => (
            <li key={r.title} className="paper-card">
              {r.image && <img src={r.image} alt={`Cover of the conference proceedings that published "${r.title}"`} loading="lazy" decoding="async" width={611} height={864} />}
              <div className="p-5 sm:p-7">
                <p className="text-sm text-muted">Published paper</p>
                <h3 className="display mt-1 text-2xl sm:text-3xl">{r.title}</h3>
                <p className="mt-3 text-muted">{r.detail}</p>
                {r.url && (
                  <a href={r.url} {...postAttrs} className="mt-4 inline-flex items-center gap-1.5 font-semibold text-terra">
                    See the post on LinkedIn <Arrow />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="certifications" className="mt-16 scroll-mt-24" aria-labelledby="cert-h">
        <h2 id="cert-h" className="display text-4xl sm:text-5xl">
          Certifications
        </h2>
        <ul className="cert-grid mt-6">
          {withImage.map((c, k) => (
            <li key={c.title + c.issuer} className="cert-card">
              <button type="button" className="cert-img" onClick={() => open(certPhotos, k, 'Certificates')} aria-label={`View the ${c.title} certificate larger`} data-cursor="View">
                <img src={c.image} alt={`${c.title} certificate, ${c.issuer}`} loading="lazy" decoding="async" />
              </button>
              <div className="p-4">
                <p className="font-semibold leading-snug">{c.title}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {c.issuer}
                  {c.date && <span className="tabular-nums"> · {c.date}</span>}
                </p>
                {c.url && (
                  <a href={c.url} {...ext} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-terra hover:underline">
                    Check it <Arrow />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
        {withoutImage.length > 0 && (
          <ul className="mt-6 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {withoutImage.map((c) => (
              <li key={c.title + c.issuer} className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-rule pt-2">
                <span>
                  {c.url ? (
                    <a href={c.url} {...ext} className="font-medium hover:text-terra hover:underline">
                      {c.title}
                    </a>
                  ) : (
                    <span className="font-medium">{c.title}</span>
                  )}
                  <span className="text-muted">, {c.issuer}</span>
                </span>
                {c.date && <span className="text-sm text-muted tabular-nums">{c.date}</span>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 text-muted">
          <span className="font-semibold text-ink">Also took part in:</span> {participation.join(', ')}.
        </p>
      </section>

      <section id="linkedin" className="mt-16 scroll-mt-24" aria-labelledby="linkedin-h">
        <h2 id="linkedin-h" className="display text-4xl sm:text-5xl">
          Also on LinkedIn
        </h2>
        <ul className="mt-5 divide-y divide-rule border-y border-rule">
          {linkedinPosts.map((post) => (
            <li key={post.url}>
              <a href={post.url} {...postAttrs} className="row-link grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                <span className="text-sm text-muted tabular-nums sm:text-base">{post.date}</span>
                <span>
                  <span className="row-title font-semibold">{post.title}</span>
                  <span className="mt-1 block text-muted">{post.line}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {profile.linkedin && (
          <a className="mt-5 inline-flex items-center gap-1.5 font-semibold text-terra" href={profile.linkedin} {...ext}>
            See all my posts on LinkedIn <Arrow />
          </a>
        )}
      </section>

      <Lightbox state={box} onClose={() => setBox(null)} />
    </>
  )
}
