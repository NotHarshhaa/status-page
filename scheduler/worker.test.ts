import { afterEach, expect, test, vi } from 'vitest'
import worker from './worker.ts'

afterEach(() => vi.unstubAllGlobals())

test('starts the monitor workflow on main', async () => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetch)
  await worker.scheduled({}, { GITHUB_TOKEN: 'test-token' })

  expect(fetch).toHaveBeenCalledOnce()
  const [url, init] = fetch.mock.calls[0]!
  expect(url).toMatch(/\/actions\/workflows\/monitor\.yml\/dispatches$/)
  expect(init.method).toBe('POST')
  expect(init.headers).toMatchObject({ Authorization: 'Bearer test-token' })
  expect(init.body).toBe('{"ref":"main"}')
})

test('fails when GitHub refuses, such as for an expired token', async () => {
  vi.stubGlobal('fetch', async () => new Response('Bad credentials', { status: 401 }))
  await expect(worker.scheduled({}, { GITHUB_TOKEN: 'old' })).rejects.toThrow('GitHub answered 401: Bad credentials')
})
