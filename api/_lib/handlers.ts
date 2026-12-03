import {
  clientIp,
  DEDUP_SECONDS,
  isBot,
  visitorHash,
  type Kind,
  type Store
} from './metrics.js'
import { POST_IDS } from './post-ids.js'

export interface HandlerEnv {
  store: Store
  salt: string
  now?: () => Date
  /** Hosts allowed to send views (the Origin header is checked when present). */
  allowedHosts?: RegExp
}

const DEFAULT_HOSTS = /^(anandanugg\.com|www\.anandanugg\.com|[a-z0-9-]+\.vercel\.app|localhost|127\.0\.0\.1)$/
const KINDS: Kind[] = ['view', 'read']
const known = new Set<string>(POST_IDS)

function json(body: unknown, status = 200, cache = 'no-store'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': cache }
  })
}

function originAllowed(req: Request, hosts: RegExp): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return true
  try {
    return hosts.test(new URL(origin).hostname)
  } catch {
    return false
  }
}

/** POST /api/view  body: { id, kind: 'view' | 'read', ref? } */
export async function handleRecord(req: Request, env: HandlerEnv): Promise<Response> {
  if (!originAllowed(req, env.allowedHosts ?? DEFAULT_HOSTS)) return json({ error: 'origin' }, 403)

  let body: { id?: unknown; kind?: unknown; ref?: unknown }
  try {
    body = JSON.parse(await req.text())
  } catch {
    return json({ error: 'body' }, 400)
  }
  const id = String(body.id ?? '')
  const kind = body.kind as Kind
  if (!known.has(id) || !KINDS.includes(kind)) return json({ error: 'unknown post' }, 400)

  const now = env.now?.() ?? new Date()
  const ua = (req.headers.get('user-agent') ?? '').slice(0, 300)
  const vh = await visitorHash(clientIp(req.headers), ua, env.salt, now)
  let ref = ''
  try {
    ref = body.ref ? new URL(String(body.ref)).hostname : ''
  } catch {
    ref = ''
  }

  const reason = await env.store.record(
    { ts: now.getTime(), id, kind, ref, ua, vh },
    !isBot(req.headers),
    DEDUP_SECONDS
  )
  return json({ reason }, 202)
}

/** GET /api/view?id=...  → { views, countedViews, reads, total } */
export async function handleStats(req: Request, env: HandlerEnv): Promise<Response> {
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!known.has(id)) return json({ error: 'unknown post' }, 400)
  const stats = await env.store.stats(id)
  return json(stats, 200, 'public, max-age=0, s-maxage=60, stale-while-revalidate=300')
}
