import { createContext, useContext } from 'react'
import type { User } from '../lib/api'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface RegisterInput {
  email: string
  password: string
  displayName: string
}

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
