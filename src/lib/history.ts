import type { CheckResult } from './check.ts'

export const KEEP_DAYS = 90
const KEEP_CHECKS_MS = 24 * 60 * 60 * 1000
const KEEP_INCIDENTS = 20
/** The monitor runs every 10 minutes, but GitHub can start it late. */
export const STALE_MS = 2 * 60 * 60 * 1000

export interface Day {
  /** UTC date, such as 2026-12-13. */
  date: string
  checks: number
  up: number
  /** Average load time of the successful checks. */
  ms: number | null
}

export interface Incident {
  start: string
  /** Missing while the site is still down. */
  end?: string
  /** The monitor was not running when the site came back, so the outage may have been shorter. */
  endUnsure?: true
  reason: string
}

export interface Deployment {
  id: number
  sha: string
  message: string
  at: string
  state: 'success' | 'failure' | 'pending'
}

export interface SiteHistory {
  /** The last 24 hours: time of the check and load time, or null when it failed. */
  checks: [at: string, ms: number | null][]
  days: Day[]
  incidents: Incident[]
  certificateExpires?: string
  deployments: Deployment[]
}

export interface History {
  startedAt: string
  updatedAt: string
  sites: Record<string, SiteHistory>
}

export const emptySite = (): SiteHistory => ({ checks: [], days: [], incidents: [], deployments: [] })

/** Adds one check to a site's history. Returns a new object. */
export function recordCheck(site: SiteHistory, result: CheckResult, now: Date): SiteHistory {
  const at = now.toISOString()
  const date = at.slice(0, 10)

  const today = site.days.at(-1)?.date === date ? site.days.at(-1)! : { date, checks: 0, up: 0, ms: null }
  const up = today.up + (result.ok ? 1 : 0)
  const day: Day = {
    date,
    checks: today.checks + 1,
    up,
    ms: result.ms === null ? today.ms : Math.round(((today.ms ?? 0) * today.up + result.ms) / up)
  }

  const incidents = [...site.incidents]
  const open = incidents[0] && !incidents[0].end ? incidents[0] : undefined
  const last = site.checks.at(-1)
  const missed = last && now.getTime() - Date.parse(last[0]) > STALE_MS
  if (result.ok && open) incidents[0] = { ...open, end: at, ...(missed && { endUnsure: true }) }
  if (!result.ok) {
    const reason = result.reason ?? 'The site did not answer'
    if (open) incidents[0] = { ...open, reason }
    else incidents.unshift({ start: at, reason })
  }

  return {
    ...site,
    checks: [...site.checks.filter(([time]) => now.getTime() - Date.parse(time) < KEEP_CHECKS_MS), [at, result.ms]],
    days: [...site.days.filter((other) => other.date !== date), day].slice(-KEEP_DAYS),
    incidents: incidents.slice(0, KEEP_INCIDENTS)
  }
}

/** Share of checks that succeeded, from 0 to 100. Undefined before the first check. */
export function uptime(days: Day[]): number | undefined {
  const checks = days.reduce((total, day) => total + day.checks, 0)
  return checks ? (days.reduce((total, day) => total + day.up, 0) / checks) * 100 : undefined
}

/** Uptime over the last 24 hours. Undefined before the first check. */
export function uptimeToday(checks: SiteHistory['checks'], now: number): number | undefined {
  const recent = checks.filter(([at]) => now - Date.parse(at) < KEEP_CHECKS_MS)
  return recent.length ? (recent.filter(([, ms]) => ms !== null).length / recent.length) * 100 : undefined
}

/** The days that are at most this many days old, today included. */
export function lastDays(days: Day[], count: number, now: number): Day[] {
  const first = new Date(now - (count - 1) * KEEP_CHECKS_MS).toISOString().slice(0, 10)
  return days.filter(({ date }) => date >= first)
}

/** Average load time over these days, where a day counts for as many checks as it had. */
export function averageLoad(days: Day[]): number | undefined {
  const timed = days.filter(({ ms }) => ms !== null)
  const checks = timed.reduce((total, { up }) => total + up, 0)
  return checks ? Math.round(timed.reduce((total, { ms, up }) => total + ms! * up, 0) / checks) : undefined
}

/** How long an outage lasted, or has lasted so far. */
export const outageLength = ({ start, end }: Incident, now: number) => (end ? Date.parse(end) : now) - Date.parse(start)

/** Days and incidents by UTC month, newest first. An incident belongs to the month it began in. */
export function byMonth<T extends Incident>(days: Day[], incidents: T[]) {
  const dates = [...days.map(({ date }) => date), ...incidents.map(({ start }) => start)]
  return [...new Set(dates.map((at) => at.slice(0, 7)))]
    .sort()
    .reverse()
    .map((month) => ({
      month,
      uptime: uptime(days.filter(({ date }) => date.startsWith(month))),
      incidents: incidents.filter(({ start }) => start.startsWith(month))
    }))
}

/** When monitoring of this site began. Sites can join later than the monitor itself. */
export function monitoredSince({ days }: SiteHistory, startedAt?: string): string | undefined {
  return days.length < KEEP_DAYS ? days[0]?.date : startedAt
}

export type State = 'up' | 'down' | 'unknown'

/** What the monitor saw last. Unknown when it has not run for a while. */
export function recordedState({ checks }: SiteHistory, now: number): State {
  const last = checks.at(-1)
  if (!last || now - Date.parse(last[0]) > STALE_MS) return 'unknown'
  return last[1] === null ? 'down' : 'up'
}

/** Never rounds up to 100, so a short outage stays visible. */
export function formatUptime(percent: number): string {
  return percent === 100 || percent === 0 ? `${percent}%` : `${(Math.floor(percent * 100) / 100).toFixed(2)}%`
}
