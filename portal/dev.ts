import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'

// Lets `npm run dev` serve /client, /client/admin and /api/portal the way Vercel does.

export async function answer(handle: (r: Request, ip: string) => Promise<Response>, req: IncomingMessage, res: ServerResponse) {
  const parts: Buffer[] = []
  for await (const c of req) parts.push(c as Buffer)
  const head = new Headers()
  for (const [k, v] of Object.entries(req.headers)) if (v) head.set(k, String(v))
  const out = await handle(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: head, body: parts.length ? Buffer.concat(parts) : undefined }), req.socket.remoteAddress ?? 'local')
  res.statusCode = out.status
  out.headers.forEach((v, k) => res.setHeader(k, v))
  res.end(Buffer.from(await out.arrayBuffer()))
}

const pages: Connect.NextHandleFunction = (req, _res, next) => {
  const path = (req.url ?? '').split('?')[0]
  if (/^\/client\/admin\/?$/.test(path)) req.url = '/client/admin/index.html'
  else if (/^\/client\/?$/.test(path)) req.url = '/client/index.html'
  next()
}

export const clientArea = (): Plugin => ({
  name: 'client-area',
  configureServer(server) {
    process.env.PORTAL_DEMO ??= '1'
    server.middlewares.use('/api/portal', (req, res, next) => {
      req.url = req.originalUrl
      server.ssrLoadModule('/portal/server/index.ts').then((m) => answer(m.handle, req, res)).catch(next)
    })
    server.middlewares.use(pages)
  },
  configurePreviewServer: (server) => void server.middlewares.use(pages),
})
