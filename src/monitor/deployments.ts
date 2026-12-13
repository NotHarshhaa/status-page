import type { Deployment } from '../lib/history.ts'

const KEEP = 4

async function github<T>(path: string): Promise<T> {
  const token = process.env.GITHUB_TOKEN
  const response = await fetch(`https://api.github.com/repos/${path}`, {
    signal: AbortSignal.timeout(10_000),
    headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: `Bearer ${token}` }) }
  })
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`)
  return (await response.json()) as T
}

function toState(state?: string): Deployment['state'] {
  if (state === 'success' || state === 'inactive') return 'success'
  if (state === 'failure' || state === 'error') return 'failure'
  return 'pending'
}

/** The latest production deployments Vercel reported to GitHub. Finished ones are not asked for twice. */
export async function latestDeployments(repo: string, known: Deployment[]): Promise<Deployment[]> {
  const found = await github<{ id: number; sha: string; created_at: string }[]>(
    `${repo}/deployments?environment=Production&per_page=${KEEP}`
  )
  return Promise.all(
    found.map(async ({ id, sha, created_at }) => {
      const previous = known.find((deployment) => deployment.id === id)
      if (previous && previous.state !== 'pending') return previous
      const [statuses, commit] = await Promise.all([
        github<{ state: string }[]>(`${repo}/deployments/${id}/statuses?per_page=1`),
        github<{ commit: { message: string } }>(`${repo}/commits/${sha}`)
      ])
      return {
        id,
        sha,
        message: commit.commit.message.split('\n')[0]!.slice(0, 120),
        at: created_at,
        state: toState(statuses[0]?.state)
      }
    })
  )
}
