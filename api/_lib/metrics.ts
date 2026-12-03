/**
 * Reader metrics: what counts, and how it is stored.
 *
 * Definitions (keep in sync with src/utils/read-stats.ts and docs/metrics.md):
 * - VIEW: a post page that stayed visible in a real browser for at least 5 seconds.
 *   The 5 seconds are measured client-side; the server then drops bots, link
 *   previews and prefetches, and counts one view per visitor per post per 30 minutes.
 * - READ: the same visitor scrolled to 90% of the article after a counted view.
 * - Visitor: SHA-256(daily salt | UTC day | IP | user agent), truncated. No cookies,
 *   the IP itself is never stored, and the hash changes every day.
 *
 * Every request that reaches the endpoint is kept as a raw event (counted or not,
 * with the reason), so the definition can be changed later and recomputed.
 */

export const DEDUP_SECONDS = 30 * 60
export const MAX_RAW_EVENTS = 200_000

export type Kind = 'view' | 'read'
export type Reason = 'counted' | 'duplicate' | 'bot'

export interface RawEvent {
  ts: number
  id: string
  kind: Kind
  ref: string
  ua: string
  vh: string
}

export interface Stats {
  /** Views counted by this system plus any imported baseline. */
  views: number
  /** Views counted by this system only (the base for the read rate). */
  countedViews: number
  reads: number
  /** Views across all posts, including baselines. */
  total: number
}

export interface Store {
  /** Logs the raw event; counts it when countable and not a duplicate. */
  record(event: RawEvent, countable: boolean, dedupSeconds: number): Promise<Reason>
  stats(id: string): Promise<Stats>
  /** Sets an imported historical view count for one post (from a named source). */
  setBaseline(id: string, views: number, source: string): Promise<void>
}

const BOT_UA =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|slack|discord|skype|linkedin|pinterest|vkshare|validator|headless|lighthouse|pagespeed|gtmetrix|phantom|puppeteer|playwright|selenium|curl|wget|python|axios|node-fetch|undici|go-http-client|java\/|okhttp|httpclient|postman|insomnia/i

export function isBot(headers: Headers): boolean {
  const ua = headers.get('user-agent') ?? ''
  if (ua.length < 20 || BOT_UA.test(ua)) return true
  const purpose = ['sec-purpose', 'purpose', 'x-purpose', 'x-moz']
    .map((h) => headers.get(h) ?? '')
    .join(' ')
  return /prefetch|prerender|preview/i.test(purpose)
}

export function clientIp(headers: Headers): string {
  return (
    headers.get('x-real-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    ''
  )
}

export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10)
}

export async function visitorHash(
  ip: string,
  ua: string,
  salt: string,
  now: Date
): Promise<string> {
  const data = new TextEncoder().encode(`${salt}|${utcDay(now)}|${ip}|${ua}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest).slice(0, 12))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export const keys = {
  counter: (kind: Kind, id: string) => `m:${kind}s:${id}`,
  total: 'm:views:_total',
  dedup: (kind: Kind, id: string, vh: string) => `m:dedup:${kind}:${id}:${vh}`,
  baseline: (id: string) => `m:baseline:views:${id}`,
  baselineTotal: 'm:baseline:views:_total',
  baselineSources: 'm:baseline:sources',
  events: 'm:events'
}
