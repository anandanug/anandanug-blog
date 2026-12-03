# Reader metrics

Every post shows in the right sidebar (wide screens) or after the date (narrow
screens) how many times it has been read, the share of readers who reached the end,
and the total across all posts. The goal is credibility: big numbers that can be
defended, never inflated ones.

## What is counted

| Metric                                           | Definition                                                                                                                                                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Read ("Kali tulisan ini dibaca")                 | The post was visible for ≥5 seconds in a real browser. Bots, link previews (WhatsApp, Slack, LinkedIn…), prefetches and headless browsers are dropped. One visitor counts at most once per post every 30 minutes.    |
| Read to the end ("Yang buka, baca sampai kelar") | Reads to the end ÷ counted reads, where reading to the end means scrolling to 90% of the article. Only shown once there are ≥50 counted reads. Imported baselines don't count here because they have no scroll data. |
| Total across all posts                           | The sum of reads on every post, including imported baselines.                                                                                                                                                        |
| Visitor                                          | SHA-256(salt, UTC day, IP, user agent), truncated. No cookies, the IP is never stored, and the hash changes daily.                                                                                                   |

Display thresholds (`src/utils/read-stats.ts`): a post's own count is shown from 50
reads up, and the site total from 100. Below that, the space stays empty.

Every request to the endpoint is also kept as a raw event in the `m:events` Redis
stream (time, post, kind, referrer _host_, user agent, visitor hash, and whether it
was counted or why not). The newest 200,000 are kept. If the definition changes, the
numbers can be recomputed from these events.

## Setup on Vercel (one time)

1. Vercel dashboard → project → **Storage** → **Upstash for Redis** (Marketplace) →
   create a free database and connect it to this project. This adds the
   `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables.
2. Project → Settings → Environment Variables → add `METRICS_SALT` with a long
   random string (`openssl rand -hex 32`). Without it the endpoint returns 503 and
   the sidebar stays hidden.
3. Project → **Analytics** → enable **Web Analytics**. It is the independent check
   (see below) and the only source for a historical baseline.
4. Deploy. First check: `curl https://www.anandanugg.com/api/view?id=<a viewId>` should
   return JSON, not 404. If it returns 404, Vercel did not pick up the `api/` folder
   for this project and the function needs moving into Astro (`@astrojs/vercel`).
5. Open the blog once with `?notrack=1` on every browser you use, so your own visits
   stop counting (`?notrack=0` undoes it).

## Historical baseline (optional)

The counter starts at 0 on the day it is deployed. If Vercel Web Analytics already
has data from before that, you can import it per post:

```bash
pnpm exec tsx scripts/set-baseline.ts <viewId> <views> "Vercel Web Analytics, page views up to 2026-12-03"
```

Only use numbers you can show someone. The source and date are stored in the
`m:baseline:sources` hash. Running the command again replaces the value instead of
adding to it.

## New posts

`pnpm new <title>` adds a `viewId` automatically. Never change the `viewId` after
publishing, because it keeps the count across title or file renames. A post without a
`viewId` simply gets no metrics. `pnpm build` regenerates `api/_lib/post-ids.ts`, and
`pnpm test` fails if that file is stale.

## Checking that the numbers are right

- `pnpm test`: bot filter, refresh dedup, privacy of raw events, rejected unknown
  ids, baselines, and display thresholds.
- After one week, compare the per-post counts with Vercel Web Analytics **page
  views** for the same paths and dates. Expect this blog's number to be _lower_:
  it drops bots, sub-5-second visits and refreshes. A gap of roughly 0.5–0.9× is
  normal. Higher than Vercel, or more than 3× lower, means something is wrong.
- Raw events: in the Upstash console, `XREVRANGE m:events + - COUNT 50` shows the
  latest requests and why each was or wasn't counted.

## Local development

```bash
pnpm dev:api          # metrics API on :4399 (in-memory unless Upstash env vars are set)
SEED=1 pnpm dev:api   # same, preloaded with fake counts to see the UI
pnpm dev              # proxies /api/view to :4399
```
