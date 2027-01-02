// npm run test:portal   (in-memory database)
// With CLIENT_DB_URL and ADMIN_DB_URL set to a throwaway database, the same checks run there. Never point it at a real one.
import { createServer } from 'vite'
process.env.PORTAL_DEMO = '1'
const vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } })
let code = 0
try { await (await vite.ssrLoadModule('/portal/test/api.test.ts')).default() } catch (e) { console.error(e); code = 1 }
await vite.close()
process.exit(code)
