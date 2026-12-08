// Small fetch wrapper for the backend API.
// - Keeps the access token in memory only (never in localStorage).
// - Attaches it as a Bearer token.
// - On a 401 it refreshes the token once (using the httpOnly cookie) and retries the request.
// - Only one refresh runs at a time; concurrent requests wait for the same refresh.

export interface User {
  id: string
  email: string
  displayName: string
  role: string
  createdAt: string
}

export interface AuthResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: User
}

export interface FieldError {
  field: string
  message: string
}

/** Matches the backend's single JSON error format. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: FieldError[]
  readonly retryAfterSeconds: number | null

  constructor(status: number, code: string, message: string, fieldErrors: FieldError[] = [], retryAfterSeconds: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
    this.retryAfterSeconds = retryAfterSeconds
  }
}

const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? ''
const REFRESH_PATH = '/api/v1/auth/refresh'

let accessToken: string | null = null
let refreshInFlight: Promise<AuthResponse | null> | null = null
let sessionExpiredHandler: (() => void) | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

/** Called when a request gets 401 and the session cannot be refreshed. */
export function onSessionExpired(handler: (() => void) | null): void {
  sessionExpiredHandler = handler
}

/**
 * Exchanges the refresh-token cookie for a new access token.
 * Returns null when there is no valid session. Concurrent callers share one request,
 * which matters because the backend rotates the refresh token on every use.
 */
export function refreshSession(): Promise<AuthResponse | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch(BASE_URL + REFRESH_PATH, { method: 'POST', credentials: 'include' })
        if (!response.ok) {
          accessToken = null
          return null
        }
        const session = (await response.json()) as AuthResponse
        accessToken = session.accessToken
        return session
      } catch {
        return null
      } finally {
        refreshInFlight = null
      }
    })()
  }
  return refreshInFlight
}

interface RequestOptions {
  method?: string
  body?: unknown
  /** Set to false for public endpoints (login, register, logout): no token, no refresh-and-retry. */
  auth?: boolean
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options

  const send = () => {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`
    return fetch(BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'include',
    })
  }

  let response = await send()

  if (response.status === 401 && auth) {
    const session = await refreshSession()
    if (session) {
      response = await send()
    } else {
      sessionExpiredHandler?.()
    }
  }

  if (!response.ok) {
    throw await toApiError(response)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

async function toApiError(response: Response): Promise<ApiError> {
  const retryAfter = response.headers.get('Retry-After')
  const retryAfterSeconds = retryAfter ? Number(retryAfter) : null
  try {
    const data = await response.json()
    return new ApiError(
      response.status,
      data.code ?? 'UNKNOWN',
      data.message ?? response.statusText,
      data.fieldErrors ?? [],
      retryAfterSeconds,
    )
  } catch {
    return new ApiError(response.status, 'UNKNOWN', response.statusText || 'Request failed', [], retryAfterSeconds)
  }
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown, auth = true) => apiRequest<T>(path, { method: 'POST', body, auth }),
}

/** Test helper: resets module state between tests. */
export function resetApiState(): void {
  accessToken = null
  refreshInFlight = null
  sessionExpiredHandler = null
}
