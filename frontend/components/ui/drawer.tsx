"use client";

import { X } from "lucide-react";
import { useEffect } from "react";

interface DrawerProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function Drawer({ open, title, description, onClose, children }: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy/40" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        className="h-full w-full max-w-md overflow-y-auto border-l-4 border-navy-deep bg-surface p-6 shadow-[0_20px_48px_rgba(17,24,39,0.24)]"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="drawer-title" className="font-display text-2xl text-navy">{title}</h2>
            {description && <p className="mt-2 text-sm text-slate-600">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-line text-navy transition-colors hover:bg-slate-canvas"
          >
            <X size={18} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
