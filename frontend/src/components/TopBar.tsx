import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { Avatar } from './Avatar'

export function TopBar() {
  const { status, user } = useAuth()

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-stone-50/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="font-display text-xl tracking-tight">
          Fashioning
        </Link>

        {status === 'authenticated' && user ? (
          <div className="flex items-center gap-4">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `hidden text-sm sm:block ${isActive ? 'font-medium text-zinc-900' : 'text-zinc-600 hover:text-zinc-900'}`
              }
            >
              Dashboard
            </NavLink>
            <UserMenu name={user.displayName} email={user.email} />
          </div>
        ) : status === 'anonymous' ? (
          <nav className="flex items-center gap-2">
            <Link to="/login" className="rounded-full px-4 py-2 text-sm text-zinc-700 hover:text-zinc-900">
              Log in
            </Link>
            <Link to="/register" className="rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-stone-50 hover:bg-zinc-700">
              Sign up
            </Link>
          </nav>
        ) : null}
      </div>
    </header>
  )
}

function UserMenu({ name, email }: { name: string; email: string }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close the menu on outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const handleLogout = async () => {
    setOpen(false)
    // Leave the page first; otherwise the protected-route guard would redirect to /login.
    navigate('/', { replace: true })
    await logout()
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="rounded-full ring-offset-2 ring-offset-stone-50 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:outline-none"
      >
        <Avatar name={name} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 rounded-2xl border border-zinc-200 bg-white p-2 shadow-lg">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-zinc-500">{email}</p>
          </div>
          <div className="my-1 border-t border-zinc-100" />
          <Link
            role="menuitem"
            to="/dashboard"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm hover:bg-zinc-100"
          >
            Dashboard
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={handleLogout}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-100"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
