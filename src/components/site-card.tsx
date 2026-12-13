'use client'

import { ArrowUpRight, ChevronDown, CircleCheck, CircleX, LoaderCircle } from 'lucide-react'
import type { CheckResult } from '@/lib/check'
import { formatAgo, formatDate, formatMs } from '@/lib/format'
import { formatUptime, KEEP_DAYS, uptime, type SiteHistory } from '@/lib/history'
import type { Site } from '@/lib/sites'
import { cn } from '@/lib/utils'
import { ResponseChart } from './response-chart'
import { UptimeStrip } from './uptime-strip'

const DAY_MS = 86_400_000
const CERTIFICATE_WARNING_DAYS = 14

export function SiteCard({
  site,
  history,
  current,
  now
}: {
  site: Site
  history: SiteHistory
  current?: CheckResult
  now: number
}) {
  const { days, checks, deployments, certificateExpires } = history
  const percent = uptime(days)
  const deployment = deployments[0]
  const certificateDays = certificateExpires && Math.floor((Date.parse(certificateExpires) - now) / DAY_MS)

  const facts = [
    percent !== undefined && {
      label: days.length >= KEEP_DAYS ? `Uptime, ${KEEP_DAYS} days` : `Uptime since ${formatDate(days[0]!.date)}`,
      value: formatUptime(percent)
    },
    typeof current?.ms === 'number' && { label: 'Load time now', value: formatMs(current.ms) },
    deployment && { label: 'Last deployed', value: formatAgo(deployment.at, now) },
    typeof certificateDays === 'number' && {
      label: 'Certificate',
      value: certificateDays < 0 ? 'Expired' : `${certificateDays} days left`,
      warn: certificateDays < CERTIFICATE_WARNING_DAYS
    }
  ].filter((fact) => fact !== false && fact !== undefined)

  return (
    <li className="rounded-2xl bg-card p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-2xl font-semibold">{site.name}</h3>
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {new URL(site.url).hostname}
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </div>
        <StateChip result={current} />
      </div>

      {current && !current.ok && (
        <p className="mt-3 rounded-2xl bg-error-container p-4 text-error-container-foreground">{current.reason}.</p>
      )}

      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:gap-x-10">
            {facts.map(({ label, value, ...fact }) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd
                  className={cn(
                    'text-xl font-medium',
                    'warn' in fact &&
                      fact.warn &&
                      'w-fit rounded-full bg-warning-container px-3 text-warning-container-foreground'
                  )}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <UptimeStrip days={days} name={site.name} now={now} />
        </div>
        <ResponseChart checks={checks} name={site.name} now={now} />
      </div>

      {days.length > 0 && (
        <details className="group mt-3">
          <summary className="-mx-3 flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full px-3 text-sm font-medium text-primary state-layer [&::-webkit-details-marker]:hidden">
            Daily figures
            <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 max-h-72 overflow-auto rounded-2xl bg-muted px-5 py-3">
            <table className="w-full text-left tabular-nums">
              <thead className="text-sm text-muted-foreground">
                <tr>
                  <th className="py-1.5 font-medium">Day (UTC)</th>
                  <th className="py-1.5 font-medium">Uptime</th>
                  <th className="py-1.5 font-medium">Load time</th>
                </tr>
              </thead>
              <tbody>
                {days.toReversed().map((day) => (
                  <tr key={day.date}>
                    <td className="py-1.5">{formatDate(day.date)}</td>
                    <td className="py-1.5">{formatUptime((day.up / day.checks) * 100)}</td>
                    <td className="py-1.5">{day.ms === null ? 'No data' : formatMs(day.ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </li>
  )
}

function StateChip({ result }: { result?: CheckResult }) {
  const [Icon, label, className] = !result
    ? ([LoaderCircle, 'Checking', 'bg-muted text-muted-foreground'] as const)
    : result.ok
      ? ([CircleCheck, 'Up', 'bg-tonal text-tonal-foreground'] as const)
      : ([CircleX, 'Down', 'bg-error-container text-error-container-foreground'] as const)
  return (
    <span className={cn('inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 font-medium', className)}>
      <Icon aria-hidden className={cn('size-5', !result && 'motion-safe:animate-spin')} />
      {label}
    </span>
  )
}
