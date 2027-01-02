import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { profile } from '../../src/data/profile'
import { post, rupees, when } from '../ui/api'
import { Act, Icon, Toast } from '../ui/parts'
import { hostOf, Isle, useTime } from '../ui/Isle'
import { smooth, still } from '../ui/smooth'
import { Arrow, Title } from './Door'
import { Approved, Install, LaunchDay, Review, Tour, useTour } from './Extras'
import { SendBar } from './SendBar'
import { Ask, Needs, Payments, Progress, Quote, stageName, Visits, Website } from './pages'
import { ALL, PLACES, THUMB, wordOf, type PlaceId } from './places'
import { t, wrong, type T } from './words'

export type Props = { t: T; data: any; load: () => Promise<any>; put: (change: (d: any) => void) => void; say: (s: string) => void; site: any; go: (to: PlaceId) => void }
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

export function Dashboard({ data, load, put, onOut }: { data: any; load: () => Promise<any>; put: Props['put']; onOut: () => Promise<void> }) {
  const { place, card, go, back } = useTravel()
  const [siteId, setSite] = useState<string>(data.sites[0]?.id)
  const [toast, say] = useState('')
  const site = data.sites.find((s: any) => s.id === siteId) ?? data.sites[0]
  const props: Props = { t, data, load, put, say, site, go }
  const title = useRef<HTMLHeadingElement>(null), first = useRef(true)
  // A new page is announced from its title. Back returns to the card that was opened.
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const opened = place === 'home' && card ? document.querySelector<HTMLElement>(`.card-${card}`) : null;
    (opened ?? title.current)?.focus({ preventScroll: true })
  }, [place])

  const menu = (list: PlaceId[]) => list.map((p) => (
    <button key={p} type="button" aria-current={place === p ? 'page' : undefined} onClick={() => go(p)}><Icon name={p} /><span>{t(wordOf(p))}</span></button>
  ))
  const Page = { website: Website, progress: Progress, needs: Needs, visits: Visits, payments: Payments, ask: Ask }[place as 'website']
  return (
    <div className="desk">
      <header className="top">
        <button type="button" className="mark" aria-label={t('home')} onClick={() => go('home')}>b<i>.</i></button>
        <nav aria-label={t('main')}>{menu(ALL)}</nav>
        <span className="who-pill">{data.client.name}</span>
        <Act kind="quiet" run={onOut}>{t('signout')}</Act>
      </header>
      {place === 'home' || !site ? <Home {...props} card={card} open={(p) => go(p, true)} title={title} onOut={onOut} sites={data.sites.length > 1 && <label className="sites"><span className="hide">{t('website')}</span><select value={site.id} onChange={(e) => setSite(e.target.value)}>{data.sites.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>} /> : (
        <main className="place" key={place}>
          <div className="place-top" style={named(true, 'place')}>
            <Isle focus={PLACES[place].spot} close pins={[{ spot: PLACES[place].spot, label: hostOf(PLACES[place].spot).name, on: true }]} say={{ spot: PLACES[place].spot, line: t(PLACES[place].say) }} />
            <button type="button" className="place-back" onClick={back}><Icon name="back" />{t('home')}</button>
          </div>
          <div className="place-body" style={named(true, 'place-body')}>
            <h1 ref={title} tabIndex={-1}><Title>{t(PLACES[place].title)}</Title></h1>
            <Page {...props} />
          </div>
        </main>
      )}
      <div className="foot-bar">
        <SendBar {...{ site, data, t, load, say }} />
        <nav className="dock" data-none={!THUMB.includes(place) || undefined} aria-label={t('main')} style={{ ['--at' as string]: Math.max(0, THUMB.indexOf(place)) }}>{menu(THUMB)}</nav>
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

function Home({ data, load, put, say, site, go, card, open, title, onOut, sites }: Props & { card: PlaceId | null; open: (p: PlaceId) => void; title: React.RefObject<HTMLHeadingElement | null>; onOut: () => Promise<void>; sites: ReactNode }) {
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
    progress: stage ? `${stageName(stage, t)}: ${t('stage_doing')}` : data.stages.some(mine) && data.stages.filter(mine).every((s: any) => s.state === 'done') ? t('c_done') : '',
    needs: needs === 0 ? t('c_needs_0') : needs === 1 ? t('c_needs_1') : t('c_needs', { n: needs }),
    visits: visits ? `${t('visits_h')}: ${t('visits', { n: visits })}` : t('visits_none'),
    payments: due.length ? t('c_due', { amount: rupees(due.reduce((n: number, c: any) => n + c.amount_paise, 0)) }) : renewal ? `${renewal.label}: ${t('renews', { date: when(renewal.renews_on) })}` : t('no_charges'),
    ask: t('c_ask'),
  }
  const chat = (data.whatsapp || profile.whatsapp).replace(/\D/g, '')
  const time = useTime()
  const tour = useTour(data.client.id)
  const at = tour.stop && PLACES[tour.stop]
  return (
    <main className="home" data-time={time}>
      <div className="hero-isle" style={named(!card, 'place')}>
        <Isle pins={(Object.keys(PLACES) as Exclude<PlaceId, 'home'>[]).map((p) => ({ spot: PLACES[p].spot, label: t(PLACES[p].word), go: () => open(p) }))} focus={at ? at.spot : undefined} say={at ? { spot: at.spot, line: t(at.say) } : { spot: 'plaza', line: t(matchMedia('(max-width: 59.99rem)').matches ? 'say_home_phone' : 'say_home') }} />
      </div>
      <header className="hero">
        <h1 ref={title} tabIndex={-1}><Title>{t('hello', { name: data.me?.person_name ?? data.client.name })}</Title></h1>
        {health && <p className="health" data-state={health}>{t(health === 'ok' ? 'site_ok' : 'site_down')}</p>}
        <div className="row">{site?.open_url && <a className="b" href={site.open_url} target="_blank" rel="noopener">{t('open_site')}</a>}{chat && <a className="b" href={`https://wa.me/${chat}?text=${encodeURIComponent(t('wa_text', { name: data.client.name }))}`} target="_blank" rel="noopener">{t('wa')}</a>}{sites}</div>
      </header>
      <Approved {...{ data, site, t }} />
      <LaunchDay {...{ data, site, t }} />
      <section className="panel next">
        <h2>{t('next')}</h2>
        {quotes.map((q: any) => <Quote key={q.id} {...{ q, t, load, put, say }} />)}
        {needs > 0 && <button type="button" className="todo" onClick={() => go('needs')}><span>{data.needs.find((n: any) => mine(n) && n.status === 'open').title}</span><Arrow /></button>}
        {due.map((c: any) => <button type="button" className="todo" key={c.id} onClick={() => go('payments')}><span>{c.label}<small>{t('c_due', { amount: rupees(c.amount_paise) })}{c.due_on ? `, ${t('due', { date: when(c.due_on) })}` : ''}</small></span><Arrow /></button>)}
        {!quotes.length && !needs && !due.length && <p className="lead">{t('clear')}</p>}
        {note && <div className="note"><h3>{t('updates')}</h3><p>{note.body}</p><time dateTime={note.created_at}>{when(note.created_at)}</time></div>}
      </section>
      {(Object.keys(PLACES) as Exclude<PlaceId, 'home'>[]).map((p) => (
        <button key={p} type="button" className={`card card-${p}`} onClick={() => open(p)} onPointerMove={tilt} onPointerLeave={flat}>
          <span className="card-pic" style={named(card === p, 'place')}><img src={PLACES[p].picture} alt="" loading="lazy" style={{ objectPosition: PLACES[p].at }} /><i className="sky" /></span>
          <span className="card-text" style={named(card === p, 'place-body')}><small>{hostOf(PLACES[p].spot).name}</small><b>{t(PLACES[p].word)}</b><span>{facts[p]}</span><Arrow /></span>
        </button>
      ))}
      <Review {...{ data, site, t, load, say }} />
      <footer className="built">
        <p>{t('built')}</p>
        <div className="row"><a href="/" target="_blank" rel="noopener">{t('built_more')}</a><button type="button" onClick={() => go('ask')}>{t('ask_h')}</button></div>
        <Install t={t} />
        <span className="only-phone"><Act kind="quiet" run={onOut}>{t('signout')}</Act></span>
      </footer>
      <Tour tour={tour} t={t} />
    </main>
  )
}
