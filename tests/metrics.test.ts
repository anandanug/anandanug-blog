import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { handleRecord, handleStats, type HandlerEnv } from '../api/_lib/handlers'
import { memoryStore } from '../api/_lib/stores'
import { collectPostIds, renderPostIds } from '../scripts/gen-post-ids'
import { statLines } from '../src/utils/read-stats'

const ID = 'yang-gue-pelajari-dari-adam-smith-soal-gaji'
const CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

function setup() {
  let now = Date.parse('2026-12-03T10:00:00Z')
  const store = memoryStore(() => now)
  const env: HandlerEnv = { store, salt: 'test', now: () => new Date(now) }
  const advance = (minutes: number) => (now += minutes * 60_000)
  return { store, env, advance }
}

function post(
  env: HandlerEnv,
  body: object,
  headers: Record<string, string> = {}
): Promise<Response> {
  return handleRecord(
    new Request('https://www.anandanugg.com/api/view', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'user-agent': CHROME, 'x-real-ip': '203.0.113.7', ...headers }
    }),
    env
  )
}

async function stats(env: HandlerEnv, id = ID) {
  const res = await handleStats(new Request(`https://www.anandanugg.com/api/view?id=${id}`), env)
  return res.json()
}

test('bots, link previews and prefetches are logged but never counted', async () => {
  const { env, store } = setup()
  const bots = [
    'Googlebot/2.1 (+http://www.google.com/bot.html)',
    'WhatsApp/2.23.20.0 A',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'TelegramBot (like TwitterBot)',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/120.0 Safari/537.36',
    'curl/8.4.0',
    'python-requests/2.31.0',
    ''
  ]
  for (const ua of bots) await post(env, { id: ID, kind: 'view' }, { 'user-agent': ua })
  for (let i = 0; i < 3; i++) {
    await post(
      env,
      { id: ID, kind: 'view' },
      { 'sec-purpose': 'prefetch', 'x-real-ip': `10.0.0.${i}` }
    )
  }
  const s = await stats(env)
  assert.equal(s.views, 0)
  assert.equal(s.total, 0)
  assert.equal(store.events.length, bots.length + 3, 'every request is kept as a raw event')
  assert.ok(store.events.every((e) => (e as { reason: string }).reason === 'bot'))
})

test('a refresh within 30 minutes is not counted twice; after 30 minutes it is', async () => {
  const { env, advance } = setup()
  assert.deepEqual(await (await post(env, { id: ID, kind: 'view' })).json(), { reason: 'counted' })
  advance(5)
  assert.deepEqual(await (await post(env, { id: ID, kind: 'view' })).json(), {
    reason: 'duplicate'
  })
  advance(26)
  await post(env, { id: ID, kind: 'view' })
  assert.equal((await stats(env)).views, 2)
})

test('different visitors are counted separately and add to the site total', async () => {
  const { env } = setup()
  await post(env, { id: ID, kind: 'view' }, { 'x-real-ip': '198.51.100.1' })
  await post(env, { id: ID, kind: 'view' }, { 'x-real-ip': '198.51.100.2' })
  await post(env, { id: 'experiment-001-confidence-score-98-tapi-ai-nya-salah', kind: 'view' })
  const s = await stats(env)
  assert.equal(s.views, 2)
  assert.equal(s.total, 3)
})

test('reads are counted separately from views and do not touch the total', async () => {
  const { env } = setup()
  await post(env, { id: ID, kind: 'view' })
  await post(env, { id: ID, kind: 'read' })
  await post(env, { id: ID, kind: 'read' })
  const s = await stats(env)
  assert.deepEqual([s.views, s.reads, s.total], [1, 1, 1])
})

test('raw events never store the IP or the full referrer URL', async () => {
  const { env, store } = setup()
  await post(env, { id: ID, kind: 'view', ref: 'https://www.linkedin.com/feed/?trk=abc' })
  const e = store.events[0] as Record<string, unknown>
  assert.equal(e.ref, 'www.linkedin.com')
  assert.ok(!JSON.stringify(e).includes('203.0.113.7'))
  assert.match(String(e.vh), /^[0-9a-f]{24}$/)
})

test('the visitor hash changes every day', async () => {
  const { env, store, advance } = setup()
  await post(env, { id: ID, kind: 'view' })
  advance(24 * 60)
  await post(env, { id: ID, kind: 'view' })
  const [a, b] = store.events as { vh: string }[]
  assert.notEqual(a.vh, b.vh)
})

test('unknown post ids, bad kinds and foreign origins are rejected', async () => {
  const { env } = setup()
  assert.equal((await post(env, { id: 'made-up-post', kind: 'view' })).status, 400)
  assert.equal((await post(env, { id: ID, kind: 'like' })).status, 400)
  assert.equal(
    (await post(env, { id: ID, kind: 'view' }, { origin: 'https://evil.example' })).status,
    403
  )
  assert.equal((await stats(env)).total, 0)
})

test('views from the blog domains are accepted', async () => {
  const { env } = setup()
  for (const origin of [
    'https://www.anandanugg.com',
    'https://anandanugg.com',
    'https://anandanug-blog-dvec.vercel.app'
  ]) {
    assert.equal((await post(env, { id: ID, kind: 'view' }, { origin })).status, 202, origin)
  }
})

test('baselines add to views and total but not to the read-rate base', async () => {
  const { env, store } = setup()
  await store.setBaseline(ID, 500, 'Vercel Web Analytics export')
  await store.setBaseline(ID, 600, 'Vercel Web Analytics export (corrected)')
  await post(env, { id: ID, kind: 'view' })
  const s = await stats(env)
  assert.deepEqual([s.views, s.countedViews, s.total], [601, 1, 601])
})

test('display: small numbers are hidden, large ones shown compactly', () => {
  assert.deepEqual(statLines({ views: 12, countedViews: 12, reads: 5, total: 60 }), [])
  assert.deepEqual(statLines({ views: 12, countedViews: 12, reads: 5, total: 4520 }), [
    {
      value: '4,5\u00a0rb',
      label: 'Kali tulisan di sini dibaca',
      inline: 'Tulisan di sini udah dibaca 4,5\u00a0rb kali'
    }
  ])
  assert.deepEqual(statLines({ views: 1240, countedViews: 200, reads: 136, total: 4520 }), [
    {
      value: '1,2\u00a0rb',
      label: 'Kali tulisan ini dibaca',
      inline: 'Udah dibaca 1,2\u00a0rb kali'
    },
    { value: '68%', label: 'Yang buka, baca sampai kelar', inline: '68% baca sampai kelar' },
    {
      value: '4,5\u00a0rb',
      label: 'Kali tulisan di sini dibaca',
      inline: 'Tulisan di sini udah dibaca 4,5\u00a0rb kali'
    }
  ])
  // Baseline-heavy post: views shown, but no read rate from too few counted views.
  assert.equal(statLines({ views: 900, countedViews: 10, reads: 9, total: 900 }).length, 2)
})

test('api/_lib/post-ids.ts matches the posts on disk (run pnpm gen:post-ids)', () => {
  assert.equal(readFileSync('api/_lib/post-ids.ts', 'utf-8'), renderPostIds(collectPostIds()))
})
