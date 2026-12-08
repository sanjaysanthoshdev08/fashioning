import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="py-24 text-center">
      <p className="font-display text-6xl">404</p>
      <p className="mt-3 text-zinc-600">This page does not exist.</p>
      <Link to="/" className="mt-6 inline-block text-sm font-medium underline underline-offset-4">
        Back to home
      </Link>
    </div>
  )
}
