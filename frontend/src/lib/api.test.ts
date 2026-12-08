import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, getAccessToken, onSessionExpired, resetApiState, setAccessToken } from './api'

const user = { id: 'u1', email: 'ada@example.com', displayName: 'Ada', role: 'USER', createdAt: '2026-01-01T00:00:00Z' }

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })
}

function authHeader(init: RequestInit | undefined): string | undefined {
  return (init?.headers as Record<string, string> | undefined)?.Authorization
}

describe('api helper', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    resetApiState()
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('attaches the access token as a Bearer header', async () => {
    setAccessToken('token-1')
    fetchMock.mockResolvedValueOnce(json(200, user))

    await api.get('/api/v1/auth/me')

    expect(authHeader(fetchMock.mock.calls[0][1])).toBe('Bearer token-1')
  })

  it('refreshes the token on 401 and retries the request once', async () => {
    setAccessToken('expired')
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.endsWith('/auth/refresh')) return json(200, { accessToken: 'fresh', tokenType: 'Bearer', expiresIn: 900, user })
      return authHeader(init) === 'Bearer fresh' ? json(200, user) : json(401, { code: 'UNAUTHORIZED', message: 'nope' })
    })

    const result = await api.get('/api/v1/auth/me')

    expect(result).toEqual(user)
    expect(getAccessToken()).toBe('fresh')
    const urls = fetchMock.mock.calls.map(([input]) => String(input))
    expect(urls).toEqual(['/api/v1/auth/me', '/api/v1/auth/refresh', '/api/v1/auth/me'])
  })

  it('runs only one refresh when several requests get 401 at the same time', async () => {
    setAccessToken('expired')
    let resolveRefresh!: (r: Response) => void
    fetchMock.mockImplementation((input, init) => {
      const url = String(input)
      if (url.endsWith('/auth/refresh')) return new Promise<Response>((resolve) => (resolveRefresh = resolve))
      return Promise.resolve(
        authHeader(init) === 'Bearer fresh' ? json(200, user) : json(401, { code: 'UNAUTHORIZED', message: 'nope' }),
      )
    })

    const requests = Promise.all([api.get('/api/v1/a'), api.get('/api/v1/b'), api.get('/api/v1/c')])
    // Let all three requests receive their 401 and start waiting on the refresh.
    await vi.waitFor(() => expect(fetchMock.mock.calls.filter(([i]) => String(i).endsWith('/auth/refresh'))).toHaveLength(1))
    await new Promise((r) => setTimeout(r, 10))
    resolveRefresh(json(200, { accessToken: 'fresh', tokenType: 'Bearer', expiresIn: 900, user }))

    await expect(requests).resolves.toHaveLength(3)
    const refreshCalls = fetchMock.mock.calls.filter(([input]) => String(input).endsWith('/auth/refresh'))
    expect(refreshCalls).toHaveLength(1)
  })

  it('signals session expiry and throws when the refresh fails', async () => {
    setAccessToken('expired')
    const expired = vi.fn()
    onSessionExpired(expired)
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/refresh')
        ? json(401, { code: 'INVALID_REFRESH_TOKEN', message: 'Session expired' })
        : json(401, { code: 'UNAUTHORIZED', message: 'A valid access token is required.' }),
    )

    await expect(api.get('/api/v1/auth/me')).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' })
    expect(expired).toHaveBeenCalledOnce()
    expect(getAccessToken()).toBeNull()
  })

  it('does not refresh for public endpoints', async () => {
    fetchMock.mockResolvedValueOnce(json(401, { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' }))

    await expect(api.post('/api/v1/auth/login', { email: 'a', password: 'b' }, false)).rejects.toBeInstanceOf(ApiError)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('parses the error format including Retry-After', async () => {
    fetchMock.mockResolvedValueOnce(
      json(429, { code: 'TOO_MANY_LOGIN_ATTEMPTS', message: 'Too many failed login attempts.' }, { 'Retry-After': '120' }),
    )

    const error = await api.post('/api/v1/auth/login', {}, false).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 429, code: 'TOO_MANY_LOGIN_ATTEMPTS', retryAfterSeconds: 120 })
  })
})
