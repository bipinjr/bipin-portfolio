import { useCallback, useEffect, useRef, useState } from 'react'
import { get, post } from '../ui/api'
import { Isle } from '../ui/Isle'
import { Act, Opening, Problem } from '../ui/parts'
import { smooth } from '../ui/smooth'
import { Dashboard } from './Dashboard'
import { Door } from './Door'
import { t, wrong } from './words'

export default function App() {
  const [data, setData] = useState<any>(null)
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'off' | 'error'>('loading')
  const [demo, setDemo] = useState<any>(null)
  const [fault, setFault] = useState<unknown>(null)
  const leaving = useRef(false), [thrown, setThrown] = useState(false) // signed out on purpose, or by the server

  const load = useCallback(async () => {
    try {
      const h = await get('client.home')
      smooth(() => { setData(h); setState('in') }, state !== 'in')
    } catch (e: any) {
      if (e.code === 'signed_out') {
        const s = await get('status').catch(() => null)
        setDemo(s?.demo?.client ?? null)
        const forced = state === 'in' && !leaving.current // read now: the screen changes a moment later
        smooth(() => { setThrown(forced); setData(null); setState('out') }, true, () => scrollTo(0, 0))
        leaving.current = false
      } else if (e.code === 'not_open') setState('off')
      else { setFault(e); setState((s) => (s === 'in' ? s : 'error')); if (state === 'in') throw e }
    }
  }, [state])
  /** Shows a change at once. The next load brings what the server really has. */
  const put = useCallback((change: (d: any) => void) => setData((d: any) => { const n = structuredClone(d); change(n); return n }), [])

  useEffect(() => { load() }, [])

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
  if (state === 'off') return <Shut><h1>{t('not_open')}</h1></Shut>
  if (state === 'error') return <Shut><Problem>{wrong(t, fault)}</Problem><Act run={load}>{t('retry')}</Act></Shut>
  if (state === 'out') return <Door demo={demo} out={thrown} onIn={load} />
  return <Dashboard data={data} load={load} put={put} onOut={async () => { leaving.current = true; await post('client.signout').catch(() => {}); history.replaceState(null, '', location.pathname); await load() }} />
}

const Shut = ({ children }: { children: React.ReactNode }) => <main className="shut"><Isle /><section className="door-card">{children}</section></main>

/** The shape of the first screen, so nothing jumps when the real one takes its place. */
const Waiting = () => (
  <div className="desk" aria-busy="true">
    <header className="top"><span className="mark">b<i>.</i></span></header>
    <Opening text={t('loading')} />
    <main className="home ghost"><div className="hero-isle" /><div className="panel" />{[1, 2, 3].map((n) => <div key={n} className="card" />)}</main>
  </div>
)
