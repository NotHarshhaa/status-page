import { emptySite, recordedState, uptime } from '@/lib/history'
import { loadHistory } from '@/lib/load-history'
import { SITES, STATUS_URL } from '@/lib/sites'

export const dynamic = 'force-dynamic'

/** The monitor's results as JSON, for scripts and other sites. */
export async function GET() {
  const history = await loadHistory()
  if (!history) return Response.json({ error: 'The monitoring history is not available.' }, { status: 503 })

  const now = Date.now()
  const sites = SITES.map(({ id, name, url }) => {
    const past = history.sites[id] ?? emptySite()
    const latest = past.incidents[0]
    return {
      id,
      name,
      url,
      page: `${STATUS_URL}/${id}`,
      state: recordedState(past, now),
      loadTimeMs: past.checks.at(-1)?.[1] ?? null,
      uptimePercent: uptime(past.days) ?? null,
      certificateExpires: past.certificateExpires ?? null,
      openIncident: latest && !latest.end ? latest : null
    }
  })
  return Response.json(
    { updatedAt: history.updatedAt, sites },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60', 'Access-Control-Allow-Origin': '*' } }
  )
}
