import { emptySite, formatUptime, recordedState, uptime } from '@/lib/history'
import { loadHistory } from '@/lib/load-history'
import { SITES } from '@/lib/sites'

export const dynamic = 'force-dynamic'

const COLORS = { up: '#006972', down: '#b3261e', unknown: '#5b6b6d' }

/** Close enough for 12px Verdana; textLength makes the text fit exactly. */
const width = (text: string) => Math.round(text.length * 7.2)

const label = (text: string, x: number, color: string) =>
  `<text x="${x}" y="16" fill="${color}" textLength="${width(text)}">${text}</text>`

/** A small picture with the state of a site, for a README. */
export async function GET(_request: Request, { params }: { params: Promise<{ site: string }> }) {
  const { site: id } = await params
  const site = SITES.find((other) => other.id === id)
  if (!site) return new Response('There is no such site.', { status: 404 })

  const past = (await loadHistory())?.sites[id] ?? emptySite()
  const state = recordedState(past, Date.now())
  const percent = uptime(past.days)
  const value = state === 'up' && percent !== undefined ? `up, ${formatUptime(percent)}` : state
  const left = width(site.name) + 22
  const right = width(value) + 22

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${left + right}" height="24" role="img" aria-label="${site.name}: ${value}">` +
    `<title>${site.name}: ${value}</title><clipPath id="r"><rect width="${left + right}" height="24" rx="12"/></clipPath>` +
    `<g clip-path="url(#r)"><rect width="${left}" height="24" fill="#c7e9ec"/><rect x="${left}" width="${right}" height="24" fill="${COLORS[state]}"/></g>` +
    `<g font-family="Verdana,DejaVu Sans,sans-serif" font-size="12">${label(site.name, 12, '#062327')}${label(value, left + 10, '#fff')}</g></svg>`

  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=300, s-maxage=300' }
  })
}
