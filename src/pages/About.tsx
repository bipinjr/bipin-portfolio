import PlaceHero from '../components/PlaceHero'
import { L, Ph } from '../components/bits'
import { achievements, certifications, linkedinPosts, research, internships, openSource, profile, skills } from '../data/profile'
import { projects } from '../data/projects'

export default function About() {
  const hackathons = projects.filter((p) => p.event)
  return (
    <>
      <PlaceHero id="house" title={<>About <span className="serif">me</span></>} lead="Who I am, how I like to work with people, and what I have done so far." />

      <section className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center">
        {profile.photo && (
          <img
            src={profile.photo}
            alt="Bipin A (Bipin Anthony, bipinjr), full-stack developer in Bengaluru, Karnataka"
            width={600}
            height={600}
            className="h-32 w-32 shrink-0 rounded-full object-cover sm:h-40 sm:w-40"
          />
        )}
        <div>
          <p className="text-muted">
            I'm <strong className="text-ink">{profile.name}</strong>, also known as {profile.otherNames}.
          </p>
          <p className="mt-1 text-xl font-medium sm:text-2xl">{profile.role}.</p>
          <p className="mt-2 text-muted">{profile.education}</p>
          <p className="mt-1 text-muted">{profile.availability}.</p>
        </div>
      </section>

      <section id="achievements" className="mt-14 grid scroll-mt-24 gap-4" aria-label="Achievements">
        {achievements.map((a) => (
          <div key={a.title} className="rounded-3xl bg-ink p-6 text-paper sm:p-10">
            <h2 className="display text-3xl sm:text-5xl">{a.title}</h2>
            <p className="mt-3 max-w-2xl opacity-80">{a.detail}</p>
          </div>
        ))}
      </section>

      <section className="mt-14" aria-labelledby="exp-h">
        <h2 id="exp-h" className="display text-4xl sm:text-5xl">
          Experience
        </h2>
        <p className="mt-2 text-muted">6 internships in full-stack and AI/ML.</p>
        <ol className="mt-6 ml-2 border-l-2 border-rule">
          {internships.map((x) => (
            <li key={x.org} className="relative flex flex-wrap items-baseline gap-x-3 gap-y-1 pb-5 pl-7">
              <span className="absolute top-1 -left-[13px] h-5 w-5 rounded-full border-4 border-ink bg-paper" />
              <span className="text-lg font-bold">{x.org}</span>
              {x.role && x.dates ? (
                <span className="text-muted">
                  {x.role}, {x.dates}
                </span>
              ) : (
                <Ph>[add dates/role]</Ph>
              )}
            </li>
          ))}
          <li className="relative flex flex-wrap items-baseline gap-x-3 gap-y-1 pl-7">
            <span className="absolute top-1 -left-[15px] h-6 w-6 rounded-full border-[5px] border-ink bg-yellow" />
            <span className="text-lg font-bold">Open source</span>
            <span className="text-muted">{openSource.text}</span>
            {openSource.link && (
              <a className="font-bold underline underline-offset-4" href={openSource.link} target="_blank" rel="noreferrer">
                See my contribution
              </a>
            )}
          </li>
        </ol>
      </section>

      <section className="mt-14" aria-labelledby="hack-h">
        <h2 id="hack-h" className="display text-4xl sm:text-5xl">
          Hackathons
        </h2>
        <ul className="mt-5 divide-y divide-rule border-y border-rule">
          {hackathons.map((p) => (
            <li key={p.slug}>
              <L to={`/projects/${p.slug}`} className="grid gap-1 py-4 sm:grid-cols-[1fr_2fr] sm:gap-6">
                <span className="font-bold underline decoration-rule underline-offset-4">
                  {p.name} <span className="font-normal text-muted">({p.event!.toLowerCase()})</span>
                </span>
                <span className="text-muted">{p.built}</span>
              </L>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14" aria-labelledby="skills-h">
        <h2 id="skills-h" className="display text-4xl sm:text-5xl">
          Skills
        </h2>
        <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
          {Object.entries(skills).map(([group, list]) => (
            <div key={group} className="border-t-2 border-ink pt-2">
              <dt className="font-bold">{group}</dt>
              <dd className="text-muted">{list.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="research" className="mt-14 scroll-mt-24" aria-labelledby="research-h">
        <h2 id="research-h" className="display text-4xl sm:text-5xl">
          Research
        </h2>
        <ul className="mt-5 grid gap-4">
          {research.map((r) => (
            <li key={r.title} className="border-t border-rule pt-3">
              <p className="font-semibold">{r.title}</p>
              <p className="mt-1 text-muted">{r.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="linkedin" className="mt-14 scroll-mt-24" aria-labelledby="linkedin-h">
        <h2 id="linkedin-h" className="display text-4xl sm:text-5xl">
          From LinkedIn
        </h2>
        <p className="mt-2 text-muted">What I have posted about my work, and posts about it that I reposted, newest first.</p>
        <ul className="mt-5 divide-y divide-rule border-y border-rule">
          {linkedinPosts.map((post) => (
            <li key={post.url}>
              <a href={post.url} target="_blank" rel="noreferrer" className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                <span className="text-muted">
                  {post.date}
                  {post.repost && <span className="block text-sm">Repost</span>}
                </span>
                <span>
                  <span className="font-bold underline decoration-rule underline-offset-4">{post.title}</span>
                  <span className="mt-1 block text-muted">{post.line}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {profile.linkedin && (
          <a className="mt-4 inline-block font-bold underline underline-offset-4" href={profile.linkedin} target="_blank" rel="noreferrer">
            See all my posts on LinkedIn
          </a>
        )}
      </section>

      <section className="mt-14" aria-labelledby="cert-h">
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
