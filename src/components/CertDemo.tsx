import { useEffect, useRef, useState } from 'react'
import { calm } from './motion'

// A small working model of the n8n certificate workflow (projects.ts, fdp-certificate-automation):
// a sheet of names goes in, each name lands on the certificate, and each one is marked as emailed.
// Everything happens in the page. Nothing is sent and nothing typed here is kept.

const OTHERS = ['Asha Rao', 'Imran Sheikh', 'Meera Nair']
const STEP = 1150
type Status = 'Waiting' | 'Made' | 'Emailed'

export default function CertDemo() {
  const [you, setYou] = useState('')
  const names = [you.trim() || 'Your name', ...OTHERS]
  const [at, setAt] = useState(0) // the row on the certificate
  const [status, setStatus] = useState<Status[]>(names.map(() => 'Waiting'))
  const [running, setRunning] = useState(false)
  const timers = useRef<number[]>([])
  const done = !running && status.every((s) => s === 'Emailed')

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const mark = (i: number, s: Status) => setStatus((list) => list.map((x, k) => (k === i ? s : x)))
  const run = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    if (calm()) {
      setAt(0)
      return setStatus(names.map(() => 'Emailed'))
    }
    setRunning(true)
    setStatus(names.map(() => 'Waiting'))
    const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))
    names.forEach((_, i) => {
      later(i * STEP, () => {
        setAt(i)
        mark(i, 'Made')
      })
      later(i * STEP + STEP * 0.65, () => mark(i, 'Emailed'))
    })
    later(names.length * STEP, () => {
      setAt(0) // finish on the visitor's own certificate
      setRunning(false)
    })
  }

  return (
    <div className="certdemo">
      <div className="certdemo-sheet">
        <label className="block text-sm font-semibold" htmlFor="certdemo-you">
          Add your name to the sheet
        </label>
        <input
          id="certdemo-you"
          className="field mt-1"
          value={you}
          maxLength={28}
          disabled={running}
          autoComplete="off"
          onChange={(e) => {
            setYou(e.target.value)
            setAt(0)
            setStatus(names.map(() => 'Waiting'))
          }}
        />
        <ul className="mt-3 divide-y divide-rule">
          {names.map((n, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-2">
              <span className={`min-w-0 truncate transition-colors duration-300 ${running && i === at ? 'font-semibold' : ''}`}>{n}</span>
              <span className="certdemo-status" data-s={status[i]}>
                {status[i]}
              </span>
            </li>
          ))}
        </ul>
        <button type="button" className="pill pill-dark mt-4 w-full justify-center" onClick={run} disabled={running}>
          {running ? `Working on ${at + 1} of ${names.length}` : done ? 'Run it again' : `Send all ${names.length}`}
        </button>
        <p className="mt-2 text-sm text-muted" role="status">
          {done ? `${names.length} certificates, one press.` : 'A demo: no email leaves this page.'}
        </p>
      </div>
      <div className="certdemo-paper-box">
        <div className="certdemo-paper">
          <p className="certdemo-title">Certificate of participation</p>
          <p className="certdemo-small">This is to certify that</p>
          <p key={at} className="certdemo-name">
            {names[at]}
          </p>
          <p className="certdemo-small">took part in the sample workshop</p>
          <span className="certdemo-seal" aria-hidden="true">
            Sample
          </span>
        </div>
      </div>
    </div>
  )
}
