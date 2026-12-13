'use client'

import { useState } from 'react'
import { formatDate, formatMs, formatTime } from '@/lib/format'
import { KEEP_DAYS, type Deployment, type SiteHistory } from '@/lib/history'
import { cn } from '@/lib/utils'
import { useScrub } from './use-scrub'

const DAY_MS = 86_400_000

interface Point {
  at: string
  /** Null when the check failed. */
  ms: number | null
  /** Place in the chart, from 0 to 100. */
  x: number
}

/** Rounds up to 1, 2 or 5 times a power of ten, for a clean top of the scale. */
function niceMax(value: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(value, 1)))
  return [1, 2, 5, 10].map((step) => step * power).find((step) => step >= value)!
}

const place = (at: string, now: number, span: number) => ((Date.parse(at) - (now - span)) / span) * 100
const inView = ({ x }: { x: number }) => x >= 0 && x <= 100
const scaleOf = (points: Point[]) => niceMax(Math.max(...points.map(({ ms }) => ms ?? 0), 1))

/** The line breaks where a check failed. */
function Line({ points, max }: { points: Point[]; max: number }) {
  const segments: Point[][] = [[]]
  for (const point of points) {
    if (point.ms === null) segments.push([])
    else segments.at(-1)!.push(point)
  }
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible">
      {segments
        .filter((segment) => segment.length > 1)
        .map((segment) => {
          const path = segment
            .map(({ x, ms }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${(100 - (ms! / max) * 100).toFixed(2)}`)
            .join('')
          return (
            <g key={segment[0]!.at}>
              <path d={`${path}L${segment.at(-1)!.x} 100L${segment[0]!.x} 100Z`} className="fill-up opacity-10" />
              <path
                d={path}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-up"
              />
            </g>
          )
        })}
    </svg>
  )
}

/** Load time over the last 24 hours, without a scale. */
export function Sparkline({ checks, now }: { checks: SiteHistory['checks']; now: number }) {
  const points = checks.map(([at, ms]) => ({ at, ms, x: place(at, now, DAY_MS) })).filter(inView)
  return (
    <div aria-hidden className="ml-auto h-10 w-full max-w-40 min-w-0">
      {points.length > 1 && <Line points={points} max={Math.max(...points.map(({ ms }) => ms ?? 0), 1)} />}
    </div>
  )
}

const RANGES = { day: '24 hours', all: `${KEEP_DAYS} days` }

export function LoadChart({ history, name, now }: { history: SiteHistory; name: string; now: number }) {
  const [range, setRange] = useState<keyof typeof RANGES>('day')
  const shared = { deployments: history.deployments, name, now }
  return (
    <div className="rounded-2xl bg-card p-5 sm:p-6">
      <div role="group" aria-label="Time shown" className="mb-4 flex w-fit gap-0.5 rounded-full bg-muted p-1">
        {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={range === id}
            onClick={() => setRange(id)}
            className={cn(
              'min-h-10 rounded-full px-4 text-sm font-medium transition-colors',
              range === id ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {RANGES[id]}
          </button>
        ))}
      </div>
      {range === 'day' ? (
        <Plot key="day" readings={history.checks} span={DAY_MS} describe={formatTime} {...shared} />
      ) : (
        <Plot
          key="all"
          // Noon, the middle of the day the average stands for
          readings={history.days.map(({ date, ms }) => [`${date}T12:00:00Z`, ms])}
          span={KEEP_DAYS * DAY_MS}
          describe={formatDate}
          {...shared}
        />
      )}
    </div>
  )
}

function Plot({
  readings,
  span,
  describe,
  deployments,
  name,
  now
}: {
  readings: SiteHistory['checks']
  span: number
  describe: (at: string) => string
  deployments: Deployment[]
  name: string
  now: number
}) {
  const daily = span > DAY_MS
  const points = readings.map(([at, ms]) => ({ at, ms, x: Math.min(100, place(at, now, span)) })).filter(inView)
  const times = points.flatMap(({ ms }) => ms ?? [])
  const { index, handlers } = useScrub(points.length, (share) => {
    const distance = points.map(({ x }) => Math.abs(x - share * 100))
    return distance.indexOf(Math.min(...distance))
  })

  if (times.length < 2) {
    return (
      <p className="flex min-h-40 items-center justify-center rounded-xl bg-muted p-5 text-center text-muted-foreground">
        {points.length > 1
          ? 'No successful checks in this time.'
          : `The chart appears after a few ${daily ? 'days' : 'checks'}.`}
      </p>
    )
  }

  const max = scaleOf(points)
  const average = Math.round(times.reduce((total, ms) => total + ms, 0) / times.length)
  const active = index === undefined ? undefined : points[index]
  const marker = active ?? points.findLast(({ ms }) => ms !== null)!
  const releases = deployments
    .filter(({ state }) => state === 'success')
    .map(({ id, at }) => ({ id, x: place(at, now, span) }))
    .filter(inView)

  return (
    <div>
      <p aria-live="polite" className="mb-3 min-h-6 text-muted-foreground">
        {active ? (
          <>
            <strong className="font-semibold text-foreground">
              {active.ms === null ? (daily ? 'Down all day' : 'Check failed') : formatMs(active.ms)}
            </strong>
            , {describe(active.at)}
          </>
        ) : (
          <>
            <strong className="font-semibold text-foreground">{formatMs(average)}</strong> on average,{' '}
            {formatMs(Math.min(...times))} to {formatMs(Math.max(...times))}
          </>
        )}
      </p>
      <div className="flex gap-3">
        <div
          {...handlers}
          role="group"
          aria-label={`${name} load time over the last ${daily ? `${KEEP_DAYS} days` : '24 hours'}, ${formatMs(average)} on average. Use the arrow keys to read each ${daily ? 'day' : 'check'}.`}
          className="relative h-40 min-w-0 flex-1 touch-pan-y border-y border-border sm:h-52"
        >
          <span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-border" />
          <Line points={points} max={max} />
          {releases.map(({ id, x }) => (
            <span
              key={id}
              aria-hidden
              className="absolute bottom-0 h-3 w-1 -translate-x-1/2 rounded-t-full bg-foreground"
              style={{ left: `${x}%` }}
            />
          ))}
          {active && (
            <span
              aria-hidden
              className="absolute inset-y-0 w-px bg-muted-foreground"
              style={{ left: `${active.x}%` }}
            />
          )}
          {marker.ms !== null && (
            <span
              aria-hidden
              className="absolute size-2.5 -translate-1/2 rounded-full bg-up ring-2 ring-card"
              style={{ left: `${marker.x}%`, top: `${100 - (marker.ms / max) * 100}%` }}
            />
          )}
        </div>
        <p
          aria-hidden
          className="-my-2.5 flex shrink-0 flex-col justify-between text-right text-sm text-muted-foreground tabular-nums"
        >
          <span>{formatMs(max)}</span>
          <span>{formatMs(max / 2)}</span>
          <span>0</span>
        </p>
      </div>
      <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <span>{daily ? `${KEEP_DAYS} days ago` : '24 hours ago'}</span>
        {releases.length > 0 && (
          <span className="flex items-center gap-2 max-sm:order-last max-sm:basis-full">
            <span aria-hidden className="h-3 w-1 rounded-t-full bg-foreground" />
            New version deployed
          </span>
        )}
        <span>Now</span>
      </div>
    </div>
  )
}
