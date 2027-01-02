import { useEffect, useRef, useState, type CSSProperties } from 'react'
import qrcode from 'qrcode-generator'
import { PrintSheet } from '../ui/Invoice'
import { post } from '../ui/api'
import { Act, Icon, Value } from '../ui/parts'
import { PLACES, type PlaceId } from './places'
import { wrong, type T } from './words'

// ---------------------------------------------------------------- the first visit

type Stop = Exclude<PlaceId, 'home'>
const STOPS = Object.keys(PLACES) as Stop[]
const remembered = (k: string) => { try { return localStorage.getItem(k) } catch { return '1' } }
const remember = (k: string) => { try { localStorage.setItem(k, '1') } catch { /* private browsing: it shows again next time */ } }

/** Jr walks a new client round the island, once on each phone. */
export function useTour(client: string) {
  const key = `tour-${client}`
  const [at, setAt] = useState(() => (remembered(key) ? -1 : 0))
  const end = () => { remember(key); setAt(-1) }
  return { at, stop: at >= 0 ? STOPS[at] : null, next: () => (at + 1 < STOPS.length ? setAt(at + 1) : end()), end }
}

export function Tour({ tour, t }: { tour: ReturnType<typeof useTour>; t: T }) {
  if (!tour.stop) return null
  const last = tour.at === STOPS.length - 1
  return (
    <aside className="tour" aria-live="polite">
      <p key={tour.stop}><b>{t(PLACES[tour.stop].word)}</b><small>{t('tour_count', { n: tour.at + 1, all: STOPS.length })}</small></p>
      <span className="row">
        {!last && <button type="button" className="b b-quiet" onClick={tour.end}>{t('tour_skip')}</button>}
        <button type="button" className="b b-main" onClick={tour.next}>{t(last ? 'tour_done' : 'tour_next')}</button>
      </span>
    </aside>
  )
}

// ---------------------------------------------------------------- pictures to share

const W = 1080, H = 1350
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

/** Draws a card over the island and hands it to the phone's share menu, or saves it. */
async function card(name: string, text: string, draw: (c: CanvasRenderingContext2D) => void) {
  await document.fonts.ready
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H })
  const c = canvas.getContext('2d')!
  c.fillStyle = '#f4ede5'; c.fillRect(0, 0, W, H)
  const island = await load('/video/island-end.jpg')
  c.drawImage(island, (island.width - island.height * (W / 600)) / 2, 0, island.height * (W / 600), island.height, 0, 0, W, 600)
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  draw(c)
  const blob = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), 'image/png'))
  const file = new File([blob], `${name}.png`, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], text }).catch(() => {})
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
const line = (c: CanvasRenderingContext2D, words: string, y: number, font: string, colour: string, x = W / 2) => { c.font = `${font}, system-ui, sans-serif`; c.fillStyle = colour; c.fillText(words, x, y, W - 120) }

export function Report({ data, site, t }: { data: any; site: any; t: T }) {
  const sum = (k: string) => data.stats.filter((s: any) => s.site_id === site.id).reduce((n: number, s: any) => n + Number(s[k]), 0)
  const figures: [number, string][] = [
    [sum('visits'), t('report_visits')], [sum('enquiries'), t('report_calls')],
    [data.changes.filter((c: any) => c.site_id === site.id && c.status === 'approved').length, t('report_changes')],
  ]
  const make = () => card('last-30-days', data.client.name, (c) => {
    line(c, data.client.name, 700, '700 60px Onest', '#2a201c')
    line(c, t('report_h'), 765, 'italic 48px "Instrument Serif"', '#b0532f')
    figures.forEach(([n, word], i) => { line(c, n.toLocaleString('en-IN'), 930 + i * 130, '700 96px Onest', '#2a201c', W * 0.3); c.textAlign = 'left'; line(c, word, 912 + i * 130, '40px Onest', '#6f5d55', W * 0.48); c.textAlign = 'center' })
    line(c, t('report_by'), 1300, '30px Onest', '#6f5d55')
  })
  return (
    <section className="panel report">
      <h2>{t('report_h')}</h2>
      <dl>{figures.map(([n, word]) => <div key={word}><dt>{word}</dt><dd>{n.toLocaleString('en-IN')}</dd></div>)}</dl>
      <button type="button" className="b" onClick={make}>{t('report_share')}</button>
    </section>
  )
}

/** For two weeks after the site goes live. */
export function LaunchDay({ data, site, t }: { data: any; site: any; t: T }) {
  const done = data.stages.find((s: any) => s.site_id === site?.id && s.title.toLowerCase() === 'live' && s.state === 'done')
  const fresh = done?.done_on && Date.now() - Date.parse(done.done_on) < 14 * 86_400_000
  if (!site || !(fresh || new URLSearchParams(location.search).has('launch'))) return null
  const url = site.live_url ?? ''
  const share = () => card('we-are-online', t('launch_text', { name: data.client.name, url }), (c) => {
    line(c, data.client.name, 800, '700 76px Onest', '#2a201c')
    line(c, t('launch_card'), 920, 'italic 120px "Instrument Serif"', '#b0532f')
    line(c, url.replace(/^https?:\/\//, ''), 1080, '600 44px Onest', '#2a201c')
    line(c, t('report_by'), 1300, '30px Onest', '#6f5d55')
  })
  return (
    <section className="panel launch">
      <Works />
      <h2>{t('launch_h').split('*').map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p))}</h2>
      <p>{t('launch_p')}</p>
      <button type="button" className="b b-main" onClick={share}>{t('launch_share')}</button>
    </section>
  )
}

// ---------------------------------------------------------------- a change said yes to

/** Fireworks that wait until the card is well inside the screen, so nobody misses them. */
function Works() {
  const box = useRef<HTMLDivElement>(null), [on, setOn] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { setOn(true); o.disconnect() } }, { rootMargin: '0px 0px -30% 0px' })
    o.observe(box.current!)
    return () => o.disconnect()
  }, [])
  return <div className="works" ref={box} data-on={on || undefined} aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ '--a': `${(i % 12) * 30}deg`, '--b': Math.floor(i / 12) } as CSSProperties} />)}</div>
}

/** What Bipin approved, before and after, until the client has seen it. */
export function Approved({ data, site, t }: { data: any; site: any; t: T }) {
  const [, again] = useState(0)
  const fresh = data.changes.filter((c: any) => c.site_id === site?.id && c.status === 'approved' && Date.now() - Date.parse(c.decided_at) < 14 * 86_400_000 && !remembered(`seen-${c.id}`))
    .sort((a: any, b: any) => (a.decided_at < b.decided_at ? 1 : -1))
  if (!fresh.length) return null
  const up = (c: any) => data.versions.find((v: any) => v.id === c.version_id)?.status === 'live'
  return (
    <section className="panel launch approved">
      <Works />
      <h2>{t('ok_h').split('*').map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p))}</h2>
      {fresh.slice(0, 3).map((c: any) => {
        const f = data.fields.find((x: any) => x.id === c.field_id)
        if (!f) return null
        return (
          <div className="was-now" key={c.id}>
            <h3>{f.label}</h3>
            <div><small>{t('ok_before')}</small><Value kind={f.kind} value={c.old_value} rules={f.rules} t={t} /></div>
            <div data-now><small>{t('ok_after')}</small><Value kind={f.kind} value={c.new_value} rules={f.rules} t={t} /></div>
            <p className="state" data-state={up(c) ? 'live' : 'waiting'}>{t(up(c) ? 'live' : 'going')}</p>
          </div>
        )
      })}
      <button type="button" className="b b-main" onClick={() => { fresh.forEach((c: any) => remember(`seen-${c.id}`)); again((n) => n + 1) }}>{t('tour_done')}</button>
    </section>
  )
}

// ---------------------------------------------------------------- a few words after launch

export function Review({ data, site, t, load, say }: { data: any; site: any; t: T; load: () => Promise<any>; say: (s: string) => void }) {
  const [text, setText] = useState(''), [show, setShow] = useState(false)
  const launched = data.stages.some((s: any) => s.site_id === site?.id && s.title.toLowerCase() === 'live' && s.state === 'done')
  const mine = data.reviews[0]
  if (!site || !(launched || new URLSearchParams(location.search).has('launch'))) return null
  const words = mine && t(mine.status === 'approved' && mine.may_show ? 'review_approved' : mine.status === 'waiting' ? 'review_waiting' : 'review_declined')
  return (
    <section className="panel review">
      <h2>{t('review_h')}</h2>
      {mine ? <p role="status">{words}</p> : (
        <div className="stack">
          <label className="f"><span>{t('review_label')}</span><textarea rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /><span>{t('review_show')}</span></label>
          <Act kind="main" disabled={!text.trim()} done={t('sent_short')} after={load} run={async () => { try { await post('client.review', { body: text, may_show: show }) } catch (e) { say(wrong(t, e)); return false } }}>{t('review_send')}</Act>
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------- the counter poster

export function Poster({ site, t }: { site: any; t: T }) {
  const [shown, setShown] = useState(false)
  const code = () => { const q = qrcode(0, 'M'); q.addData(site.open_url?.startsWith('/') ? new URL(site.open_url, location.href).href : site.live_url); q.make(); return q.createDataURL(12, 24) }
  return (
    <>
      <button type="button" className="b poster-open" onClick={() => setShown(true)}>{t('qr_open')}</button>
      {shown && (
        <PrintSheet title={`${site.name} poster`} closeWord={t('close')} onClose={() => setShown(false)}>
          <div className="poster">
            <h2>{site.name}</h2>
            <p>{t('qr_scan')}</p>
            <img src={code()} alt={site.live_url} />
            <p className="url">{site.live_url.replace(/^https?:\/\//, '')}</p>
          </div>
        </PrintSheet>
      )}
    </>
  )
}

// ---------------------------------------------------------------- on the home screen

let offer: (Event & { prompt: () => Promise<unknown> }) | null = null
const heard = new Set<() => void>()
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as typeof offer; heard.forEach((f) => f()) })

export function Install({ t }: { t: T }) {
  const [, again] = useState(0), [how, setHow] = useState(false)
  useEffect(() => { const f = () => again((n) => n + 1); heard.add(f); return () => { heard.delete(f) } }, [])
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  if (matchMedia('(display-mode: standalone)').matches || (!offer && !ios)) return null
  return (
    <div className="install">
      <button type="button" className="b" onClick={() => { if (offer) offer.prompt().then(() => { offer = null; again((n) => n + 1) }); else setHow(true) }}><Icon name="down" />{t('install')}</button>
      {how && <p role="status">{t('install_ios')}</p>}
    </div>
  )
}
