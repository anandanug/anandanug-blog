import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import playformInline from '@playform/inline'
import remarkMath from 'remark-math'
import remarkDirective from 'remark-directive'
import rehypeKatex from 'rehype-katex'
import remarkEmbeddedMedia from './src/plugins/remark-embedded-media.mjs'
import remarkReadingTime from './src/plugins/remark-reading-time.mjs'
import rehypeCleanup from './src/plugins/rehype-cleanup.mjs'
import rehypeImageProcessor from './src/plugins/rehype-image-processor.mjs'
import rehypeCopyCode from './src/plugins/rehype-copy-code.mjs'
import remarkTOC from './src/plugins/remark-toc.mjs'
import remarkMarginNote from './src/plugins/remark-margin-note.mjs'
import { themeConfig } from './src/config'
import { imageConfig } from './src/utils/image-config'
import path from 'path'
import { postLastModified } from './src/utils/post-dates'

const lastModified = postLastModified()
const newestPost = new Date(Math.max(0, ...[...lastModified.values()].map((d) => d.getTime())))

export default defineConfig({
  site: themeConfig.site.website,
  // Astro 7 defaults to JSX whitespace rules, which drop the spaces between
  // elements on separate lines (nav links, footer, badges). Keep Astro 5's
  // lossless compression.
  compressHTML: true,
  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
      config: imageConfig
    }
  },
  markdown: {
    shikiConfig: {
      theme: 'css-variables',
      wrap: false
    },
    processor: unified({
      remarkPlugins: [
        remarkMath,
        remarkDirective,
        remarkMarginNote,
        remarkEmbeddedMedia,
        remarkReadingTime,
        remarkTOC
      ],
      rehypePlugins: [rehypeKatex, rehypeCleanup, rehypeImageProcessor, rehypeCopyCode]
    })
  },
  integrations: [
    playformInline({
      Exclude: [(file) => file.toLowerCase().includes('katex')]
    }),
    mdx(),
    sitemap({
      // Posts get their own date; post lists change whenever the newest post does.
      // Other pages (about, project) get no lastmod rather than a made-up one.
      serialize(item) {
        const slug = new URL(item.url).pathname.replace(/^\/|\/$/g, '')
        const isList = ['', 'archive', 'articles'].includes(slug)
        const date =
          lastModified.get(slug) ?? (isList && lastModified.size ? newestPost : undefined)
        return date ? { ...item, lastmod: date.toISOString() } : item
      }
    })
  ],
  vite: {
    build: {
      // Emit component <script>s as files instead of inlining them. When the
      // last module script on a page is inline, ClientRouter appends
      // <script type="module" src="data:application/javascript,"> after each
      // client-side navigation so it can wait for it, and the CSP
      // (script-src without data:) blocks that. Other assets keep Vite's
      // default limit.
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined)
    },
    // Dev only: the metrics function (api/view.ts) runs on Vercel in production
    // and via `pnpm dev:api` locally.
    server: {
      proxy: { '/api/view': 'http://127.0.0.1:4399' }
    },
    resolve: {
      alias: {
        '@': path.resolve('./src')
      }
    }
  },
  devToolbar: {
    enabled: false
  }
})
