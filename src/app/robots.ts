import type { MetadataRoute } from 'next'
import { STATUS_URL } from '@/lib/sites'

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${STATUS_URL}/sitemap.xml` }
}
