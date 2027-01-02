// What a client may type into each kind of item. The same check runs in the browser and on the server.

export type Lang = 'en' | 'kn' | 'hi' | 'te' | 'ta'
export const isLang = (v: unknown): v is Lang => ['en', 'kn', 'hi', 'te', 'ta'].includes(v as string)

export type Kind = 'text' | 'long_text' | 'phone' | 'email' | 'link' | 'rows' | 'photo' | 'photo_list' | 'offer'
export type Rules = { max?: number; columns?: string[] }
export type Photo = { photo?: string; src?: string; alt?: string }
export const KINDS: Kind[] = ['text', 'long_text', 'phone', 'email', 'link', 'rows', 'photo', 'photo_list', 'offer']

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const isId = (v: unknown): v is string => typeof v === 'string' && UUID.test(v)

export type Checked = { value: unknown; error?: undefined } | { error: string; value?: undefined }

export const limitOf = (kind: Kind, rules: Rules) =>
  rules.max ?? { text: 120, long_text: 2000, phone: 20, email: 120, link: 300, rows: 60, photo: 1, photo_list: 12, offer: 100 }[kind]

const photo = (v: any): Photo | null =>
  v && isId(v.photo) ? { photo: v.photo, alt: typeof v.alt === 'string' ? v.alt.trim().slice(0, 200) : '' } : null

export function check(kind: Kind, rules: Rules, raw: unknown): Checked {
  const max = limitOf(kind, rules)
  if (kind === 'photo') {
    const p = photo(raw)
    return p ? { value: p } : { error: 'bad_photo' }
  }
  if (kind === 'photo_list') {
    if (!Array.isArray(raw)) return { error: 'bad_photo' }
    if (raw.length > max) return { error: 'too_many' }
    const list = raw.map(photo)
    return list.every(Boolean) ? { value: list } : { error: 'bad_photo' }
  }
  if (kind === 'offer') {
    const v = (raw ?? {}) as Record<string, unknown>, said = typeof v.text === 'string' ? v.text.replace(/\s+/g, ' ').trim() : ''
    if (!said) return { value: { text: '', from: '', to: '' } } // no offer on
    if (said.length > max) return { error: 'too_long' }
    const day = (d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d))
    if (!day(v.from) || !day(v.to) || String(v.to) < String(v.from)) return { error: 'bad_date' }
    return { value: { text: said, from: v.from, to: v.to } }
  }
  if (kind === 'rows') {
    const wide = rules.columns?.length ?? 2
    if (!Array.isArray(raw)) return { error: 'bad_rows' }
    const rows = raw
      .map((r) => Array.from({ length: wide }, (_, i) => (Array.isArray(r) ? String(r[i] ?? '').trim() : '')))
      .filter((r) => r.some(Boolean))
    if (rows.length > max) return { error: 'too_many' }
    if (rows.flat().some((c) => c.length > 200)) return { error: 'too_long' }
    return { value: rows }
  }
  if (typeof raw !== 'string') return { error: 'empty' }
  const text = kind === 'long_text' ? raw.replace(/\r\n/g, '\n').trim() : raw.replace(/\s+/g, ' ').trim()
  if (!text) return { error: 'empty' }
  if (text.length > max) return { error: 'too_long' }
  if (kind === 'phone' && !/^\+?[0-9][0-9 ()-]{5,}$/.test(text)) return { error: 'bad_phone' }
  if (kind === 'email' && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(text)) return { error: 'bad_email' }
  if (kind === 'link') {
    try {
      const u = new URL(/^[a-z]+:/i.test(text) ? text : `https://${text}`)
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return { error: 'bad_link' }
      return { value: u.href }
    } catch {
      return { error: 'bad_link' }
    }
  }
  return { value: text }
}

/** Indian numbers can be typed with or without +91, spaces or a leading zero. */
export function normalPhone(raw: unknown): string | null {
  let s = String(raw ?? '').replace(/[\s()-]/g, '')
  if (s.startsWith('00') && s.length > 11) s = `+${s.slice(2)}`
  if (!s.startsWith('+')) s = s.length === 11 && s.startsWith('0') ? `+91${s.slice(1)}` : s.length === 12 && s.startsWith('91') ? `+${s}` : `+91${s}`
  return /^\+[1-9][0-9]{7,14}$/.test(s) ? s : null
}
