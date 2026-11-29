"use client";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";

/**
 * Tirai krem singkat saat aplikasi dimuat. Overlay tidak menerima klik dan
 * tidak diumumkan pembaca layar; navigasi berikutnya langsung memakai halaman
 * yang sudah disiapkan Next.js tanpa menunggu tirai.
 */
export function PageTransition() {
  return (
    <div
      className="nh-page-veil pointer-events-none fixed inset-0 z-[70] grid place-items-center bg-ivory/95"
      aria-hidden="true"
    >
      <AnimatedRoosterLogo variant="icon" size="lg" tone="dark" decorative />
    </div>
  );
}
