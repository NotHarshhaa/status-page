import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { SiteDetails } from '@/components/site-details'
import { emptySite } from '@/lib/history'
import { loadHistory } from '@/lib/load-history'
import { SITES } from '@/lib/sites'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ site: string }> }

async function findSite({ params }: Props) {
  const { site: id } = await params
  return SITES.find((site) => site.id === id) ?? notFound()
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { id, name, url } = await findSite(props)
  const title = `${name} status | Harshhaa Vardhan Reddy`
  const description = `Uptime, load time, incidents and deployments of ${new URL(url).hostname}.`
  return {
    title,
    description,
    alternates: { canonical: `/${id}` },
    openGraph: { title, description, url: `/${id}`, siteName: 'Status', type: 'website', images: '/opengraph-image' },
    twitter: { card: 'summary_large_image', title, description }
  }
}

export default async function Page(props: Props) {
  const site = await findSite(props)
  const history = await loadHistory()
  const serverTime = new Date().getTime()

  return (
    <>
      <Link
        href="/"
        className="mb-2 -ml-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-medium text-primary state-layer"
      >
        <ArrowLeft aria-hidden className="size-5" />
        All sites
      </Link>
      <div className="space-y-12 sm:space-y-14">
        <SiteDetails
          site={site}
          history={history?.sites[site.id] ?? emptySite()}
          startedAt={history?.startedAt}
          updatedAt={history?.updatedAt}
          serverTime={serverTime}
        />
      </div>
    </>
  )
}
