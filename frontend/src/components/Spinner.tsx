export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-zinc-500">
      <span className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" aria-hidden />
      {label}…
    </div>
  )
}
