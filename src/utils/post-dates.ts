import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * Same id Astro's glob loader gives a file (github-slugger on the file name),
 * so sitemap entries can be matched to posts at config time, before content collections exist.
 */
export function slugFromFileName(file: string): string {
  return file
    .replace(/\.(md|mdx)$/, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
    .replace(/ /g, '-')
}

function frontmatterDate(source: string, key: string): Date | undefined {
  const match = source.match(new RegExp(`^${key}:\\s*['"]?([^'"\\n]+)['"]?\\s*$`, 'm'))
  const date = match ? new Date(match[1]) : undefined
  return date && !Number.isNaN(date.getTime()) ? date : undefined
}

/** Last-modified date per published post slug: updatedDate if set, else pubDate. */
export function postLastModified(dir = 'src/content/posts'): Map<string, Date> {
  const dates = new Map<string, Date>()
  for (const file of readdirSync(dir)) {
    if (file.startsWith('_') || !/\.(md|mdx)$/.test(file)) continue
    const source = readFileSync(path.join(dir, file), 'utf8')
    const head = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ''
    const date = frontmatterDate(head, 'updatedDate') ?? frontmatterDate(head, 'pubDate')
    if (date) dates.set(slugFromFileName(file), date)
  }
  return dates
}
