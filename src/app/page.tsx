import Image from 'next/image'
import { StatusBoard } from '@/components/status-board'
import { ThemeToggle } from '@/components/theme-toggle'
import { loadHistory } from '@/lib/load-history'
import { SITES } from '@/lib/sites'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const history = await loadHistory()
  const serverTime = new Date().getTime()

  return (
    <>
      <header className="sticky top-0 z-50 bg-background">
        <div className="site-shell flex h-16 items-center justify-between gap-4">
          <a
            href="https://harshhaareddy.com"
            className="flex min-h-11 items-center gap-2.5 font-heading text-lg font-semibold"
          >
            <Image src="/logo.svg" alt="" width={28} height={28} priority className="size-7" />
            Harshhaa status
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="site-shell space-y-14 pt-2 pb-14 sm:space-y-16">
        <StatusBoard history={history} serverTime={serverTime} />
      </main>

      <footer className="site-shell">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-border py-6 text-muted-foreground">
          <p>Sites are checked about every 10 minutes from GitHub, and live when you open this page.</p>
          <ul className="flex flex-wrap gap-x-5">
            {SITES.map(({ id, name, url }) => (
              <li key={id}>
                <a href={url} className="inline-flex min-h-11 items-center hover:text-foreground hover:underline">
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  )
}
