import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PLACES } from '../../src/data/island'
import { still } from './smooth'

// The home page's island, moving, with places you can point at. The film is never drawn bigger than the screen
// can show it sharply, unless the frame itself is bigger, and moving to another place slides it without zooming.

// The island keeps the time of whoever is looking. `?time=night` (or morning, day, sunset) shows one on purpose.
type Time = 'morning' | 'day' | 'sunset' | 'night'
const timeNow = (): Time => {
  const asked = new URLSearchParams(location.search).get('time')
  if (asked === 'morning' || asked === 'day' || asked === 'sunset' || asked === 'night') return asked
  const h = new Date().getHours()
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'sunset' : 'night'
}
// Windows and lamps in the film, in its own 1920 by 1080: [x, y, width, height]. A lamp is square and glows wider.
const LIT: [number, number, number, number][] = [
  [600, 420, 30, 66], [819, 305, 20, 26], [864, 307, 20, 26], [869, 368, 10, 34], [372, 283, 14, 30],
  [1090, 462, 22, 16], [1264, 494, 26, 18], [1366, 490, 24, 16], [1410, 478, 24, 16], [1452, 466, 22, 16],
  [1380, 552, 20, 56], [1424, 538, 20, 52], [1466, 526, 18, 48], [1060, 500, 88, 70], [1222, 526, 100, 86],
  [1250, 262, 8, 16], [1300, 232, 8, 16], [1296, 318, 8, 16], [1340, 296, 8, 16], [1388, 330, 8, 16], [1440, 300, 8, 16],
  [1470, 262, 8, 16], [1500, 322, 8, 16], [1548, 332, 8, 16], [1352, 340, 22, 36], [1630, 566, 10, 18], [408, 718, 60, 40],
]
const LAMPS: Pt[] = [[1719, 203], [1611, 401], [1352, 636]]

export type Spot = 'plaza' | 'foundry' | 'summit' | 'clock' | 'lighthouse' | 'harbour' | 'lab' | 'citadel' | 'house'
type Pt = [number, number]
const AT = Object.fromEntries(PLACES.map((p) => { const a = p.at ?? [50, 50], b = p.end ?? a; return [p.id, [(a[0] + b[0]) / 200, (a[1] + b[1]) / 200] as Pt] })) as Record<Spot, Pt>
export const hostOf = (s: Spot) => PLACES.find((p) => p.id === s)!.host

/** The time of day, kept up to date while the page is open. */
export function useTime() {
  const [time, setTime] = useState(timeNow)
  useEffect(() => { const id = setInterval(() => setTime(timeNow()), 60_000); return () => clearInterval(id) }, [])
  return time
}

type Props = {
  focus?: Spot | Pt; close?: boolean; className?: string; children?: ReactNode
  pins?: { spot: Spot; label: string; on?: boolean; go?: () => void }[]
  routes?: Spot[]                 // paths drawn from the middle of the island, with a light running along each
  say?: { spot: Spot; line: string } | null
}

export function Isle({ focus = [0.52, 0.5], close, className = '', pins = [], routes = [], say, children }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Pt>([0, 0])
  const time = useTime()
  const [moves] = useState(() => !still() && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData)
  useEffect(() => {
    const el = frame.current!
    const read = () => setSize([el.clientWidth, el.clientHeight])
    read()
    const o = new ResizeObserver(read); o.observe(el)
    return () => o.disconnect()
  }, [])
  const [fw, fh] = size, [fx, fy] = typeof focus === 'string' ? AT[focus] : focus
  const cover = Math.max(fw, (fh * 16) / 9)
  const w = close ? Math.max(cover, Math.min(1920 / (devicePixelRatio || 1), fw * 1.9)) : cover, h = (w * 9) / 16
  const left = Math.min(0, Math.max(fw - w, fw / 2 - fx * w)), top = Math.min(0, Math.max(fh - h, fh / 2 - fy * h))
  const put = ([x, y]: Pt): Pt => [left + x * w, top + y * h]
  const inside = ([x, y]: Pt) => x > 8 && x < fw - 8 && y > 8 && y < fh - 8
  const from = AT.plaza
  const bubble = say && put(AT[say.spot]), host = say && hostOf(say.spot)
  const below = !!bubble && bubble[1] < 150
  return (
    <div ref={frame} className={`isle ${className}`} data-time={time}>
      {fw > 0 && (
        <div className="isle-stage" style={{ width: w, height: h, transform: `translate3d(${left}px, ${top}px, 0)` }}>
          {moves
            ? <video src="/video/island-loop.mp4" poster="/video/island-end.jpg" autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
            : <img src="/video/island-end.jpg" alt="" />}
          {time !== 'day' && <div className="sky" />}
          {time === 'night' && (
            <svg className="lamps" viewBox="0 0 1920 1080" aria-hidden="true">
              <defs><radialGradient id="glow"><stop offset="0" stopColor="#ffd57a" stopOpacity=".9" /><stop offset=".35" stopColor="#ffb54a" stopOpacity=".45" /><stop offset="1" stopColor="#ff9a2e" stopOpacity="0" /></radialGradient></defs>
              {LIT.map(([x, y, w, h], n) => <g key={n}><ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 1.5} ry={h * 1.1} fill="url(#glow)" /><rect x={x} y={y} width={w} height={h} rx={w / 2.4} fill="#ffd98c" opacity={w > 50 ? 0.35 : 0.85} /></g>)}
              {LAMPS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="60" fill="url(#glow)" />)}
              {Array.from({ length: 40 }, (_, n) => <circle key={`s${n}`} className="star" cx={(n * 397) % 1900 + 10} cy={(n * 53) % 130 + 8} r={n % 5 ? 1.6 : 2.6} fill="#fff6dc" style={{ animationDelay: `${(n % 7) * -0.6}s` }} />)}
            </svg>
          )}
          {routes.length > 0 && (
            <svg className="routes" viewBox="0 0 1600 900" aria-hidden="true">
              {routes.map((r) => {
                const [x1, y1] = [from[0] * 1600, from[1] * 900], [x2, y2] = [AT[r][0] * 1600, AT[r][1] * 900]
                const d = `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 120} ${x2} ${y2}`
                return <g key={r}><path className="way" d={d} pathLength={1} /><path className="spark" d={d} pathLength={1} /></g>
              })}
            </svg>
          )}
        </div>
      )}
      {fw > 0 && pins.map((p) => {
        const at = put(AT[p.spot])
        if (!inside(at)) return null
        const style = { left: at[0], top: at[1] }, flip = at[0] > fw - 130
        const body = <><i /><span>{p.label}</span></>
        return p.go
          ? <button key={p.spot} type="button" className="pin" data-on={p.on || undefined} data-flip={flip || undefined} style={style} onClick={p.go}>{body}</button>
          : <b key={p.spot} className="pin" data-on={p.on || undefined} data-flip={flip || undefined} style={style}>{body}</b>
      })}
      {fw > 0 && bubble && host && (
        <div key={say.spot + say.line} className="say" data-below={below || undefined} role="note"
          style={{ left: Math.min(fw - 128, Math.max(128, bubble[0])), top: Math.min(fh - (below ? 120 : 8), Math.max(below ? 8 : 120, bubble[1])) }}>
          <p>{say.line}</p>
          <span>{host.name}, {host.role.toLowerCase()}</span>
        </div>
      )}
      {children}
    </div>
  )
}
