import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, onSessionExpired, refreshSession, setAccessToken, type AuthResponse, type User } from '../lib/api'
import { AuthContext, type AuthContextValue, type AuthStatus, type RegisterInput } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<User | null>(null)

  const startSession = useCallback((session: AuthResponse) => {
    setAccessToken(session.accessToken)
    setUser(session.user)
    setStatus('authenticated')
  }, [])

  const endSession = useCallback(() => {
    setAccessToken(null)
    setUser(null)
    setStatus('anonymous')
  }, [])

  // Restore the session after a page reload: the access token lived only in memory,
  // but the httpOnly refresh cookie survives, so trade it for a new access token.
  useEffect(() => {
    onSessionExpired(endSession)
    let cancelled = false
    refreshSession().then((session) => {
      if (cancelled) return
      if (session) startSession(session)
      else endSession()
    })
    return () => {
      cancelled = true
      onSessionExpired(null)
    }
  }, [startSession, endSession])

  const login = useCallback(
    async (email: string, password: string) => {
      startSession(await api.post<AuthResponse>('/api/v1/auth/login', { email, password }, false))
    },
    [startSession],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      startSession(await api.post<AuthResponse>('/api/v1/auth/register', input, false))
    },
    [startSession],
  )

  const logout = useCallback(async () => {
    try {
      await api.post<void>('/api/v1/auth/logout', undefined, false)
    } finally {
      endSession()
    }
  }, [endSession])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register, logout }),
    [status, user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
