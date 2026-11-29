import type { ReactNode } from "react";
import Link from "next/link";

import { bookingFlowHref, type BookingFlowStep, type BookingFlowValues } from "@/lib/booking-flow";

const STEPS: { key: BookingFlowStep; label: string }[] = [
  { key: "dates", label: "Tanggal menginap" },
  { key: "guest-details", label: "Data pemesan" },
  { key: "review", label: "Pilih kamar" },
  { key: "payment", label: "Konfirmasi" },
];

interface BookingFlowShellProps {
  values: BookingFlowValues;
  current: BookingFlowStep | "confirmation";
  title: string;
  description: string;
  children: ReactNode;
}

export function BookingFlowShell({
  values,
  current,
  title,
  description,
  children,
}: BookingFlowShellProps) {
  return (
    <div className="mx-auto w-full max-w-[1180px] px-6 py-12 lg:px-10 lg:py-16">
      <p className="eyebrow">Reservasi baru</p>
      <h1 className="signature-rule mt-3 font-serif text-3xl font-normal text-charcoal sm:text-4xl">
        {title}
      </h1>
      <p className="editorial-lead mt-5">{description}</p>

      <nav aria-label="Langkah reservasi" className="mt-10 border-y border-line py-5">
        <ol className="flex flex-wrap gap-x-8 gap-y-2">
          {STEPS.map((step, index) => {
            const active = current === step.key;
            const content = (
              <>
                <span className="tabular-nums text-gold-deep">{String(index + 1).padStart(2, "0")}</span>
                <span className="ml-2">{step.label}</span>
              </>
            );
            return (
              <li key={step.key} className="min-h-12">
                {active ? (
                  <span aria-current="step" className="inline-flex items-center border-b border-gold text-charcoal">
                    {content}
                  </span>
                ) : (
                  <Link
                    href={bookingFlowHref(step.key, values)}
                    className="inline-flex items-center text-ink-muted transition-colors hover:text-charcoal"
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
          {current === "confirmation" && (
            <li className="min-h-12">
              <span aria-current="step" className="inline-flex items-center border-b border-gold text-charcoal">
                <span className="tabular-nums text-gold-deep">05</span>
                <span className="ml-2">Selesai</span>
              </span>
            </li>
          )}
        </ol>
      </nav>

      <div className="mt-10">{children}</div>
    </div>
  );
}
