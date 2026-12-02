"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { SiteFooterGarden } from "@/components/site-footer-garden";
import type { User } from "@/lib/api/types";
import { site } from "@/lib/site";

export function SiteFooter({ user }: { user: User | null }) {
  const pathname = usePathname();
  const isAuthPage = pathname === "/login" || pathname === "/register";

  return (
    <footer className="border-t border-line bg-charcoal text-beige">
      <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-6 py-16 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-5">
          <AnimatedRoosterLogo variant="full" size="md" tone="light" className="text-white" />
          <p className="mt-6 max-w-sm text-sm leading-7 text-beige/70">
            Hotel butik untuk perjalanan yang tenang: kamar terkurasi, reservasi jelas, dan layanan yang mengerti kapan harus hadir dan kapan memberi ruang.
          </p>
        </div>
        <div className="lg:col-span-4">
          <p className="text-sm uppercase tracking-[0.14em] text-gold">Kontak</p>
          <p className="mt-5 text-sm leading-7 text-beige/80">{site.address}</p>
          <p className="mt-2 text-sm tabular-nums text-beige/80">{site.phone}</p>
        </div>
        <nav aria-label="Navigasi kaki halaman" className="flex flex-col gap-3 lg:col-span-3">
          <p className="text-sm uppercase tracking-[0.14em] text-gold">Jelajahi</p>
          <Link href="/rooms" className="inline-flex min-h-12 items-center text-sm text-beige/80 hover:text-white">
            Lihat kamar
          </Link>
          {user?.role !== "ADMIN" && (
            <Link href="/booking" className="inline-flex min-h-12 items-center text-sm text-beige/80 hover:text-white">
              Pesan kamar
            </Link>
          )}
          {user?.role === "ADMIN" ? (
            <Link href="/admin" className="inline-flex min-h-12 items-center text-sm text-beige/80 hover:text-white">
              Panel Admin
            </Link>
          ) : user ? (
            <Link href="/my-bookings" className="inline-flex min-h-12 items-center text-sm text-beige/80 hover:text-white">
              Reservasi saya
            </Link>
          ) : isAuthPage ? null : (
            <>
              <Link href="/login" className="inline-flex min-h-12 items-center text-sm text-beige/80 hover:text-white">
                Masuk
              </Link>
              <Link href="/register" className="inline-flex min-h-12 items-center text-sm text-beige/80 hover:text-white">
                Daftar
              </Link>
            </>
          )}
        </nav>
      </div>
      <div className="mx-auto w-full max-w-[1440px] px-6 pb-10 lg:px-10">
        <SiteFooterGarden />
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1440px] px-6 py-5 text-sm tracking-[0.04em] text-beige/50 lg:px-10">
          © {new Date().getFullYear()} {site.name}. Seluruh hak dilindungi.
        </p>
      </div>
    </footer>
  );
}
