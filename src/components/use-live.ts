'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { LiveStatus } from '@/app/api/live/route'
import type { CheckResult } from '@/lib/check'
import type { SiteHistory } from '@/lib/history'

const REFRESH_MS = 60_000

/** Checks the sites now, and again every minute while the page is in view, or always with `background`. */
export function useLive(serverTime: number, background = false) {
  const router = useRouter()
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
  }, [refresh])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!background && document.visibilityState !== 'visible') return
      void refresh()
      router.refresh() // also brings in what the monitor recorded since
    }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [refresh, router, background])

  return { live, checking, failed, now, refresh }
}

/** The live result, or the monitor's last one until that is in. */
export function currentResult(id: string, past: SiteHistory, live?: LiveStatus): CheckResult | undefined {
  const last = past.checks.at(-1)
  return live?.sites[id] ?? (last && { ok: last[1] !== null, ms: last[1], reason: past.incidents[0]?.reason })
}
