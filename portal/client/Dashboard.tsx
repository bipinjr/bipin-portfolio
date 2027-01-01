import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { post, rupees, when } from '../ui/api'
import { Act, Icon, Picture, Toast } from '../ui/parts'
import { smooth, still } from '../ui/smooth'
import { Arrow, Languages } from './Door'
import { Ask, Needs, Payments, Progress, Quote, stageName, Visits, Website } from './pages'
import { ALL, PLACES, THUMB, wordOf, type PlaceId } from './places'
import { wrong, type Lang, type T } from './words'

export type Props = { t: T; lang: Lang; data: any; load: () => Promise<any>; put: (change: (d: any) => void) => void; say: (s: string) => void; site: any; go: (to: PlaceId) => void }
const here = (): PlaceId => { const h = location.hash.slice(1) as PlaceId; return ALL.includes(h) ? h : 'home' }
const named = (on: boolean, name: string): CSSProperties | undefined => (on ? { viewTransitionName: name } : undefined)

/** Moving between places. A card opens into its page, and going back puts it where it was, at the same scroll position. */
function useTravel() {
  const [place, setPlace] = useState<PlaceId>(here)
  const [card, setCard] = useState<PlaceId | null>(null)      // the card that opened this page, if one did
  const homeAt = useRef(0), now = useRef(place)
  const show = (to: PlaceId, y: number, animate = true) => { now.current = to; smooth(() => setPlace(to), animate, () => scrollTo(0, y)) }
  useEffect(() => {
    history.scrollRestoration = 'manual'
    // A phone that draws its own swipe-back animation does not need a second one from us.
    const f = (e: PopStateEvent) => { const to = here(); if (to !== now.current) show(to, to === 'home' ? homeAt.current : 0, !(e as { hasUAVisualTransition?: boolean }).hasUAVisualTransition) }
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  const go = (to: PlaceId, fromCard = false) => {
    if (to === now.current) return scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' })
    const fromHome = now.current === 'home'
    if (fromHome) homeAt.current = scrollY
    flushSync(() => setCard(fromCard ? to : null))
    history.pushState({ fromHome }, '', `#${to}`)
    show(to, 0)
  }
  const back = () => (history.state?.fromHome ? history.back() : go('home'))
  return { place, card, go, back }
}

export function Dashboard({ t, lang, choose, data, load, put, onOut }: { t: T; lang: Lang; choose: (l: Lang) => void; data: any; load: () => Promise<any>; put: Props['put']; onOut: () => Promise<void> }) {
  const { place, card, go, back } = useTravel()
  const [siteId, setSite] = useState<string>(data.sites[0]?.id)
  const [toast, say] = useState('')
  const site = data.sites.find((s: any) => s.id === siteId) ?? data.sites[0]
  const props: Props = { t, lang, data, load, put, say, site, go }
  const drafts = data.changes.filter((c: any) => c.status === 'draft' && c.site_id === site?.id).length
  const title = useRef<HTMLHeadingElement>(null), first = useRef(true)
  // A new page is announced from its title. Back returns to the card that was opened.
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const opened = place === 'home' && card ? document.querySelector<HTMLElement>(`.card-${card}`) : null;
    (opened ?? title.current)?.focus({ preventScroll: true })
  }, [place])

  const menu = (list: PlaceId[]) => list.map((p) => (
    <button key={p} type="button" aria-current={place === p || (list === THUMB && p === 'home' && !THUMB.includes(place)) ? 'page' : undefined} onClick={() => go(p)}><Icon name={p} /><span>{t(wordOf(p))}</span></button>
  ))
  const Page = { website: Website, progress: Progress, needs: Needs, visits: Visits, payments: Payments, ask: Ask }[place as 'website']
  return (
    <div className="desk" data-place={place}>
      <aside className="side">
        <b className="side-name">{data.client.name}</b>
        <nav aria-label={data.client.name}>{menu(ALL)}</nav>
        <Languages lang={lang} choose={choose} t={t} />
        <Act kind="quiet" run={onOut}>{t('signout')}</Act>
      </aside>
      {place === 'home' || !site ? <Home {...props} choose={choose} card={card} open={(p) => go(p, true)} title={title} onOut={onOut} sites={data.sites.length > 1 && <label className="languages"><span className="hide">{t('website')}</span><select value={site.id} onChange={(e) => setSite(e.target.value)}>{data.sites.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>} /> : (
        <main className="place" key={place}>
          <div className="place-top" style={named(true, 'place')}><img src={PLACES[place].picture} alt="" style={{ objectPosition: PLACES[place].at }} /></div>
          <button type="button" className="place-back" onClick={back}><Icon name="back" />{t('home')}</button>
          <div className="place-body" style={named(true, 'place-body')}>
            <h1 ref={title} tabIndex={-1}>{t(PLACES[place].word)}</h1>
            <Page {...props} />
          </div>
        </main>
      )}
      <div className="foot-bar">
        {drafts > 0 && (
          <div className="sendbar" role="region" aria-label={t('send')}>
            <p>{drafts === 1 ? t('send_bar_1') : t('send_bar', { n: drafts })}</p>
            <Act done={t('sent_short')} after={async () => { await load(); say(t('sent')) }} run={async () => { try { await post('client.send', { site: site.id }) } catch (e) { say(wrong(t, e)); return false } }}>{t('send')}</Act>
          </div>
        )}
        <nav className="dock" aria-label={data.client.name} style={{ ['--at' as string]: Math.max(0, THUMB.indexOf(place)) }}>{menu(THUMB)}</nav>
      </div>
      {toast && <Toast text={toast} onGone={() => say('')} />}
    </div>
  )
}

const tilt = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse' || still()) return
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', ((e.clientX - r.left) / r.width - 0.5).toFixed(2))
  e.currentTarget.style.setProperty('--y', ((e.clientY - r.top) / r.height - 0.5).toFixed(2))
}
const flat = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.removeProperty('--x'); e.currentTarget.style.removeProperty('--y') }

function Home({ t, lang, data, load, put, say, site, go, choose, card, open, title, onOut, sites }: Props & { choose: (l: Lang) => void; card: PlaceId | null; open: (p: PlaceId) => void; title: React.RefObject<HTMLHeadingElement | null>; onOut: () => Promise<void>; sites: ReactNode }) {
  const mine = (x: any) => x.site_id === site?.id
  const quotes = data.charges.filter((c: any) => c.status === 'quoted'), due = data.charges.filter((c: any) => c.status === 'due')
  const needs = data.needs.filter((n: any) => mine(n) && n.status === 'open').length
  const waiting = data.changes.filter((c: any) => mine(c) && c.status === 'waiting').length
  const visits = data.stats.filter(mine).reduce((n: number, s: any) => n + Number(s.visits), 0)
  const stage = data.stages.find((s: any) => mine(s) && s.state === 'doing'), renewal = data.renewals.find(mine)
  const note = data.updates.find(mine)
  // Only say the site works when it was looked at recently.
  const health = site?.down_since ? 'down' : site?.checked_at && Date.now() - Date.parse(site.checked_at) < 7_200_000 ? 'ok' : null
  const facts: Record<Exclude<PlaceId, 'home'>, string> = {
    website: waiting ? t('c_waiting', { n: waiting }) : data.fields.filter(mine).length === 1 ? t('c_fields_1') : t('c_fields', { n: data.fields.filter(mine).length }),
    progress: stage ? `${stageName(stage, t)}: ${t('stage_doing')}` : '',
    needs: needs === 0 ? t('c_needs_0') : needs === 1 ? t('c_needs_1') : t('c_needs', { n: needs }),
    visits: visits ? `${t('visits_h')}: ${t('visits', { n: visits })}` : t('visits_none'),
    payments: due.length ? t('c_due', { amount: rupees(due.reduce((n: number, c: any) => n + c.amount_paise, 0)) }) : renewal ? `${renewal.label}: ${t('renews', { date: when(renewal.renews_on, lang) })}` : t('no_charges'),
    ask: t('c_ask'),
  }
  return (
    <main className="home">
      <header className="hero">
        <div className="hero-pic" style={named(!card, 'place')}><Picture of="client-dashboard" /></div>
        <div className="hero-text">
          <h1 ref={title} tabIndex={-1}>{t('hello', { name: data.me?.person_name ?? data.client.name })}</h1>
          {health && <p className="health" data-state={health}>{t(health === 'ok' ? 'site_ok' : 'site_down')}</p>}
          <div className="row">{site?.open_url && <a className="b" href={site.open_url} target="_blank" rel="noopener">{t('open_site')}</a>}{sites}<span className="only-phone"><Languages lang={lang} choose={choose} t={t} /></span></div>
        </div>
      </header>
      <section className="panel next">
        <h2>{t('next')}</h2>
        {quotes.map((q: any) => <Quote key={q.id} {...{ q, t, load, put, say }} />)}
        {needs > 0 && <button type="button" className="todo" onClick={() => go('needs')}><span>{data.needs.find((n: any) => mine(n) && n.status === 'open').title}</span><Arrow /></button>}
        {due.map((c: any) => <button type="button" className="todo" key={c.id} onClick={() => go('payments')}><span>{c.label}<small>{t('c_due', { amount: rupees(c.amount_paise) })}{c.due_on ? `, ${t('due', { date: when(c.due_on, lang) })}` : ''}</small></span><Arrow /></button>)}
        {!quotes.length && !needs && !due.length && <p className="lead">{t('clear')}</p>}
        {note && <div className="note"><h3>{t('updates')}</h3><p>{note.body}</p><time dateTime={note.created_at}>{when(note.created_at, lang)}</time></div>}
      </section>
      {(Object.keys(PLACES) as Exclude<PlaceId, 'home'>[]).map((p) => (
        <button key={p} type="button" className={`card card-${p}`} data-place={p} onClick={() => open(p)} onPointerMove={tilt} onPointerLeave={flat}>
          <span className="card-pic" style={named(card === p, 'place')}><img src={PLACES[p].picture} alt="" loading="lazy" style={{ objectPosition: PLACES[p].at }} /></span>
          <span className="card-text" style={named(card === p, 'place-body')}><b>{t(PLACES[p].word)}</b><span>{facts[p]}</span><Arrow /></span>
        </button>
      ))}
      <footer className="built">
        <p>{t('built')}</p>
        <div className="row"><a href="/" target="_blank" rel="noopener">{t('built_more')}</a><button type="button" onClick={() => go('ask')}>{t('ask_h')}</button></div>
        <span className="only-phone"><Act kind="quiet" run={onOut}>{t('signout')}</Act></span>
      </footer>
    </main>
  )
}
