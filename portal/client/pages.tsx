import { InvoiceButtons } from '../ui/Invoice'
import { Poster, Report } from './Extras'
import { useEffect, useState, type CSSProperties } from 'react'
import { post, rupees, send, shrink, when } from '../ui/api'
import { Act, Sheet, Value, type Field } from '../ui/parts'
import { smooth } from '../ui/smooth'
import type { Props } from './Dashboard'
import { FieldPanel, TapEditor } from './Editing'
import { wrong, type T, type Word } from './words'

/** The five usual stages are shown in plain words. One with a name of its own is shown as written. */
const STAGE: Record<string, Word> = { plan: 's_plan', design: 's_design', build: 's_build', review: 's_review', live: 's_live' }
export const stageName = (s: any, t: T) => { const w = STAGE[s.title.toLowerCase()]; return w ? t(w) : s.title }

const useWide = () => {
  const [q] = useState(() => matchMedia('(min-width: 70rem)'))
  const [wide, setWide] = useState(q.matches)
  useEffect(() => { const f = () => setWide(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [q])
  return wide
}

export function Progress({ t, data, site }: Props) {
  const here = (x: any) => x.site_id === site.id
  const updates = data.updates.filter(here)
  return (
    <div className="pair">
      <section className="panel">
        <ol className="track">
          {data.stages.filter(here).map((s: any) => (
            <li key={s.id} data-state={s.state} aria-current={s.state === 'doing' ? 'step' : undefined}>
              <b>{stageName(s, t)}</b><small>{s.state === 'doing' ? t('stage_doing') : s.state === 'done' && s.done_on ? t('stage_done', { date: when(s.done_on) }) : ''}</small>
            </li>
          ))}
        </ol>
      </section>
      <section className="panel">
        <h2>{t('updates')}</h2>
        {updates.length ? <ul className="notes">{updates.slice(0, 20).map((u: any) => <li key={u.id}><p>{u.body}</p><time dateTime={u.created_at}>{when(u.created_at)}</time></li>)}</ul> : <p className="faint">{t('no_updates')}</p>}
      </section>
    </div>
  )
}

/** Each digit rolls into place. Only digits: letters of Indian scripts join up, so they cannot be split. */
const Roll = ({ n }: { n: number }) => <b className="roll">{[...n.toLocaleString('en-IN')].map((c, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{c}</span>)}</b>

export function Visits({ t, data, site }: Props) {
  const stats = data.stats.filter((s: any) => s.site_id === site.id)
  const [at, setAt] = useState<number | null>(null)
  const report = <Report data={data} site={site} t={t} />
  if (!stats.length) return <><section className="panel"><p className="lead">{t('visits_none')}</p></section>{report}</>
  const by = new Map<string, any>(stats.map((s: any) => [String(s.day).slice(0, 10), s]))
  const days = Array.from({ length: 30 }, (_, i) => { const day = new Date(Date.now() + 19_800_000 - (29 - i) * 86_400_000).toISOString().slice(0, 10); return { day, n: Number(by.get(day)?.visits ?? 0) } })
  const sum = (k: string) => stats.reduce((n: number, s: any) => n + Number(s[k]), 0)
  const most = days.reduce((a, d) => (d.n > a.n ? d : a)), top = Math.max(1, most.n)
  const pick = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(29, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 30)))) }
  return (
    <div className="pair">
      <section className="panel"><h2>{t('visits_h')}</h2><p className="count"><span className="hide">{t('visits', { n: sum('visits') })}</span>{t('visits', { n: '|' }).split('|').map((w, i) => (i > 0 || w.trim()) && <span key={i} aria-hidden="true">{i > 0 && <Roll n={sum('visits')} />}{w.trim()}</span>)}</p><p>{t('enquiries', { n: sum('enquiries') })}</p></section>
      <section className="panel">
        <h2>{t('per_day')}</h2>
        <figure className="chart">
          <figcaption aria-live="off">{at === null ? t('busiest', { date: when(most.day), n: most.n }) : `${when(days[at].day)}: ${t('visits', { n: days[at].n })}`}</figcaption>
          <div className="bars" aria-hidden="true" onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}>{days.map((d, i) => <span key={d.day} data-on={at === i || undefined} style={{ '--h': d.n / top, '--i': i } as CSSProperties} />)}</div>
          <div className="ends" aria-hidden="true"><span>{when(days[0].day)}</span><span>{when(days[29].day)}</span></div>
          <div className="hide"><table><tbody>{days.map((d) => <tr key={d.day}><th scope="row">{when(d.day)}</th><td>{d.n}</td></tr>)}</tbody></table></div>
        </figure>
      </section>
      {report}
    </div>
  )
}

export function Quote({ q, t, load, put, say }: { q: any } & Pick<Props, 't' | 'load' | 'put' | 'say'>) {
  const [sure, setSure] = useState(false)
  const reply = async (agree: boolean) => { try { await post('client.price', { charge: q.id, agree }) } catch (e) { say(wrong(t, e)); return false } }
  const gone = () => { put((d) => { d.charges = d.charges.filter((c: any) => c.id !== q.id) }); return load() }
  return (
    <div className="quote">
      <h3>{t('price_h')}</h3>
      <p className="price"><span>{q.label}</span><b>{rupees(q.amount_paise)}</b></p>
      {q.detail && <p className="long">{q.detail}</p>}
      <div className="row"><Act kind="main" done={t('sent_short')} after={gone} run={() => reply(true)}>{t('price_yes')}</Act><Act run={() => setSure(true)}>{t('price_no')}</Act></div>
      <p className="help">{t('price_note')}</p>
      {sure && <Sheet title={t('price_sure')} closeWord={t('close')} onClose={() => setSure(false)}><p>{t('price_sure_p')}</p><div className="row"><Act kind="bad" done={t('sent_short')} after={() => { setSure(false); return gone() }} run={() => reply(false)}>{t('price_no')}</Act><Act run={() => setSure(false)}>{t('back')}</Act></div></Sheet>}
    </div>
  )
}

export function Needs({ t, data, load, say, site }: Props) {
  const needs = data.needs.filter((n: any) => n.site_id === site.id && n.status !== 'done')
  if (!needs.length) return <section className="panel"><p className="lead">{t('needs_none')}</p></section>
  return <>{needs.map((n: any) => <Need key={n.id} n={n} files={data.files.filter((f: any) => f.need_id === n.id)} {...{ t, load, say }} />)}</>
}

function Need({ n, files, t, load, say }: { n: any; files: any[] } & Pick<Props, 't' | 'load' | 'say'>) {
  const [answer, setAnswer] = useState(n.answer), [open, setOpen] = useState(n.status === 'open'), [busy, setBusy] = useState(false)
  const add = async (list: File[]) => {
    setBusy(true)
    try {
      for (const f of list) {
        const b = f.type.startsWith('image/') ? await shrink(f) : f
        if (b.size > 4_000_000) throw { code: 'too_big' }
        await send(`client.upload&need=${n.id}&name=${encodeURIComponent(f.name)}`, b)
      }
      await load()
    } catch (e) { say(wrong(t, e)) } finally { setBusy(false) }
  }
  return (
    <section className="panel need">
      <h2>{n.title}</h2>
      {n.detail && <p>{n.detail}</p>}
      {files.length > 0 && <ul className="files">{files.map((f) => <li key={f.id}><a href={`/api/portal?file=${f.id}`} target="_blank" rel="noopener">{f.name}</a></li>)}</ul>}
      {open ? (
        <div className="stack">
          <label className="pick wide"><span className="b b-plain" aria-busy={busy}>{busy ? t('uploading') : t('needs_file')}</span><input className="hide" type="file" multiple accept="image/*,application/pdf" disabled={busy} onChange={(e) => { add(Array.from(e.target.files ?? [])); e.target.value = '' }} /></label>
          <label className="f"><span>{t('needs_answer')}</span><textarea rows={2} value={answer} maxLength={4000} onChange={(e) => setAnswer(e.target.value)} /></label>
          <Act kind="main" done={t('sent_short')} after={() => { setOpen(false); return load() }} disabled={busy || (!answer.trim() && !files.length)} run={async () => { try { await post('client.answer', { need: n.id, answer }) } catch (e) { say(wrong(t, e)); return false } }}>{t('needs_send')}</Act>
        </div>
      ) : <><p className="state" data-state="waiting">{t('needs_sent')}</p><div className="row"><Act run={() => setOpen(true)}>{t('needs_more')}</Act></div></>}
    </section>
  )
}

export function Ask({ t, data, load, say, site }: Props) {
  const [text, setText] = useState('')
  const asked = data.requests.filter((r: any) => r.site_id === site.id)
  return (
    <div className="pair">
      <section className="panel">
        <h2>{t('ask_h')}</h2>
        <p>{t('ask_p')}</p>
        <div className="stack">
          <label className="f"><span>{t('ask_label')}</span><textarea rows={4} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <Act kind="main" disabled={!text.trim()} done={t('sent_short')} after={() => { setText(''); return load() }} run={async () => { try { await post('client.ask', { site: site.id, body: text }) } catch (e) { say(wrong(t, e)); return false } }}>{t('ask_send')}</Act>
        </div>
      </section>
      {asked.length > 0 && <section className="panel"><ul className="notes">{asked.map((r: any) => <li key={r.id}><p>{r.body}</p>{r.reply && <p className="reply">{r.reply}</p>}<p className="state" data-state={r.status === 'done' || r.status === 'agreed' ? 'live' : r.status === 'declined' ? undefined : 'waiting'}>{t(`ask_${r.status}` as 'ask_new')}</p></li>)}</ul></section>}
    </div>
  )
}

/** Where one item stands, in the order a client cares about. */
export function standing(f: Field, data: any, t: T) {
  const mine = data.changes.filter((c: any) => c.field_id === f.id)
  const draft = mine.find((c: any) => c.status === 'draft'), waiting = mine.find((c: any) => c.status === 'waiting')
  const last = mine.filter((c: any) => c.decided_at).sort((a: any, b: any) => (a.decided_at < b.decided_at ? 1 : -1))[0]
  const change = draft ?? waiting
  if (draft) return { value: draft.new_value, change, tone: 'draft', words: t('draft') }
  if (waiting) {
    const priced = data.charges.some((c: any) => c.change_id === waiting.id && c.status === 'quoted')
    return { value: waiting.new_value, change, tone: 'waiting', words: t(priced ? 'priced' : 'waiting') }
  }
  if (last?.status === 'declined') return { value: f.value, tone: 'declined', words: t('declined'), reply: last.reply as string }
  if (last) {
    const v = data.versions.find((x: any) => x.id === last.version_id)
    const newest = data.versions.find((x: any) => x.site_id === f.site_id)
    const there = v?.status === 'live' || (v?.status === 'superseded' && newest?.status === 'live')
    return { value: f.value, tone: there ? 'live' : 'going', words: t(there ? 'live' : 'going') }
  }
  return { value: f.value, tone: '', words: '' }
}

/** One sentence in, draft changes out. Nothing is sent: they appear in the list below for the client to read. */
function AskBox({ site, t, load, say }: Pick<Props, 'site' | 't' | 'load' | 'say'>) {
  const [text, setText] = useState(''), [note, setNote] = useState('')
  return (
    <section className="panel ask-box">
      <label className="f"><span>{t('ai_h')}</span><textarea rows={2} maxLength={1000} placeholder={t('ai_eg')} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div className="row">
        <Act kind="main" disabled={!text.trim()} busy={t('ai_busy')} run={async () => {
          setNote('')
          try {
            const out = await post('client.prompt', { site: site.id, prompt: text })
            await load()
            setNote(`${out.changed ? t('ai_done', { n: out.changed }) : t('ai_none')} ${out.note}`)
            if (out.changed) setText('')
          } catch (e) { say(wrong(t, e)); return false }
        }}>{t('ai_go')}</Act>
      </div>
      {note && <p role="status">{note}</p>}
    </section>
  )
}

export function Website({ t, data, load, put, say, site }: Props) {
  const fields: Field[] = data.fields.filter((f: any) => f.site_id === site.id)
  const [openId, setOpen] = useState<string | null>(null), [tap, setTap] = useState(false)
  const wide = useWide(), open = fields.find((f) => f.id === openId) ?? (wide ? fields[0] : undefined)
  const [saves, setSaves] = useState(0)
  const { free_changes: all, free_used: used } = data.client
  if (!fields.length) return <section className="panel"><p className="lead">{t('no_fields')}</p></section>
  const panel = open && <FieldPanel key={`${open.id} ${saves} ${JSON.stringify(standing(open, data, t).value)}`} field={open} {...{ data, t, load, put, say }} onDone={() => (wide ? setSaves((n) => n + 1) : setOpen(null))} />
  return (
    <>
      {site.live_url && <Poster site={site} t={t} />}
      {data.ai && <AskBox {...{ site, t, load, say }} />}
      {site.open_url && <section className="tap-card"><p>{t('tap_p')}</p><Act run={() => smooth(() => setTap(true))}>{t('tap_h')}</Act></section>}
      <div className="pair list-first">
        <section className="panel">
          <h2>{t(site.open_url ? 'list_h' : 'list_only')}</h2>
          {all !== null && <p className={used >= all ? 'state' : 'help'} data-state={used >= all ? 'waiting' : undefined}>{t(used >= all ? 'free_over' : 'free', { used: Math.min(used, all), all })}</p>}
          {[...new Set(fields.map((f) => f.section))].map((g) => (
            <div key={g}>
              {g && <h3>{g}</h3>}
              <ul className="items">
                {fields.filter((f) => f.section === g).map((f) => {
                  const s = standing(f, data, t)
                  return (
                    <li key={f.id}>
                      <button type="button" aria-current={wide && open?.id === f.id ? 'true' : undefined} onClick={() => setOpen(f.id)}>
                        <span className="item-name">{f.label}</span>
                        <span className="item-value"><Value kind={f.kind} value={s.value} rules={f.rules} t={t} short /></span>
                        {s.words && <span className="state" data-state={s.tone} key={s.words}>{s.words}</span>}
                        {s.reply && <span className="reply">{s.reply}</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </section>
        {wide && open && <section className="panel beside" key={open.id}><h2>{open.label}</h2>{panel}</section>}
      </div>
      {!wide && open && <Sheet title={open.label} closeWord={t('close')} onClose={() => setOpen(null)}>{panel}</Sheet>}
      {tap && <TapEditor {...{ site, fields, data, t, load, put, say }} onClose={() => smooth(() => setTap(false))} />}
    </>
  )
}

export function Payments({ t, data }: Props) {
  const of = (status: string) => data.charges.filter((c: any) => c.status === status)
  const live = (c: any) => data.invoices.find((i: any) => i.charge_id === c.id && !i.cancelled_on)
  // Each bill is listed once, with its invoice beside it.
  const row = (c: any, line: string) => { const inv = live(c); return <li key={c.id}><span>{c.label}<small>{[line, inv && t('inv_no', { n: inv.number })].filter(Boolean).join(', ')}</small>{inv && <span className="row"><InvoiceButtons inv={inv} charges={data.charges} /></span>}</span><b>{rupees(c.amount_paise)}</b></li> }
  const list = (title: string, items: any[], line: (c: any) => string) => items.length > 0 && <section className="panel"><h2>{title}</h2><ul className="money">{items.map((c) => row(c, line(c)))}</ul></section>
  const due = of('due'), old = data.invoices.filter((i: any) => i.cancelled_on)
  return (
    <div className="pair">
      <section className="panel">{due.length ? <><h2>{t('owed')}</h2><ul className="money big">{due.map((c: any) => row(c, c.due_on ? t('due', { date: when(c.due_on) }) : ''))}</ul><p className="help">{t('pay_note')}</p></> : <p className="lead">{t('no_charges')}</p>}</section>
      {list(t('agreed'), of('agreed'), () => '')}
      {data.renewals.length > 0 && <section className="panel"><h2>{t('renewals')}</h2><ul className="money">{data.renewals.map((r: any) => <li key={r.id}><span>{r.label}<small>{t('renews', { date: when(r.renews_on) })}</small></span>{r.amount_paise && <b>{rupees(r.amount_paise)}</b>}</li>)}</ul></section>}
      {list(t('paid'), of('paid'), (c) => t('paid_on', { date: when(c.paid_on) }))}
      {old.length > 0 && <section className="panel"><h2>{t('inv_old')}</h2><ul className="money">{old.map((i: any) => <li key={i.id}><span>{i.data.label}<small>{t('inv_no', { n: i.number })}. {i.cancel_reason}</small><span className="row"><InvoiceButtons inv={i} charges={data.charges} /></span></span><b>{rupees(i.data.amount_paise)}</b></li>)}</ul></section>}
    </div>
  )
}
