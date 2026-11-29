import clsx from "clsx";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { statusLabel } from "@/lib/format";

const TONES: Record<string, string> = {
  PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-900",
  UNPAID: "border-amber-200 bg-amber-50 text-amber-900",
  PENDING_VERIFICATION: "border-amber-200 bg-amber-50 text-amber-900",
  CONFIRMED: "border-sky-200 bg-sky-50 text-sky-900",
  CHECKED_IN: "border-emerald-200 bg-emerald-50 text-emerald-900",
  VERIFIED: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CLEAN: "border-emerald-200 bg-emerald-50 text-emerald-900",
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-900",
  CHECKED_OUT: "border-slate-200 bg-slate-100 text-slate-700",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-900",
  REJECTED: "border-rose-200 bg-rose-50 text-rose-900",
  MAINTENANCE: "border-rose-200 bg-rose-50 text-rose-900",
  INACTIVE: "border-rose-200 bg-rose-50 text-rose-900",
  DIRTY: "border-amber-200 bg-amber-50 text-amber-900",
};

const ICONS: Record<string, LucideIcon> = {
  PENDING_PAYMENT: Clock3,
  UNPAID: Clock3,
  PENDING_VERIFICATION: Clock3,
  CONFIRMED: CheckCircle2,
  CHECKED_IN: LogIn,
  CHECKED_OUT: LogOut,
  VERIFIED: Check,
  CLEAN: Check,
  ACTIVE: Check,
  CANCELLED: XCircle,
  REJECTED: XCircle,
  INACTIVE: XCircle,
  DIRTY: AlertTriangle,
  MAINTENANCE: Wrench,
};

export function StatusBadge({ status }: { status: string }) {
  const Icon = ICONS[status];
  return (
    <span
      className={clsx(
        "inline-flex min-h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium",
        TONES[status] ?? "border-slate-200 bg-slate-100 text-slate-700",
      )}
    >
      {Icon && <Icon size={14} strokeWidth={1.5} aria-hidden />}
      {statusLabel(status)}
    </span>
  );
}
