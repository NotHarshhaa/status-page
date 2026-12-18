'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatMs } from '@/lib/format'
import type { Site } from '@/lib/sites'
import { cn } from '@/lib/utils'

interface Speed {
  site: Site
  /** Average load time. Undefined before the first successful check. */
  ms?: number
  /** Averages of the fastest and the slowest day. */
  best: number
  worst: number
}

/** Load times of all sites side by side, fastest first. Each row opens the site. */
export function SpeedChart({ speeds, days }: { speeds: Speed[]; days: number }) {
  const [activeId, setActiveId] = useState<string>()
  const rows = speeds
    .flatMap((speed) => (speed.ms === undefined ? [] : { ...speed, ms: speed.ms }))
    .sort((a, b) => a.ms - b.ms)
  const waiting = speeds.filter(({ ms }) => ms === undefined).map(({ site }) => site.name)

  if (!rows.length) return <p className="rounded-2xl bg-card p-5">The chart appears after the first check.</p>

  const max = rows.at(-1)!.ms
  const active = rows.find(({ site }) => site.id === activeId)

  return (
    <div className="rounded-2xl bg-card p-5 sm:p-6">
      <p aria-live="polite" className="mb-3 min-h-12 text-muted-foreground sm:min-h-6">
        {active ? (
          <>
            <strong className="font-semibold text-foreground">{active.site.name}</strong>: {formatMs(active.best)} on its
            fastest day, {formatMs(active.worst)} on its slowest
          </>
        ) : (
          `Average load time over the last ${days} days, as the monitor measured it`
        )}
      </p>
      <ul onPointerLeave={() => setActiveId(undefined)}>
        {rows.map(({ site, ms }) => (
          <li key={site.id}>
            <Link
              href={`/${site.id}`}
              onPointerEnter={() => setActiveId(site.id)}
              onFocus={() => setActiveId(site.id)}
              onBlur={() => setActiveId(undefined)}
              className="-mx-2 grid min-h-11 grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 rounded-lg px-2 sm:grid-cols-[9rem_minmax(0,1fr)]"
            >
              <span className="text-sm leading-tight sm:text-base">{site.name}</span>
              {/* The padding leaves room for the figure after the longest bar */}
              <span className="flex items-center gap-3 border-l border-border pr-18">
                <span
                  aria-hidden
                  className={cn(
                    'h-5 min-w-1 shrink-0 rounded-r-[4px] bg-up transition-opacity',
                    active && active.site.id !== site.id && 'opacity-45'
                  )}
                  style={{ width: `${(ms / max) * 100}%` }}
                />
                <span className="font-medium whitespace-nowrap">{formatMs(ms)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {waiting.length > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">Not measured yet: {waiting.join(', ')}.</p>
      )}
    </div>
  )
}
