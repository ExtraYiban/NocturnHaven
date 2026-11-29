export function LoadingState({ label = "Memuat data" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="rounded-xl border border-slate-line bg-white p-8 text-center text-slate-500">
      {label}...
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-11 rounded-lg border border-rose-300 bg-white px-4 transition-colors hover:bg-rose-100"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center">
      <p className="font-display text-xl text-navy">{title}</p>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </div>
  );
}
