'use client'

import { useCallback, useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()
/** Keeps a choice for this visit when the browser does not allow storage. */
const memory = new Map<string, string>()

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? memory.get(key)
  } catch {
    return memory.get(key)
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  window.addEventListener('storage', notify)
  return () => {
    listeners.delete(notify)
    window.removeEventListener('storage', notify)
  }
}

/** A choice the browser remembers. The first option is the default, and what the server renders. */
export function useStored<T extends string>(key: string, options: { id: T }[]) {
  const fallback = options[0]!.id
  const value = useSyncExternalStore(
    subscribe,
    () => options.find(({ id }) => id === read(key))?.id ?? fallback,
    () => fallback
  )
  const store = useCallback(
    (next: T) => {
      memory.set(key, next)
      try {
        localStorage.setItem(key, next)
      } catch {
        // Storage is full or not allowed. The choice still holds for this visit.
      }
      listeners.forEach((notify) => notify())
    },
    [key]
  )
  return [value, store] as const
}
