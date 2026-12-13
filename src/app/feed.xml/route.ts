import { formatOutage } from '@/lib/format'
import { loadHistory } from '@/lib/load-history'
import { SITES, STATUS_URL } from '@/lib/sites'

export const dynamic = 'force-dynamic'

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Incidents as an Atom feed. An entry changes when its site is back. */
export async function GET() {
  const history = await loadHistory()
  if (!history) return new Response('The monitoring history is not available.', { status: 503 })

  const incidents = SITES.flatMap((site) =>
    (history.sites[site.id]?.incidents ?? []).map((incident) => ({ site, ...incident }))
  ).sort((a, b) => b.start.localeCompare(a.start))
  const changes = incidents.map(({ start, end }) => end ?? start).sort()

  const entries = incidents.map(({ site, start, end, endUnsure, reason }) => {
    const length = end && `${endUnsure ? 'up to ' : ''}${formatOutage(Date.parse(end) - Date.parse(start))}`
    return `  <entry>
    <title>${escape(`${site.name} ${length ? `was down for ${length}` : 'is down'}`)}</title>
    <id>${STATUS_URL}/${site.id}#${start}</id>
    <link href="${STATUS_URL}/${site.id}"/>
    <published>${start}</published>
    <updated>${end ?? start}</updated>
    <summary>${escape(reason)}.</summary>
  </entry>`
  })

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Incidents on harshhaareddy.com</title>
  <id>${STATUS_URL}/</id>
  <link href="${STATUS_URL}/"/>
  <link rel="self" href="${STATUS_URL}/feed.xml"/>
  <author><name>Harshhaa Vardhan Reddy</name></author>
  <updated>${changes.at(-1) ?? history.startedAt}</updated>
${entries.join('\n')}
</feed>
`
  return new Response(xml, {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=60' }
  })
}
