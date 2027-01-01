import { normalPhone } from '../shared/fields.js'
import { asAdmin, asClient, mode } from './db.js'
import { Fail } from './fail.js'
import { keyed, matches, newToken, plainCode, sha256, totpStep, unseal } from './secrets.js'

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

export const isAdmin = async (token: string | undefined) =>
  !!token && (await asAdmin((q) => q('select 1 from portal.admin_sessions where token_hash = $1 and expires_at > now()', [sha256(token)]))).length === 1
export const adminSignOut = (token: string) => asAdmin((q) => q('delete from portal.admin_sessions where token_hash = $1', [sha256(token)]))
export const clientSignOut = (token: string) => asClient('', (q) => q('select portal.close_session($1)', [sha256(token)]))
