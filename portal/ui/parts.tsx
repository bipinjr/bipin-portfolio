import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { limitOf, type Kind, type Photo, type Rules } from '../shared/fields'
import type { T } from '../client/words'
import { photoUrl, send, shrink, when } from './api'
import { SCENES, type Scene } from './pictures'
import { still } from './smooth'

/** An area's island, moving where the phone allows it. */
export function Picture({ of, className }: { of: keyof typeof SCENES; className?: string }) {
  const p: Scene = SCENES[of]
  const [moves] = useState(() => !!p.video && !still() && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData)
  const shared = { className: `picture ${className ?? ''}`, style: { objectPosition: p.at } }
  return moves ? <video {...shared} src={p.video} poster={p.still} autoPlay muted loop playsInline aria-hidden="true" /> : <img {...shared} src={p.still} alt="" />
}

const PATHS = {
  home: 'M4 11.5 12 5l8 6.5M6.5 10v9h11v-9', website: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', progress: 'M5 21V4M5 5h12l-3 4 3 4H5', needs: 'M5 12l5 5L20 7', visits: 'M5 20v-6M12 20V5M19 20v-9', payments: 'M7 5h11M7 9h11M7 13h3c6 0 6-8 0-8M8 13l7 7', ask: 'M12 5v14M5 12h14',
  arrow: 'M5 12h14M13 6l6 6-6 6', back: 'M19 12H5M11 6l-6 6 6 6', down: 'M12 5v14M6 13l6 6 6-6', tick: 'M5 12.5l4.5 4.5L19 7.5',
}
export const Icon = ({ name }: { name: keyof typeof PATHS }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>

/** A button that shows it is working and cannot be pressed twice. With `done`, it turns into that word once the work
 *  has succeeded, then runs `after`. Return false from `run` when it failed. */
export function Act({ run, children, kind = 'plain', busy, disabled, done, after }: { run: () => Promise<unknown> | void; children: ReactNode; kind?: 'main' | 'plain' | 'quiet' | 'bad'; busy?: string; disabled?: boolean; done?: string; after?: () => unknown }) {
  const [on, setOn] = useState<'' | 'busy' | 'done'>('')
  const here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  return (
    <button type="button" className={`b b-${kind}`} disabled={disabled && !on} aria-busy={on === 'busy'} data-done={on === 'done' || undefined} onClick={async () => {
      if (on) return
      setOn('busy')
      try {
        if ((await run()) !== false && done && here.current) { setOn('done'); await new Promise((r) => setTimeout(r, 1100)) ; await after?.() }
      } finally { if (here.current) setOn('') }
    }}>{on === 'done' ? <span className="was" role="status"><Icon name="tick" />{done}</span> : on && busy ? busy : children}</button>
  )
}

/** For things that are hard to take back: press and hold. A keyboard or a screen reader presses it once. */
export function Hold({ run, children }: { run: () => void; children: ReactNode }) {
  const [on, setOn] = useState(false)
  const timer = useRef(0)
  const stop = () => { clearTimeout(timer.current); setOn(false) }
  useEffect(() => stop, [])
  return (
    <button type="button" className="b b-bad hold" data-on={on || undefined} onContextMenu={(e) => e.preventDefault()} onPointerLeave={stop} onPointerUp={stop} onPointerCancel={stop}
      onPointerDown={(e) => { if (e.button) return; setOn(true); timer.current = window.setTimeout(() => { setOn(false); run() }, 900) }} onClick={(e) => { if (e.detail === 0) run() }}>{children}</button>
  )
}

/** Slides up on a phone and in from the side on a wide screen. Escape and the back button of the browser dialog close it. */
export function Sheet({ title, onClose, children, closeWord = 'Close' }: { title: string; onClose: () => void; children: ReactNode; closeWord?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="sheet-in">
        <header><h2 id={id}>{title}</h2><button type="button" className="b b-quiet" onClick={onClose}>{closeWord}</button></header>
        {children}
      </div>
    </dialog>
  )
}

/** Shown while the first screen is on its way. The second line comes only when it takes a while. The same words are
 *  in the page itself, so they are there before any of this code is. */
export const Opening = ({ text }: { text: string }) => <div className="opening" role="status"><p>{text}</p><i /><small>Still opening. The first visit takes a little longer.</small></div>

/** A short message at the bottom that leaves by itself. */
export function Toast({ text, onGone }: { text: string; onGone: () => void }) {
  useEffect(() => { const t = setTimeout(onGone, 5000); return () => clearTimeout(t) }, [text])
  return <p className="toast" role="status">{text}</p>
}

export const Problem = ({ children }: { children: ReactNode }) => (children ? <p className="problem" role="alert">{children}</p> : null)

// ---------------------------------------------------------------- showing and editing one item

export type Field = { id: string; site_id: string; key: string; label: string; help: string; section: string; kind: Kind; rules: Rules; value: any }

export function Value({ kind, value, rules, t, admin, short }: { kind: Kind; value: any; rules?: Rules; t: T; admin?: boolean; short?: boolean }) {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)) return <span className="faint">{t('empty_value')}</span>
  if (kind === 'photo') return <img loading="lazy" className={short ? 'thumb' : 'shot'} src={photoUrl(value, admin)} alt={value.alt ?? ''} />
  if (kind === 'photo_list') return short ? <span>{t('photos_n', { n: value.length })}</span> : <span className="shots">{value.map((p: Photo, i: number) => <img key={i} className="thumb" src={photoUrl(p, admin)} alt={p.alt ?? ''} />)}</span>
  if (kind === 'offer') return value.text ? <span>{value.text}<small className="when">{when(value.from)} {t('offer_to')} {when(value.to)}</small></span> : <span className="faint">{t('offer_none')}</span>
  if (kind === 'rows') return short ? <span>{t('rows_n', { n: value.length })}</span> : (
    <table className="rows"><thead><tr>{(rules?.columns ?? []).map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{value.map((r: string[], i: number) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
  )
  return <span className={kind === 'long_text' ? 'long' : ''}>{String(value)}</span>
}

function PhotoPick({ value, upload, onChange, onBusy, onError, t, admin, big }: { value: Photo | null; upload: string; onChange: (p: Photo, local?: Blob) => void; onBusy: (b: boolean) => void; onError: (e: unknown) => void; t: T; admin?: boolean; big?: boolean }) {
  const [busy, setBusy] = useState(false)
  const src = photoUrl(value, admin)
  const take = async (f?: File) => {
    if (!f) return
    setBusy(true); onBusy(true); onError(null)
    try {
      const b = await shrink(f)
      const { id } = await send(upload, b)
      onChange({ photo: id, alt: value?.alt ?? '' }, b)
    } catch (e) { onError(e) } finally { setBusy(false); onBusy(false) }
  }
  return (
    <label className={`pick ${big ? 'pick-big' : ''}`} aria-busy={busy}>
      {src && <img src={src} alt={value?.alt ?? ''} />}
      <span className="b b-plain">{busy ? t('uploading') : t(src ? 'other_photo' : big ? 'choose_photo' : 'add_photo')}</span>
      <input type="file" accept="image/*" className="hide" disabled={busy} onChange={(e) => { take(e.target.files?.[0]); e.target.value = '' }} />
    </label>
  )
}

const BANNERS = ['Diwali', 'Ugadi', 'Dasara', 'Sankranti', 'Eid', 'Christmas', 'New Year', 'Opening']

/** The right input for each kind of item. `onChange` also gets the picked photo file, to show it straight away. */
export function Edit({ field, value, onChange, onBusy, onError, t, admin }: { field: Field; value: any; onChange: (v: any, local?: Blob) => void; onBusy: (b: boolean) => void; onError: (e: unknown) => void; t: T; admin?: boolean }) {
  const { kind, rules, label } = field
  const id = useId(), max = limitOf(kind, rules)
  const upload = `${admin ? 'admin' : 'client'}.upload&site=${field.site_id}`
  const shared = { onBusy, onError, t, admin, upload }
  const help = field.help && <p className="help" id={`${id}h`}>{field.help}</p>

  if (kind === 'photo') return (
    <div className="stack">
      {help}
      <PhotoPick big value={value} onChange={onChange} {...shared} />
      {value?.photo && <label className="f"><span>{t('alt')}</span><input value={value.alt ?? ''} maxLength={200} onChange={(e) => onChange({ ...value, alt: e.target.value })} /><small>{t('alt_help')}</small></label>}
    </div>
  )
  if (kind === 'photo_list') {
    const list: Photo[] = value ?? []
    return (
      <div className="stack">
        {help}
        {list.map((p, i) => (
          <div className="line" key={p.photo ?? i}>
            <img className="thumb" src={photoUrl(p, admin)} alt="" />
            <label className="f grow"><span>{t('alt')}</span><input value={p.alt ?? ''} maxLength={200} onChange={(e) => onChange(list.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} /></label>
            {i > 0 && <button type="button" className="b b-quiet" onClick={() => onChange([...list.slice(0, i - 1), p, list[i - 1], ...list.slice(i + 1)])}>{t('up')}</button>}
            <button type="button" className="b b-quiet" onClick={() => onChange(list.filter((_, j) => j !== i))}>{t('remove')}</button>
          </div>
        ))}
        {list.length < max && <PhotoPick value={null} onChange={(p) => onChange([...list, p])} {...shared} />}
      </div>
    )
  }
  if (kind === 'offer') {
    const v = { text: '', from: '', to: '', ...value }
    const today = new Date(Date.now() + 19_800_000).toISOString().slice(0, 10)
    const week = new Date(Date.parse(today) + 6 * 86_400_000).toISOString().slice(0, 10)
    const on = (patch: object) => onChange({ ...v, from: v.from || today, to: v.to || week, ...patch })
    return (
      <div className="stack">
        {help}
        <div className="banners" role="group" aria-label={t('offer_pick')}>{BANNERS.map((b) => <button key={b} type="button" className="b" aria-pressed={v.text.startsWith(`${b} offer`)} onClick={() => on({ text: `${b} offer: ask us about it` })}>{b}</button>)}</div>
        <label className="f"><span>{t('offer_text')}</span><input value={v.text} maxLength={max} onChange={(e) => on({ text: e.target.value })} /></label>
        <div className="row"><label className="f grow"><span>{t('offer_from')}</span><input type="date" value={v.from} onChange={(e) => on({ from: e.target.value })} /></label>
          <label className="f grow"><span>{t('offer_until')}</span><input type="date" value={v.to} min={v.from} onChange={(e) => on({ to: e.target.value })} /></label></div>
        {v.text && <button type="button" className="b b-quiet offer-stop" onClick={() => onChange({ text: '', from: '', to: '' })}>{t('offer_stop')}</button>}
      </div>
    )
  }
  if (kind === 'rows') {
    const cols = rules.columns ?? ['', ''], list: string[][] = value ?? []
    const put = (i: number, j: number, v: string) => onChange(list.map((r, a) => (a === i ? cols.map((_, b) => (b === j ? v : (r[b] ?? ''))) : r)))
    return (
      <div className="stack">
        {help}
        <div className="grid-rows" style={{ ['--n' as string]: cols.length }}>
          {list.map((r, i) => (
            <fieldset className="row-edit" key={i}>
              <legend className="hide">{label} {i + 1}</legend>
              {cols.map((c, j) => <label className="f" key={j}><span>{c}</span><input value={r[j] ?? ''} maxLength={200} onChange={(e) => put(i, j, e.target.value)} /></label>)}
              <button type="button" className="b b-quiet" onClick={() => onChange(list.filter((_, a) => a !== i))}>{t('remove')}<span className="hide"> {r[0]}</span></button>
            </fieldset>
          ))}
        </div>
        {list.length < max && <button type="button" className="b b-plain" onClick={() => onChange([...list, cols.map(() => '')])}>{t('add_line')}</button>}
      </div>
    )
  }
  const text = typeof value === 'string' ? value : ''
  const common = { id, value: text, 'aria-describedby': `${id}c ${help ? `${id}h` : ''}`, onChange: (e: { target: { value: string } }) => onChange(e.target.value) }
  return (
    <div className="f">
      <label className="hide" htmlFor={id}>{label}</label>
      {help}
      {kind === 'long_text' ? <textarea rows={6} {...common} /> : <input type={{ phone: 'tel', email: 'email', link: 'url' }[kind as string] ?? 'text'} {...common} />}
      <small id={`${id}c`} className={text.length > max ? 'over' : ''}>{t('letters', { n: text.length, max })}</small>
    </div>
  )
}
