import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { profile } from '../../src/data/profile'
import { KINDS, limitOf } from '../shared/fields'
import { t, loginMessage } from '../client/words'
import { get, post, rupees, when } from '../ui/api'
import { InvoiceButtons, invoiceState } from '../ui/Invoice'
import { Act, Edit, Hold, Opening, Picture, Problem, Sheet, Toast, Value } from '../ui/parts'
import { smooth } from '../ui/smooth'

const SAYS: Record<string, string> = {
  wrong: 'That password and app code do not match. Check both. A code works once, so wait for the next one if you just used it.',
  locked: 'Too many tries. Wait 15 minutes and try again.', offline: 'No internet connection. Check it and try again.', broken: 'Something went wrong on the server. Try again in a minute.', signed_out: 'You were signed out. Sign in again.',
  empty: 'Something is missing. Fill in the empty box.', too_long: 'That is too long. Make it shorter.', bad_phone: 'That does not look like a phone number.', phone_taken: 'That number already belongs to someone.',
  bad_link: 'Use a full web address that starts with https://', bad_repo: 'Write the repository as owner/name.', bad_path: 'That path will not work. Use letters, numbers, dots, dashes and slashes.', bad_amount: 'Write the amount as a number above zero.', bad_date: 'Pick a date.', bad_choice: 'Pick one of the choices.',
  bad_photo: 'That photo will not open. Use JPG, PNG or WebP.', too_big: 'That file is over 4 MB.', too_many: 'That is the most this item can hold.', bad_email: 'That does not look like an email address.', not_found: 'That is gone or has changed. Refresh the page.',
  bad_ticket: 'That setup code is wrong or too old. Run connect.sql again to get a new one.', bad_code: 'That 6-digit code does not match. Wait for the next one and try again.', short_password: 'Use 12 letters or more.',
  no_invoice: 'Only an agreed, due or paid amount can be invoiced.', invoiced: 'There is already an invoice for this.', has_invoice: 'It has an invoice. Cancel the invoice first.',
  not_waiting: 'That is no longer waiting. Refresh the page.', not_agreed: 'The client has not said yes to the price yet.', price_fixed: 'The client already agreed this price, so it cannot be changed.',
}
const say = (e: unknown) => SAYS[(e as { code?: string })?.code ?? ''] ?? SAYS.broken
const WHY: Record<string, string> = {
  not_set_up: 'Publishing is not set up on the server yet.', no_repo: 'No repository is set for this site.', github_down: 'GitHub did not answer.', try_again: 'Someone else changed the site at the same moment.',
  edited_by_hand: 'The content file was edited by hand since the last change. Sending this replaces that edit.', github_key: 'GitHub refused the publishing key. Make a new one, or check it can open this repository.',
}
type Run = (name: string, body?: unknown, told?: string) => Promise<any>

export default function App() {
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'off' | 'error'>('loading')
  const [demo, setDemo] = useState<any>(null), [setup, setSetup] = useState(false), [fault, setFault] = useState<unknown>(null)
  const [home, setHome] = useState<any>(null), [one, setOne] = useState<any>(null)
  const [at, setAt] = useState(location.hash.slice(1)), [toast, setToast] = useState(''), [login, setLogin] = useState<any>(null)
  const id = at.startsWith('client/') ? at.split('/')[1] : null, mine = at === 'business'

  const fail = useCallback(async (e: any) => {
    if (e.code === 'signed_out') { const s = await get('status').catch(() => null); setDemo(s?.demo?.admin ?? null); setSetup(!!s?.setup); smooth(() => { setHome(null); setOne(null); setState('out') }, true, () => scrollTo(0, 0)) }
    else if (e.code === 'not_open') setState('off')
    else { setFault(e); setState((s) => (s === 'in' ? s : 'error')) }
  }, [])
  const load = useCallback(async (which = id, fade = false) => {
    try {
      const [h, c] = await Promise.all([get('admin.home'), which ? get(`admin.client&id=${which}`) : null])
      smooth(() => { setHome(h); setOne(c); setState('in') }, fade)
    } catch (e: any) {
      if (which && e.code === 'not_found') { location.hash = 'todo'; return }
      await fail(e)
    }
  }, [id, fail])
  useEffect(() => { const f = () => setAt(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { load(id, true); scrollTo({ top: 0 }) }, [id])
  useEffect(() => { scrollTo({ top: 0 }) }, [mine])
  // What a client just sent shows as soon as Bipin changes tab or comes back to the page.
  const opened = useRef(at)
  useEffect(() => { if (state === 'in' && at !== opened.current) load(); opened.current = at }, [at])
  useEffect(() => { const f = () => { if (state === 'in' && document.visibilityState === 'visible') load() }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [state, load])
  const moving = [...(home?.sending ?? [])].some((v: any) => v.status === 'sent' || v.status === 'sending')
  useEffect(() => { const i = setInterval(() => { if (state === 'in' && document.visibilityState === 'visible' && !document.querySelector('dialog[open]')) load() }, moving ? 5000 : 60_000); return () => clearInterval(i) }, [moving, state, load])

  const run: Run = async (name, body, told) => {
    try {
      const out = await post(`admin.${name}`, body)
      await load()
      if (told) setToast(told)
      if (out?.code) setLogin(out)
      return out ?? {}
    } catch (e: any) { if (e.code === 'signed_out') { await fail(e); return null } throw e }
  }
  const quick: Run = (name, body, told) => run(name, body, told).catch((e) => { setToast(say(e)); return null })

  if (state === 'loading') return <main className="shut"><Picture of="admin" /><Opening text="Opening admin" /></main>
  if (state === 'off') return <main className="shut"><Picture of="admin" /><section className="door-card"><h1>Admin is not open yet</h1><p>No database is connected to this site.</p></section></main>
  if (state === 'error') return <main className="shut"><Picture of="admin" /><section className="door-card"><Problem>{say(fault)}</Problem><Act run={() => load()}>Try again</Act></section></main>
  if (state === 'out') return setup ? <Setup onIn={() => { setSetup(false); return load(id, true) }} /> : <Door demo={demo} onIn={() => load(id, true)} />
  const count = home.reviews.filter((r: any) => r.status === 'waiting').length + home.waiting.length + home.answered.length + home.requests.length + home.down.length + home.sending.filter((v: any) => v.status === 'failed' || v.delivery === 'manual').length
  return (
    <div className="office" data-open={id || mine || undefined}>
      <aside className="rail">
        <Picture of="admin" className="rail-pic" />
        <h1>Clients</h1>
        <nav aria-label="Clients">
          <a href="#todo" aria-current={!id && !mine ? 'page' : undefined}>To do <b>{count || ''}</b></a>
          {home.clients.map((c: any) => <a key={c.id} href={`#client/${c.id}`} aria-current={id === c.id ? 'page' : undefined} data-quiet={c.status !== 'active' || undefined}><span>{c.name}<small>{c.status !== 'active' ? c.status : c.down ? 'Site is down' : c.stage}</small></span><b>{c.waiting || ''}</b></a>)}
        </nav>
        <a className="b b-quiet" href="#business" aria-current={mine ? 'page' : undefined}>My details</a>
        <AddClient run={run} />
        <Act kind="quiet" run={() => post('admin.signout').then(() => load(null))}>Sign out</Act>
      </aside>
      <main className="page">{id ? (one?.client.id === id ? <Client key={id} d={one} run={run} quick={quick} ready={home.publishReady} /> : <p className="faint">Opening</p>) : mine ? <Business b={home.business} run={run} /> : <Todo h={home} quick={quick} run={run} />}</main>
      {toast && <Toast text={toast} onGone={() => setToast('')} />}
      {login && <NewCode l={login} onClose={() => setLogin(null)} />}
    </div>
  )
}

/** What clients' WhatsApp button uses until another number is typed here. */
const sitePhone = profile.whatsapp?.replace(/^(91)(\d{5})(\d{5})$/, '+$1 $2 $3')

function Business({ b, run }: { b: any; run: Run }) {
  const rows = [['name', 'Your name or trade name'], ['address', 'Address'], ['phone', 'Phone'], ['email', 'Email'], ['pan', 'PAN'], ['pay_to', 'How to pay you'], ['whatsapp', 'WhatsApp number for clients']]
  return (
    <section>
      <h2 className="title">My details</h2>
      <p className="help">Your details go on new invoices. Only the name is needed. Invoices already made keep the details they had.</p>
      <dl className="details">{rows.map(([k, n]) => <div key={k}><dt>{n}</dt><dd>{b[k] || (k === 'whatsapp' && sitePhone ? <>{sitePhone}<small>From your portfolio. Edit to use a different one.</small></> : <span className="faint">Not added</span>)}</dd></div>)}</dl>
      <Form kind="main" open="Edit details" title="My details" go="Save" save={(v) => run('business.save', v, 'Saved')} asks={rows.map(([k, n]) => ({ name: k, label: n, value: b[k], optional: k !== 'name', ...(k === 'address' || k === 'pay_to' ? { type: 'area' as const } : {}), ...(k === 'pay_to' ? { help: 'UPI ID or bank details. Shown on unpaid invoices.' } : {}), ...(k === 'whatsapp' ? { help: 'Clients get a button that opens a chat with this number. Leave it empty to use the number on your portfolio.' } : {}) }))} />
    </section>
  )
}

function Door({ demo, onIn }: { demo: any; onIn: () => void }) {
  const [password, setPassword] = useState(''), [code, setCode] = useState(''), [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(null)
  return (
    <main className="shut">
      <Picture of="admin" />
      <section className="door-card">
        <h1>Admin</h1>
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setFault(null); try { await post('admin.signin', { password, code }); onIn() } catch (x) { setFault(x) } finally { setBusy(false) } }}>
          <label className="f"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <label className="f"><span>Code from your authenticator app</span><input className="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required value={code} onChange={(e) => setCode(e.target.value)} /></label>
          <Problem>{fault ? say(fault) : null}</Problem>
          <button className="b b-main" disabled={busy} aria-busy={busy}>{busy ? 'Checking' : 'Sign in'}</button>
        </form>
        {demo && <p className="demo">Preview with made-up clients. Password {demo.password}, code {demo.code}. <button type="button" onClick={async () => { const d = (await get('status')).demo.admin; setPassword(d.password); setCode(d.code) }}>Fill it in</button></p>}
      </section>
    </main>
  )
}

/** Shown only while a real database has no admin yet. */
function Setup({ onIn }: { onIn: () => void }) {
  const [v, setV] = useState({ ticket: '', email: '', password: '', code: '' }), [key, setKey] = useState<{ secret: string; sealed: string; link: string } | null>(null)
  const [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(null)
  const p = (name: keyof typeof v) => ({ required: true, value: v[name], onChange: (e: { target: { value: string } }) => setV({ ...v, [name]: e.target.value }) })
  const go = async (e: { preventDefault: () => void }) => {
    e.preventDefault(); setBusy(true); setFault(null)
    try { if (!key) setKey(await post('admin.setup.start', { ticket: v.ticket })); else { await post('admin.setup.finish', { ...v, sealed: key.sealed }); onIn() } }
    catch (x) { setFault(x) } finally { setBusy(false) }
  }
  return (
    <main className="shut">
      <Picture of="admin" />
      <section className="door-card">
        <h1>Set up your admin</h1>
        <form className="stack" onSubmit={go}>
          {!key ? (
            <label className="f"><span>Setup code</span><input autoCapitalize="off" autoCorrect="off" spellCheck={false} {...p('ticket')} /></label>
          ) : (
            <>
              <p className="help">In your authenticator app, add an account with this key. On a phone, <a href={key.link}>open it in the app</a>.</p>
              <p><code className="key">{key.secret.match(/.{4}/g)!.join(' ')}</code></p>
              <label className="f"><span>Your email</span><input type="email" autoComplete="username" {...p('email')} /></label>
              <label className="f"><span>Choose a password (12 letters or more)</span><input type="password" autoComplete="new-password" minLength={12} {...p('password')} /></label>
              <label className="f"><span>Code from the app</span><input className="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} {...p('code')} /></label>
            </>
          )}
          <Problem>{fault ? say(fault) : null}</Problem>
          <button className="b b-main" disabled={busy} aria-busy={busy}>{busy ? 'Checking' : key ? 'Create my admin' : 'Continue'}</button>
        </form>
      </section>
    </main>
  )
}

// ---------------------------------------------------------------- small forms

type Ask = { name: string; label: string; type?: 'text' | 'tel' | 'date' | 'url' | 'area' | 'number' | 'pick'; value?: any; options?: [string, string][]; optional?: boolean; help?: string }
/** A form in a sheet. Everything Bipin adds or changes uses this, so it all behaves the same. */
function Form({ open, title, asks, go, save, children, kind = 'plain', danger }: { danger?: boolean; open: ReactNode; title: string; asks: Ask[]; go: string; save: (v: any) => Promise<any>; children?: ReactNode; kind?: 'plain' | 'quiet' | 'main' | 'bad' }) {
  const start = () => Object.fromEntries(asks.map((a) => [a.name, a.value ?? (a.type === 'pick' ? a.options![0][0] : '')]))
  const [shown, setShown] = useState(false), [v, setV] = useState<any>({}), [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(null)
  const form = useRef<HTMLFormElement>(null)
  return (
    <>
      <button type="button" className={`b b-${kind}`} onClick={() => { setV(start()); setFault(null); setShown(true) }}>{open}</button>
      {shown && (
        <Sheet title={title} onClose={() => setShown(false)}>
          <form ref={form} className="stack" onSubmit={async (e) => { e.preventDefault(); if (busy) return; setBusy(true); setFault(null); try { await save(v); setShown(false) } catch (x) { setFault(x) } finally { setBusy(false) } }}>
            {children}
            {asks.map((a) => {
              const p = { value: v[a.name] ?? '', required: !a.optional, onChange: (e: any) => setV({ ...v, [a.name]: e.target.value }) }
              return (
                <label className="f" key={a.name}><span>{a.label}{a.optional && <i> (optional)</i>}</span>
                  {a.type === 'area' ? <textarea rows={3} {...p} /> : a.type === 'pick' ? <select {...p}>{a.options!.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select> : <input type={a.type === 'number' ? 'text' : (a.type ?? 'text')} inputMode={a.type === 'number' ? 'decimal' : undefined} {...p} />}
                  {a.help && <small>{a.help}</small>}
                </label>
              )
            })}
            <Problem>{fault ? say(fault) : null}</Problem>
            <div className="row">{kind === 'bad' || danger ? <Hold run={() => form.current?.requestSubmit()}>{busy ? 'Working' : `Hold to ${go.toLowerCase()}`}</Hold> : <button className="b b-main" disabled={busy} aria-busy={busy}>{busy ? 'Saving' : go}</button>}</div>
          </form>
        </Sheet>
      )}
    </>
  )
}
const AddClient = ({ run }: { run: Run }) => (
  <Form kind="main" open="Add a client" title="Add a client" go="Add client" save={async (v) => { const o = await run('client.add', v); if (o?.client) location.hash = `client/${o.client}` }} asks={[
    { name: 'name', label: 'Business name' }, { name: 'person', label: 'Who signs in' }, { name: 'phone', label: 'Their phone number', type: 'tel' }, { name: 'live_url', label: 'Website address', type: 'url', optional: true, help: 'Starts with https://' },
    { name: 'address', label: 'Billing address', type: 'area', optional: true }]} />
)

function NewCode({ l, onClose }: { l: any; onClose: () => void }) {
  const text = loginMessage(l.person, l.code, `${location.origin}/client`)
  const [copied, setCopied] = useState(false)
  return (
    <Sheet title={`Code for ${l.person}`} onClose={onClose}>
      <p className="bigcode">{l.code}</p>
      <p>This is the only time you can see it. If it is lost, make a new one.</p>
      <pre className="message">{text}</pre>
      <div className="row"><a className="b b-main" target="_blank" rel="noopener" href={`https://wa.me/${l.phone.replace('+', '')}?text=${encodeURIComponent(text)}`}>Send on WhatsApp</a><Act run={async () => { await navigator.clipboard.writeText(text); setCopied(true) }}>{copied ? 'Copied' : 'Copy message'}</Act></div>
    </Sheet>
  )
}

// ---------------------------------------------------------------- what needs Bipin

const Link = ({ x, tab }: { x: any; tab?: string }) => <a href={`#client/${x.client_id}${tab ? `/${tab}` : ''}`}>{x.client}</a>

function Todo({ h, quick, run }: { h: any; quick: Run; run: Run }) {
  const stuck = h.sending.filter((v: any) => v.status === 'failed' || v.delivery === 'manual'), going = h.sending.filter((v: any) => !stuck.includes(v))
  const asking = h.reviews.filter((r: any) => r.status === 'waiting'), shown = h.reviews.filter((r: any) => r.status === 'approved' && r.may_show)
  const none = !asking.length && !h.waiting.length && !h.down.length && !stuck.length && !h.answered.length && !h.requests.length
  const sites = [...new Set<string>(h.waiting.map((c: any) => c.site_id))]
  return (
    <>
      <h2 className="title">To do</h2>
      <ul className="tiles">
        <li data-on={h.waiting.length > 0 || undefined}><b>{h.waiting.length}</b><span>{h.waiting.length === 1 ? 'change' : 'changes'} to approve</span></li>
        <li data-on={h.requests.length > 0 || undefined}><b>{h.requests.length}</b><span>asked for new work</span></li>
        <li><b>{rupees(h.unpaid.reduce((n: number, r: any) => n + r.amount_paise, 0))}</b><span>not paid yet</span></li>
        <li data-bad={h.down.length > 0 || undefined}><b>{h.down.length}</b><span>{h.down.length === 1 ? 'site' : 'sites'} down</span></li>
      </ul>
      {h.down.length > 0 && <section className="alarm"><h3>Site is down</h3><ul className="notes">{h.down.map((s: any) => <li key={s.id}><p><Link x={s} tab="site" />: <a href={s.live_url} target="_blank" rel="noopener">{s.live_url}</a></p><small>Since {new Date(s.down_since).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}. {s.down_reason}</small></li>)}</ul></section>}
      {none && <p className="lead">Nothing is waiting for you.</p>}
      {sites.map((s) => { const list = h.waiting.filter((c: any) => c.site_id === s); return <section key={s}><h3><Link x={list[0]} /></h3><Waiting list={list} {...{ run, quick }} /></section> })}
      {stuck.length > 0 && <section><h3>Approved, not on the site yet</h3><ul className="notes">{stuck.map((v: any) => <li key={v.id}><p><Link x={v} /></p><Sending v={v} quick={quick} /></li>)}</ul></section>}
      {h.requests.length > 0 && <section><h3>Asked for something new</h3><ul className="notes">{h.requests.map((r: any) => <li key={r.id}><p><Link x={r} tab="money" />: {r.body}</p><small>{r.status === 'agreed' ? 'Said yes to your price. Mark it done when it is finished.' : 'Waiting for your price'}</small></li>)}</ul></section>}
      {h.answered.length > 0 && <section><h3>Sent you what you asked for</h3><ul className="notes">{h.answered.map((n: any) => <li key={n.id}><p><Link x={n} tab="progress" />: {n.title}</p></li>)}</ul></section>}
      {going.length > 0 && <section><h3>Going up now</h3><ul className="notes">{going.map((v: any) => <li key={v.id}><p><Link x={v} /></p><small>Sent. Waiting for the site to show it.</small></li>)}</ul></section>}
      {h.renewals.length > 0 && <section><h3>Renewals in the next 30 days</h3><ul className="money">{h.renewals.map((r: any) => <li key={r.id}><span><Link x={r} tab="money" />: {r.label}<small>{when(r.renews_on)}</small></span>{r.amount_paise && <b>{rupees(r.amount_paise)}</b>}</li>)}</ul></section>}
      {h.unpaid.length > 0 && <section><h3>Not paid yet</h3><ul className="money">{h.unpaid.map((r: any) => <li key={r.id}><span><Link x={r} tab="money" />: {r.label}<small>{r.due_on ? `Due ${when(r.due_on)}` : 'No due date'}</small></span><b>{rupees(r.amount_paise)}</b></li>)}</ul></section>}
      {asking.length > 0 && <section><h3>Reviews to check</h3><ul className="notes">{asking.map((r: any) => <li key={r.id}><p>{r.body}</p><small>{r.person}, {r.business}. {r.may_show ? 'They allow it on your website.' : 'For you only: they did not allow it on your website.'}</small>
        <div className="row">{r.may_show && <Act kind="main" run={() => quick('review.set', { id: r.id, status: 'approved' }, 'On your portfolio')}>Put on my portfolio</Act>}<Act kind="quiet" run={() => quick('review.set', { id: r.id, status: 'declined' })}>{r.may_show ? 'Don’t show it' : 'Done'}</Act></div></li>)}</ul></section>}
      {shown.length > 0 && <section><h3>On your portfolio</h3><ul className="notes">{shown.map((r: any) => <li key={r.id}><p>{r.body}</p><small>{r.person}, {r.business}</small><div className="row"><Act kind="quiet" run={() => quick('review.set', { id: r.id, status: 'declined' }, 'Taken off')}>Take it off</Act></div></li>)}</ul></section>}
      {!h.emailReady && <p className="help">Alert emails are not set up yet, so news only shows here.</p>}
    </>
  )
}

function Waiting({ list, run, quick }: { list: any[]; run: Run; quick: Run }) {
  const ok = list.filter((c) => c.price?.status !== 'quoted')
  const send = (ids: string[]) => quick('approve', { site: list[0].site_id, changes: ids }, 'Approved')
  return (
    <>
      {list.map((c) => (
        <article className="change" key={c.id}>
          <h4>{c.label}</h4>
          <div className="compare">
            <div><small>Now</small><Value kind={c.kind} rules={c.rules} value={c.old_value} t={t} admin /></div>
            <div><small>New</small><Value kind={c.kind} rules={c.rules} value={c.new_value} t={t} admin /></div>
          </div>
          {c.price && <p className="state" data-state={c.price.status === 'quoted' ? 'waiting' : 'live'}>{rupees(c.price.amount_paise)}, {c.price.status === 'quoted' ? 'waiting for their yes' : 'they said yes'}</p>}
          {!c.price && c.over_free && <p className="state" data-state="waiting">Past the free changes for this month</p>}
          <div className="row">
            <Act kind="main" disabled={c.price?.status === 'quoted'} run={() => send([c.id])}>Approve</Act>
            <Form open="Say no" title="Say no to this change" go="Say no" kind="plain" save={(v) => run('change.decline', { id: c.id, ...v }, 'Declined')} asks={[{ name: 'reply', label: 'Why', type: 'area', optional: true, help: 'The client reads this' }]} />
            {c.price?.status !== 'agreed' && <Form open={c.price ? 'Change price' : 'Ask for a price first'} title="Price for this change" go="Send price" kind="quiet" save={(v) => run('change.price', { id: c.id, ...v }, 'Price sent')} asks={[{ name: 'amount', label: 'Amount in rupees', type: 'number' }, { name: 'detail', label: 'What it covers', type: 'area', optional: true }]} />}
            {c.is_free_eligible && <Act kind="quiet" run={() => quick('change.free', { id: c.id }, 'This one will not count')}>Don’t count this one</Act>}
          </div>
        </article>
      ))}
      {ok.length > 1 && <Act run={() => send(ok.map((c) => c.id))}>Approve all {ok.length}</Act>}
    </>
  )
}

function Sending({ v, quick }: { v: any; quick: Run }) {
  const failed = v.status === 'failed'
  return (
    <>
      <small>{failed ? `Could not send it. ${WHY[v.error] ?? 'Check the site settings.'}` : v.delivery === 'manual' ? 'This site is not connected, so put the change on it yourself.' : 'Waiting to be sent.'}</small>
      <div className="row">
        {failed && v.error === 'edited_by_hand' ? <Act kind="bad" run={() => quick('version.retry', { site: v.site_id, force: true }, 'Sent')}>Replace the hand edit</Act> : failed && <Act kind="main" run={() => quick('version.retry', { site: v.site_id }, 'Trying again')}>Try again</Act>}
        <Act kind={failed ? 'quiet' : 'main'} run={() => quick('version.done', { id: v.id }, 'Marked as done')}>Mark as done</Act>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- one client

const TABS = [['changes', 'Changes'], ['content', 'Content'], ['progress', 'Progress'], ['money', 'Money'], ['people', 'People'], ['site', 'Site']] as const

function Client({ d, run, quick, ready }: { d: any; run: Run; quick: Run; ready: boolean }) {
  const first = () => (TABS.find(([k]) => k === location.hash.split('/')[2])?.[0] ?? 'changes')
  const [tab, setTab] = useState<string>(first), [siteId, setSite] = useState(d.sites[0]?.id)
  useEffect(() => { const f = () => smooth(() => setTab(first())); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const site = d.sites.find((s: any) => s.id === siteId) ?? d.sites[0], c = d.client
  const here = (x: any) => x.site_id === site?.id
  const p = { d, run, quick, site, here, ready }
  return (
    <>
      <header className="who"><h2 className="title">{c.name}</h2>{site?.open_url && <a href={site.open_url} target="_blank" rel="noopener">Open their site</a>}</header>
      {site?.down_since && <p className="state" data-state="declined">Their site is down. {site.down_reason}</p>}
      <nav className="tabs" aria-label={c.name}>{TABS.map(([k, n]) => <a key={k} href={`#client/${c.id}/${k}`} aria-current={tab === k ? 'page' : undefined}>{n}{k === 'changes' && d.waiting.length ? ` ${d.waiting.length}` : ''}</a>)}</nav>
      {d.sites.length > 1 && <label className="f"><span>Website</span><select value={site.id} onChange={(e) => setSite(e.target.value)}>{d.sites.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
      {tab === 'changes' && <Changes {...p} />}{tab === 'content' && <Content {...p} />}{tab === 'progress' && <Progress {...p} />}
      {tab === 'money' && <Money {...p} />}{tab === 'people' && <People {...p} />}{tab === 'site' && <Site {...p} />}
    </>
  )
}
type P = { d: any; run: Run; quick: Run; site: any; here: (x: any) => boolean; ready: boolean }

const STATUS: Record<string, string> = { queued: 'Waiting to be sent', sending: 'Sending', sent: 'Sent, not showing yet', live: 'On the site', failed: 'Not sent', superseded: 'Replaced by a newer one' }

function Changes({ d, run, quick, site, here }: P) {
  const list = d.waiting.filter(here), versions = d.versions.filter(here), newest = versions[0]
  const label = (k: string) => d.fields.find((f: any) => here(f) && f.key === k)
  return (
    <>
      <section><h3>Waiting for you</h3>{list.length ? <Waiting list={list} {...{ run, quick }} /> : <p className="faint">Nothing is waiting.</p>}</section>
      {newest && ['failed', 'queued'].includes(newest.status) && <section><h3>Approved, not on the site yet</h3><Sending v={{ ...newest, delivery: site.delivery }} quick={quick} /></section>}
      <section>
        <h3>History</h3>
        {versions.length === 0 && <p className="faint">Nothing has been sent to this site yet.</p>}
        <ul className="notes">
          {versions.map((v: any, i: number) => {
            const was = versions[i + 1]?.content, moved = was ? Object.keys(v.content).filter((k) => JSON.stringify(v.content[k]) !== JSON.stringify(was[k])) : []
            return (
              <li key={v.id}>
                <p>{when(v.created_at)}: {v.restored_from ? `went back to ${when(versions.find((x: any) => x.number === v.restored_from)?.created_at ?? v.created_at)}` : was ? moved.map((k) => label(k)?.label ?? k).join(', ') || 'no difference' : 'first version'}</p>
                <small>{v.status === 'live' && versions.find((x: any) => x.status === 'live') !== v ? 'Was on the site' : STATUS[v.status]}</small>
                {moved.length > 0 && <details><summary>Before and after</summary>{moved.map((k) => <div className="compare" key={k}><div><small>Before</small><Value kind={label(k)?.kind ?? 'text'} rules={label(k)?.rules} value={was[k]} t={t} admin /></div><div><small>After</small><Value kind={label(k)?.kind ?? 'text'} rules={label(k)?.rules} value={v.content[k]} t={t} admin /></div></div>)}</details>}
                {i > 0 && <Form kind="quiet" open="Go back to this" title="Go back to this version?" go="Go back" asks={[]} save={() => run('restore', { site: site.id, number: v.number }, 'Going back')}><p>The site will show what it had on {when(v.created_at)}. Nothing is lost: you can come forward again from this list.</p></Form>}
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

const KIND: Record<string, string> = { text: 'Short text', long_text: 'Long text', phone: 'Phone number', email: 'Email', link: 'Web link', rows: 'List, such as prices', photo: 'Photo', photo_list: 'Several photos', offer: 'Festival offer, with dates' }

function Content({ d, run, quick, site, here }: P) {
  const fields = d.fields.filter(here), [open, setOpen] = useState<any>(null)
  return (
    <section>
      <h3>What this client can change</h3>
      {fields.length === 0 && <p>Add each thing on their site they may change, such as opening hours or a photo.</p>}
      <ul className="items">{fields.map((f: any) => <li key={f.id}><button type="button" onClick={() => setOpen(f)}><span className="item-name">{f.label}</span><span className="item-value"><Value kind={f.kind} rules={f.rules} value={f.value} t={t} short admin /></span><small>{KIND[f.kind]}. Name in the code: {f.key}</small></button></li>)}</ul>
      <div className="row">
        <Form open="Add an item" title="Add an item" go="Add" save={(v) => run('field.add', { site: site.id, ...v })} asks={[{ name: 'label', label: 'What the client calls it', help: 'For example: Opening hours' }, { name: 'kind', label: 'What kind of thing it is', type: 'pick', options: KINDS.map((k) => [k, KIND[k]]) }]} />
        {site.unpublished && fields.length > 0 && <Act kind="main" run={() => quick('site.publish', { site: site.id }, 'Sending to their site')}>Send to their site</Act>}
      </div>
      {open && <FieldSheet f={open} run={run} onClose={() => setOpen(null)} />}
    </section>
  )
}

function FieldSheet({ f, run, onClose }: { f: any; run: Run; onClose: () => void }) {
  const [value, setValue] = useState(f.value), [busy, setBusy] = useState(false), [fault, setFault] = useState<unknown>(null)
  const columns = (f.rules.columns ?? ['Item', 'Price']).join(', ')
  const go = async (name: string, body: any) => { try { await run(name, body); onClose() } catch (e) { setFault(e) } }
  return (
    <Sheet title={f.label} onClose={onClose}>
      <div className="stack">
        <Edit field={f} value={value} t={t} admin onBusy={setBusy} onError={setFault} onChange={(v) => { setValue(v); setFault(null) }} />
        <Problem>{fault ? say(fault) : null}</Problem>
        <div className="row"><Act kind="main" disabled={busy} run={() => go('field.value', { id: f.id, value })}>Save</Act></div>
        <p className="help">This saves it here. Use “Send to their site” to put it on the site.</p>
        <div className="row">
          <Form kind="quiet" open="Name and limits" title={f.label} go="Save" save={async (v) => { await run('field.save', { id: f.id, ...v, columns: String(v.columns ?? '').split(',').map((x) => x.trim()) }); onClose() }} asks={[
            { name: 'label', label: 'What the client calls it', value: f.label }, { name: 'section', label: 'Heading it sits under', value: f.section, optional: true }, { name: 'help', label: 'Hint for the client', value: f.help, optional: true },
            ...(f.kind === 'photo' ? [] : [{ name: 'max', label: f.kind === 'rows' ? 'Most lines' : f.kind === 'photo_list' ? 'Most photos' : 'Most letters', value: limitOf(f.kind, f.rules), type: 'number' as const }]),
            ...(f.kind === 'rows' ? [{ name: 'columns', label: 'Columns, with commas between', value: columns }] : []),
          ]} />
          <Form kind="bad" open="Remove" title={`Remove ${f.label}?`} go="Remove" asks={[]} save={async () => { await run('field.drop', { id: f.id }); onClose() }}><p>The client can no longer change it, and any change to it that is waiting is dropped. Their site keeps what it shows now until you next send something.</p></Form>
        </div>
      </div>
    </Sheet>
  )
}

function Progress({ d, run, quick, site, here }: P) {
  const next: Record<string, string> = { todo: 'doing', doing: 'done', done: 'todo' }, go: Record<string, string> = { todo: 'Start', doing: 'Mark done', done: 'Reopen' }
  return (
    <>
      <section>
        <h3>Progress</h3>
        <ul className="money">{d.stages.filter(here).map((s: any) => <li key={s.id}><span>{s.title}<small>{s.state === 'done' ? `Done ${s.done_on ? when(s.done_on) : ''}` : s.state === 'doing' ? 'Happening now' : 'Not started'}</small></span><span className="row"><Act run={() => quick('stage.save', { ...s, state: next[s.state] })}>{go[s.state]}</Act><Form kind="quiet" open="Rename" title="Rename" go="Save" save={(v) => run('stage.save', { ...s, ...v })} asks={[{ name: 'title', label: 'Name', value: s.title }]} /><Form danger kind="quiet" open="Remove" title={`Remove ${s.title}?`} go="Remove" asks={[]} save={() => run('stage.drop', { id: s.id }, 'Removed')}><p>The client no longer sees this stage. It cannot be brought back, only added again.</p></Form></span></li>)}</ul>
        <Form open="Add a stage" title="Add a stage" go="Add" save={(v) => run('stage.add', { site: site.id, ...v })} asks={[{ name: 'title', label: 'Name' }]} />
      </section>
      <section>
        <h3>Notes to the client</h3>
        <ul className="notes">{d.updates.filter(here).map((u: any) => <li key={u.id}><p>{u.body}</p><small>{when(u.created_at)}</small><div className="row"><Form danger kind="quiet" open="Remove" title={`Remove this note?`} go="Remove" asks={[]} save={() => run('update.drop', { id: u.id }, 'Removed')}><p>The client can no longer read it. It cannot be brought back.</p></Form></div></li>)}</ul>
        <Form open="Write a note" title="Write a note" go="Post" save={(v) => run('update.add', { site: site.id, ...v }, 'Posted')} asks={[{ name: 'body', label: 'What is new', type: 'area' }]} />
      </section>
      <section>
        <h3>Needed from the client</h3>
        <ul className="notes">{d.needs.filter(here).map((n: any) => (
          <li key={n.id}><p><b>{n.title}</b></p>{n.detail && <p>{n.detail}</p>}{n.answer && <p className="reply">{n.answer}</p>}
            {d.files.filter((f: any) => f.need_id === n.id).map((f: any) => <p key={f.id}><a href={`/api/portal?file=${f.id}&admin=1`} target="_blank" rel="noopener">{f.name}</a></p>)}
            <small>{{ open: 'Waiting for them', answered: 'They answered', done: 'Done' }[n.status as string]}</small>
            <div className="row">{n.status !== 'done' && <Act run={() => quick('need.set', { id: n.id, status: 'done' })}>Mark done</Act>}{n.status === 'answered' && <Act kind="quiet" run={() => quick('need.set', { id: n.id, status: 'open' })}>Ask again</Act>}<Form danger kind="quiet" open="Remove" title="Remove this?" go="Remove" asks={[]} save={() => run('need.drop', { id: n.id })}><p>Anything they sent for it is deleted too.</p></Form></div></li>
        ))}</ul>
        <Form open="Ask for something" title="Ask for something" go="Ask" save={(v) => run('need.add', { site: site.id, ...v }, 'Added to their list')} asks={[{ name: 'title', label: 'What you need' }, { name: 'detail', label: 'More about it', type: 'area', optional: true }]} />
      </section>
    </>
  )
}

const PAY: Record<string, string> = { quoted: 'Waiting for their yes', agreed: 'They said yes', due: 'To be paid', paid: 'Paid', cancelled: 'Cancelled' }
const today = () => new Date(Date.now() + 19_800_000).toISOString().slice(0, 10)

function Money({ d, run, quick, site, here }: P) {
  const asked = d.requests.filter(here)
  return (
    <>
      <section>
        <h3>Asked for something new</h3>
        {asked.length === 0 && <p className="faint">Nothing asked yet.</p>}
        <ul className="notes">{asked.map((r: any) => (
          <li key={r.id}><p>{r.body}</p>{r.reply && <p className="reply">{r.reply}</p>}<small>{{ new: 'Waiting for your price', quoted: 'Price sent', agreed: 'They said yes', declined: 'Not going ahead', done: 'Done' }[r.status as string]}</small>
            <div className="row">
              {['new', 'quoted'].includes(r.status) && <Form kind={r.status === 'new' ? 'main' : 'quiet'} open={r.status === 'new' ? 'Send a price' : 'Change the price'} title="Send a price" go="Send price" save={(v) => run('request.quote', { id: r.id, ...v }, 'Price sent')} asks={[{ name: 'label', label: 'Name for the work' }, { name: 'amount', label: 'Amount in rupees', type: 'number' }, { name: 'detail', label: 'What they get, and when', type: 'area' }]} />}
              {r.status === 'agreed' && <Act kind="main" run={() => quick('request.set', { id: r.id, status: 'done' })}>Mark done</Act>}
              {['new', 'quoted'].includes(r.status) && <Form kind="quiet" open="Say no" title="Say no to this" go="Say no" save={(v) => run('request.set', { id: r.id, status: 'declined', ...v })} asks={[{ name: 'reply', label: 'Why', type: 'area', optional: true, help: 'The client reads this' }]} />}
            </div></li>
        ))}</ul>
      </section>
      <section>
        <h3>Payments</h3>
        <ul className="money">{d.charges.filter((h: any) => h.status !== 'cancelled').map((h: any) => (
          <li key={h.id}><span>{h.label}<small>{PAY[h.status]}{h.status === 'due' && h.due_on ? ` by ${when(h.due_on)}` : h.status === 'paid' ? ` ${when(h.paid_on)}` : ''}</small>
            <span className="row">
              {h.status === 'agreed' && <Form open="Ask for payment" title="Ask for payment" go="Save" save={(v) => run('charge.set', { id: h.id, status: 'due', ...v })} asks={[{ name: 'due_on', label: 'Pay by', type: 'date', optional: true }]} />}
              {['agreed', 'due'].includes(h.status) && <Form open="Mark paid" title={`${h.label} paid?`} go="Mark paid" save={(v) => run('charge.set', { id: h.id, status: 'paid', ...v }, 'Marked as paid')} asks={[{ name: 'paid_on', label: 'Paid on', type: 'date', value: today() }]} />}
              {(() => { const inv = d.invoices.find((i: any) => i.charge_id === h.id && !i.cancelled_on); return inv ? <><InvoiceButtons inv={inv} charges={d.charges} /><Form kind="quiet" open="Cancel invoice" title={`Cancel invoice ${inv.number}?`} go="Cancel invoice" save={(v) => run('invoice.cancel', { id: inv.id, ...v }, 'Invoice cancelled')} asks={[{ name: 'reason', label: 'Why', help: 'The client reads this' }]}><p>The number is never used again. You can then make a corrected invoice.</p></Form></> : h.status !== 'quoted' && <Act run={() => quick('invoice.make', { charge: h.id }, 'Invoice made')}>Make invoice</Act> })()}
              {d.invoices.some((i: any) => i.charge_id === h.id && !i.cancelled_on) && h.status !== 'paid' ? null : h.status === 'paid' ? <Act kind="quiet" run={() => quick('charge.set', { id: h.id, status: 'due' })}>Not paid after all</Act> : <Form kind="quiet" open="Cancel" title={`Cancel ${h.label}?`} go="Cancel it" asks={[]} save={() => run('charge.set', { id: h.id, status: 'cancelled' })}><p>The client will no longer see it.</p></Form>}
            </span></span><b>{rupees(h.amount_paise)}</b></li>
        ))}</ul>
        {d.invoices.some((i: any) => i.cancelled_on) && <><h3>Cancelled invoices</h3><ul className="money">{d.invoices.filter((i: any) => i.cancelled_on).map((i: any) => <li key={i.id}><span>No. {i.number}<small>{invoiceState(i, d.charges)}. {i.cancel_reason}</small><span className="row"><InvoiceButtons inv={i} charges={d.charges} /></span></span><b>{rupees(i.data.amount_paise)}</b></li>)}</ul></>}
        <Form open="Add a payment" title="Add a payment" go="Add" save={(v) => run('charge.add', { client: d.client.id, ...v })} asks={[{ name: 'label', label: 'What it is for' }, { name: 'amount', label: 'Amount in rupees', type: 'number' }, { name: 'status', label: 'Do they need to agree first?', type: 'pick', options: [['due', 'No, it is already agreed'], ['quoted', 'Yes, send it as a price']] }, { name: 'due_on', label: 'Pay by', type: 'date', optional: true }, { name: 'detail', label: 'What they get', type: 'area', optional: true }]} />
      </section>
      <section>
        <h3>Renewals</h3>
        <ul className="money">{d.renewals.filter(here).map((r: any) => <li key={r.id}><span>{r.label}<small>{when(r.renews_on)}</small><span className="row"><Act run={() => quick('renewal.renewed', { id: r.id }, 'Moved to next year')}>Renewed for a year</Act><Form danger kind="quiet" open="Remove" title={`Remove ${r.label}?`} go="Remove" asks={[]} save={() => run('renewal.drop', { id: r.id }, 'Removed')}><p>The client no longer sees it, and you get no more reminders for it.</p></Form></span></span>{r.amount_paise && <b>{rupees(r.amount_paise)}</b>}</li>)}</ul>
        <Form open="Add a renewal" title="Add a renewal" go="Add" save={(v) => run('renewal.add', { site: site.id, ...v })} asks={[{ name: 'kind', label: 'What renews', type: 'pick', options: [['domain', 'Domain'], ['hosting', 'Hosting'], ['care', 'Care plan'], ['other', 'Something else']] }, { name: 'label', label: 'Name', help: 'For example, the domain itself' }, { name: 'renews_on', label: 'Renews on', type: 'date' }, { name: 'amount', label: 'Amount in rupees', type: 'number', optional: true }]} />
        <p className="help">You are reminded 30 days, 7 days and 1 day before.</p>
      </section>
    </>
  )
}

function People({ d, run, quick }: P) {
  return (
    <section>
      <h3>Who can sign in</h3>
      <ul className="notes">{d.logins.map((l: any) => (
        <li key={l.id}><p><b>{l.person_name}</b>, {l.phone}</p><small>{l.disabled_at ? 'Turned off' : l.last_in ? `Last signed in ${when(l.last_in)}` : 'Has not signed in yet'}</small>
          <div className="row">
            <Form open="New code" title={`New code for ${l.person_name}?`} go="Make a new code" asks={[]} save={() => run('login.code', { id: l.id })}><p>The old code stops working and they are signed out everywhere.</p></Form>
            <Act kind="quiet" run={() => quick('login.unlock', { id: l.id }, 'They can try again now')}>Unlock</Act>
            <Act kind="quiet" run={() => quick('login.off', { id: l.id, off: !l.disabled_at })}>{l.disabled_at ? 'Turn on' : 'Turn off'}</Act>
          </div></li>
      ))}</ul>
      <Form open="Add a person" title="Add a person" go="Add" save={(v) => run('login.add', { client: d.client.id, ...v })} asks={[{ name: 'person', label: 'Name' }, { name: 'phone', label: 'Phone number', type: 'tel' }]} />
    </section>
  )
}

function Site({ d, run, site, ready }: P) {
  const c = d.client, s30 = d.stats.filter((s: any) => s.site_id === site?.id).reduce((a: any, s: any) => [a[0] + s.visits, a[1] + s.enquiries], [0, 0])
  const snippet = `<script src="/site-kit.js" data-home="${location.origin}" data-site="${site?.id}" defer></script>`
  return (
    <>
      <section>
        <h3>Website</h3>
        <dl className="facts"><dt>Address</dt><dd>{site.live_url ?? 'Not set'}</dd><dt>How changes get there</dt><dd>{site.delivery === 'github' ? `Sent to ${site.repo}, branch ${site.branch}` : 'By hand'}</dd><dt>Last checked</dt><dd>{site.checked_at ? `${new Date(site.checked_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}, ${site.down_since ? 'down' : 'working'}` : 'Not yet'}</dd><dt>Last 30 days</dt><dd>{s30[0]} visits, {s30[1]} enquiries</dd></dl>
        <div className="row">
          <Form open="Edit" title="Website settings" go="Save" save={(v) => run('site.save', { id: site.id, ...v }, 'Saved')} asks={[
            { name: 'name', label: 'Name', value: site.name }, { name: 'live_url', label: 'Website address', value: site.live_url ?? '', optional: true }, { name: 'preview_url', label: 'Preview address', value: site.preview_url ?? '', optional: true, help: 'Used until the site is live' },
            { name: 'delivery', label: 'How changes get there', type: 'pick', value: site.delivery, options: [['manual', 'I do it by hand'], ['github', 'Send to GitHub when I approve']] }, { name: 'repo', label: 'Repository', value: site.repo ?? '', optional: true, help: 'owner/name' }, { name: 'branch', label: 'Branch', value: site.branch }, { name: 'content_path', label: 'Content file', value: site.content_path }, { name: 'photos_path', label: 'Photos folder', value: site.photos_path },
          ]}>{!ready && <p className="state" data-state="waiting">Sending to GitHub needs the publishing key on the server first.</p>}</Form>
          <Form kind="quiet" open="Add another website" title="Add another website" go="Add" save={(v) => run('site.add', { client: c.id, ...v })} asks={[{ name: 'site', label: 'Name' }, { name: 'live_url', label: 'Website address', optional: true }]} />
        </div>
        <details><summary>Line to put in their site</summary><p>Copy <code>portal/kit/site-kit.js</code> into their site, then add this line. It turns on tap to edit and counts visits.</p><pre className="message">{snippet}</pre></details>
      </section>
      <section>
        <h3>Client</h3>
        <dl className="facts"><dt>Status</dt><dd>{{ active: 'Active', paused: 'Paused, cannot sign in', archived: 'Archived, cannot sign in' }[c.status as string]}</dd><dt>Free changes a month</dt><dd>{c.free_changes === null ? 'No limit' : `${c.free_used} of ${c.free_changes} used`}</dd><dt>Private notes</dt><dd className="long">{c.notes || 'None'}</dd></dl>
        <Form open="Edit" title={c.name} go="Save" save={(v) => run('client.save', { id: c.id, ...v }, 'Saved')} asks={[{ name: 'name', label: 'Business name', value: c.name }, { name: 'status', label: 'Status', type: 'pick', value: c.status, options: [['active', 'Active'], ['paused', 'Paused'], ['archived', 'Archived']] }, { name: 'free_changes', label: 'Free changes a month', type: 'number', value: c.free_changes ?? '', optional: true, help: 'Leave empty for no limit' }, { name: 'address', label: 'Billing address', type: 'area', value: c.address, optional: true, help: 'Printed on their invoices' }, { name: 'notes', label: 'Private notes', type: 'area', value: c.notes, optional: true, help: 'The client never sees these' }]} />
      </section>
    </>
  )
}
