'use client'

import type { ReactNode } from 'react'
import { Check, CircleCheck, CircleX, Gauge, LoaderCircle, RotateCw, TriangleAlert, X } from 'lucide-react'
import type { LiveStatus } from '@/app/api/live/route'
import type { CheckResult } from '@/lib/check'
import { formatAgo, formatDate, formatOutage } from '@/lib/format'
import type { Deployment, Incident } from '@/lib/history'
import type { Site } from '@/lib/sites'
import { cn } from '@/lib/utils'
import { Time } from './time'

/** A visitor notices a page that takes longer than this. */
const SLOW_MS = 3000

export function StateChip({ result }: { result?: CheckResult }) {
  const [Icon, label, className] = !result
    ? ([LoaderCircle, 'Checking', 'bg-muted text-muted-foreground'] as const)
    : !result.ok
      ? ([CircleX, 'Down', 'bg-error-container text-error-container-foreground'] as const)
      : result.ms !== null && result.ms > SLOW_MS
        ? ([Gauge, 'Slow', 'bg-warning-container text-warning-container-foreground'] as const)
        : ([CircleCheck, 'Up', 'bg-tonal text-tonal-foreground'] as const)
  return (
    <span
      className={cn('inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-medium', className)}
    >
      <Icon aria-hidden className={cn('size-5', !result && 'motion-safe:animate-spin')} />
      {label}
    </span>
  )
}

/** The tinted panel at the top of a page, with the state as a large shape. */
export function Hero({
  state,
  title,
  children,
  actions
}: {
  state: 'up' | 'down' | 'unknown' | 'checking'
  title: string
  children: ReactNode
  actions: ReactNode
}) {
  const Icon = { up: Check, down: X, unknown: X, checking: LoaderCircle }[state]
  return (
    <section className="panel rounded-3xl p-6 sm:p-10">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-6">
        <span
          className={cn(
            'flex size-20 shrink-0 items-center justify-center shape-cookie sm:size-28',
            state === 'down' ? 'bg-down text-white' : 'bg-primary text-primary-foreground'
          )}
        >
          <Icon aria-hidden className={cn('size-9 sm:size-12', state === 'checking' && 'motion-safe:animate-spin')} />
        </span>
        <div className="min-w-0 flex-1 basis-72">
          <h1 aria-live="polite" className="text-4xl leading-[1.05] font-semibold sm:text-6xl">
            {title}
          </h1>
          <div className="mt-3 text-lg text-muted-foreground">{children}</div>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:[&>*]:flex-auto">{actions}</div>
      </div>
    </section>
  )
}

export function CheckButton({ checking, onClick }: { checking: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={checking} className="button">
      <RotateCw aria-hidden className={cn(checking && 'motion-safe:animate-spin')} />
      {checking ? 'Checking…' : 'Check again'}
    </button>
  )
}

/** Large figures in the palette's container colours. */
export function Figures({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 tone-cycle lg:grid-cols-4">
      {items.map(({ label, value, note }) => (
        <div key={label} className="flex min-w-0 flex-col p-4 sm:p-6">
          <dt className="text-sm">{label}</dt>
          <dd className="mt-1 text-xl font-semibold tracking-tight sm:text-3xl">{value}</dd>
          {note && <dd className="mt-1 text-sm">{note}</dd>}
        </div>
      ))}
    </dl>
  )
}

/** A row of choices where exactly one is on. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange
}: {
  label: string
  options: { id: T; label: string; icon?: typeof Check }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex w-fit gap-0.5 rounded-full bg-muted p-1">
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          aria-label={Icon && label}
          title={Icon && label}
          onClick={() => onChange(id)}
          className={cn(
            'min-h-10 rounded-full px-4 text-sm font-medium transition-colors',
            value === id ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {Icon ? <Icon aria-hidden className="size-5" /> : label}
        </button>
      ))}
    </div>
  )
}

/** Material filter chip, for links and buttons. */
export const chip = (active: boolean) =>
  cn(
    'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 font-medium whitespace-nowrap transition-colors',
    active ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground hover:bg-tonal hover:text-tonal-foreground'
  )

export function Notice({ children }: { children: ReactNode }) {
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

const GOOD = 'bg-tonal text-tonal-foreground'
const BAD = 'bg-error-container text-error-container-foreground'

export function IncidentList({
  incidents,
  live,
  since,
  empty = 'Nothing to show yet.'
}: {
  incidents: (Incident & { site: Site })[]
  /** Knows that a site is back before the monitor has recorded it. */
  live?: LiveStatus
  since?: string
  empty?: string
}) {
  if (!incidents.length) {
    return (
      <p className="flex items-center gap-4 rounded-2xl bg-card p-5">
        <RowIcon icon={Check} className={GOOD} />
        {since ? `None since monitoring began on ${formatDate(since)}.` : empty}
      </p>
    )
  }
  return (
    <ul className="group-list">
      {incidents.map(({ site, start, end, endUnsure, reason }) => {
        const back = end || live?.sites[site.id]?.ok
        return (
          <li key={`${site.id}${start}`} className="flex items-start gap-4 p-5">
            <RowIcon icon={back ? Check : CircleX} className={back ? GOOD : BAD} />
            <div className="min-w-0">
              <p className="font-medium">
                {site.name}{' '}
                {end
                  ? `was down for ${endUnsure ? 'up to ' : ''}${formatOutage(Date.parse(end) - Date.parse(start))}`
                  : back
                    ? 'was down, and is up again'
                    : 'is down'}
              </p>
              <p>
                {reason}.{endUnsure && ' It came back while the monitor was not running.'}
              </p>
              <p className="text-sm text-muted-foreground">
                {!back && 'Since '}
                <Time value={start} />
              </p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function DeploymentList({ deployments, now }: { deployments: (Deployment & { site: Site })[]; now: number }) {
  if (!deployments.length) return <p className="rounded-2xl bg-card p-5">Nothing to show yet.</p>
  return (
    <ul className="group-list">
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
              className={state === 'failure' ? BAD : GOOD}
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
  )
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  const id = title.toLowerCase().replaceAll(' ', '-')
  return (
    <section aria-labelledby={id} className="min-w-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <h2 id={id} className="text-2xl font-semibold sm:text-3xl">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
