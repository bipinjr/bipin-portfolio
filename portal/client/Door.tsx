import { useEffect, useRef, useState } from 'react'
import { post } from '../ui/api'
import { Icon, Picture, Problem } from '../ui/parts'
import { still } from '../ui/smooth'
import { LANGS, wrong, type Lang, type T, type Word } from './words'

export const Languages = ({ lang, choose, t }: { lang: Lang; choose: (l: Lang) => void; t: T }) => (
  <label className="languages"><span className="hide">{t('language')}</span>
    <select value={lang} onChange={(e) => choose(e.target.value as Lang)}>{LANGS.map(([l, name]) => <option key={l} value={l} lang={l}>{name}</option>)}</select>
  </label>
)

/** The first thing a new client sees. Each language is written in itself, so no one needs English to choose. */
export const FirstLanguage = ({ choose }: { choose: (l: Lang) => void }) => (
  <main className="shut">
    <Picture of="client-login" />
    <section className="door-card first">
      <h1 className="hide">Choose your language</h1>
      {LANGS.map(([l, name, english]) => <button key={l} type="button" lang={l} aria-label={`${name}, ${english}`} onClick={() => choose(l)}>{name}<Arrow /></button>)}
    </section>
  </main>
)

/** One arrow leaves as the next one arrives. */
export const Arrow = () => <span className="relay" aria-hidden="true"><Icon name="arrow" /><Icon name="arrow" /></span>

// Where the camera goes as the page is scrolled: a point on the island (0 to 1 across and down) and how close to fly.
const STOPS: [number, number, number][] = [[0.6, 0.5, 1], [0.655, 0.47, 2], [0.43, 0.24, 2.1], [0.77, 0.7, 1.9], [0.74, 0.25, 1.9]]
const TELLS: [Word, Word, string][] = [['t1_h', 't1_p', 'website'], ['t2_h', 't2_p', 'progress'], ['t3_h', 't3_p', 'payments'], ['t4_h', 't4_p', 'visits']]

/** Flies the camera over the moving island from one stop to the next, as far as the page is scrolled. */
function useFlight() {
  const sky = useRef<HTMLDivElement>(null), page = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = sky.current!, calm = still()
    let asked = 0
    const draw = () => {
      asked = 0
      const W = innerWidth, H = el.parentElement!.clientHeight, wide = W >= 900
      const parts = [...page.current!.querySelectorAll<HTMLElement>('[data-stop]')].map((p) => p.offsetTop)
      let i = 0
      while (i < parts.length - 2 && scrollY >= parts[i + 1]) i++
      let k = Math.min(1, Math.max(0, (scrollY - parts[i]) / (parts[i + 1] - parts[i])))
      k = calm ? Math.round(k) : k * k * (3 - 2 * k)
      const mix = (n: 0 | 1 | 2) => STOPS[i][n] + (STOPS[i + 1][n] - STOPS[i][n]) * k
      const cover = Math.max(W / 1920, H / 1080), away = STOPS[i][2] === 1 ? 1 - k : 0
      // Rise a little in the middle of each flight, the way a bird would.
      const z = cover * (1 + (mix(2) - 1) * (wide ? 1 : 0.45)) * (1 - (calm || away ? 0 : 0.14 * Math.sin(Math.PI * k)))
      const w = 1920 * z, h = 1080 * z
      const px = (wide ? 0.66 : 0.5) - away * (wide ? 0.3 : 0), py = wide ? 0.5 : 0.3
      const x = Math.min(0, Math.max(W - w, px * W - mix(0) * w)), y = Math.min(0, Math.max(H - h, py * H - mix(1) * h))
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`
    }
    const ask = () => { asked ||= requestAnimationFrame(draw) }
    draw()
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
    return () => { cancelAnimationFrame(asked); removeEventListener('scroll', ask); removeEventListener('resize', ask) }
  }, [])
  return { sky, page }
}

export function Door({ t, lang, choose, demo, onIn }: { t: T; lang: Lang; choose: (l: Lang) => void; demo: any; onIn: () => Promise<void> }) {
  const [phone, setPhone] = useState(''), [code, setCode] = useState('')
  const [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(null)
  const { sky, page } = useFlight()
  const to = (top: number) => scrollTo({ top, behavior: still() ? 'auto' : 'smooth' })
  return (
    <main className="door" ref={page}>
      <div className="sky"><div ref={sky}><Picture of="client-login" /></div></div>
      <section className="door-first" data-stop>
        <div className="door-card">
          <Languages lang={lang} choose={choose} t={t} />
          <h1>{t('door_h')}</h1>
          <form className="stack" aria-label={t('signin_h')} onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true); setFault(null)
            try { await post('client.signin', { phone, code }); scrollTo(0, 0); await onIn() } catch (x) { setFault(x) } finally { setBusy(false) }
          }}>
            <label className="f"><span>{t('phone')}</span><input type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
            <label className="f"><span>{t('code')}</span><input className="code" autoComplete="current-password" autoCapitalize="characters" autoCorrect="off" spellCheck={false} required value={code} onChange={(e) => setCode(e.target.value)} /></label>
            <Problem>{fault ? wrong(t, fault) : null}</Problem>
            <button className="b b-main" aria-busy={busy} disabled={busy}>{busy ? t('signing') : t('signin')}</button>
          </form>
          <p className="help">{t('lost')}</p>
          {demo && <p className="demo">{t('demo', demo)} <button type="button" onClick={() => { setPhone(demo.phone); setCode(demo.code) }}>{t('demo_fill')}</button></p>}
          <button type="button" className="more" onClick={() => to(page.current!.querySelectorAll<HTMLElement>('[data-stop]')[1].offsetTop)}>{t('door_more')}<Icon name="down" /></button>
        </div>
      </section>
      {TELLS.map(([h, p, tone], i) => (
        <section key={h} className="tell" data-stop>
          <div data-place={tone}><h2>{t(h)}</h2><p>{t(p)}</p>{i === TELLS.length - 1 && <button type="button" className="b b-plain" onClick={() => to(0)}>{t('signin')}</button>}</div>
        </section>
      ))}
    </main>
  )
}
