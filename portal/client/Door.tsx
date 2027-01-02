import { useEffect, useRef, useState, type ReactNode } from 'react'
import { post } from '../ui/api'
import { hostOf, Isle, type Spot } from '../ui/Isle'
import { Icon, Problem } from '../ui/parts'
import { still } from '../ui/smooth'
import { t, wrong, type Word } from './words'

/** A headline in the site's two voices: plain, with *the words between stars* in the italic accent. */
export const Title = ({ children }: { children: string }) => <>{children.split('*').map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p))}</>

/** One arrow leaves as the next one arrives. */
export const Arrow = () => <span className="relay" aria-hidden="true"><Icon name="arrow" /><Icon name="arrow" /></span>

const Frame = ({ children }: { children: ReactNode }) => (
  <figure className="example" aria-label={t('eg_label')}><div className="bar" aria-hidden="true"><i /><i /><i /></div><div className="inside">{children}</div></figure>
)

// Each step of the story lights one place and shows the thing it is about actually happening.
const STEPS: { spot: Spot; h: Word; p: Word; say: Word; show: ReactNode }[] = [
  { spot: 'foundry', h: 't1_h', p: 't1_p', say: 'say_website', show: (
    <Frame><b>{t('eg_site')}</b><small>{t('eg_field')}</small><p className="retype"><s>{t('eg_was')}</s><span>{t('eg_now')}</span></p></Frame>) },
  { spot: 'summit', h: 't2_h', p: 't2_p', say: 'say_progress', show: (
    <Frame><ol className="fill">{(['s_plan', 's_design', 's_build', 's_review', 's_live'] as Word[]).map((w, i) => <li key={w} style={{ ['--i' as string]: i }}><i><Icon name="tick" /></i>{t(w)}</li>)}</ol></Frame>) },
  { spot: 'harbour', h: 't3_h', p: 't3_p', say: 'say_payments', show: (
    <Frame><p className="bill"><span>{t('eg_bill')}</span><b>₹2,500</b></p><p className="flip"><span>{t('eg_agreed')}</span><span>{t('eg_paid')}</span></p></Frame>) },
  { spot: 'citadel', h: 't4_h', p: 't4_p', say: 'say_check', show: (
    <Frame><small>{t('eg_field')}</small><b>{t('eg_now')}</b><p className="flip"><span>{t('waiting')}</span><span>{t('live')}</span></p></Frame>) },
]

/** Which step is in the middle of the screen (0 is the sign-in). */
function useStep() {
  const page = useRef<HTMLElement>(null)
  const [step, setStep] = useState(0)
  useEffect(() => {
    const parts = [...page.current!.querySelectorAll<HTMLElement>('[data-step]')]
    const o = new IntersectionObserver((seen) => { for (const e of seen) if (e.isIntersecting) { e.target.setAttribute('data-seen', ''); setStep(Number((e.target as HTMLElement).dataset.step)) } }, { rootMargin: '-64% 0px -35% 0px' })
    parts.forEach((p) => o.observe(p))
    return () => o.disconnect()
  }, [])
  return { page, step }
}

export function Door({ demo, out, onIn }: { demo: any; out?: boolean; onIn: () => Promise<void> }) {
  const [phone, setPhone] = useState(''), [code, setCode] = useState('')
  const [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(out ? { code: 'signed_out' } : null)
  const { page, step } = useStep()
  const now = step ? STEPS[step - 1] : null
  const to = (el: Element | null | undefined) => el?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: matchMedia('(min-width: 60rem)').matches ? 'center' : 'start' })
  return (
    <main className="door" ref={page}>
      <header className="top"><a className="mark" href="/">b<i>.</i></a><a href="/">{t('built_more')}</a></header>
      <div className="door-isle">
        <Isle focus={now ? now.spot : [0.52, 0.5]}
          pins={STEPS.map((s, i) => ({ spot: s.spot, label: hostOf(s.spot).name, on: step === i + 1, go: () => to(page.current?.querySelector(`[data-step="${i + 1}"] > div`)) }))}
          routes={STEPS.slice(0, step).map((s) => s.spot)}
          say={now ? { spot: now.spot, line: t(now.say) } : { spot: 'plaza', line: t('say_door') }} />
      </div>
      <div className="door-story">
        <section className="door-first" data-step="0">
          <div className="door-card">
            <h1><Title>{t('door_h')}</Title></h1>
            <p className="sub">{t('signin_p')}</p>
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
            <button type="button" className="more" onClick={() => to(page.current?.querySelector('[data-step="1"] > div'))}>{t('door_more')}<Icon name="down" /></button>
          </div>
        </section>
        {STEPS.map((s, i) => (
          <section key={s.h} className="tell" data-step={i + 1}>
            <div>
              <h2>{t(s.h)}</h2><p>{t(s.p)}</p>
              {s.show}
              {i === STEPS.length - 1 && <button type="button" className="b b-main" onClick={() => scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' })}>{t('signin')}</button>}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
