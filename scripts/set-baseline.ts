/**
 * Imports a historical view count for one post, with its source recorded.
 * Only use numbers you can show someone (e.g. a Vercel Web Analytics export).
 * Usage: KV_REST_API_URL=... KV_REST_API_TOKEN=... METRICS_SALT=... \
 *   pnpm exec tsx scripts/set-baseline.ts <viewId> <views> "<source>"
 */
import { resolveEnv } from '../api/_lib/env'
import { POST_IDS } from '../api/_lib/post-ids'

const [id, views, source] = process.argv.slice(2)
const n = Number(views)
const env = resolveEnv()

if (!id || !POST_IDS.includes(id) || !Number.isInteger(n) || n < 0 || !source) {
  console.error(
    'Usage: set-baseline.ts <viewId> <views> "<source>"\nKnown ids:\n  ' + POST_IDS.join('\n  ')
  )
  process.exit(1)
}
if (!process.env.KV_REST_API_URL && !process.env.UPSTASH_REDIS_REST_URL) {
  console.error('Set the Upstash env vars first (vercel env pull .env.local, then export them).')
  process.exit(1)
}

await env!.store.setBaseline(id, n, source)
console.warn(`✓ baseline for ${id} = ${n} (${source})`)
