'use client'

import { useEffect } from 'react'
import { formatAgo, formatDate, formatMs } from '@/lib/format'
import { emptySite, formatUptime, KEEP_DAYS, lastDays, STALE_MS, uptime, type History } from '@/lib/history'
import { SITES } from '@/lib/sites'
import { CheckButton, DeploymentList, Figures, Hero, IncidentList, Notice, Section } from './parts'
import { SiteCard } from './site-card'
import { UptimeLegend } from './uptime-strip'
import { currentResult, useLive } from './use-live'

const SHOWN = 6

export function StatusBoard({ history, serverTime }: { history?: History; serverTime: number }) {
  const { live, checking, failed, now, refresh } = useLive(serverTime)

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
  const recent = incidents.filter(({ start }) => now - Date.parse(start) < KEEP_DAYS * 86_400_000)

  return (
    <>
      <div className="space-y-3">
        <Hero
          state={known.length ? (down.length ? 'down' : 'up') : failed ? 'unknown' : 'checking'}
          title={headline}
          actions={<CheckButton checking={checking} onClick={refresh} />}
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

      <Section title="Sites" aside={<UptimeLegend />}>
        <ul className="grid gap-3 md:grid-cols-2">
          {sites.map(({ site, past, current }) => (
            <SiteCard key={site.id} site={site} history={past} current={current} now={now} />
          ))}
        </ul>
      </Section>

      <div className="grid items-start gap-x-6 gap-y-12 lg:grid-cols-2">
        <Section title="Incidents">
          <IncidentList live={live} incidents={incidents.slice(0, SHOWN)} since={history?.startedAt} />
        </Section>
        <Section title="Deployments">
          <DeploymentList deployments={deployments.slice(0, SHOWN)} now={now} />
        </Section>
      </div>
    </>
  )
}
