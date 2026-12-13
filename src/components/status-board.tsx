'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Check, CircleX, LoaderCircle, RotateCw, TriangleAlert, X } from 'lucide-react'
import type { LiveStatus } from '@/app/api/live/route'
import type { CheckResult } from '@/lib/check'
import { formatAgo, formatDate, formatMs, formatOutage, formatTime } from '@/lib/format'
import { emptySite, type History } from '@/lib/history'
import { SITES } from '@/lib/sites'
import { cn } from '@/lib/utils'
import { SiteCard } from './site-card'
import { UptimeLegend } from './uptime-strip'

const REFRESH_MS = 60_000
/** The monitor runs every 10 minutes, but GitHub can start it late. */
const STALE_MS = 2 * 60 * 60 * 1000
const SHOWN = 8

export function StatusBoard({ history, serverTime }: { history?: History; serverTime: number }) {
  const [live, setLive] = useState<LiveStatus>()
  const [checking, setChecking] = useState(true)
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(serverTime)

  const refresh = useCallback(async () => {
    setChecking(true)
    try {
      const response = await fetch('/api/live')
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      setLive((await response.json()) as LiveStatus)
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setChecking(false)
      setNow(Date.now())
    }
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [refresh])

  const sites = SITES.map((site) => {
    const past = history?.sites[site.id] ?? emptySite()
    const last = past.checks.at(-1)
    const recorded: CheckResult | undefined = last && {
      ok: last[1] !== null,
      ms: last[1],
      reason: past.incidents[0]?.reason
    }
    return { site, past, current: live?.sites[site.id] ?? recorded }
  })

  const known = sites.filter(({ current }) => current)
  const down = known.filter(({ current }) => !current!.ok)
  const times = known.flatMap(({ current }) => current!.ms ?? [])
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

  const incidents = sites
    .flatMap(({ site, past }) => past.incidents.map((incident) => ({ site, ...incident })))
    .sort((a, b) => b.start.localeCompare(a.start))
    .slice(0, SHOWN)
  const deployments = sites
    .flatMap(({ site, past }) => past.deployments.map((deployment) => ({ site, ...deployment })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, SHOWN)

  return (
    <>
      <section className="panel rounded-3xl p-6 sm:p-10 lg:p-12">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
          <span
            className={cn(
              'flex size-20 shrink-0 items-center justify-center shape-cookie sm:size-28',
              down.length ? 'bg-down text-white' : 'bg-primary text-primary-foreground'
            )}
          >
            {!known.length && !failed ? (
              <LoaderCircle aria-hidden className="size-9 motion-safe:animate-spin sm:size-12" />
            ) : down.length || !known.length ? (
              <X aria-hidden className="size-9 sm:size-12" />
            ) : (
              <Check aria-hidden className="size-9 sm:size-12" />
            )}
          </span>
          <div className="min-w-0 flex-1 basis-72">
            <h1 aria-live="polite" className="text-4xl leading-[1.05] font-semibold sm:text-6xl">
              {headline}
            </h1>
            <p className="mt-3 text-lg text-muted-foreground">
              {known.length > 0 && `${known.length - down.length} of ${SITES.length} up`}
              {times.length > 0 &&
                `, ${formatMs(Math.round(times.reduce((total, ms) => total + ms, 0) / times.length))} average load time`}
              {checkedAt && `. Checked ${formatAgo(checkedAt, now)}.`}
            </p>
          </div>
          <button type="button" onClick={refresh} disabled={checking} className="button max-sm:w-full">
            <RotateCw aria-hidden className={cn(checking && 'motion-safe:animate-spin')} />
            {checking ? 'Checking…' : 'Check again'}
          </button>
        </div>
      </section>

      {(failed || stale || !history) && (
        <div className="space-y-2">
          {failed && <Notice>The live check did not answer. You are seeing the last recorded result.</Notice>}
          {!history && <Notice>Past uptime is not available right now. The live status still works.</Notice>}
          {stale && (
            <Notice>The monitor last ran {formatAgo(history.updatedAt, now)}, so the charts may be out of date.</Notice>
          )}
        </div>
      )}

      <section aria-labelledby="sites-title">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 id="sites-title" className="text-3xl font-semibold sm:text-4xl">
            Sites
          </h2>
          <UptimeLegend />
        </div>
        <ul className="mt-6 grid gap-4">
          {sites.map(({ site, past, current }) => (
            <SiteCard key={site.id} site={site} history={past} current={current} now={now} />
          ))}
        </ul>
      </section>

      <div className="grid items-start gap-x-4 gap-y-14 lg:grid-cols-2">
        <section aria-labelledby="incidents-title">
          <h2 id="incidents-title" className="text-3xl font-semibold">
            Incidents
          </h2>
          {incidents.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-card p-6">
              {history ? `None since monitoring began on ${formatDate(history.startedAt)}.` : 'Nothing to show yet.'}
            </p>
          ) : (
            <ul className="group-list mt-5">
              {incidents.map(({ site, start, end, reason }) => (
                <li key={`${site.id}${start}`} className="flex items-start gap-4 p-5">
                  <RowIcon
                    icon={end ? Check : CircleX}
                    className={
                      end ? 'bg-tonal text-tonal-foreground' : 'bg-error-container text-error-container-foreground'
                    }
                  />
                  <div className="min-w-0">
                    <p className="font-medium">
                      {site.name}{' '}
                      {end ? `was down for ${formatOutage(Date.parse(end) - Date.parse(start))}` : 'is down'}
                    </p>
                    <p>{reason}.</p>
                    <p className="text-sm text-muted-foreground">
                      {end ? formatTime(start) : `Since ${formatTime(start)}`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="deployments-title">
          <h2 id="deployments-title" className="text-3xl font-semibold">
            Deployments
          </h2>
          {deployments.length === 0 ? (
            <p className="mt-5 rounded-2xl bg-card p-6">Nothing to show yet.</p>
          ) : (
            <ul className="group-list mt-5">
              {deployments.map(({ site, id, sha, message, at, state }) => (
                <li key={id}>
                  <a
                    href={`https://github.com/${site.repo}/commit/${sha}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-4 p-5 state-layer"
                  >
                    <RowIcon
                      icon={state === 'success' ? Check : state === 'failure' ? CircleX : LoaderCircle}
                      className={
                        state === 'failure'
                          ? 'bg-error-container text-error-container-foreground'
                          : 'bg-tonal text-tonal-foreground'
                      }
                    />
                    <span className="min-w-0">
                      <span className="block font-medium wrap-anywhere">{message}</span>
                      <span className="text-sm text-muted-foreground">
                        {site.name}, {state === 'failure' ? 'failed ' : state === 'pending' ? 'started ' : 'deployed '}
                        {formatAgo(at, now)}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-start gap-3 rounded-2xl bg-warning-container p-4 text-warning-container-foreground"
    >
      <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function RowIcon({ icon: Icon, className }: { icon: typeof Check; className: string }) {
  return (
    <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', className)}>
      <Icon aria-hidden className="size-5" />
    </span>
  )
}
