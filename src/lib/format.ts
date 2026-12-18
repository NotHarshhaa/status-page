const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const dateTime = (timeZone?: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone })

const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Takes a month such as 2026-12. */
export const formatMonth = (value: string) => month.format(new Date(`${value}-01T00:00:00Z`))
export const formatDate = (value: string) => date.format(new Date(value))
/** In the visitor's own time zone. The server does not know it, see the Time component. */
export const formatTime = (value: string) => dateTime().format(new Date(value))
export const formatTimeUtc = (value: string) => `${dateTime('UTC').format(new Date(value))} UTC`
export const formatMs = (ms: number) => (ms < 1000 ? `${ms} ms` : `${Number((ms / 1000).toFixed(1))} s`)

export function formatDuration(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} hour${hours === 1 ? '' : 's'}`
  return `${Math.round(hours / 24)} days`
}

export function formatAgo(value: string, now: number): string {
  const ms = now - Date.parse(value)
  return ms < 45_000 ? 'just now' : `${formatDuration(ms)} ago`
}

/** An exact length for outages, where "2 hours" would hide 25 minutes either way. */
export function formatOutage(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000))
  if (minutes < 60 || minutes >= 48 * 60) return formatDuration(ms)
  return `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`
}
