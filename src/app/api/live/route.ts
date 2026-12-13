import { checkSite, type CheckResult } from '@/lib/check'
import { SITES } from '@/lib/sites'

export interface LiveStatus {
  checkedAt: string
  sites: Record<string, CheckResult>
}

/** Checks every site now. The CDN shares each answer for 30 seconds, so visitors cannot flood the sites. */
export async function GET() {
  const results = await Promise.all(
    SITES.map(
      async ({ id, url }) => [id, await checkSite(url, { attempts: 2, pauseMs: 500, timeoutMs: 8000 })] as const
    )
  )
  const body: LiveStatus = { checkedAt: new Date().toISOString(), sites: Object.fromEntries(results) }
  return Response.json(body, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' } })
}

export const dynamic = 'force-dynamic'
export const maxDuration = 30
