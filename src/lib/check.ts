import { connect } from 'node:tls'

export interface CheckResult {
  ok: boolean
  /** Time to load the page's HTML, in milliseconds. Null when the check failed. */
  ms: number | null
  /** Why the check failed, in words a visitor understands. */
  reason?: string
}

const REASONS: Record<string, string> = {
  ENOTFOUND: 'The domain name was not found',
  EAI_AGAIN: 'The domain name could not be looked up',
  ECONNREFUSED: 'The server refused the connection',
  ECONNRESET: 'The server dropped the connection',
  UND_ERR_CONNECT_TIMEOUT: 'The server took too long to answer',
  CERT_HAS_EXPIRED: 'The security certificate has expired',
  ERR_TLS_CERT_ALTNAME_INVALID: 'The security certificate does not cover this address'
}

function explain(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'TimeoutError') return 'The server took too long to answer'
    const code = (error.cause as { code?: string } | undefined)?.code
    if (code) return REASONS[code] ?? `The connection failed (${code})`
  }
  return 'The connection failed'
}

async function attempt(url: string, timeoutMs: number): Promise<CheckResult> {
  const started = performance.now()
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'status-page-monitor' }
    })
    await response.arrayBuffer()
    return response.ok
      ? { ok: true, ms: Math.round(performance.now() - started) }
      : { ok: false, ms: null, reason: `The server answered with an error (HTTP ${response.status})` }
  } catch (error) {
    return { ok: false, ms: null, reason: explain(error) }
  }
}

/** Checks a site, and tries again before calling it down so one lost packet is not an outage. */
export async function checkSite(
  url: string,
  { attempts = 3, pauseMs = 5000, timeoutMs = 10_000 } = {}
): Promise<CheckResult> {
  let result = await attempt(url, timeoutMs)
  for (let tries = 1; !result.ok && tries < attempts; tries++) {
    await new Promise((resolve) => setTimeout(resolve, pauseMs))
    result = await attempt(url, timeoutMs)
  }
  return result
}

/** The expiry date of the certificate a site serves, even when it is not valid for that site. */
export function certificateExpiry(url: string): Promise<string | undefined> {
  const { hostname } = new URL(url)
  return new Promise((resolve) => {
    const socket = connect({ host: hostname, port: 443, servername: hostname, rejectUnauthorized: false }, () => {
      const { valid_to } = socket.getPeerCertificate()
      socket.destroy()
      resolve(valid_to ? new Date(valid_to).toISOString() : undefined)
    })
    socket.setTimeout(10_000, () => socket.destroy())
    socket.on('error', () => resolve(undefined))
    socket.on('close', () => resolve(undefined))
  })
}
