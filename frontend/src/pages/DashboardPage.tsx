import { useEffect, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { Spinner } from '../components/Spinner'
import { FormAlert } from '../components/Form'
import { api, ApiError, type User } from '../lib/api'

export function DashboardPage() {
  const [me, setMe] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Fetched from the API (not just the cached login response) to prove the protected endpoint works.
  useEffect(() => {
    let cancelled = false
    api
      .get<User>('/api/v1/auth/me')
      .then((user) => !cancelled && setMe(user))
      .catch((e) => !cancelled && setError(e instanceof ApiError ? e.message : 'Could not load your profile.'))
    return () => {
      cancelled = true
    }
  }, [])

  if (error) return <FormAlert>{error}</FormAlert>
  if (!me) return <Spinner label="Loading your dashboard" />

  const joined = new Date(me.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Avatar name={me.displayName} size="lg" />
        <div>
          <h1 className="font-display text-3xl tracking-tight">Hello, {me.displayName}</h1>
          <p className="text-sm text-zinc-500">This is your dashboard.</p>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <InfoCard label="Email" value={me.email} />
        <InfoCard label="Role" value={me.role} />
        <InfoCard label="Member since" value={joined} />
      </dl>

      <div className="rounded-3xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
        Your Fashioning features will appear here.
      </div>
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <dt className="text-xs font-medium tracking-wide text-zinc-500 uppercase">{label}</dt>
      <dd className="mt-1 truncate text-sm font-medium">{value}</dd>
    </div>
  )
}
