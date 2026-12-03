import { themeConfig } from '@/config'

/**
 * Plain-text summary from a post's Markdown body, for posts without a `description`.
 * Cuts on a word boundary at or below `max` characters.
 */
export function excerptFromMarkdown(markdown: string, max = 155): string {
  const text = markdown
    .replace(/^---[\s\S]*?---/, '') // frontmatter, if any
    .replace(/```[\s\S]*?```/g, ' ') // code blocks
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '') // headings, quotes, list markers
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> text
    .replace(/<[^>]+>/g, ' ') // html
    .replace(/^:{2,}.*$/gm, ' ') // directives
    .replace(/[*_`~\\]/g, '')
    .replace(/\$\$?[^$]*\$\$?/g, ' ') // math
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

interface PostSchemaInput {
  title: string
  description: string
  url: URL
  image: URL
  pubDate: Date
  updatedDate?: Date
  author?: string
  tags?: string[]
}

/** schema.org BlogPosting for a post page. */
export function blogPostingJsonLd(post: PostSchemaInput): Record<string, unknown> {
  const site = new URL(themeConfig.site.website)
  const sameAs = themeConfig.site.sameAs?.filter(Boolean) ?? []
  const person = {
    '@type': 'Person',
    name: post.author || themeConfig.site.author,
    url: new URL('/about/', site).href,
    ...(sameAs.length ? { sameAs } : {})
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: { '@type': 'WebPage', '@id': post.url.href },
    url: post.url.href,
    headline: post.title,
    description: post.description,
    image: [post.image.href],
    datePublished: post.pubDate.toISOString(),
    dateModified: (post.updatedDate ?? post.pubDate).toISOString(),
    inLanguage: themeConfig.site.language,
    keywords: post.tags?.length ? post.tags.join(', ') : undefined,
    author: person,
    publisher: person,
    isPartOf: { '@type': 'Blog', name: themeConfig.site.title, url: site.href }
  }
}
