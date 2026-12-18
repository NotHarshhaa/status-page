'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, LayoutGrid, List } from 'lucide-react'
import { formatAgo, formatDate, formatMs } from '@/lib/format'
import {
  averageLoad,
  emptySite,
  formatUptime,
  KEEP_DAYS,
  lastDays,
  STALE_MS,
  uptime,
  type History
} from '@/lib/history'
import { SITES } from '@/lib/sites'
import { AlertButton, useAlerts } from './alerts'
import { CheckButton, DeploymentList, Figures, Hero, IncidentList, Notice, Section, Segmented } from './parts'
import { SiteCard, SiteRow } from './site-card'
import { SpeedChart } from './speed-chart'
import { UptimeLegend } from './uptime-strip'
import { currentResult, useLive } from './use-live'
import { useStored } from './use-stored'

const SHOWN = 6
const SPEED_DAYS = 7

const SORTS: { id: 'default' | 'slowest' | 'uptime'; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'slowest', label: 'Slowest' },
  { id: 'uptime', label: 'Least uptime' }
]
const VIEWS: { id: 'cards' | 'list'; label: string; icon: typeof List }[] = [
  { id: 'cards', label: 'Cards', icon: LayoutGrid },
  { id: 'list', label: 'List', icon: List }
]

export function StatusBoard({ history, serverTime }: { history?: History; serverTime: number }) {
  const { watch, ...alerts } = useAlerts()
  const { live, checking, failed, now, refresh } = useLive(serverTime, alerts.on)
  const [sort, setSort] = useStored('sort', SORTS)
  const [view, setView] = useStored('view', VIEWS)
  useEffect(() => watch(live), [live, watch])

  const sites = SITES.map((site) => {
    const past = history?.sites[site.id] ?? emptySite()
    return { site, past, current: currentResult(site.id, past, live) }
  })
  const known = sites.filter(({ current }) => current)
  const down = known.filter(({ current }) => !current!.ok)
  const checkedAt = live?.checkedAt ?? history?.updatedAt
  const stale = history && now - Date.parse(history.updatedAt) > STALE_MS

  const headline = !known.length
    ? failed
      ? 'The status could not be loaded'
      : 'Checking every site'
    : down.length === 0
      ? 'All sites are up'
      : down.length === 1
        ? `${down[0]!.site.name} is down`
        : `${down.length} sites are down`

  // Shows an outage in the browser tab while the page is in the background
  useEffect(() => {
    if (!down.length) return
    const title = document.title
    document.title = headline
    return () => {
      document.title = title
    }
  }, [down.length, headline])

  const incidents = sites
    .flatMap(({ site, past }) => past.incidents.map((incident) => ({ site, ...incident })))
    .sort((a, b) => b.start.localeCompare(a.start))
  const deployments = sites
    .flatMap(({ site, past }) => past.deployments.map((deployment) => ({ site, ...deployment })))
    .sort((a, b) => b.at.localeCompare(a.at))

  const times = known.flatMap(({ site, current }) => (current!.ms === null ? [] : { site, ms: current!.ms }))
  const fastest = times.toSorted((a, b) => a.ms - b.ms)[0]
  const month = uptime(sites.flatMap(({ past }) => lastDays(past.days, 30, now)))
  const speeds = sites.map(({ site, past }) => {
    const days = lastDays(past.days, SPEED_DAYS, now)
    const daily = days.flatMap(({ ms }) => ms ?? [])
    return { site, ms: averageLoad(days), best: Math.min(...daily), worst: Math.max(...daily) }
  })

  // Sites that are down always come first, and sites without a figure last.
  const rank = ({ past, current }: (typeof sites)[number]) => {
    if (sort === 'slowest') return -(current?.ms ?? -1)
    if (sort === 'uptime') return uptime(lastDays(past.days, 30, now)) ?? 101
    return 0
  }
  const isDown = ({ current }: (typeof sites)[number]) => Number(current?.ok === false)
  const sorted = sites.toSorted((a, b) => isDown(b) - isDown(a) || rank(a) - rank(b))
  const SiteItem = view === 'list' ? SiteRow : SiteCard

  const recent = incidents.filter(({ start }) => now - Date.parse(start) < KEEP_DAYS * 86_400_000)

  return (
    <>
      <div className="space-y-3">
        <Hero
          state={known.length ? (down.length ? 'down' : 'up') : failed ? 'unknown' : 'checking'}
          title={headline}
          actions={
            <>
              <CheckButton checking={checking} onClick={refresh} />
              <AlertButton {...alerts} />
            </>
          }
        >
          {known.length > 0 && `${known.length - down.length} of ${SITES.length} up. `}
          {checkedAt && `Checked ${formatAgo(checkedAt, now)}.`}
        </Hero>

        <Figures
          items={[
            {
              label: 'Uptime, last 30 days',
              value: month === undefined ? 'No data' : formatUptime(month),
              note: history && `Measured since ${formatDate(history.startedAt)}`
            },
            {
              label: 'Average load time',
              value: times.length
                ? formatMs(Math.round(times.reduce((total, { ms }) => total + ms, 0) / times.length))
                : 'No data',
              note: fastest && `${fastest.site.name} is fastest, ${formatMs(fastest.ms)}`
            },
            {
              label: `Incidents, last ${KEEP_DAYS} days`,
              value: history ? String(recent.length) : 'No data',
              note: recent[0] && `Latest: ${recent[0].site.name}, ${formatDate(recent[0].start)}`
            },
            {
              label: 'Last deployment',
              value: deployments[0] ? formatAgo(deployments[0].at, now) : 'No data',
              note: deployments[0]?.site.name
            }
          ]}
        />

        {failed && <Notice>The live check did not answer. You are seeing the last recorded result.</Notice>}
        {!history && <Notice>Past uptime is not available right now. The live status still works.</Notice>}
        {stale && (
          <Notice>The monitor last ran {formatAgo(history.updatedAt, now)}, so the charts may be out of date.</Notice>
        )}
      </div>

      <Section
        title="Sites"
        aside={
          <div className="flex flex-wrap gap-2">
            <Segmented label="Sort sites" options={SORTS} value={sort} onChange={setSort} />
            <Segmented label="Layout" options={VIEWS} value={view} onChange={setView} />
          </div>
        }
      >
        <ul className={view === 'list' ? 'group-list' : 'grid gap-3 md:grid-cols-2'}>
          {sorted.map(({ site, past, current }) => (
            <SiteItem key={site.id} site={site} history={past} current={current} now={now} />
          ))}
        </ul>
        <div className="mt-4">
          <UptimeLegend />
        </div>
      </Section>

      <Section title="Speed compared">
        <SpeedChart speeds={speeds} days={SPEED_DAYS} />
      </Section>

      <div className="grid items-start gap-x-6 gap-y-12 lg:grid-cols-2">
        <Section
          title="Incidents"
          aside={
            <Link
              href="/history"
              className="-my-2 -mr-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-medium text-primary state-layer"
            >
              Full history
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          }
        >
          <IncidentList live={live} incidents={incidents.slice(0, SHOWN)} since={history?.startedAt} />
        </Section>
        <Section title="Deployments">
          <DeploymentList deployments={deployments.slice(0, SHOWN)} now={now} />
        </Section>
      </div>
    </>
  )
}
