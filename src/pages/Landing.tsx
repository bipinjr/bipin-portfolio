import Reviews from '../components/Reviews'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import Clouds, { type CloudCtl } from '../components/Clouds'
import Island from '../components/Island'
import Visitors, { VISIT } from '../components/Visitors'
import { calm } from '../components/motion'
import { sound, whoosh } from '../components/sfx'

// The home page. First visit in a session: a calm gate above the clouds (enter with or without sound,
// since browsers only allow sound after a click). Entering fades the gate into the Flow clip, which
// flies through the clouds until the island appears. Later visits in the same session skip the gate and
// join the clip as the clouds part. The earlier train-and-avatar home page is kept in LandingTrain.tsx.

type Phase = 'intro' | 'reveal' | 'done'

const seen = () => {
  try {
    return sessionStorage.getItem('dove') === '1'
  } catch {
    return false
  }
}

function setIntro(on: boolean) {
  const el = document.documentElement
  if (on) el.dataset.intro = '1'
  else delete el.dataset.intro
  el.style.overflow = on ? 'hidden' : ''
  dispatchEvent(new Event('island:intro'))
}

/** The gate: drifting clouds, the name, two ways in. Fades away as the clip takes over. */
function Gate({ leaving, skipping, onEnter, onSkip }: { leaving: boolean; skipping: boolean; onEnter: (withSound: boolean) => void; onSkip: () => void }) {
  const night = document.documentElement.dataset.theme === 'dark' ? 1 : 0
  const ctl = useRef<CloudCtl>({ speed: 0.08, open: 0, night })
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])
  useEffect(() => {
    if (leaving) ctl.current.speed = 1.2 // lean forward into the clouds as it fades
  }, [leaving])
  return (
    <div className={`intro ${leaving ? 'leaving' : ''} ${skipping ? 'skipping' : ''}`}>
      <Clouds ctl={ctl} className="absolute inset-0 h-full w-full" />
      <div className="intro-gate">
        <p className="text-sm font-medium tracking-[0.2em] uppercase">A portfolio above the clouds</p>
        <h1 className="intro-name">
          Bipin <span className="serif">A</span>
        </h1>
        <p className="max-w-md text-lg">Full-stack developer. Websites, AI tools and automations for businesses in India and abroad.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button ref={first} onClick={() => onEnter(true)} className="pill pill-dark" data-cursor="Dive in" disabled={leaving}>
            Enter with sound
          </button>
          <button onClick={() => onEnter(false)} className="pill isle-ghost" data-cursor="Dive in" disabled={leaving}>
            Enter quietly
          </button>
        </div>
        <button onClick={onSkip} className="mt-5 min-h-11 px-3 font-semibold underline underline-offset-4" disabled={leaving}>
          Short on time? Skip to the work
        </button>
      </div>
    </div>
  )
}

export default function Landing() {
  const nav = useNavigate()
  const { hash } = useLocation()
  // a link to one of the signpost boards (/#hiring) skips the gate and the flight
  const [direct] = useState(() => VISIT.includes(hash))
  const [skip, setSkip] = useState(direct)
  const [fast] = useState(() => seen() || direct)
  const [phase, setPhase] = useState<Phase>(() => (calm() ? 'done' : fast ? 'reveal' : 'intro'))
  const [gate, setGate] = useState(!calm() && !fast)

  // the entrance always starts at the top (the browser may restore an old scroll position on reload)
  useEffect(() => {
    if (phase === 'done') return
    scrollTo(0, 0)
    const again = requestAnimationFrame(() => scrollTo(0, 0))
    return () => cancelAnimationFrame(again)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    setIntro(phase !== 'done')
    return () => setIntro(false)
  }, [phase])

  const remember = () => {
    try {
      sessionStorage.setItem('dove', '1')
    } catch {
      /* the gate will just show again next time */
    }
  }
  const skipAhead = () => {
    remember()
    setSkip(true)
    setPhase('reveal')
    nav('/#start')
    setTimeout(() => setGate(false), 1300)
  }
  const enter = (withSound: boolean) => {
    sound.set(withSound)
    remember()
    whoosh(3.6, 180, 1400)
    setPhase('reveal')
    setTimeout(() => setGate(false), 1300) // after the fade
  }

  return (
    <>
      {gate && <Gate leaving={phase !== 'intro'} skipping={skip} onEnter={enter} onSkip={skipAhead} />}
      <Island phase={phase} fast={fast} skip={skip} onLanded={() => setPhase('done')} />
      <Visitors />
      <Reviews />
    </>
  )
}
