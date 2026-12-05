export function Footer({ className = '' }) {
  return (
    <footer className={`border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500 ${className}`}>
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
        <span>© 2026 Cadence · Built by Daksh Dua</span>
        <span className="text-slate-400">Workspace operations, task tracking, and team delivery</span>
      </div>
    </footer>
  );
}
