import { useCallback, useEffect, useMemo, useState } from 'react'
import { get, post, rupees, send, shrink, when } from '../ui/api'
import { Act, Picture, Problem, Sheet, Toast, Value, type Field } from '../ui/parts'
import { smooth } from '../ui/smooth'
import { FieldPanel, TapEditor } from './Editing'
import { LANGS, speak, wrong, type Lang, type T } from './words'

const KEY = 'client-language'
const stored = (): Lang => { try { const l = localStorage.getItem(KEY); return l === 'kn' || l === 'hi' ? l : 'en' } catch { return 'en' } }

export default function App() {
  const [lang, setLang] = useState<Lang>(stored)
  const [data, setData] = useState<any>(null)
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'off' | 'error'>('loading')
  const [demo, setDemo] = useState<any>(null)
  const [fault, setFault] = useState<unknown>(null)
  const t = useMemo(() => speak(lang), [lang])

  const choose = useCallback((l: Lang, save = true) => {
    setLang(l)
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

  useEffect(() => { document.documentElement.lang = lang; load().then((h) => h?.me && h.me.language !== lang && choose(h.me.language, false)) }, [])

  // While something is on its way to the site, look again until it arrives.
  const moving = data?.versions.some((v: any) => v.status === 'sent' || v.status === 'sending')
  useEffect(() => {
    if (!moving) return
    const i = setInterval(() => document.visibilityState === 'visible' && load().catch(() => {}), 5000)
    return () => clearInterval(i)
  }, [moving, load])

  if (state === 'loading') return <main className="centre"><p className="faint">{t('loading')}</p></main>
  if (state === 'off') return <main className="door"><Picture of="client" /><section className="door-card"><h1>{t('not_open')}</h1></section></main>
  if (state === 'error') return <main className="centre"><Problem>{wrong(t, fault)}</Problem><Act kind="main" run={load}>{t('retry')}</Act></main>
  if (state === 'out') return <Door t={t} lang={lang} choose={(l) => choose(l, false)} demo={demo} onIn={async () => { const h = await load(); if (h?.me) { if (h.me.language === 'en' && lang !== 'en') choose(lang); else if (h.me.language !== lang) choose(h.me.language, false) } }} />
  return <Dashboard t={t} lang={lang} choose={choose} data={data} load={load} onOut={async () => { await post('client.signout').catch(() => {}); await load() }} />
}

const Languages = ({ lang, choose, t }: { lang: Lang; choose: (l: Lang) => void; t: T }) => (
  <label className="languages"><span className="hide">{t('language')}</span>
    <select value={lang} onChange={(e) => choose(e.target.value as Lang)}>{LANGS.map(([l, name]) => <option key={l} value={l} lang={l}>{name}</option>)}</select>
  </label>
)

function Door({ t, lang, choose, demo, onIn }: { t: T; lang: Lang; choose: (l: Lang) => void; demo: any; onIn: () => Promise<void> }) {
  const [phone, setPhone] = useState(''), [code, setCode] = useState('')
  const [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(null)
  return (
    <main className="door">
      <Picture of="client" />
      <section className="door-card">
        <Languages lang={lang} choose={choose} t={t} />
        <h1>{t('signin_h')}</h1>
        <p>{t('signin_p')}</p>
        <form className="stack" onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true); setFault(null)
          try { await post('client.signin', { phone, code }); await onIn() } catch (x) { setFault(x) } finally { setBusy(false) }
        }}>
          <label className="f"><span>{t('phone')}</span><input type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
          <label className="f"><span>{t('code')}</span><input className="code" autoComplete="current-password" autoCapitalize="characters" autoCorrect="off" spellCheck={false} required value={code} onChange={(e) => setCode(e.target.value)} /></label>
          <Problem>{fault ? wrong(t, fault) : null}</Problem>
          <button className="b b-main" aria-busy={busy} disabled={busy}>{busy ? t('signing') : t('signin')}</button>
        </form>
        <p className="help">{t('lost')}</p>
        {demo && <p className="demo">{t('demo', demo)} <button type="button" className="b b-quiet" onClick={() => { setPhone(demo.phone); setCode(demo.code) }}>{t('demo_fill')}</button></p>}
      </section>
    </main>
  )
}

type Tab = 'home' | 'website' | 'payments'
type Props = { t: T; lang: Lang; data: any; load: () => Promise<any>; say: (s: string) => void; site: any }

function Dashboard({ t, lang, choose, data, load, onOut }: { t: T; lang: Lang; choose: (l: Lang) => void; data: any; load: () => Promise<any>; onOut: () => Promise<void> }) {
  const [tab, setTab] = useState<Tab>(() => (['website', 'payments'].includes(location.hash.slice(1)) ? (location.hash.slice(1) as Tab) : 'home'))
  const [siteId, setSite] = useState<string>(data.sites[0]?.id)
  const [toast, say] = useState('')
  const site = data.sites.find((s: any) => s.id === siteId) ?? data.sites[0]
  const go = (n: Tab) => smooth(() => { setTab(n); history.replaceState(null, '', `#${n}`); scrollTo({ top: 0 }) })
  const props = { t, lang, data, load, say, site }
  const drafts = data.changes.filter((c: any) => c.status === 'draft' && c.site_id === site?.id)

  return (
    <div className="desk">
      <header className="top">
        <Picture of="client" className="band" />
        <div className="top-in">
          <h1>{data.client.name}</h1>
          <Languages lang={lang} choose={choose} t={t} />
          <Act kind="quiet" run={onOut}>{t('signout')}</Act>
        </div>
      </header>
      <nav className="tabs" aria-label={data.client.name}>
        {(['home', 'website', 'payments'] as Tab[]).map((n) => <button key={n} type="button" aria-current={tab === n ? 'page' : undefined} onClick={() => tab !== n && go(n)}>{t(n)}</button>)}
      </nav>
      <main className="page">
        {data.sites.length > 1 && <label className="f"><span>{t('website')}</span><select value={site.id} onChange={(e) => setSite(e.target.value)}>{data.sites.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        {tab === 'home' && site && <Home {...props} />}
        {tab === 'website' && site && <Website {...props} />}
        {tab === 'payments' && <Payments {...props} />}
      </main>
      {drafts.length > 0 && (
        <div className="sendbar" role="region" aria-label={t('send')}>
          <p>{drafts.length === 1 ? t('send_bar_1') : t('send_bar', { n: drafts.length })}</p>
          <Act kind="main" run={async () => { try { await post('client.send', { site: site.id }); await load(); say(t('sent')) } catch (e) { say(wrong(t, e)) } }}>{t('send')}</Act>
        </div>
      )}
      {toast && <Toast text={toast} onGone={() => say('')} />}
    </div>
  )
}

function Home({ t, lang, data, load, say, site }: Props) {
  const here = (x: any) => x.site_id === site.id
  const quotes = data.charges.filter((c: any) => c.status === 'quoted')
  const needs = data.needs.filter((n: any) => here(n) && n.status !== 'done')
  const stages = data.stages.filter(here), updates = data.updates.filter(here), asked = data.requests.filter((r: any) => here(r) && r.status !== 'declined').slice(0, 6)
  const stats = data.stats.find(here)
  return (
    <>
      {quotes.map((q: any) => <Quote key={q.id} {...{ q, t, load, say }} />)}
      {needs.length > 0 && <section><h2>{t('needs_h')}</h2>{needs.map((n: any) => <Need key={n.id} n={n} files={data.files.filter((f: any) => f.need_id === n.id)} {...{ t, load, say }} />)}</section>}
      <section>
        <h2>{t('progress')}</h2>
        <ol className="track">
          {stages.map((s: any) => (
            <li key={s.id} data-state={s.state} aria-current={s.state === 'doing' ? 'step' : undefined}>
              <b>{s.title}</b><small>{s.state === 'doing' ? t('stage_doing') : s.state === 'done' && s.done_on ? t('stage_done', { date: when(s.done_on, lang) }) : ''}</small>
            </li>
          ))}
        </ol>
        <h3>{t('updates')}</h3>
        {updates.length ? <ul className="notes">{updates.slice(0, 5).map((u: any) => <li key={u.id}><p>{u.body}</p><time dateTime={u.created_at}>{when(u.created_at, lang)}</time></li>)}</ul> : <p className="faint">{t('no_updates')}</p>}
        {site.open_url && <p><a href={site.open_url} target="_blank" rel="noopener">{t('open_site')}</a></p>}
      </section>
      <section>
        <h2>{t('visits_h')}</h2>
        {stats ? <p className="lead"><b>{t('visits', { n: stats.visits })}</b><br />{t('enquiries', { n: stats.enquiries })}</p> : <p className="faint">{t('visits_none')}</p>}
      </section>
      <AskForNew {...{ t, load, say, site, asked }} />
    </>
  )
}

function Quote({ q, t, load, say }: { q: any; t: T; load: () => Promise<any>; say: (s: string) => void }) {
  const [sure, setSure] = useState(false)
  const reply = async (agree: boolean) => { try { await post('client.price', { charge: q.id, agree }); setSure(false); await load() } catch (e) { say(wrong(t, e)) } }
  return (
    <section className="ask-card">
      <h2>{t('price_h')}</h2>
      <p className="price"><span>{q.label}</span><b>{rupees(q.amount_paise)}</b></p>
      {q.detail && <p className="long">{q.detail}</p>}
      <div className="row"><Act kind="main" run={() => reply(true)}>{t('price_yes')}</Act><Act run={() => setSure(true)}>{t('price_no')}</Act></div>
      <p className="help">{t('price_note')}</p>
      {sure && <Sheet title={t('price_sure')} closeWord={t('close')} onClose={() => setSure(false)}><p>{t('price_sure_p')}</p><div className="row"><Act kind="bad" run={() => reply(false)}>{t('price_no')}</Act><Act run={() => setSure(false)}>{t('back')}</Act></div></Sheet>}
    </section>
  )
}

function Need({ n, files, t, load, say }: { n: any; files: any[]; t: T; load: () => Promise<any>; say: (s: string) => void }) {
  const [answer, setAnswer] = useState(n.answer), [open, setOpen] = useState(n.status === 'open'), [busy, setBusy] = useState(false)
  const add = async (list: FileList | null) => {
    setBusy(true)
    try {
      for (const f of Array.from(list ?? [])) {
        const b = f.type.startsWith('image/') ? await shrink(f) : f
        if (b.size > 4_000_000) throw { code: 'too_big' }
        await send(`client.upload&need=${n.id}&name=${encodeURIComponent(f.name)}`, b)
      }
      await load()
    } catch (e) { say(wrong(t, e)) } finally { setBusy(false) }
  }
  return (
    <div className="need">
      <h3>{n.title}</h3>
      {n.detail && <p>{n.detail}</p>}
      {files.length > 0 && <ul className="files">{files.map((f) => <li key={f.id}><a href={`/api/portal?file=${f.id}`} target="_blank" rel="noopener">{f.name}</a></li>)}</ul>}
      {open ? (
        <div className="stack">
          <label className="f"><span>{t('needs_answer')}</span><textarea rows={2} value={answer} maxLength={4000} onChange={(e) => setAnswer(e.target.value)} /></label>
          <div className="row">
            <label className="pick"><span className="b b-plain">{busy ? t('uploading') : t('needs_file')}</span><input className="hide" type="file" multiple accept="image/*,application/pdf" disabled={busy} onChange={(e) => { add(e.target.files); }} /></label>
            <Act kind="main" disabled={busy || (!answer.trim() && !files.length)} run={async () => { try { await post('client.answer', { need: n.id, answer }); setOpen(false); await load() } catch (e) { say(wrong(t, e)) } }}>{t('needs_send')}</Act>
          </div>
        </div>
      ) : <p className="state" data-state="waiting">{t('needs_sent')} <button type="button" className="b b-quiet" onClick={() => setOpen(true)}>{t('needs_more')}</button></p>}
    </div>
  )
}

function AskForNew({ t, load, say, site, asked }: { t: T; load: () => Promise<any>; say: (s: string) => void; site: any; asked: any[] }) {
  const [text, setText] = useState('')
  return (
    <section>
      <h2>{t('ask_h')}</h2>
      <p>{t('ask_p')}</p>
      {asked.length > 0 && <ul className="notes">{asked.map((r) => <li key={r.id}><p>{r.body}</p>{r.reply && <p className="reply">{r.reply}</p>}<p className="state" data-state={r.status === 'done' || r.status === 'agreed' ? 'live' : 'waiting'}>{t(`ask_${r.status}` as 'ask_new')}</p></li>)}</ul>}
      <div className="stack">
        <label className="f"><span>{t('ask_label')}</span><textarea rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div className="row"><Act disabled={!text.trim()} run={async () => { try { await post('client.ask', { site: site.id, body: text }); setText(''); await load() } catch (e) { say(wrong(t, e)) } }}>{t('ask_send')}</Act></div>
      </div>
    </section>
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

function Website({ t, data, load, say, site }: Props) {
  const fields: Field[] = data.fields.filter((f: any) => f.site_id === site.id)
  const [open, setOpen] = useState<Field | null>(null), [tap, setTap] = useState(false)
  const { free_changes: all, free_used: used } = data.client
  if (!fields.length) return <p className="lead">{t('no_fields')}</p>
  const groups = [...new Set(fields.map((f) => f.section))]
  return (
    <>
      {site.open_url && <section className="tap-card"><div><h2>{t('tap_h')}</h2><p>{t('tap_p')}</p></div><Act kind="main" run={() => smooth(() => setTap(true))}>{t('tap_h')}</Act></section>}
      <section>
        <h2>{t(site.open_url ? 'list_h' : 'list_only')}</h2>
        {all !== null && <p className={used >= all ? 'state' : 'help'} data-state={used >= all ? 'waiting' : undefined}>{t(used >= all ? 'free_over' : 'free', { used: Math.min(used, all), all })}</p>}
        {groups.map((g) => (
          <div key={g}>
            {g && <h3>{g}</h3>}
            <ul className="items">
              {fields.filter((f) => f.section === g).map((f) => {
                const s = standing(f, data, t)
                return (
                  <li key={f.id}>
                    <button type="button" onClick={() => setOpen(f)}>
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
      {open && <Sheet title={open.label} closeWord={t('close')} onClose={() => setOpen(null)}><FieldPanel key={open.id} field={open} {...{ data, t, load }} onDone={() => setOpen(null)} /></Sheet>}
      {tap && <TapEditor {...{ site, fields, data, t, load, say }} onClose={() => smooth(() => setTap(false))} />}
    </>
  )
}

function Payments({ t, lang, data }: Props) {
  const of = (...s: string[]) => data.charges.filter((c: any) => s.includes(c.status))
  const list = (title: string, items: any[], line: (c: any) => string) => items.length > 0 && (
    <section><h2>{title}</h2><ul className="money">{items.map((c) => <li key={c.id}><span>{c.label}{line(c) && <small>{line(c)}</small>}</span><b>{rupees(c.amount_paise)}</b></li>)}</ul></section>
  )
  const due = of('due')
  return (
    <>
      {due.length ? <>{list(t('owed'), due, (c) => (c.due_on ? t('due', { date: when(c.due_on, lang) }) : ''))}<p className="help">{t('pay_note')}</p></> : <p className="lead">{t('no_charges')}</p>}
      {list(t('agreed'), of('agreed'), () => '')}
      {data.renewals.length > 0 && <section><h2>{t('renewals')}</h2><ul className="money">{data.renewals.map((r: any) => <li key={r.id}><span>{r.label}<small>{t('renews', { date: when(r.renews_on, lang) })}</small></span>{r.amount_paise && <b>{rupees(r.amount_paise)}</b>}</li>)}</ul></section>}
      {list(t('paid'), of('paid'), (c) => t('paid_on', { date: when(c.paid_on, lang) }))}
    </>
  )
}
