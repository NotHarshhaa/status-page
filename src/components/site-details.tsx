'use client'

import { useState, type ReactNode } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { formatAgo, formatDate, formatMs } from '@/lib/format'
import {
  formatUptime,
  KEEP_DAYS,
  lastDays,
  monitoredSince,
  STALE_MS,
  uptime,
  uptimeToday,
  type SiteHistory
} from '@/lib/history'
import { STATUS_URL, type Site } from '@/lib/sites'
import { LoadChart } from './load-chart'
import { CheckButton, DeploymentList, Figures, Hero, IncidentList, Notice, Section } from './parts'
import { UptimeLegend, UptimeStrip } from './uptime-strip'
import { currentResult, useLive } from './use-live'

const DAY_MS = 86_400_000
const CERTIFICATE_WARNING_DAYS = 14

export function SiteDetails({
  site,
  history,
  startedAt,
  updatedAt,
  serverTime
}: {
  site: Site
  history: SiteHistory
  startedAt?: string
  updatedAt?: string
  serverTime: number
}) {
  const { live, checking, failed, now, refresh } = useLive(serverTime)
  const current = currentResult(site.id, history, live)
  const checkedAt = live?.checkedAt ?? history.checks.at(-1)?.[0]
  const { days, checks, certificateExpires } = history

  const periods = [
    { label: 'Last 24 hours', percent: uptimeToday(checks, now) },
    ...[7, 30, KEEP_DAYS].map((count) => ({
      label: `Last ${count} days`,
      percent: uptime(lastDays(days, count, now))
    }))
  ]
  const certificateDays = certificateExpires && Math.floor((Date.parse(certificateExpires) - now) / DAY_MS)

  return (
    <>
      <div className="space-y-3">
        <Hero
          state={current ? (current.ok ? 'up' : 'down') : failed ? 'unknown' : 'checking'}
          title={current ? `${site.name} is ${current.ok ? 'up' : 'down'}` : site.name}
          actions={
            <>
              <CheckButton checking={checking} onClick={refresh} />
              <a href={site.url} target="_blank" rel="noopener noreferrer" className="button button-tonal">
                Visit
                <ArrowUpRight aria-hidden />
              </a>
            </>
          }
        >
          {current && !current.ok && `${current.reason}. `}
          {typeof current?.ms === 'number' && `Loaded in ${formatMs(current.ms)}. `}
          {checkedAt && `Checked ${formatAgo(checkedAt, now)}.`}
        </Hero>
        {failed && <Notice>The live check did not answer. You are seeing the last recorded result.</Notice>}
        {typeof certificateDays === 'number' && certificateDays < CERTIFICATE_WARNING_DAYS && (
          <Notice>
            The security certificate {certificateDays < 0 ? 'expired' : 'expires'} on {formatDate(certificateExpires!)}.
          </Notice>
        )}
        {updatedAt && now - Date.parse(updatedAt) > STALE_MS && (
          <Notice>The monitor last ran {formatAgo(updatedAt, now)}, so the charts may be out of date.</Notice>
        )}
      </div>

      <Section title="Uptime" aside={<UptimeLegend />}>
        <div className="space-y-3">
          <Figures
            items={periods.map(({ label, percent }) => ({
              label,
              value: percent === undefined ? 'No data' : formatUptime(percent)
            }))}
          />
          <div className="rounded-2xl bg-card p-5 sm:p-6">
            <UptimeStrip days={days} name={site.name} now={now} />
          </div>
        </div>
      </Section>

      <Section title="Load time">
        <LoadChart history={history} name={site.name} now={now} />
      </Section>

      <div className="grid items-start gap-x-6 gap-y-12 lg:grid-cols-2">
        <Section title="Incidents">
          <IncidentList
            incidents={history.incidents.map((incident) => ({ site, ...incident }))}
            live={live}
            since={monitoredSince(history, startedAt)}
          />
        </Section>
        <Section title="Deployments">
          <DeploymentList deployments={history.deployments.map((item) => ({ site, ...item }))} now={now} />
        </Section>
        {days.length > 0 && (
          <Section title="Daily figures">
            <div
              tabIndex={0}
              role="region"
              aria-label="Daily figures"
              className="max-h-96 [scrollbar-width:thin] overflow-auto rounded-2xl bg-card"
            >
              <table className="w-full text-left tabular-nums">
                <thead className="sticky top-0 bg-card text-sm text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Day (UTC)</th>
                    <th className="px-2 py-3 font-medium">Uptime</th>
                    <th className="px-5 py-3 text-right font-medium">Load time</th>
                  </tr>
                </thead>
                <tbody>
                  {days.toReversed().map((day) => (
                    <tr key={day.date} className="border-t border-border">
                      <td className="px-5 py-2.5">{formatDate(day.date)}</td>
                      <td className="px-2 py-2.5">{formatUptime((day.up / day.checks) * 100)}</td>
                      <td className="px-5 py-2.5 text-right">{day.ms === null ? 'No data' : formatMs(day.ms)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}
        <Section title="About this site">
          <dl className="group-list">
            <Row label="What it is">{site.about}</Row>
            <Row label="Address">
              <a href={site.url} className="underline underline-offset-4">
                {new URL(site.url).hostname}
              </a>
            </Row>
            <Row label="Source code">
              <a href={`https://github.com/${site.repo}`} className="underline underline-offset-4">
                {site.repo}
              </a>
            </Row>
            {typeof certificateDays === 'number' && (
              <Row label="Security certificate">
                {certificateDays < 0
                  ? `Expired on ${formatDate(certificateExpires!)}`
                  : `Valid until ${formatDate(certificateExpires!)}, ${certificateDays} ${certificateDays === 1 ? 'day' : 'days'} left`}
              </Row>
            )}
            <Row label="Badge for a README">
              <Badge site={site} />
            </Row>
          </dl>
        </Section>
      </div>
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  )
}

function Badge({ site }: { site: Site }) {
  const [label, setLabel] = useState('Copy Markdown')
  const copy = async () => {
    const link = `${STATUS_URL}/${site.id}`
    try {
      await navigator.clipboard.writeText(`[![${site.name} status](${STATUS_URL}/badge/${site.id})](${link})`)
      setLabel('Copied')
    } catch {
      setLabel('Could not copy')
    }
    setTimeout(() => setLabel('Copy Markdown'), 2000)
  }
  return (
    <span className="mt-2 flex flex-wrap items-center justify-between gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- an SVG that changes with the status */}
      <img src={`/badge/${site.id}`} alt={`${site.name} status badge`} className="h-6" />
      <button type="button" onClick={copy} className="button button-tonal">
        {label === 'Copied' ? <Check aria-hidden /> : <Copy aria-hidden />}
        {label}
      </button>
    </span>
  )
}
