'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { SITES } from '@/lib/sites'
import { chip } from './parts'

/** Moves between the pages of the sites. Scrolls sideways on a phone. */
export function SiteNav({ current }: { current: string }) {
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const row = list.current
    const link = row?.querySelector<HTMLElement>('[aria-current]')
    if (row && link) row.scrollLeft = link.offsetLeft - (row.clientWidth - link.clientWidth) / 2
  }, [current])

  return (
    <nav aria-label="Sites" className="mb-3">
      <ul ref={list} className="relative -mx-4 no-scrollbar flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6">
        <li>
          <Link href="/" className={chip(false)}>
            <ArrowLeft aria-hidden className="size-5" />
            All sites
          </Link>
        </li>
        {SITES.map(({ id, name }) => (
          <li key={id}>
            <Link href={`/${id}`} aria-current={id === current ? 'page' : undefined} className={chip(id === current)}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
