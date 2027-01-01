// Run once, by hand, to open the client area on a real, empty database:
//   OWNER_DB_URL=... PORTAL_SECRET=... node portal/setup.mjs
// It creates the tables, gives the two limited logins their passwords, and makes the one admin.
// OWNER_DB_URL is used here only. Never put it on the website's server.
import { createInterface } from 'node:readline/promises'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import pg from 'pg'
import { createServer } from 'vite'

const { OWNER_DB_URL, PORTAL_SECRET } = process.env
if (!OWNER_DB_URL || (PORTAL_SECRET ?? '').length < 32) {
  console.error(`Set OWNER_DB_URL, and PORTAL_SECRET with at least 32 letters. A fresh secret: ${randomBytes(32).toString('base64url')}`)
  process.exit(1)
}
const vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } })
const { hash, newTotpSecret, seal, totpStep } = await vite.ssrLoadModule('/portal/server/secrets.ts')
const ask = createInterface({ input: process.stdin, output: process.stdout })
const db = new pg.Client({ connectionString: OWNER_DB_URL })
let code = 0
try {
  await db.connect()
  const there = (await db.query("select to_regnamespace('portal') is not null as yes")).rows[0].yes
  if (there && (await db.query('select 1 from portal.admins')).rowCount) throw new Error('This database already has its admin. Nothing was changed.')
  const password = (await ask.question('Choose an admin password (12 letters or more): ')).trim()
  if (password.length < 12) throw new Error('That password is too short. Nothing was changed.')
  const email = (await ask.question('Your email: ')).trim()
  const secret = newTotpSecret()
  console.log(`\nAdd this to your authenticator app by hand:\n  Name: Client area\n  Key:  ${secret}\n`)
  if (totpStep(secret, (await ask.question('Type the 6-digit code it shows: ')).trim()) === null) throw new Error('That code does not match. Nothing was changed.')
  const keys = { portal_client: randomBytes(24).toString('hex'), portal_admin: randomBytes(24).toString('hex') }
  await db.query('begin')
  if (!there) await db.query(await readFile(new URL('./db/schema.sql', import.meta.url), 'utf8'))
  for (const [role, key] of Object.entries(keys)) await db.query(`alter role ${role} login password '${key}'`)
  await db.query("insert into portal.admins (name, email, password_hash, totp_secret) values ('Bipin', $1, $2, $3)", [email, await hash(password), seal(secret)])
  await db.query('commit')
  console.log(`\nDone. Save these in the website's server settings, along with PORTAL_SECRET:
  CLIENT_DB_URL  the connection address with user portal_client and password ${keys.portal_client}
  ADMIN_DB_URL   the connection address with user portal_admin and password ${keys.portal_admin}`)
} catch (e) { console.error(`\n${e.message}`); await db.query('rollback').catch(() => {}); code = 1 }
await db.end().catch(() => {}); ask.close(); await vite.close()
process.exit(code)
