import type { Store } from './metrics.js'
import { memoryStore, upstashStore } from './stores.js'

type Env = Record<string, string | undefined>
const env: Env = (globalThis as { process?: { env: Env } }).process?.env ?? {}

let local: Store | undefined

/**
 * Upstash credentials come from the Vercel Marketplace integration (KV_* names)
 * or a manual setup (UPSTASH_* names). Without them, production refuses to run
 * (returns null) and local development falls back to an in-memory store.
 */
export function resolveEnv(): { store: Store; salt: string } | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN
  const salt = env.METRICS_SALT

  if (url && token && salt) return { store: upstashStore(url, token), salt }
  if (env.VERCEL) return null
  local ??= memoryStore()
  return { store: local, salt: salt ?? 'local-dev-salt' }
}
