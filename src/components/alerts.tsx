'use client'

import { useCallback, useRef, useState, useSyncExternalStore } from 'react'
import { Bell, BellOff, BellRing } from 'lucide-react'
import type { LiveStatus } from '@/app/api/live/route'
import { SITES } from '@/lib/sites'
import { useStored } from './use-stored'

const CHOICES: { id: 'off' | 'on' }[] = [{ id: 'off' }, { id: 'on' }]

const never = () => () => {}
const allowed = () => 'Notification' in window && Notification.permission === 'granted'

/** Returns false where pages cannot show notifications, such as in Chrome on Android. */
function notify(title: string, body: string, tag: string) {
  try {
    const notification = new Notification(title, { body, tag, icon: '/apple-touch-icon.png' })
    notification.onclick = () => {
      window.focus()
      notification.close()
    }
    return true
  } catch {
    return false
  }
}

/** Tells the visitor when a site goes down or comes back, while the page is open in a tab. */
export function useAlerts() {
  const [choice, setChoice] = useStored('alerts', CHOICES)
  const [refused, setRefused] = useState(false)
  const before = useRef<LiveStatus>(undefined)
  const supported = useSyncExternalStore(
    never,
    () => 'Notification' in window,
    () => false
  )
  const on = choice === 'on' && allowed()

  const toggle = async () => {
    if (on) return setChoice('off')
    const granted = (await Notification.requestPermission()) === 'granted'
    const works =
      granted && notify('Alerts are on', 'Keep this page open in a tab to hear when a site goes down.', 'alerts')
    setRefused(!works)
    setChoice(works ? 'on' : 'off')
  }

  /** Compares each live check with the one before it. */
  const watch = useCallback(
    (live?: LiveStatus) => {
      const last = before.current
      before.current = live
      if (!on || !last || !live) return
      for (const { id, name } of SITES) {
        const was = last.sites[id]
        const is = live.sites[id]
        if (!was || !is || was.ok === is.ok) continue
        notify(`${name} is ${is.ok ? 'up again' : 'down'}`, is.ok ? 'The site answers again.' : `${is.reason}.`, id)
      }
    },
    [on]
  )

  return { on, supported, refused, toggle, watch }
}

export function AlertButton({ on, supported, refused, toggle }: Omit<ReturnType<typeof useAlerts>, 'watch'>) {
  if (!supported) return null
  const Icon = refused ? BellOff : on ? BellRing : Bell
  return (
    <button
      type="button"
      onClick={toggle}
      title="Shows a notification when a site goes down or comes back, while this page is open"
      className="button button-tonal"
    >
      <Icon aria-hidden />
      {refused ? 'Alerts are blocked' : on ? 'Alerts on' : 'Alert me'}
    </button>
  )
}
