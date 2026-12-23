import PlaceHero from '../components/PlaceHero'
import { L, OfferCard } from '../components/bits'
import CertDemo from '../components/CertDemo'
import { Steps } from '../components/Visitors'
import { offers } from '../data/profile'

// wide, two halves, wide, two halves: every row is full
const ORDER = ['business-website', 'event-registration', 'ai-tool', 'automation', 'ai-screening', 'mvp']
const cards = ORDER.map((id) => offers.find((o) => o.id === id)!)

export default function Services() {
  return (
    <>
      <PlaceHero id="harbour" title={<>Working <span className="serif">together</span></>} lead="Freelance websites, web apps, AI tools and automations, built from Bengaluru, Karnataka for clients across India and abroad." />

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {cards.map((o) => (
          <OfferCard key={o.id} o={o} wide={o.id === 'business-website' || o.id === 'automation'}>
            {o.id === 'automation' && <CertDemo />}
          </OfferCard>
        ))}
      </div>

      <h2 className="display mt-16 text-3xl sm:text-4xl">What happens after you message me</h2>
      <Steps />

      <div className="isle-card mt-14 p-6 sm:p-10">
        <h2 className="display text-3xl sm:text-4xl">Not sure which one fits?</h2>
        <p className="mt-2 text-muted">Tell me what you want built and I'll tell you if I'm the right person.</p>
        <L to="/contact" className="pill pill-dark mt-6">
          Start a project
        </L>
      </div>
    </>
  )
}
