'use client'

import { useSyncExternalStore } from 'react'
import { formatTime, formatTimeUtc } from '@/lib/format'

const never = () => () => {}

/** A moment in the visitor's time zone. The server sends UTC, and the browser replaces it. */
export function Time({ value }: { value: string }) {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false
  )
  return <time dateTime={value}>{inBrowser ? formatTime(value) : formatTimeUtc(value)}</time>
}
