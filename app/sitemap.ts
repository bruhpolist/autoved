import type { MetadataRoute } from 'next'

const routes = ['', '/cars', '/select', '/compare', '/import', '/sell']

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://autoved.by'
  const now = new Date()

  return routes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
  }))
}
