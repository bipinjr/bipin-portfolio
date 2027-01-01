import { useCallback, useEffect, useMemo, useState } from 'react'
import { get, post } from '../ui/api'
import { Act, Picture, Problem } from '../ui/parts'
import { smooth } from '../ui/smooth'
import { isLang } from '../shared/fields'
import { Dashboard } from './Dashboard'
import { Door, FirstLanguage } from './Door'
import { learn, speak, wrong, type Lang } from './words'

const KEY = 'client-language'
const stored = (): Lang | null => { try { const l = localStorage.getItem(KEY); return isLang(l) ? l : null } catch { return null } }

export default function App() {
  const [lang, setLang] = useState<Lang>('en'), [chosen, setChosen] = useState(() => !!stored())
  const [data, setData] = useState<any>(null)
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'off' | 'error'>('loading')
  const [demo, setDemo] = useState<any>(null)
  const [fault, setFault] = useState<unknown>(null)
  const t = useMemo(() => speak(lang), [lang])

  const choose = useCallback(async (l: Lang, save = true) => {
    await learn(l)
    smooth(() => { setLang(l); setChosen(true) })
    document.documentElement.lang = l
    try { localStorage.setItem(KEY, l) } catch { /* private window */ }
    if (save) post('client.language', { language: l }).catch(() => {})
  }, [])
  const load = useCallback(async () => {
    try {
      const h = await get('client.home')
      smooth(() => { setData(h); setState('in') }, state !== 'in')
      return h
    } catch (e: any) {
      if (e.code === 'signed_out') {
        const s = await get('status').catch(() => null)
        setDemo(s?.demo?.client ?? null)
        smooth(() => { setData(null); setState('out') })
      } else if (e.code === 'not_open') setState('off')
      else { setFault(e); setState((s) => (s === 'in' ? s : 'error')); if (state === 'in') throw e }
    }
  }, [state])
  /** Shows a change at once. The next load brings what the server really has. */
  const put = useCallback((change: (d: any) => void) => setData((d: any) => { const n = structuredClone(d); change(n); return n }), [])

  useEffect(() => {
    (async () => {
      const l = stored()
      if (l) { await learn(l); setLang(l); document.documentElement.lang = l }
      const h = await load()
      if (h?.me && h.me.language !== l) await choose(h.me.language, false)
    })()
  }, [])

  // Look again every few seconds while something is on its way to the site, less often while something waits for Bipin,
  // and whenever the client comes back to this page.
  const moving = data?.versions.some((v: any) => v.status === 'sent' || v.status === 'sending')
  const waiting = data?.changes.some((c: any) => c.status === 'waiting')
  useEffect(() => {
    if (state !== 'in') return
    const look = () => { if (document.visibilityState === 'visible') load().catch(() => {}) }
    const i = moving || waiting ? setInterval(look, moving ? 5000 : 20_000) : 0
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', look) }
  }, [state, moving, waiting, load])

  if (state === 'loading') return <Waiting />
  if (state === 'off') return <main className="shut"><Picture of="client-login" /><section className="door-card"><h1>{t('not_open')}</h1></section></main>
  if (state === 'error') return <main className="shut"><Picture of="client-login" /><section className="door-card"><Problem>{wrong(t, fault)}</Problem><Act run={load}>{t('retry')}</Act></section></main>
  if (state === 'out') return chosen
    ? <Door t={t} lang={lang} choose={(l) => choose(l, false)} demo={demo} onIn={async () => { const h = await load(); if (h?.me && h.me.language !== lang) await choose(lang) }} />
    : <FirstLanguage choose={(l) => choose(l, false)} />
  return <Dashboard t={t} lang={lang} choose={choose} data={data} load={load} put={put} onOut={async () => { await post('client.signout').catch(() => {}); history.replaceState(null, '', location.pathname); await load() }} />
}

/** The shape of the first screen, so nothing jumps when the real one takes its place. */
const Waiting = () => (
  <div className="desk" data-place="home" aria-busy="true">
    <div className="side" />
    <main className="home ghost"><div className="hero" /><div className="panel" />{[1, 2, 3, 4].map((n) => <div key={n} className="card" />)}</main>
  </div>
)
