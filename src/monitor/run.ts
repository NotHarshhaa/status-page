/** Checks every site once and updates the history file: node src/monitor/run.ts <file> */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { certificateExpiry, checkSite } from '../lib/check.ts'
import { emptySite, recordCheck, type History } from '../lib/history.ts'
import { SITES } from '../lib/sites.ts'
import { latestDeployments } from './deployments.ts'

const file = process.argv[2]
if (!file) throw new Error('Give the path of the history file.')

const now = new Date()
// A file that exists but cannot be read stops the run, so good history is never replaced by an empty one.
const history: History = existsSync(file)
  ? (JSON.parse(readFileSync(file, 'utf8')) as History)
  : { startedAt: now.toISOString(), updatedAt: '', sites: {} }

const sites = await Promise.all(
  SITES.map(async ({ id, url, repo }) => {
    const before = history.sites[id] ?? emptySite()
    const [result, expires, deployments] = await Promise.all([
      checkSite(url),
      certificateExpiry(url),
      latestDeployments(repo, before.deployments).catch((error: unknown) => {
        console.warn(`${id}: could not read deployments.`, error instanceof Error ? error.message : error)
        return before.deployments
      })
    ])
    console.log(`${id}: ${result.ok ? `up, ${result.ms} ms` : `down. ${result.reason}`}`)
    const after = recordCheck(before, result, now)
    return [id, { ...after, certificateExpires: expires ?? before.certificateExpires, deployments }] as const
  })
)

writeFileSync(
  file,
  JSON.stringify({ ...history, updatedAt: now.toISOString(), sites: Object.fromEntries(sites) } satisfies History)
)
