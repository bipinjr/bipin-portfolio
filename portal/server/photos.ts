import { Fail } from './fail.js'

export const MAX_BYTES = 4_000_000 // Vercel refuses request bodies over 4.5 MB

/** Looks at the bytes themselves. What the browser says the file is does not count. */
export function sniff(b: Uint8Array): { mime: string; ext: string; width: number; height: number } | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const word = (at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n))
  if (b.length < 32) return null
  if (word(0, 5) === '%PDF-') return { mime: 'application/pdf', ext: 'pdf', width: 0, height: 0 }
  if (v.getUint32(0) === 0x89504e47 && word(12, 4) === 'IHDR') return { mime: 'image/png', ext: 'png', width: v.getUint32(16), height: v.getUint32(20) }
  if (word(0, 4) === 'RIFF' && word(8, 4) === 'WEBP') {
    const kind = word(12, 4)
    if (kind === 'VP8X') return { mime: 'image/webp', ext: 'webp', width: 1 + (v.getUint32(23, true) >> 8 & 0xffffff), height: 1 + (v.getUint32(26, true) >> 8 & 0xffffff) }
    if (kind === 'VP8L') {
      const n = v.getUint32(21, true)
      return { mime: 'image/webp', ext: 'webp', width: 1 + (n & 0x3fff), height: 1 + ((n >> 14) & 0x3fff) }
    }
    if (kind === 'VP8 ') return { mime: 'image/webp', ext: 'webp', width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff }
  }
  if (v.getUint16(0) === 0xffd8) {
    for (let at = 2; at + 9 < b.length && b[at] === 0xff; ) {
      const m = b[at + 1]
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { mime: 'image/jpeg', ext: 'jpg', width: v.getUint16(at + 7), height: v.getUint16(at + 5) }
      at += 2 + v.getUint16(at + 2)
    }
  }
  return null
}

export function checkFile(b: Uint8Array, pdfToo = false) {
  if (b.length > MAX_BYTES) throw new Fail(413, 'too_big')
  const f = sniff(b)
  if (!f || (f.ext === 'pdf' ? !pdfToo : !(f.width > 0 && f.height > 0 && f.width <= 12000 && f.height <= 12000))) throw new Fail(400, 'bad_photo')
  return f
}
export const extOf = (mime: string) => ({ 'image/png': 'png', 'image/jpeg': 'jpg' })[mime] ?? 'webp'
