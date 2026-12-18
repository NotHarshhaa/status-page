import type { MetadataRoute } from 'next'
import { SITES, STATUS_URL } from '@/lib/sites'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/history', ...SITES.map(({ id }) => `/${id}`)].map((path) => ({ url: `${STATUS_URL}${path}` }))
}
