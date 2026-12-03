import {
  keys,
  MAX_RAW_EVENTS,
  type Kind,
  type RawEvent,
  type Reason,
  type Stats,
  type Store
} from './metrics.js'

const RECORD_SCRIPT = `
local reason = 'bot'
if ARGV[1] == '1' then
  if redis.call('SET', KEYS[1], '1', 'NX', 'EX', ARGV[2]) then
    redis.call('INCR', KEYS[2])
    if ARGV[3] == 'view' then redis.call('INCR', KEYS[3]) end
    reason = 'counted'
  else
    reason = 'duplicate'
  end
end
redis.call('XADD', KEYS[4], 'MAXLEN', '~', ARGV[9], '*',
  'ts', ARGV[4], 'id', ARGV[5], 'kind', ARGV[3], 'ref', ARGV[6], 'ua', ARGV[7], 'vh', ARGV[8],
  'reason', reason)
return reason
`

const BASELINE_SCRIPT = `
local old = tonumber(redis.call('GET', KEYS[1]) or '0')
local new = tonumber(ARGV[1])
redis.call('SET', KEYS[1], new)
redis.call('INCRBY', KEYS[2], new - old)
redis.call('HSET', KEYS[3], ARGV[2], ARGV[3])
return new
`

function toNumber(value: unknown): number {
  const n = Number(value ?? 0)
  return Number.isFinite(n) ? n : 0
}

/** Upstash Redis over its REST API (no SDK needed). */
export function upstashStore(url: string, token: string): Store {
  async function call(command: (string | number)[]): Promise<unknown> {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command)
    })
    const body = (await res.json()) as { result?: unknown; error?: string }
    if (!res.ok || body.error) throw new Error(`Upstash: ${body.error ?? res.status}`)
    return body.result
  }

  return {
    async record(e, countable, dedupSeconds) {
      const result = await call([
        'EVAL',
        RECORD_SCRIPT,
        4,
        keys.dedup(e.kind, e.id, e.vh),
        keys.counter(e.kind, e.id),
        keys.total,
        keys.events,
        countable ? '1' : '0',
        dedupSeconds,
        e.kind,
        e.ts,
        e.id,
        e.ref,
        e.ua,
        e.vh,
        MAX_RAW_EVENTS
      ])
      return result as Reason
    },
    async stats(id) {
      const r = (await call([
        'MGET',
        keys.counter('view', id),
        keys.counter('read', id),
        keys.baseline(id),
        keys.total,
        keys.baselineTotal
      ])) as unknown[]
      const [views, reads, baseline, total, baselineTotal] = r.map(toNumber)
      return {
        views: views + baseline,
        countedViews: views,
        reads,
        total: total + baselineTotal
      }
    },
    async setBaseline(id, views, source) {
      await call([
        'EVAL',
        BASELINE_SCRIPT,
        3,
        keys.baseline(id),
        keys.baselineTotal,
        keys.baselineSources,
        views,
        id,
        `${views}|${source}|${new Date().toISOString()}`
      ])
    }
  }
}

/** In-memory store for local development and tests. Same semantics as Upstash. */
export function memoryStore(clock: () => number = Date.now): Store & { events: object[] } {
  const counters = new Map<string, number>()
  const dedup = new Map<string, number>()
  const events: object[] = []
  const get = (k: string) => counters.get(k) ?? 0
  const incr = (k: string, by = 1) => counters.set(k, get(k) + by)

  return {
    events,
    async record(e, countable, dedupSeconds) {
      let reason: Reason = 'bot'
      if (countable) {
        const key = keys.dedup(e.kind as Kind, e.id, e.vh)
        const expires = dedup.get(key)
        if (expires !== undefined && expires > clock()) {
          reason = 'duplicate'
        } else {
          dedup.set(key, clock() + dedupSeconds * 1000)
          incr(keys.counter(e.kind, e.id))
          if (e.kind === 'view') incr(keys.total)
          reason = 'counted'
        }
      }
      events.push({ ...e, reason })
      return reason
    },
    async stats(id): Promise<Stats> {
      const views = get(keys.counter('view', id))
      return {
        views: views + get(keys.baseline(id)),
        countedViews: views,
        reads: get(keys.counter('read', id)),
        total: get(keys.total) + get(keys.baselineTotal)
      }
    },
    async setBaseline(id, views) {
      incr(keys.baselineTotal, views - get(keys.baseline(id)))
      counters.set(keys.baseline(id), views)
    }
  }
}
