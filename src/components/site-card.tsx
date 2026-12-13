'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { CheckResult } from '@/lib/check'
import { formatMs } from '@/lib/format'
import { formatUptime, lastDays, uptime, type SiteHistory } from '@/lib/history'
import type { Site } from '@/lib/sites'
import { Sparkline } from './load-chart'
import { StateChip } from './parts'
import { UptimeBars } from './uptime-strip'

const SHOWN_DAYS = 30

/** The whole card opens the site's own page. */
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
  const percent = uptime(lastDays(history.days, SHOWN_DAYS, now))

  return (
    <li className="relative flex flex-col rounded-2xl bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold sm:text-2xl">
            <Link
              href={`/${site.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl after:transition-colors hover:after:bg-foreground/6 focus-visible:after:outline-2 focus-visible:after:outline-signal active:after:bg-foreground/10"
            >
              {site.name}
            </Link>
          </h3>
          <a
            href={site.url}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-10 inline-flex min-h-8 max-w-full items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            <span className="truncate">{new URL(site.url).hostname}</span>
            <ArrowUpRight aria-hidden className="size-4 shrink-0" />
          </a>
        </div>
        <StateChip result={current} />
      </div>

      {current && !current.ok && (
        <p className="mt-3 rounded-xl bg-error-container px-4 py-3 text-error-container-foreground">
          {current.reason}.
        </p>
      )}

      <div className="mt-4 flex items-end gap-x-8">
        <Figure label="Uptime" value={percent === undefined ? 'No data' : formatUptime(percent)} />
        <Figure label="Load time" value={typeof current?.ms === 'number' ? formatMs(current.ms) : 'No data'} />
        <Sparkline checks={history.checks} now={now} />
      </div>

      <div className="mt-5">
        <UptimeBars days={history.days} now={now} length={SHOWN_DAYS} className="h-8" />
        <p className="mt-1.5 flex justify-between text-sm text-muted-foreground">
          <span>{SHOWN_DAYS} days ago</span>
          <span>Today</span>
        </p>
      </div>
    </li>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <p className="shrink-0">
      <span className="block text-sm text-muted-foreground">{label}</span>
      <span className="text-xl font-medium">{value}</span>
    </p>
  )
}
