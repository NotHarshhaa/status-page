'use client'

import { formatMs, formatTime } from '@/lib/format'
import type { SiteHistory } from '@/lib/history'
import { useScrub } from './use-scrub'

const DAY_MS = 86_400_000

/** Rounds up to 1, 2 or 5 times a power of ten, for a clean top of the scale. */
function niceMax(value: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(value, 1)))
  return [1, 2, 5, 10].map((step) => step * power).find((step) => step >= value)!
}

/** Load time over the last 24 hours. The line breaks where a check failed. */
export function ResponseChart({ checks, name, now }: { checks: SiteHistory['checks']; name: string; now: number }) {
  const start = now - DAY_MS
  const points = checks
    .map(([at, ms]) => ({ at, ms, x: ((Date.parse(at) - start) / DAY_MS) * 100 }))
    .filter(({ x }) => x >= 0 && x <= 100)
  const times = points.flatMap(({ ms }) => ms ?? [])
  const max = niceMax(Math.max(...times, 1))
  const y = (ms: number) => 100 - (ms / max) * 100

  const { index, handlers } = useScrub(points.length, (share) => {
    const distance = points.map(({ x }) => Math.abs(x - share * 100))
    return distance.indexOf(Math.min(...distance))
  })

  if (times.length < 2) {
    return (
      <p className="flex h-full min-h-28 items-center rounded-2xl bg-muted p-5 text-muted-foreground">
        {points.length > 1
          ? 'No successful checks in the last 24 hours.'
          : 'The load time chart appears after a few checks.'}
      </p>
    )
  }

  const segments: { x: number; ms: number }[][] = [[]]
  for (const { x, ms } of points) {
    if (ms === null) segments.push([])
    else segments.at(-1)!.push({ x, ms })
  }
  const lines = segments
    .filter((segment) => segment.length > 1)
    .map((segment) => ({
      path: segment.map(({ x, ms }, position) => `${position ? 'L' : 'M'}${x.toFixed(2)} ${y(ms).toFixed(2)}`).join(''),
      from: segment[0]!.x,
      to: segment.at(-1)!.x
    }))
  const average = Math.round(times.reduce((total, ms) => total + ms, 0) / times.length)
  const active = index === undefined ? undefined : points[index]
  const marker = active ?? points.findLast(({ ms }) => ms !== null)!

  return (
    <div>
      <p aria-live="polite" className="mb-2 min-h-6 text-sm text-muted-foreground">
        {active ? (
          <>
            <strong className="font-semibold text-foreground">
              {active.ms === null ? 'Check failed' : formatMs(active.ms)}
            </strong>
            , {formatTime(active.at)}
          </>
        ) : (
          <>
            <strong className="font-semibold text-foreground">{formatMs(average)}</strong> average load time
          </>
        )}
      </p>
      <div
        {...handlers}
        role="group"
        aria-label={`${name} load time over the last 24 hours, ${formatMs(average)} on average. Use the arrow keys to read each check.`}
        className="relative h-20 touch-pan-y border-y border-border"
      >
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible">
          {lines.map(({ path, from, to }) => (
            <g key={from}>
              <path d={`${path}L${to} 100L${from} 100Z`} className="fill-up opacity-10" />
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
          ))}
        </svg>
        {active && (
          <span aria-hidden className="absolute inset-y-0 w-px bg-muted-foreground" style={{ left: `${active.x}%` }} />
        )}
        {marker.ms !== null && (
          <span
            aria-hidden
            className="absolute size-2.5 -translate-1/2 rounded-full bg-up ring-2 ring-card"
            style={{ left: `${marker.x}%`, top: `${y(marker.ms)}%` }}
          />
        )}
        <span aria-hidden className="absolute top-0.5 left-0 text-xs text-muted-foreground">
          {formatMs(max)}
        </span>
      </div>
      <p aria-hidden className="mt-1.5 flex justify-between text-sm text-muted-foreground">
        <span>24 hours ago</span>
        <span>Now</span>
      </p>
    </div>
  )
}
