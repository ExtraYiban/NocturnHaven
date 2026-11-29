import Link from "next/link";

export function LoadingState({ label = "Memuat data" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[2px] border border-line bg-white p-6"
    >
      <p className="text-sm text-ink-muted">{label}...</p>
      <div className="mt-4 space-y-3" aria-hidden>
        <div className="h-4 w-2/5 rounded bg-line" />
        <div className="h-10 w-full rounded bg-ivory" />
        <div className="h-10 w-full rounded bg-ivory" />
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-[2px] border border-danger/30 bg-danger/10 p-6 text-sm text-danger">
      <p>{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-11 rounded-[2px] border border-rose-300 bg-white px-4 transition-colors hover:bg-rose-100"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="rounded-[2px] border border-dashed border-line bg-white p-10 text-center">
      <p className="font-serif text-xl text-charcoal">{title}</p>
      <p className="mt-2 text-sm text-ink-muted">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-6 inline-flex min-h-11 items-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
