import { readFile } from 'node:fs/promises'
import type { History } from './history'
import { HISTORY_URL } from './sites'

/** Reads the monitor's results. Set HISTORY_FILE to use a local file while developing. */
export async function loadHistory(): Promise<History | undefined> {
  try {
    const file = process.env.HISTORY_FILE
    if (file) return JSON.parse(await readFile(/* turbopackIgnore: true */ file, 'utf8')) as History
    const response = await fetch(HISTORY_URL, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    return response.ok ? ((await response.json()) as History) : undefined
  } catch (error) {
    console.error('Could not load the monitoring history.', error)
    return undefined
  }
}
