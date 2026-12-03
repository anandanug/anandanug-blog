import { resolveEnv } from './_lib/env.js'
import { handleRecord, handleStats } from './_lib/handlers.js'

const unavailable = () =>
  new Response(JSON.stringify({ error: 'metrics not configured' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  })

export async function POST(request: Request): Promise<Response> {
  const env = resolveEnv()
  return env ? handleRecord(request, env) : unavailable()
}

export async function GET(request: Request): Promise<Response> {
  const env = resolveEnv()
  return env ? handleStats(request, env) : unavailable()
}
