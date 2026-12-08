import { Outlet } from 'react-router'
import { TopBar } from './TopBar'

const YEAR = new Date().getFullYear()

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500">
        © {YEAR} Fashioning
      </footer>
    </div>
  )
}
