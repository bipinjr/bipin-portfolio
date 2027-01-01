import { handle } from '../portal/server/index.js'

// Vercel sets x-real-ip itself, so a visitor cannot choose their own.
const run = (r: Request) => handle(r, r.headers.get('x-real-ip') ?? 'unknown')
export const GET = run
export const POST = run
