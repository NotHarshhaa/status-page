import type { Metadata } from 'next'
import { HistoryLog } from '@/components/history-log'
import { loadHistory } from '@/lib/load-history'

export const dynamic = 'force-dynamic'

const title = 'Incident history | Harshhaa Vardhan Reddy'
const description = 'Every recorded outage of harshhaareddy.com and its sites, month by month.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/history' },
  openGraph: { title, description, url: '/history', siteName: 'Status', type: 'website', images: '/opengraph-image' },
  twitter: { card: 'summary_large_image', title, description }
}

export default async function Page() {
  const history = await loadHistory()
  const now = new Date().getTime()
  return (
    <div className="space-y-12 sm:space-y-14">
      <div className="mb-6 pt-4">
        <h1 className="text-4xl font-semibold sm:text-5xl">Incident history</h1>
        <p className="mt-2 text-lg text-muted-foreground">What went wrong, when, and for how long.</p>
      </div>
      <HistoryLog history={history} now={now} />
    </div>
  )
}
