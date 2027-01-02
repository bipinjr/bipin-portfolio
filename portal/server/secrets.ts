import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto'
import { mode } from './db.js'

// PORTAL_SECRET lives in the host's settings, never in the database, so a copy of the database alone is not enough to test codes.
const secret = () => {
  const s = process.env.PORTAL_SECRET || (mode() === 'demo' ? 'made-up secret for the demo database only' : '')
  if (!s || s.length < 32) throw new Error('PORTAL_SECRET is missing or shorter than 32 characters')
  return s
}
const sub = (use: string) => createHmac('sha256', secret()).update(use).digest()

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
export const keyed = (use: string, s: string) => createHmac('sha256', sub(use)).update(s).digest('hex')
export const newToken = () => randomBytes(32).toString('base64url')

export function same(a: string, b: string) {
  const x = Buffer.from(sha256(a)), y = Buffer.from(sha256(b))
  return timingSafeEqual(x, y)
}

// ---- codes and passwords

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O, 1/I/L
export const newCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
export const showCode = (c: string) => `${c.slice(0, 4)}-${c.slice(4)}`
export const plainCode = (raw: unknown) => String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 32)

const stretch = (text: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) =>
    scrypt(createHmac('sha256', sub('codes')).update(text).digest(), salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k))),
  )
export async function hash(text: string) {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('base64')}$${(await stretch(text, salt)).toString('base64')}`
}
/** With no stored hash it still does the same work, so an unknown number takes as long as a wrong code. */
export async function matches(text: string, stored: string | undefined) {
  const [, salt, key] = (stored ?? `scrypt$${Buffer.alloc(16).toString('base64')}$${Buffer.alloc(32).toString('base64')}`).split('$')
  const right = timingSafeEqual(await stretch(text, Buffer.from(salt, 'base64')), Buffer.from(key, 'base64'))
  return right && stored !== undefined
}

// ---- authenticator app (RFC 6238)

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export const newTotpSecret = () => Array.from(randomBytes(32), (b) => B32[b & 31]).join('')
function totpAt(secret32: string, step: number) {
  const bits = Array.from(secret32, (c) => B32.indexOf(c).toString(2).padStart(5, '0')).join('')
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)))
  const msg = Buffer.alloc(8)
  msg.writeBigUInt64BE(BigInt(step))
  const mac = createHmac('sha1', key).update(msg).digest()
  const at = mac[19] & 15
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}
export const totpNow = (secret32: string) => totpAt(secret32, Math.floor(Date.now() / 30000))
/** Returns the time step the code belongs to, or null. One step either side allows for a clock that is slightly off. */
export function totpStep(secret32: string, code: string): number | null {
  const now = Math.floor(Date.now() / 30000)
  for (const step of [now, now - 1, now + 1]) if (same(totpAt(secret32, step), code)) return step
  return null
}

export function seal(text: string) {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', sub('seal'), iv)
  return Buffer.concat([iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]).toString('base64')
}
export function unseal(sealed: string) {
  const b = Buffer.from(sealed, 'base64')
  const d = createDecipheriv('aes-256-gcm', sub('seal'), b.subarray(0, 12))
  d.setAuthTag(b.subarray(-16))
  return d.update(b.subarray(12, -16), undefined, 'utf8') + d.final('utf8')
}
