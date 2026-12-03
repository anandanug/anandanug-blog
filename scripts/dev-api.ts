/**
 * Local stand-in for the Vercel function at /api/view, so `pnpm dev` can show the
 * metrics. `astro dev` proxies /api to this server (see astro.config.ts).
 * Uses Upstash when its env vars are set, otherwise an in-memory store.
 * Usage: pnpm dev:api   (SEED=1 pnpm dev:api preloads fake counts for UI checks)
 */
import { createServer } from 'node:http'
import { resolveEnv } from '../api/_lib/env'
import { POST_IDS } from '../api/_lib/post-ids'
import * as view from '../api/view'

const PORT = 4399

if (process.env.SEED === '1') {
  const env = resolveEnv()
  for (const [i, id] of POST_IDS.entries()) {
    await env?.store.setBaseline(id, [1240, 30, 870, 410][i % 4], 'local seed (not real)')
  }
}

createServer(async (req, res) => {
  const chunks: Uint8Array[] = []
  for await (const chunk of req) chunks.push(chunk as Uint8Array)
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
  headers.set('x-real-ip', req.socket.remoteAddress ?? '')
  const request = new Request(`http://localhost:${PORT}${req.url}`, {
    method: req.method,
    headers,
    body: req.method === 'POST' ? new TextDecoder().decode(Buffer.concat(chunks)) : undefined
  })
  const handler = req.method === 'POST' ? view.POST : view.GET
  const response = await handler(request)
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(await response.text())
  console.log(`${req.method} ${req.url} → ${response.status}`)
}).listen(PORT, () => console.log(`metrics API on http://localhost:${PORT}`))
