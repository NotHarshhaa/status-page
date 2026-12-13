'use client'

import { useSyncExternalStore } from 'react'
import { formatDate, formatMs } from '@/lib/format'
import { formatUptime, KEEP_DAYS, uptime, type Day } from '@/lib/history'
import { cn } from '@/lib/utils'
import { useScrub } from './use-scrub'

const DAY_MS = 86_400_000
const PHONE_DAYS = 30

/** Height repeats what colour says, so the strip reads without telling the colours apart. */
const STATES = {
  up: { label: 'Up all day', className: 'h-full bg-up' },
  partial: { label: 'Down for part of the day', className: 'h-2/3 bg-partial' },
  down: { label: 'Down all day', className: 'h-1/3 bg-down' },
  none: { label: 'Not monitored yet', className: 'h-full bg-muted' }
}

function stateOf(day?: Day): keyof typeof STATES {
  if (!day) return 'none'
  if (day.up === day.checks) return 'up'
  return day.up ? 'partial' : 'down'
}

const PHONE = '(max-width: 39.99rem)'
const usePhone = () =>
  useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(PHONE)
      query.addEventListener('change', notify)
      return () => query.removeEventListener('change', notify)
    },
    () => window.matchMedia(PHONE).matches,
    () => false
  )

function cellsOf(days: Day[], now: number, length: number) {
  const byDate = new Map(days.map((day) => [day.date, day]))
  return Array.from({ length }, (_, index) => {
    const date = new Date(now - (length - 1 - index) * DAY_MS).toISOString().slice(0, 10)
    return { date, day: byDate.get(date) }
  })
}

/** One bar for each day. Only a picture: the text around it carries the figures. */
export function UptimeBars({
  days,
  now,
  length,
  active,
  className
}: {
  days: Day[]
  now: number
  length: number
  active?: number
  className?: string
}) {
  return (
    <div aria-hidden className={cn('flex items-end gap-0.5', className)}>
      {cellsOf(days, now, length).map(({ date, day }, position) => (
        <span
          key={date}
          className={cn(
            'min-w-0 flex-1 rounded-[3px] transition-opacity',
            STATES[stateOf(day)].className,
            active !== undefined && active !== position && 'opacity-45'
          )}
        />
      ))}
    </div>
  )
}

export function UptimeStrip({ days, name, now }: { days: Day[]; name: string; now: number }) {
  const length = usePhone() ? PHONE_DAYS : KEEP_DAYS
  const cells = cellsOf(days, now, length)
  const { index, handlers } = useScrub(length, (share) => Math.floor(share * length))
  const active = index === undefined ? undefined : cells[index]
  const percent = uptime(days)

  return (
    <div>
      <div
        {...handlers}
        role="group"
        aria-label={`${name} uptime by day. ${percent === undefined ? 'No data yet' : `${formatUptime(percent)} overall`}. Use the arrow keys to read each day.`}
        className="touch-pan-y rounded-sm"
      >
        <UptimeBars days={days} now={now} length={length} active={index} className="h-12" />
      </div>
      <p aria-live="polite" className="mt-1.5 flex min-h-6 justify-between gap-4 text-sm text-muted-foreground">
        {active ? (
          <span className="text-foreground">
            <strong className="font-semibold">{STATES[stateOf(active.day)].label}</strong>, {formatDate(active.date)}
            {active.day && (
              <>
                {active.day.up < active.day.checks && `, ${active.day.up} of ${active.day.checks} checks passed`}
                {active.day.ms !== null && `, ${formatMs(active.day.ms)} average`}
              </>
            )}
          </span>
        ) : (
          <>
            <span>{length} days ago</span>
            <span>Today</span>
          </>
        )}
      </p>
    </div>
  )
}

export function UptimeLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
      {Object.values(STATES).map(({ label, className }) => (
        <li key={label} className="flex items-center gap-2">
          <span aria-hidden className="flex h-4 items-end">
            <span className={cn('w-1.5 rounded-[3px]', className)} />
          </span>
          {label}
        </li>
      ))}
    </ul>
  )
}
