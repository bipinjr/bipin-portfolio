import PlaceHero from '../components/PlaceHero'
import { L } from '../components/bits'
import {
  achievements,
  certifications,
  leadership,
  linkedinPosts,
  moments,
  research,
  internships,
  openSource,
  profile,
  skills,
  type Achievement,
} from '../data/profile'
import { projects } from '../data/projects'

// Quick facts under the intro. Each one is counted from the data below, so it never drifts.
const awards = achievements.filter((a) => !a.title.startsWith('Runner-up')).length
const runnerUps = achievements.length - awards
const facts = [
  { n: internships.length, label: 'internships in full-stack and AI/ML' },
  { n: awards, label: `hackathon awards, plus ${runnerUps} runner-up finishes` },
  { n: research.length, label: research.length === 1 ? 'published research paper' : 'published research papers' },
  { n: leadership.length, label: 'leadership and community roles' },
]

const ext = { target: '_blank', rel: 'noreferrer' } as const
const postAttrs = { ...ext, 'data-cursor': 'Read post' } as const

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      <path d="M4 10L10 4M5 4h5v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function WinCard({ a, big }: { a: Achievement; big?: boolean }) {
  const body = (
    <>
      {a.image && (
        <div className={`win-photo ${big ? 'win-photo-big aspect-[16/10]' : 'aspect-[16/9]'}`}>
          <img src={a.image} alt={a.alt ?? ''} loading="lazy" decoding="async" width={1200} height={750} />
        </div>
      )}
      <div className={`flex flex-col p-5 sm:p-6 ${big ? '' : 'flex-1'}`}>
        <p className="flex items-center gap-2 text-sm text-muted">
          <span className="win-dot" aria-hidden="true" />
          {a.event} · {a.date}
        </p>
        <h3 className={`display mt-2 ${big ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{a.title}</h3>
        <p className={`mt-2 text-muted ${big ? '' : 'line-clamp-4'}`}>{a.detail}</p>
        {a.url && (
          <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-terra">
            See the post on LinkedIn <Arrow />
          </span>
        )}
      </div>
    </>
  )
  const cls = `win-card ${big ? 'sm:col-span-2 lg:row-span-2' : ''} ${a.image ? '' : 'win-card-plain'}`
  return a.url ? (
    <a href={a.url} {...postAttrs} className={cls} aria-label={`${a.title}, ${a.event}, ${a.date}. Opens the LinkedIn post.`}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  )
}

export default function About() {
  const hackathons = projects.filter((p) => p.event)
  const [first, ...rest] = achievements
  const recentPosts = linkedinPosts.slice(0, 6)
  const olderPosts = linkedinPosts.slice(6)
  return (
    <>
      <PlaceHero id="house" title={<>About <span className="serif">me</span></>} lead="Who I am, how I like to work with people, and what I have done so far." />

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
          <p className="mt-3 text-muted">{profile.education}</p>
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
              <span className="about-fact-n">{f.n}</span>
              <span className="about-fact-l">{f.label}</span>
            </dd>
          </div>
        ))}
      </dl>

      <section id="achievements" className="mt-16 scroll-mt-24" aria-labelledby="ach-h">
        <h2 id="ach-h" className="display text-4xl sm:text-5xl">
          Wins and <span className="serif">awards</span>
        </h2>
        <p className="mt-2 max-w-xl text-muted">Hackathons I've won or placed in, with photos from the day. Each card opens the LinkedIn post.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <WinCard a={first} big />
          {rest.map((a) => (
            <WinCard key={`${a.event}-${a.title}`} a={a} />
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
              <a href={m.url} {...postAttrs} className="moment" aria-label={`${m.title}, ${m.date}. Opens the LinkedIn post.`}>
                <img src={m.image} alt={m.alt} loading="lazy" decoding="async" width={1155} height={864} />
                <span className="moment-cap">
                  <span className="text-sm opacity-80">{m.date}</span>
                  <span className="block font-semibold">{m.title}</span>
                  <span className="mt-1 block text-sm opacity-85">{m.line}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 grid gap-12 lg:grid-cols-2" aria-label="Experience and leadership">
        <div>
          <h2 id="exp-h" className="display text-4xl sm:text-5xl">
            Experience
          </h2>
          <p className="mt-2 text-muted">{internships.length} internships in full-stack and AI/ML.</p>
          <ol className="tl mt-6">
            {internships.map((x) => (
              <li key={x.org}>
                <span className="font-semibold">{x.org}</span>
                <span className="block text-muted">
                  {x.role}
                  {x.dates && <span className="tabular-nums">, {x.dates}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 id="lead-h" className="display text-4xl sm:text-5xl">
            Leadership
          </h2>
          <p className="mt-2 text-muted">Roles where I bring other students along.</p>
          <ul className="mt-6 grid gap-3">
            {leadership.map((r) => (
              <li key={r.org} className="lead-card">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold">{r.role}</span>
                  {r.dates && <span className="text-sm text-muted tabular-nums">{r.dates}</span>}
                </span>
                <span className="block text-muted">{r.org}</span>
              </li>
            ))}
            <li className="lead-card lead-card-accent">
              <span className="font-semibold">Open source</span>
              <span className="block text-muted">{openSource.text}</span>
              {openSource.link && (
                <a className="mt-1 inline-flex items-center gap-1.5 font-semibold text-terra" href={openSource.link} {...ext}>
                  See my contribution <Arrow />
                </a>
              )}
            </li>
          </ul>
        </div>
      </section>

      <section className="mt-16" aria-labelledby="hack-h">
        <h2 id="hack-h" className="display text-4xl sm:text-5xl">
          Hackathon builds
        </h2>
        <ul className="mt-5 divide-y divide-rule border-y border-rule">
          {hackathons.map((p) => (
            <li key={p.slug}>
              <L to={`/projects/${p.slug}`} className="row-link grid gap-1 py-4 sm:grid-cols-[1fr_2fr] sm:gap-6">
                <span className="font-semibold">
                  {p.name} <span className="font-normal text-muted">({p.event!.toLowerCase()})</span>
                </span>
                <span className="text-muted">{p.built}</span>
              </L>
            </li>
          ))}
        </ul>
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

      <section id="linkedin" className="mt-16 scroll-mt-24" aria-labelledby="linkedin-h">
        <h2 id="linkedin-h" className="display text-4xl sm:text-5xl">
          From LinkedIn
        </h2>
        <p className="mt-2 text-muted">What I have posted about my work, and posts about it that I reposted, newest first.</p>
        <PostList posts={recentPosts} />
        {olderPosts.length > 0 && (
          <details className="more">
            <summary>Show {olderPosts.length} older posts</summary>
            <PostList posts={olderPosts} />
          </details>
        )}
        {profile.linkedin && (
          <a className="mt-5 inline-flex items-center gap-1.5 font-semibold text-terra" href={profile.linkedin} {...ext}>
            See all my posts on LinkedIn <Arrow />
          </a>
        )}
      </section>

      <section className="mt-16" aria-labelledby="cert-h">
        <h2 id="cert-h" className="display text-4xl sm:text-5xl">
          Certifications
        </h2>
        <ul className="mt-5 grid gap-x-8 gap-y-2 text-muted sm:grid-cols-2">
          {certifications.map((c) => (
            <li key={c} className="border-t border-rule pt-2">
              {c}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

function PostList({ posts }: { posts: typeof linkedinPosts }) {
  return (
    <ul className="mt-5 divide-y divide-rule border-y border-rule">
      {posts.map((post) => (
        <li key={post.url}>
          <a href={post.url} {...postAttrs} className="row-link grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
            <span className="text-sm text-muted tabular-nums sm:text-base">
              {post.date}
              {post.repost && <span className="ml-2 rounded-full border border-rule px-2 py-0.5 text-xs sm:mt-1 sm:ml-0 sm:block sm:w-fit">Repost</span>}
            </span>
            <span>
              <span className="row-title font-semibold">{post.title}</span>
              <span className="mt-1 block text-muted">{post.line}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
