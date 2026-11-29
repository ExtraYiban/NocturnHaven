import type { ReactNode } from "react";

import { site } from "@/lib/site";

function HotelMark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" role="img" aria-label={`Logo ${site.name}`}>
      <rect x="1" y="1" width="34" height="34" rx="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 25 18 10l8 15M13 21h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface AuthCardProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({ eyebrow, title, description, children, footer }: AuthCardProps) {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center bg-slate-canvas px-4 py-12">
      <div className="w-full max-w-md rounded-xl border-t-4 border-navy-deep bg-surface p-7 shadow-[0_12px_32px_rgba(17,24,39,0.08)] sm:p-8">
        <div className="flex items-center gap-3 text-navy">
          <HotelMark />
          <div>
            <p className="font-display text-lg leading-none">{site.name}</p>
            <p className="mt-1 text-xs text-slate-500">{eyebrow}</p>
          </div>
        </div>

        <h1 className="signature-rule mt-8 font-display text-3xl text-navy sm:text-4xl">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">{description}</p>

        <div className="mt-8">{children}</div>

        {footer && <div className="mt-8 border-t border-slate-line pt-6">{footer}</div>}
      </div>
    </div>
  );
}
