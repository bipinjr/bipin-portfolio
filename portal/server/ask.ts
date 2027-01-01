import Anthropic from '@anthropic-ai/sdk'
import { betaJSONSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/beta/json-schema'
import { check, isId, type Kind, type Rules } from '../shared/fields.js'
import { save } from './client.js'
import { asAdmin, asClient, mode, rows } from './db.js'
import { Fail, need } from './fail.js'
import { keyed } from './secrets.js'

// "Tell us what to change": the client writes a sentence, Claude proposes new words for the items they may already
// change, and those land as ordinary unsent drafts. The client still reads them and presses Send, and Bipin still approves.

export const MODEL = 'claude-opus-5-6'
/** Held against the month's limit while Claude works, then replaced by what it really cost. US cents. */
const RESERVE = 20

/** Off until the key is set. The demo is open to anyone with the link, so it never spends money unless a test asks. */
export const aiReady = () => !!process.env.ANTHROPIC_API_KEY && (mode() === 'live' || process.env.PORTAL_AI_DEMO === '1')

const answer = betaJSONSchemaOutputFormat({
  type: 'object', additionalProperties: false, required: ['changes', 'note'],
  properties: {
    changes: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['key', 'text', 'rows'],
        properties: {
          key: { type: 'string', description: 'The key of the item to change' },
          text: { type: 'string', description: 'The full new value. Empty for a table item.' },
          rows: { type: 'array', items: { type: 'array', items: { type: 'string' } }, description: 'The full new table, only for a table item. Otherwise empty.' },
        },
      },
    },
    note: { type: 'string', description: 'One or two short, plain sentences to the owner, in their language' },
  },
})

const SYSTEM = `You help a small business owner in India change the words on their own website.
You get the items they are allowed to change, each with its key, name, kind and current value, and then what they asked for.
Return new values only for items their request calls for, and give each one in full, not just the changed part. Keep their facts: never invent a price, a time, a phone number, an address, an offer or a claim they did not give you. Write the website text in the language the item is already written in unless they ask otherwise.
If they ask for something these items cannot do (a new page, a photo, colours, layout), change nothing for that part and say in the note that they can ask Bipin under "Ask for more". If something they want is missing a fact, say which one.
The note is written to the owner in the language named below, in everyday words.`

const LANGUAGE: Record<string, string> = { en: 'English', kn: 'Kannada', hi: 'Hindi', te: 'Telugu', ta: 'Tamil' }

export async function ask(session: string, body: { site?: unknown; prompt?: unknown }) {
  need(aiReady(), 'not_found')
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
  if (!prompt) throw new Fail(400, 'empty')
  if (prompt.length > 1000) throw new Fail(400, 'too_long')
  const site = need(isId(body.site) && body.site)

  // First the limits, in a transaction of their own, so nothing stays open while Claude thinks.
  const { fields, language, turn, who } = await asClient(session, async (q) => {
    const [{ me }] = await q('select portal.me() as me')
    need(me, 'signed_out', 401)
    const [{ fine }] = await q("select portal.allow_try($1, 20, '1 hour', '1 hour') as fine", [`ai:${keyed('tries', me)}`])
    if (!fine) throw new Fail(429, 'ai_slow')
    // The database only shows this client's own items, whatever site id was sent.
    const fields = (await rows(q, `select f.id, f.key, f.label, f.kind, f.rules,
        coalesce((select c.new_value from portal.changes c where c.field_id = f.id and c.status in ('draft', 'waiting') order by c.created_at desc limit 1), f.value) as value
      from portal.site_fields f where f.site_id = $1 and f.kind not in ('photo', 'photo_list') order by f.position, f.label limit 60`, [site]))
    need(fields.length > 0, 'not_found')
    const [login] = await rows(q, 'select language from portal.my_login()')
    const [{ turn }] = await q('select portal.start_ai_turn($1, null, $2, $3) as turn', [site, prompt, RESERVE])
    return { fields, language: LANGUAGE[login?.language] ?? 'English', turn: turn as string, who: keyed('ai-user', me) }
  })

  // Only the server's admin role can correct what a turn cost, so nothing done as the client can lower its own bill.
  const finish = (status: 'done' | 'failed', reply: string, cents: number) =>
    asAdmin((q) => q('update portal.ai_turns set status = $2, reply = $3, cost_cents = $4 where id = $1', [turn, status, reply.slice(0, 2000), cents.toFixed(2)]))

  const items = fields.map((f) => ({ key: f.key, name: f.label, kind: f.kind === 'rows' ? `table with columns ${(f.rules.columns ?? ['first', 'second']).join(', ')}` : f.kind, value: f.value }))
  let reply
  try {
    reply = await new Anthropic({ timeout: 45_000, maxRetries: 0 }).beta.messages.parse({
      model: MODEL,
      max_tokens: 6000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      metadata: { user_id: who },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Write the note in ${language}.\n\nItems:\n${JSON.stringify(items).slice(0, 30_000)}\n\nWhat they asked for:\n${prompt}` }],
      output_config: { effort: 'low', format: answer },
    })
  } catch (e) {
    // A refused request is not billed. One that timed out or came back unreadable may be, so the reserve stays.
    await finish('failed', '', e instanceof Anthropic.APIError && e.status ? 0 : RESERVE)
    console.error('ask', e instanceof Error ? e.message : e)
    throw new Fail(502, 'ai_down')
  }

  // Dollars per million tokens. A fallback model answering costs more than the one asked for.
  const [inp, out] = reply.model === MODEL ? [4, 20] : [5, 25]
  const cents = ((reply.usage.input_tokens + (reply.usage.cache_creation_input_tokens ?? 0) + (reply.usage.cache_read_input_tokens ?? 0)) * inp + reply.usage.output_tokens * out) / 10_000
  const result = reply.stop_reason === 'end_turn' ? reply.parsed_output : null
  if (!result) {
    await finish('failed', '', cents)
    throw new Fail(422, 'ai_cannot')
  }

  const changed = await asClient(session, async (q) => {
    const done: string[] = []
    for (const c of result.changes.slice(0, fields.length)) {
      const f = fields.find((x) => x.key === c.key)
      if (!f || done.includes(f.key)) continue
      const value = f.kind === 'rows' ? c.rows : c.text
      // The same check as anything typed by hand. What fails it is left as it was.
      const ok = check(f.kind as Kind, f.rules as Rules, value)
      if (ok.error || JSON.stringify(ok.value) === JSON.stringify(f.value)) continue
      await save(q, { field: f.id, value: ok.value })
      done.push(f.key)
    }
    return done
  })
  await finish('done', result.note, cents)
  return { changed: changed.length, note: result.note.slice(0, 600) }
}
