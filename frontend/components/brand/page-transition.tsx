"use client";

import { usePathname } from "next/navigation";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";

/**
 * Transisi halaman ringan: tirai krem dengan lambang yang tetap beranimasi.
 * overlay tidak menerima klik dan tidak diumumkan pembaca layar; lambang di
 * header/footer tetap hidup karena berada di layout yang tidak berganti.
 */
export function PageTransition() {
  const pathname = usePathname();

  return (
    <div
      key={pathname}
      className="nh-page-veil pointer-events-none fixed inset-0 z-[70] grid place-items-center bg-ivory/95"
      aria-hidden="true"
    >
      <AnimatedRoosterLogo variant="icon" size="lg" tone="dark" decorative />
    </div>
  );
}
