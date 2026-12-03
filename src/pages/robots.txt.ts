import type { APIRoute } from 'astro'

// Built from `site` so the Sitemap line always matches the canonical origin.
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  })
