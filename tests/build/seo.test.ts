// Checks the built site (dist/) the way a crawler sees it. Run after `pnpm build`:
//   pnpm test:seo
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { parse, type HTMLElement } from 'node-html-parser'
import { themeConfig } from '../../src/config'

const DIST = 'dist'
const ORIGIN = new URL(themeConfig.site.website).origin
const POSTS_DIR = 'src/content/posts'

assert.ok(existsSync(DIST), 'dist/ not found: run `pnpm build` first')

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return htmlFiles(full)
    return name.endsWith('.html') ? [full] : []
  })
}

function sitemapUrls(): string[] {
  const index = readFileSync(path.join(DIST, 'sitemap-index.xml'), 'utf8')
  const files = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  return files.flatMap((f) => {
    const xml = readFileSync(path.join(DIST, f), 'utf8')
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  })
}

interface Page {
  file: string
  url: string
  root: HTMLElement
  isPost: boolean
}

// viewId is fixed per post while the URL slug comes from the file name, so the two can
// differ (e.g. after a rename). Identify post pages by the viewId they render instead.
const postViewIds = new Set(
  readdirSync(POSTS_DIR)
    .filter((f) => /\.mdx?$/.test(f) && !f.startsWith('_'))
    .map((f) => {
      const viewId = readFileSync(path.join(POSTS_DIR, f), 'utf8').match(/^viewId:\s*(\S+)/m)?.[1]
      return viewId ?? f
    })
)

// Every page a crawler should index: everything except the 404 page.
const pages: Page[] = htmlFiles(DIST)
  .filter((f) => path.basename(f) !== '404.html')
  .map((file) => {
    const rel = path.relative(DIST, file).replace(/index\.html$/, '')
    const url = `${ORIGIN}/${rel}`
    const root = parse(readFileSync(file, 'utf8'))
    const viewId = root.querySelector('[data-view-id]')?.getAttribute('data-view-id')
    return { file, url, root, isPost: viewId !== undefined && postViewIds.has(viewId) }
  })

const sitemap = sitemapUrls()

const meta = (p: Page, attr: string, key: string) =>
  p.root.querySelectorAll(`meta[${attr}="${key}"]`).map((m) => m.getAttribute('content') ?? '')

test('finds the posts', () => {
  assert.ok(pages.filter((p) => p.isPost).length >= 1)
  assert.equal(
    pages.filter((p) => p.isPost).length,
    postViewIds.size,
    'every published post has a page'
  )
})

test('sitemap lists exactly the indexable pages, each with lastmod for posts', () => {
  assert.deepEqual([...sitemap].sort(), pages.map((p) => p.url).sort())
  assert.ok(!sitemap.some((u) => new URL(u).pathname.startsWith('/_')), 'no _draft/_example pages')
  const xml = readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8')
  for (const p of pages.filter((p) => p.isPost)) {
    assert.match(xml, new RegExp(`<loc>${p.url}</loc><lastmod>\\d{4}-`), `lastmod for ${p.url}`)
  }
})

test('robots.txt allows crawling and points at the sitemap', () => {
  const robots = readFileSync(path.join(DIST, 'robots.txt'), 'utf8')
  assert.match(robots, /^User-agent: \*$/m)
  assert.doesNotMatch(robots, /^Disallow: \/\s*$/m)
  assert.match(robots, new RegExp(`^Sitemap: ${ORIGIN}/sitemap-index.xml$`, 'm'))
})

for (const p of pages) {
  test(`head: ${p.url}`, () => {
    const canonical = p.root
      .querySelectorAll('link[rel="canonical"]')
      .map((l) => l.getAttribute('href'))
    assert.deepEqual(canonical, [p.url], 'exactly one canonical, equal to its sitemap URL')
    assert.equal(meta(p, 'property', 'og:url')[0], p.url)

    assert.equal(p.root.querySelector('html')?.getAttribute('lang'), themeConfig.site.language)
    assert.equal(p.root.querySelectorAll('meta[name="robots"][content*="noindex"]').length, 0)
    assert.equal(p.root.querySelectorAll('h1').length, 1, 'exactly one <h1>')

    const title = p.root.querySelector('title')?.text.trim() ?? ''
    assert.ok(title.length > 0 && title.length <= 60, `title is ${title.length} chars: "${title}"`)

    const [description = ''] = meta(p, 'name', 'description')
    assert.ok(
      description.length >= 120 && description.length <= 160,
      `description is ${description.length} chars: "${description}"`
    )

    assert.equal(meta(p, 'property', 'og:type')[0], p.isPost ? 'article' : 'website')
    for (const img of meta(p, 'property', 'og:image')) assert.ok(img.startsWith(`${ORIGIN}/`))
  })
}

test('titles and descriptions are unique', () => {
  const titles = pages.map((p) => p.root.querySelector('title')?.text.trim())
  const descriptions = pages.map((p) => meta(p, 'name', 'description')[0])
  assert.equal(new Set(titles).size, titles.length, 'duplicate <title>')
  assert.equal(new Set(descriptions).size, descriptions.length, 'duplicate meta description')
})

for (const p of pages.filter((p) => p.isPost)) {
  test(`BlogPosting JSON-LD: ${p.url}`, () => {
    const scripts = p.root.querySelectorAll('script[type="application/ld+json"]')
    assert.equal(scripts.length, 1)
    const data = JSON.parse(scripts[0].text)
    assert.equal(data['@context'], 'https://schema.org')
    assert.equal(data['@type'], 'BlogPosting')
    assert.equal(data.url, p.url)
    assert.equal(data.mainEntityOfPage['@id'], p.url)
    assert.ok(data.headline && data.headline.length <= 110, 'headline required, ≤ 110 chars')
    assert.equal(data.description, meta(p, 'name', 'description')[0])
    assert.ok(!Number.isNaN(Date.parse(data.datePublished)))
    assert.ok(Date.parse(data.dateModified) >= Date.parse(data.datePublished))
    assert.equal(data.author['@type'], 'Person')
    assert.ok(data.author.name)
    assert.equal(data.inLanguage, themeConfig.site.language)
    assert.ok(data.image[0].startsWith(`${ORIGIN}/`))
  })
}
