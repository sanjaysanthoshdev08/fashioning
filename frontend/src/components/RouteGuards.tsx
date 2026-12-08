import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { Spinner } from './Spinner'

/** Only for logged-in users; others are sent to /login and brought back afterwards. */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Spinner label="Restoring your session" />
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Only for logged-out users (login, register); logged-in users go to the dashboard. */
export function GuestOnly() {
  const { status } = useAuth()
  if (status === 'loading') return <Spinner label="Restoring your session" />
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />
  return <Outlet />
}
