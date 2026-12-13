import { StatusBoard } from '@/components/status-board'
import { loadHistory } from '@/lib/load-history'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const history = await loadHistory()
  const serverTime = new Date().getTime()
  return (
    <div className="space-y-12 sm:space-y-14">
      <StatusBoard history={history} serverTime={serverTime} />
    </div>
  )
}
