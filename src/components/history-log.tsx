'use client'

import { useState } from 'react'
import { formatMonth, formatOutage } from '@/lib/format'
import { byMonth, emptySite, formatUptime, KEEP_DAYS, outageLength, uptime, type History } from '@/lib/history'
import { SITES } from '@/lib/sites'
import { chip, Figures, IncidentList, Notice, Section } from './parts'

const upTo = (unsure?: boolean) => (unsure ? 'Up to ' : '')

/** Every recorded incident by month, for all sites or one of them. */
export function HistoryLog({ history, now }: { history?: History; now: number }) {
  const [only, setOnly] = useState<string>()
  if (!history) return <Notice>Past incidents are not available right now. Try again in a minute.</Notice>

  const sites = SITES.filter(({ id }) => !only || id === only).map((site) => ({
    site,
    past: history.sites[site.id] ?? emptySite()
  }))
  const days = sites.flatMap(({ past }) => past.days)
  const incidents = sites
    .flatMap(({ site, past }) => past.incidents.map((incident) => ({ site, ...incident })))
    .sort((a, b) => b.start.localeCompare(a.start))
  const months = byMonth(days, incidents)

  const percent = uptime(days)
  const total = incidents.reduce((sum, incident) => sum + outageLength(incident, now), 0)
  const longest = incidents.toSorted((a, b) => outageLength(b, now) - outageLength(a, now))[0]

  return (
    <>
      <div className="space-y-5">
        <div role="group" aria-label="Show incidents of" className="flex flex-wrap gap-2">
          {[{ id: undefined, name: 'All sites' }, ...SITES].map(({ id, name }) => (
            <button
              key={name}
              type="button"
              aria-pressed={only === id}
              onClick={() => setOnly(id)}
              className={chip(only === id)}
            >
              {name}
            </button>
          ))}
        </div>
        {days.length > 0 && (
          <Figures
            items={[
              {
                label: `Uptime, last ${KEEP_DAYS} days`,
                value: percent === undefined ? 'No data' : formatUptime(percent)
              },
              { label: 'Incidents', value: String(incidents.length) },
              {
                label: 'Time down',
                value: total ? upTo(incidents.some(({ endUnsure }) => endUnsure)) + formatOutage(total) : 'None'
              },
              {
                label: 'Longest outage',
                value: longest ? upTo(longest.endUnsure) + formatOutage(outageLength(longest, now)) : 'None',
                note: longest?.site.name
              }
            ]}
          />
        )}
      </div>

      {months.length ? (
        months.map(({ month, uptime: share, incidents }) => (
          <Section
            key={month}
            title={formatMonth(month)}
            aside={
              share !== undefined && <p className="text-muted-foreground">{formatUptime(share)} of checks passed</p>
            }
          >
            <IncidentList incidents={incidents} empty="No incidents this month." />
          </Section>
        ))
      ) : (
        <p className="rounded-2xl bg-card p-5">Not monitored yet. The first results arrive with the next check.</p>
      )}
    </>
  )
}
