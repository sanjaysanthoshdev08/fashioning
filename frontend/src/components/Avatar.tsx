/** Circle with the first letter of the user's name. */
export function Avatar({ name, size = 'md' }: { name: string; size?: 'md' | 'lg' }) {
  // Array.from splits by code point, so names starting with an accent or emoji stay intact.
  const initial = (Array.from(name.trim())[0] ?? '?').toLocaleUpperCase()
  const sizeClass = size === 'lg' ? 'size-14 text-2xl' : 'size-9 text-base'
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-zinc-900 font-display font-semibold text-stone-50 ${sizeClass}`}
    >
      {initial}
    </span>
  )
}
