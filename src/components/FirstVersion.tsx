import { L } from './bits'

// Behind the "MVP build" door: one real product at two points in its life, from the projects and wins data.
const STAGES = [
  {
    when: 'Oct 2026',
    name: 'Scam Decoder',
    img: '/images/linkedin/tech-anveshanam.webp',
    alt: 'Bipin A and his team on stage with their Tech Anveshanam certificates',
    lines: ['Explains the tricks in a scam message, call or screenshot', '9 Indian languages', '1st place at Tech Anveshanam'],
  },
  {
    when: 'Nov 2026',
    name: 'DECODR',
    img: '/images/projects/scamdecoder.webp',
    alt: 'The DECODR home page: Decode the deception, stay one step ahead',
    lines: ['Checks messages, voice notes, screenshots, QR codes and links', '15 Indian languages, on the web, Android and in the browser', 'Best Technical Implementation at Colossus 3.0'],
  },
]

export default function FirstVersion() {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-[0_40px_80px_-30px_rgb(60_30_10/.45)] sm:p-8">
      <h2 className="display text-3xl sm:text-4xl">A first version is where it starts</h2>
      <p className="mt-2 max-w-2xl text-muted">This is one of my own. It was shown to judges as a first version, then grew into the next one.</p>
      <ol className="mt-6 grid gap-8 md:grid-cols-2 md:gap-6">
        {STAGES.map((s) => (
          <li key={s.name}>
            <img src={s.img} alt={s.alt} loading="lazy" className="aspect-video w-full rounded-lg object-cover object-top" />
            <p className="mt-4 text-sm text-muted">{s.when}</p>
            <h3 className="display text-2xl">{s.name}</h3>
            <ul className="mt-2 grid gap-1">
              {s.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <L to="/projects/scamdecoder" className="pill pill-ghost mt-6">
        See the project
      </L>
    </div>
  )
}
