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

const PENDING = "border-gold/40 bg-gold-soft text-gold-ink";
const POSITIVE = "border-success/30 bg-success/10 text-success";
const NEUTRAL = "border-line bg-ivory text-ink-muted";
const NEGATIVE = "border-danger/30 bg-danger/10 text-danger";

const TONES: Record<string, string> = {
  PENDING_PAYMENT: PENDING,
  UNPAID: PENDING,
  PENDING_VERIFICATION: PENDING,
  DIRTY: PENDING,
  CONFIRMED: "border-charcoal-soft/25 bg-beige text-charcoal",
  CHECKED_IN: POSITIVE,
  VERIFIED: POSITIVE,
  CLEAN: POSITIVE,
  ACTIVE: POSITIVE,
  CHECKED_OUT: NEUTRAL,
  CANCELLED: NEGATIVE,
  REJECTED: NEGATIVE,
  MAINTENANCE: NEGATIVE,
  INACTIVE: NEGATIVE,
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
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border px-2.5 py-1 text-sm font-medium leading-tight tracking-[0.01em]",
        TONES[status] ?? NEUTRAL,
      )}
    >
      {Icon && <Icon size={15} strokeWidth={1.5} className="shrink-0" aria-hidden />}
      {statusLabel(status)}
    </span>
  );
}
