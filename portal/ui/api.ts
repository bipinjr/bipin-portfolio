import type { Photo } from '../shared/fields'

export class ApiError extends Error {
  constructor(public code: string, public status: number) { super(code) }
}

async function call(query: string, init?: RequestInit) {
  let r: Response
  try { r = await fetch(`/api/portal?${query}`, { credentials: 'same-origin', ...init }) } catch { throw new ApiError('offline', 0) }
  const body = await r.json().catch(() => ({ error: 'broken' }))
  if (!r.ok) throw new ApiError(body.error ?? 'broken', r.status)
  return body
}
export const get = (query: string) => call(`do=${query}`)
/** Writes go one at a time, in the order they were made, so "send" never overtakes the "save" before it. */
let line: Promise<unknown> = Promise.resolve()
export const post = (name: string, body: unknown = {}): Promise<any> => {
  const go = () => call(`do=${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const mine = line.then(go, go)
  line = mine
  return mine
}
export const send = (query: string, file: Blob) => call(`do=${query}`, { method: 'POST', headers: { 'content-type': file.type || 'application/octet-stream' }, body: file })

/** Redraws a photo smaller before it is sent. This also drops the location a phone stores inside it. */
export async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => { throw new ApiError('bad_photo', 400) })
    for (const side of [1920, 1280]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(img.naturalWidth * k))
      c.height = Math.max(1, Math.round(img.naturalHeight * k))
      const paint = c.getContext('2d')!
      paint.drawImage(img, 0, 0, c.width, c.height)
      const as = (type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.82))
      let b = await as('image/webp')
      if (b?.type !== 'image/webp') {
        // Safari cannot make WebP. JPEG has no see-through parts, so only a PNG stays a PNG.
        b = await as(file.type === 'image/png' ? 'image/png' : 'image/jpeg')
      }
      if (b && b.size <= 3_900_000) return b
    }
    throw new ApiError('too_big', 413)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const photoUrl = (p: Photo | null | undefined, admin = false) => (p?.photo ? `/api/portal?photo=${p.photo}${admin ? '&admin=1' : ''}` : (p?.src ?? ''))
export const asDataUrl = async (src: string) => {
  const b = await (await fetch(src)).blob()
  return new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) })
}

export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`
export const when = (iso: string, lang = 'en') =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(`${lang}-IN`, { day: 'numeric', month: 'short', ...(new Date(iso).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })
