import Link from "next/link";

import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-line bg-white">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-base text-navy">{site.name}</p>
          <p className="mt-1">{site.address}</p>
          <p className="mt-1 tabular-nums">{site.phone}</p>
        </div>
        <div className="flex gap-6">
          <Link href="/rooms" className="inline-flex min-h-11 items-center hover:text-navy">
            Kamar
          </Link>
          <Link href="/login" className="inline-flex min-h-11 items-center hover:text-navy">
            Masuk
          </Link>
        </div>
      </div>
    </footer>
  );
}
