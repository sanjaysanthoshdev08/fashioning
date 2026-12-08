import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'

export function HomePage() {
  const { status, user } = useAuth()

  return (
    <section className="grid items-center gap-10 py-8 md:grid-cols-2 md:py-16">
      <div>
        <p className="text-xs font-medium tracking-[0.2em] text-zinc-500 uppercase">Coming soon</p>
        <h1 className="mt-3 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
          {status === 'authenticated' && user ? `Welcome back, ${user.displayName}.` : 'Fashioning starts here.'}
        </h1>
        <p className="mt-4 max-w-md text-zinc-600">
          The foundation is ready: secure accounts, a protected dashboard and a clean layout. Product features come next.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {status === 'authenticated' ? (
            <Link to="/dashboard" className="rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-zinc-700">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/register" className="rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-stone-50 hover:bg-zinc-700">
                Create an account
              </Link>
              <Link to="/login" className="rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-medium hover:border-zinc-900">
                Log in
              </Link>
            </>
          )}
        </div>
      </div>
      {/* Decorative panel; replaced once the product design arrives. */}
      <div aria-hidden className="relative hidden aspect-[4/5] overflow-hidden rounded-3xl bg-zinc-900 md:block">
        <div className="absolute -top-16 -right-16 size-72 rounded-full bg-stone-200/20" />
        <div className="absolute bottom-10 left-10 size-40 rounded-full bg-amber-200/30" />
        <p className="absolute bottom-8 right-8 font-display text-6xl text-stone-50/90">F</p>
      </div>
    </section>
  )
}
