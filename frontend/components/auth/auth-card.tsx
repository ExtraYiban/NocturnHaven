import type { ReactNode } from "react";
import Image from "next/image";

import { site } from "@/lib/site";
import { photos } from "@/lib/photos";

function HotelMark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" role="img" aria-label={`Logo ${site.name}`}>
      <rect x="1" y="1" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M11 26V10l14 16V10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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
    <div className="mx-auto grid w-full max-w-[1180px] px-6 py-12 lg:grid-cols-12 lg:gap-16 lg:px-10 lg:py-20">
      <div className="relative hidden min-h-[32rem] overflow-hidden bg-beige lg:col-span-6 lg:block">
        <Image
          src={photos.reserve}
          alt="Interior kamar Nocturn Haven"
          fill
          loading="eager"
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-charcoal/35" aria-hidden />
        <div className="absolute bottom-0 left-0 right-0 p-10">
          <p className="text-xs uppercase tracking-[0.32em] text-beige">Nocturn Haven</p>
          <p className="mt-4 max-w-sm font-serif text-3xl leading-tight text-white">
            Ketenangan yang terasa sejak pertama kali masuk.
          </p>
          <span className="mt-6 block h-px w-14 bg-gold" aria-hidden />
        </div>
      </div>

      <div className="flex items-center lg:col-span-6">
        <div className="w-full border border-line bg-white p-7 sm:p-10">
          <div className="flex items-center gap-3 text-charcoal">
            <HotelMark />
            <div>
              <p className="font-serif text-lg leading-none tracking-[0.08em]">{site.name}</p>
              <p className="mt-1 text-xs text-ink-muted">{eyebrow}</p>
            </div>
          </div>

          <h1 className="signature-rule mt-8 font-serif text-3xl font-normal text-charcoal sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 text-sm leading-7 text-ink-muted">{description}</p>

          <div className="mt-8">{children}</div>

          {footer && <div className="mt-8 border-t border-line pt-6">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
