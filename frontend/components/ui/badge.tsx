import clsx from "clsx";

import { statusLabel } from "@/lib/format";

const TONES: Record<string, string> = {
  PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-900",
  UNPAID: "border-amber-200 bg-amber-50 text-amber-900",
  PENDING_VERIFICATION: "border-amber-200 bg-amber-50 text-amber-900",
  CONFIRMED: "border-sky-200 bg-sky-50 text-sky-900",
  CHECKED_IN: "border-emerald-200 bg-emerald-50 text-emerald-900",
  VERIFIED: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CLEAN: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CHECKED_OUT: "border-slate-200 bg-slate-100 text-slate-700",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-900",
  REJECTED: "border-rose-200 bg-rose-50 text-rose-900",
  MAINTENANCE: "border-rose-200 bg-rose-50 text-rose-900",
  DIRTY: "border-amber-200 bg-amber-50 text-amber-900",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={clsx(
        "inline-flex min-h-7 items-center rounded-md border px-2 text-xs font-medium",
        TONES[status] ?? "border-slate-200 bg-slate-100 text-slate-700",
      )}
    >
      {statusLabel(status)}
    </span>
  );
}
