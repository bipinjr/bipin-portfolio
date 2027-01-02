import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PLACES } from '../../src/data/island'
import { still } from './smooth'

// The home page's island, moving, with places you can point at. The film is never drawn bigger than the screen
// can show it sharply, unless the frame itself is bigger, and moving to another place slides it without zooming.

export type Spot = 'plaza' | 'foundry' | 'summit' | 'clock' | 'lighthouse' | 'harbour' | 'lab' | 'citadel' | 'house'
type Pt = [number, number]
const AT = Object.fromEntries(PLACES.map((p) => { const a = p.at ?? [50, 50], b = p.end ?? a; return [p.id, [(a[0] + b[0]) / 200, (a[1] + b[1]) / 200] as Pt] })) as Record<Spot, Pt>
export const hostOf = (s: Spot) => PLACES.find((p) => p.id === s)!.host

type Props = {
  focus?: Spot | Pt; close?: boolean; className?: string; children?: ReactNode
  pins?: { spot: Spot; label: string; on?: boolean; go?: () => void }[]
  routes?: Spot[]                 // paths drawn from the middle of the island, with a light running along each
  say?: { spot: Spot; line: string } | null
}

export function Isle({ focus = [0.52, 0.5], close, className = '', pins = [], routes = [], say, children }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Pt>([0, 0])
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
    <div ref={frame} className={`isle ${className}`}>
      {fw > 0 && (
        <div className="isle-stage" style={{ width: w, height: h, transform: `translate3d(${left}px, ${top}px, 0)` }}>
          {moves
            ? <video src="/video/island-loop.mp4" poster="/video/island-end.jpg" autoPlay muted loop playsInline preload="auto" aria-hidden="true" />
            : <img src="/video/island-end.jpg" alt="" />}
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
