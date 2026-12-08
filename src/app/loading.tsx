export default function Loading() {
  return (
    <div
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center"
      role="status"
      aria-label="Loading workspace"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--primary)]" />
      <div className="text-[13px] font-semibold text-[var(--text)]">Match-Day Studio</div>
      <p className="text-xs text-[var(--text-3)]">Preparing your workspace…</p>
    </div>
  );
}
