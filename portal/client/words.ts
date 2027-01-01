import en from './words/en'
import type { Lang } from '../shared/fields'

// Every word a client reads is in words/, one file per language. Only English is always loaded.
// The other four were written by machine. docs/client-area/translations-to-check.md lists what to have read first.

export type Word = keyof typeof en
export type Words = Record<Word, string>
export type { Lang }

export const LANGS: [Lang, string, string][] = [['kn', 'ಕನ್ನಡ', 'Kannada'], ['en', 'English', 'English'], ['hi', 'हिन्दी', 'Hindi'], ['te', 'తెలుగు', 'Telugu'], ['ta', 'தமிழ்', 'Tamil']]
const WORDS: Partial<Record<Lang, Words>> = { en }
const files = { kn: () => import('./words/kn'), hi: () => import('./words/hi'), te: () => import('./words/te'), ta: () => import('./words/ta') }

/** Call this before speaking a language. If the words cannot be fetched, English is used. */
export async function learn(lang: Lang) {
  if (!WORDS[lang]) await files[lang as 'kn']().then((m) => { WORDS[lang] = m.default }, () => {})
}
export type T = (w: Word, more?: Record<string, string | number>) => string
export const speak = (lang: Lang): T => (w, more = {}) => (WORDS[lang] ?? en)[w].replace(/\{(\w+)\}/g, (_, k) => String(more[k] ?? ''))
export const wrong = (t: T, e: unknown) => {
  const k = `e_${(e as { code?: string })?.code}` as Word
  return t(k in en ? k : 'e_broken')
}

/** The message Bipin sends with a new code. */
export const loginMessage = (lang: string, name: string, code: string, link: string) => ({
  kn: `ನಮಸ್ಕಾರ ${name}, ನಿಮ್ಮ ವೆಬ್‌ಸೈಟ್ ಪುಟ ಸಿದ್ಧವಾಗಿದೆ.\n\n${link} ತೆರೆಯಿರಿ\nಈ ಫೋನ್ ನಂಬರ್ ಮತ್ತು ಈ ಕೋಡ್ ಬಳಸಿ: ${code}\n\nಈ ಕೋಡ್ ಯಾರಿಗೂ ಕೊಡಬೇಡಿ.`,
  hi: `नमस्ते ${name}, आपकी वेबसाइट का पेज तैयार है।\n\n${link} खोलें\nयही फ़ोन नंबर और यह कोड डालें: ${code}\n\nयह कोड किसी को न दें।`,
  te: `నమస్కారం ${name}, మీ వెబ్‌సైట్ పేజీ సిద్ధంగా ఉంది.\n\n${link} తెరవండి\nఈ ఫోన్ నంబర్, ఈ కోడ్ వాడండి: ${code}\n\nఈ కోడ్ ఎవరికీ ఇవ్వకండి.`,
  ta: `வணக்கம் ${name}, உங்கள் இணையதளப் பக்கம் தயார்.\n\n${link} திறங்கள்\nஇந்த ஃபோன் எண்ணையும் இந்தக் குறியீட்டையும் பயன்படுத்துங்கள்: ${code}\n\nஇந்தக் குறியீட்டை யாரிடமும் கொடுக்காதீர்கள்.`,
}[lang] ?? `Hello ${name}, your website dashboard is ready.\n\nOpen ${link}\nSign in with this phone number and this code: ${code}\n\nPlease keep the code to yourself.`)
