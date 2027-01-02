import { post } from '../ui/api'
import { Act } from '../ui/parts'
import { wrong, type T } from './words'

/** Shows while changes are saved but not sent, on the dashboard and inside the tap editor. */
export function SendBar({ site, data, t, load, say }: { site: any; data: any; t: T; load: () => Promise<any>; say: (s: string) => void }) {
  const drafts = data.changes.filter((c: any) => c.status === 'draft' && c.site_id === site?.id).length
  if (!drafts) return null
  return (
    <div className="sendbar" role="region" aria-label={t('send')}>
      <p>{drafts === 1 ? t('send_bar_1') : t('send_bar', { n: drafts })}</p>
      <Act done={t('sent_short')} after={async () => { await load(); say(t('sent')) }} run={async () => { try { await post('client.send', { site: site.id }) } catch (e) { say(wrong(t, e)); return false } }}>{t('send')}</Act>
    </div>
  )
}
