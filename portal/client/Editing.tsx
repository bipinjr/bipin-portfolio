import { useEffect, useRef, useState } from 'react'
import { check } from '../shared/fields'
import { asDataUrl, photoUrl, post } from '../ui/api'
import { Act, Edit, Problem, type Field } from '../ui/parts'
import { standing } from './pages'
import { SendBar } from './SendBar'
import { wrong, type T } from './words'

const NEW = 'new'
/** The same content, whatever order its parts are in. */
const same = (a: any, b: any): boolean =>
  a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => same(a[k], b[k])))

/** Editing one item. Used from the list and from the tap editor, so both follow the same rules. */
export function FieldPanel({ field, data, t, load, put, say, onDone, onShow }: { field: Field; data: any; t: T; load: () => Promise<any>; put: (change: (d: any) => void) => void; say: (s: string) => void; onDone: () => void; onShow?: (v: any, local?: Blob) => void }) {
  const s = standing(field, data, t)
  const [value, setValue] = useState<any>(s.value), [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(null)
  const save = () => {
    const c = check(field.kind, field.rules, value)
    if (c.error) return setFault({ code: c.error })
    // Shown as saved at once. If the server refuses it, the old value comes back with the reason.
    put((d) => {
      d.changes = d.changes.filter((x: any) => !(x.field_id === field.id && x.status === 'draft'))
      // What is already on the site is not a change, so there is nothing to send.
      if (same(c.value, field.value) && !d.changes.some((x: any) => x.field_id === field.id && x.status === 'waiting')) return
      d.changes.unshift({ id: NEW, site_id: field.site_id, field_id: field.id, new_value: c.value, status: 'draft' })
    })
    onDone()
    post('client.save', { field: field.id, value: c.value }).catch((e) => say(wrong(t, e))).then(load).catch(() => {})
  }
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!busy) save() }}>
      <Edit field={field} value={value} t={t} onBusy={setBusy} onError={setFault} onChange={(v, local) => { setValue(v); setFault(null); onShow?.(v, local) }} />
      {s.reply && <p className="state" data-state="declined">{s.words}: {s.reply}</p>}
      <Problem>{fault ? wrong(t, fault) : null}</Problem>
      <div className="row">
        <Act kind="main" busy={t('saving')} disabled={busy} run={save}>{t('save')}</Act>
        {s.change && s.change.id !== NEW && <Act kind="quiet" run={async () => { try { await post('client.discard', { change: s.change.id }); onShow?.(field.value); await load(); onDone() } catch (e) { setFault(e) } }}>{t(s.change.status === 'draft' ? 'undo_draft' : 'take_back')}</Act>}
      </div>
      <p className="help">{t('save_note')}</p>
    </form>
  )
}

/** The client's own site, open inside the dashboard. Tapping an item there opens it here, and what is typed shows there at once. */
export function TapEditor({ site, fields, data, t, load, put, say, onClose }: { site: any; fields: Field[]; data: any; t: T; load: () => Promise<any>; put: (change: (d: any) => void) => void; say: (s: string) => void; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null), ref = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<'wait' | 'ready' | 'no'>('wait')
  const [open, setOpen] = useState<Field | null>(null)
  const latest = useRef({ data, fields }); latest.current = { data, fields }
  const url = new URL(site.open_url, location.href), ours = url.origin === location.origin
  // A page on our own address runs locked down, without our cookies or storage. It then has no address of its own to check,
  // so messages are matched to this exact frame instead.
  const tell = (m: object) => frame.current?.contentWindow?.postMessage({ portal: 1, ...m }, ours ? '*' : url.origin)

  const show = async (f: Field, v: any, local?: Blob) => {
    if (f.kind === 'photo') {
      const src = local ? await asDataUrl(URL.createObjectURL(local)) : v?.photo ? await asDataUrl(photoUrl(v)) : v?.src
      if (src) tell({ set: { [f.key]: { src, alt: v?.alt ?? '' } } })
    } else if (typeof v === 'string') tell({ set: { [f.key]: v } })
  }

  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    const slow = setTimeout(() => setState((s) => (s === 'wait' ? 'no' : s)), 8000)
    const hear = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.portal !== 1 || (!ours && e.origin !== url.origin)) return
      if (e.data.ready) {
        setState('ready')
        tell({ start: true, keys: latest.current.fields.map((f) => f.key) })
        for (const f of latest.current.fields) { const s = standing(f, latest.current.data, t); if (s.change) show(f, s.value) }
      }
      if (typeof e.data.pick === 'string') {
        const f = latest.current.fields.find((x) => x.key === e.data.pick)
        if (f) { setOpen(f); tell({ focus: f.key }) }
      }
    }
    window.addEventListener('message', hear)
    return () => { clearTimeout(slow); window.removeEventListener('message', hear); d.close() }
  }, [])

  // Leaving an item without saving puts the site back to what was last saved.
  const leave = (saved = false) => {
    if (open && !saved) show(open, standing(open, data, t).value)
    setOpen(null); tell({ focus: null })
  }
  return (
    <dialog ref={ref} className="tap" aria-label={t('tap_h')} onCancel={(e) => { e.preventDefault(); open ? leave() : onClose() }}>
      <header className="tap-top"><Act run={onClose}>{t('back')}</Act><p role="status">{t(state === 'ready' ? 'tap_hint' : state === 'wait' ? 'tap_wait' : 'tap_no')}</p></header>
      <SendBar {...{ site, data, t, load, say }} />
      <div className="tap-body">
        <iframe ref={frame} title={site.name} src={site.open_url} sandbox={ours ? 'allow-scripts' : 'allow-scripts allow-same-origin'} referrerPolicy="strict-origin" />
        {open && (
          <aside className="tap-panel" aria-label={open.label}>
            <header><h2>{open.label}</h2><button type="button" className="b b-quiet" onClick={() => leave()}>{t('close')}</button></header>
            <FieldPanel key={open.id} field={open} {...{ data, t, load, put, say }} onDone={() => leave(true)} onShow={(v, l) => show(open, v, l)} />
            {!['text', 'long_text', 'phone', 'email', 'link', 'photo'].includes(open.kind) && <p className="help">{t('list_after')}</p>}
          </aside>
        )}
      </div>
    </dialog>
  )
}
