import { describe, expect, it } from 'vitest'
import { emptySite, formatUptime, lastDays, recordCheck, recordedState, uptime, uptimeToday, type SiteHistory } from './history.ts'

const up = (ms: number) => ({ ok: true, ms })
const down = (reason = 'No answer') => ({ ok: false, ms: null, reason })
const replay = (steps: [string, ReturnType<typeof up> | ReturnType<typeof down>][]) =>
  steps.reduce<SiteHistory>((site, [time, result]) => recordCheck(site, result, new Date(time)), emptySite())

describe('recordCheck', () => {
  it('averages load times per UTC day and leaves failed checks out', () => {
    const site = replay([
      ['2026-12-13T10:00:00Z', up(100)],
      ['2026-12-13T10:10:00Z', down()],
      ['2026-12-13T10:20:00Z', up(300)],
      ['2026-12-14T00:00:00Z', up(50)]
    ])
    expect(site.days).toEqual([
      { date: '2026-12-13', checks: 3, up: 2, ms: 200 },
      { date: '2026-12-14', checks: 1, up: 1, ms: 50 }
    ])
  })

  it('opens one incident per outage, and closes it when the site returns', () => {
    const site = replay([
      ['2026-12-13T10:00:00Z', down('First')],
      ['2026-12-13T10:10:00Z', down('Second')],
      ['2026-12-13T10:20:00Z', up(100)],
      ['2026-12-13T11:00:00Z', down('Again')]
    ])
    expect(site.incidents).toEqual([
      { start: '2026-12-13T11:00:00.000Z', reason: 'Again' },
      { start: '2026-12-13T10:00:00.000Z', end: '2026-12-13T10:20:00.000Z', reason: 'Second' }
    ])
  })

  it('marks the end of an outage as unsure when checks were missed', () => {
    const site = replay([
      ['2026-12-13T10:00:00Z', down()],
      ['2026-12-13T16:00:00Z', up(100)]
    ])
    expect(site.incidents[0]).toMatchObject({ end: '2026-12-13T16:00:00.000Z', endUnsure: true })
  })

  it('keeps 24 hours of checks and 90 days of totals', () => {
    const start = Date.parse('2026-01-01T00:00:00Z')
    const hours = Array.from({ length: 24 * 100 }, (_, hour) => new Date(start + hour * 3_600_000).toISOString())
    const site = replay(hours.map((time) => [time, up(100)]))
    expect(site.checks).toHaveLength(24)
    expect(site.days).toHaveLength(90)
  })
})

describe('uptime', () => {
  it('has no value without checks, and never rounds an outage away', () => {
    expect(uptime([])).toBeUndefined()
    expect(uptime([{ date: 'x', checks: 4, up: 3, ms: 1 }])).toBe(75)
    expect(formatUptime(99.999)).toBe('99.99%')
    expect(formatUptime(100)).toBe('100%')
  })
})

describe('recent results', () => {
  const now = Date.parse('2026-12-14T09:00:00Z')
  const site = replay([
    ['2026-12-12T09:00:00Z', down()],
    ['2026-12-13T08:00:00Z', down()],
    ['2026-12-14T08:00:00Z', up(50)],
    ['2026-12-14T08:50:00Z', down()]
  ])

  it('counts only the time that was asked for', () => {
    expect(uptimeToday(site.checks, now)).toBe(50)
    expect(uptimeToday([], now)).toBeUndefined()
    expect(lastDays(site.days, 2, now).map(({ date }) => date)).toEqual(['2026-12-13', '2026-12-14'])
  })

  it('does not call a site up or down on old results', () => {
    expect(recordedState(site, now)).toBe('down')
    expect(recordedState(site, now + 3 * 3_600_000)).toBe('unknown')
    expect(recordedState(emptySite(), now)).toBe('unknown')
  })
})
