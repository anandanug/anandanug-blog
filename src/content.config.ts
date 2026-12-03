import { glob } from 'astro/loaders'
import { defineCollection, z } from 'astro:content'

const posts = defineCollection({
  // Load Markdown and MDX files in the `src/content/posts/` directory.
  loader: glob({ base: './src/content/posts', pattern: '**/*.{md,mdx}' }),
  // Type-check frontmatter using a schema
  schema: () =>
    z.object({
      title: z.string(),
      // Stable id for reader metrics. Never change it after publishing, even if the title or file is renamed.
      viewId: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .optional(),
      // Transform string to Date object
      // Search-result snippet and og:description. Aim for 120–160 characters (checked by tests/seo.test.ts).
      description: z.string().optional(),
      // Shorter <title> for search results when `title` (the on-page heading) is long. ≤ 39 chars keeps the site suffix.
      seoTitle: z.string().optional(),
      pubDate: z.coerce.date(),
      // Set when a published post is meaningfully revised; feeds sitemap <lastmod> and dateModified.
      updatedDate: z.coerce.date().optional(),
      image: z.string().optional(),
      tags: z
        .preprocess((val) => {
          if (!val) return []
          if (typeof val === 'string') return [val]
          return val
        }, z.array(z.string()))
        .optional()
        .default([]),
      labels: z
        .preprocess((val) => {
          if (!val) return []
          if (typeof val === 'string') return [val]
          return val
        }, z.array(z.string()))
        .optional()
        .default([]),
      label: z.string().optional(),
      author: z.string().optional()
    })
})

const about = defineCollection({
  // Load Markdown files in the `src/content/about/` directory.
  loader: glob({ base: './src/content/about', pattern: '**/*.md' }),
  // Type-check frontmatter using a schema
  schema: z.object({})
})

export const collections = { posts, about }
