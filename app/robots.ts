import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://autoved.by'

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dev/'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
