/** A Cloudflare Worker that starts the Monitor workflow on time, because GitHub skips most scheduled runs. */
const DISPATCH_URL = 'https://api.github.com/repos/NotHarshhaa/status-page/actions/workflows/monitor.yml/dispatches'

interface Env {
  /** A fine-grained token for this repository only, with read and write access to Actions. */
  GITHUB_TOKEN: string
}

const worker = {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const response = await fetch(DISPATCH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
        'User-Agent': 'status-page-scheduler', // GitHub refuses requests without one.
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: JSON.stringify({ ref: 'main' })
    })
    // An error marks the run as failed in the Cloudflare dashboard.
    if (!response.ok) throw new Error(`GitHub answered ${response.status}: ${await response.text()}`)
  }
}

export default worker
