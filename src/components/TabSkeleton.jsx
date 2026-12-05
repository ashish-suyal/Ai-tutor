export function TabSkeleton({ label = 'Loading panel...' }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="theme-card space-y-4 p-5 sm:p-6"
    >
      <div className="skeleton-pulse h-6 w-48 rounded-lg bg-[var(--bg-subtle)]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="skeleton-pulse h-24 rounded-2xl bg-[var(--bg-subtle)]" />
        <div className="skeleton-pulse h-24 rounded-2xl bg-[var(--bg-subtle)]" />
      </div>
      <div className="skeleton-pulse h-36 rounded-2xl bg-[var(--bg-subtle)]" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
