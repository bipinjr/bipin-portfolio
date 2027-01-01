import { normalPhone } from '../shared/fields.js'
import { asAdmin, asClient, mode } from './db.js'
import { Fail } from './fail.js'
import { hash, keyed, matches, newToken, newTotpSecret, plainCode, seal, sha256, totpStep, unseal } from './secrets.js'

export const phoneKey = (phone: string) => `phone:${keyed('tries', phone)}`
const ipKey = (who: string, ip: string) => `${who}:${keyed('tries', ip)}`

/** Each try is counted in its own transaction before the code is looked at, so a burst of tries cannot slip through. */
export async function clientSignIn(rawPhone: unknown, rawCode: unknown, ip: string) {
  const phone = normalPhone(rawPhone)
  const code = plainCode(rawCode)
  const fine = await asClient('', async (q) => {
    const [{ a }] = await q("select portal.allow_try($1, 30, '1 hour', '1 hour') as a", [ipKey('ip', ip)])
    if (!a) return false
    if (!phone) return true
    const [{ b }] = await q("select portal.allow_try($1, 5, '15 minutes', '15 minutes') as b", [phoneKey(phone)])
    return b as boolean
  })
  if (!fine) throw new Fail(429, 'locked')
  const [login] = phone ? await asClient('', (q) => q('select * from portal.find_login($1)', [phone])) : []
  if (!(await matches(code, login?.code_hash))) throw new Fail(401, 'wrong')
  const token = newToken()
  await asClient('', async (q) => {
    await q('select portal.open_session($1, $2)', [login.login_id, sha256(token)])
    await q('select portal.clear_tries($1)', [phoneKey(phone!)])
  })
  return token
}

/** Five tries per address, and a much higher limit overall, so a stranger cannot lock Bipin out of admin. */
export async function adminSignIn(password: unknown, code: unknown, ip: string) {
  const fine = await asAdmin(async (q) => {
    const [{ a }] = await q("select portal.allow_try($1, 5, '15 minutes', '15 minutes') as a", [ipKey('admin', ip)])
    const [{ b }] = a ? await q("select portal.allow_try('admin:all', 200, '1 hour', '15 minutes') as b") : [{ b: false }]
    return b as boolean
  })
  if (!fine) throw new Fail(429, 'locked')
  const [admin] = await asAdmin((q) => q('select * from portal.admins'))
  const right = await matches(String(password ?? '').slice(0, 200), admin?.password_hash)
  const step = admin ? totpStep(unseal(admin.totp_secret), String(code ?? '').replace(/\D/g, '')) : null
  if (!right || step === null) throw new Fail(401, 'wrong')
  const token = newToken()
  await asAdmin(async (q) => {
    // Each code works once. The demo shows its code on the page, so there it may be used again.
    const used = await q('update portal.admins set totp_last = $1 where totp_last < $1 or $2 returning id', [step, mode() === 'demo'])
    if (!used.length) throw new Fail(401, 'wrong')
    await q("insert into portal.admin_sessions (token_hash, admin_id, expires_at) values ($1, $2, now() + interval '12 hours')", [sha256(token), admin.id])
    await q('select portal.clear_tries($1)', [ipKey('admin', ip)])
  })
  return token
}

// ---- making the one admin, once, with a setup code from portal/db/connect.sql

async function ticket(raw: unknown, ip: string) {
  const [{ a }] = await asAdmin((q) => q("select portal.allow_try($1, 10, '15 minutes', '15 minutes') as a", [ipKey('setup', ip)]))
  if (!a) throw new Fail(429, 'locked')
  const hashed = sha256(String(raw ?? '').trim().toLowerCase().slice(0, 100))
  const [{ ok }] = await asAdmin((q) => q('select portal.ticket_ok($1) as ok', [hashed]))
  if (!ok) throw new Fail(401, 'bad_ticket')
  return hashed
}
export const needsAdmin = async () => !(await asAdmin((q) => q('select 1 from portal.admins'))).length

export async function setupStart(raw: unknown, ip: string) {
  await ticket(raw, ip)
  const secret = newTotpSecret()
  return { secret, sealed: seal(secret), link: `otpauth://totp/Client%20area?secret=${secret}&issuer=Client%20area` }
}

export async function setupFinish(b: { ticket?: unknown; email?: unknown; password?: unknown; sealed?: unknown; code?: unknown }, ip: string) {
  const hashed = await ticket(b.ticket, ip)
  const password = String(b.password ?? ''), email = String(b.email ?? '').trim().toLowerCase()
  if (password.length < 12 || password.length > 200) throw new Fail(400, 'short_password')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw new Fail(400, 'bad_email')
  let step: number | null = null
  try { step = totpStep(unseal(String(b.sealed)), String(b.code ?? '').replace(/\D/g, '')) } catch { /* not a secret we made */ }
  if (step === null) throw new Fail(401, 'bad_code')
  const stored = await hash(password), token = newToken()
  await asAdmin(async (q) => {
    const [{ made }] = await q('select portal.claim_admin($1, $2, $3, $4, $5) as made', [hashed, email, stored, String(b.sealed), step])
    if (!made) throw new Fail(401, 'bad_ticket')
    await q("insert into portal.admin_sessions (token_hash, admin_id, expires_at) select $1, id, now() + interval '12 hours' from portal.admins", [sha256(token)])
  })
  return token
}

export const isAdmin = async (token: string | undefined) =>
  !!token && (await asAdmin((q) => q('select 1 from portal.admin_sessions where token_hash = $1 and expires_at > now()', [sha256(token)]))).length === 1
export const adminSignOut = (token: string) => asAdmin((q) => q('delete from portal.admin_sessions where token_hash = $1', [sha256(token)]))
export const clientSignOut = (token: string) => asClient('', (q) => q('select portal.close_session($1)', [sha256(token)]))
