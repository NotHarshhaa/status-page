'use client'

import { useState, type KeyboardEvent, type PointerEvent } from 'react'

/** Lets a chart be read point by point with a mouse, a finger or the arrow keys. */
export function useScrub(count: number, indexAt: (share: number) => number) {
  const [index, setIndex] = useState<number>()
  const clamp = (value: number) => Math.min(count - 1, Math.max(0, value))

  const onPointer = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    setIndex(clamp(indexAt((event.clientX - left) / width)))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const current = index ?? count - 1
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setIndex(clamp(next))
  }
  const clear = () => setIndex(undefined)

  return {
    index: index !== undefined && index < count ? index : undefined,
    handlers: {
      tabIndex: 0,
      onPointerMove: onPointer,
      onPointerDown: onPointer,
      onPointerLeave: clear,
      onFocus: () => setIndex((current) => current ?? count - 1),
      onBlur: clear,
      onKeyDown
    }
  }
}
