# anandanugg.com

Source for [anandanugg.com](https://www.anandanugg.com), Ananda A. Ramadhan's blog about AI, engineering, startups and economics. Posts are written in Indonesian.

Built with [Astro](https://astro.build) and deployed on [Vercel](https://vercel.com). The design started from the [Chiri](https://github.com/the3ash/astro-chiri) theme by 3ASH and has since diverged; it is no longer synced with upstream.

## Run it locally

Requires a current Node.js LTS and pnpm 9 (the lockfile is pnpm 9; newer majors refuse the `sharp`/`esbuild` build scripts).

```bash
pnpm install
pnpm dev
```

The reader metrics on each post come from a Vercel function. To see them in `pnpm dev`, also run `pnpm dev:api` (add `SEED=1` for fake counts). See [docs/metrics.md](docs/metrics.md).

## Writing

- `pnpm new <title>` creates `src/content/posts/<slug>.md` with frontmatter. Prefix the title with `_` for a draft; files starting with `_` are never published.
- Every published post needs a unique `viewId` in its frontmatter. `pnpm build` regenerates `api/_lib/post-ids.ts` from them.
- Images go in `src/content/posts/_assets/`.
- Site settings (title, description, features) live in `src/config.ts`.

## Commands

| Command                           | What it does                                                 |
| --------------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                        | Dev server on http://localhost:4321                          |
| `pnpm dev:api`                    | Local stand-in for the metrics function on port 4399         |
| `pnpm build`                      | Regenerate post ids, then build the static site into `dist/` |
| `pnpm preview`                    | Serve `dist/`                                                |
| `pnpm lint` / `pnpm format:check` | ESLint / Prettier (both enforced in CI)                      |
| `pnpm test`                       | Unit tests (`tests/*.test.ts`)                               |
| `pnpm test:seo`                   | Checks on the built site (run after `pnpm build`)            |
| `pnpm gen:post-ids`               | Regenerate `api/_lib/post-ids.ts` only                       |

CI (`.github/workflows/ci.yml`) runs format check, lint, tests, type check, build and SEO checks on every push and pull request to `main`.

## Deployment

Vercel builds `main` on every push and builds a preview for every pull request. Security and cache headers are in `vercel.json`. The metrics function in `api/` needs Upstash Redis and a `METRICS_SALT`; setup is in [docs/metrics.md](docs/metrics.md). SEO decisions are recorded in [docs/seo.md](docs/seo.md).

## License

Code is MIT licensed, see [LICENSE](LICENSE). It includes code from the Chiri theme, © 3ASH.
