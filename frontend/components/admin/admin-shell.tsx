"use client";

import {
  BedDouble,
  CalendarCheck,
  ChartNoAxesCombined,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  Search,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

import { CommandPalette } from "@/components/admin/command-palette";
import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { ADMIN_LINKS, breadcrumbsFor } from "@/lib/admin-nav";
import type { User } from "@/lib/api/types";

const ICONS: Record<string, LucideIcon> = {
  "/admin": LayoutDashboard,
  "/admin/users": Users,
  "/admin/room-types": LayoutGrid,
  "/admin/rooms": BedDouble,
  "/admin/bookings": CalendarCheck,
  "/admin/payments": CreditCard,
  "/admin/reports": ChartNoAxesCombined,
};

export function AdminShell({ children, user }: { children: React.ReactNode; user: User }) {
  const pathname = usePathname();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const crumbs = breadcrumbsFor(pathname);

  const closePalette = () => {
    setPaletteOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="mx-auto grid min-h-[calc(100vh-77px)] w-full max-w-[1440px] gap-0 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-white/10 bg-charcoal text-beige lg:border-b-0 lg:border-r lg:border-white/10">
        <div className="px-4 py-3 lg:sticky lg:top-[77px] lg:max-h-[calc(100vh-77px)] lg:overflow-y-auto lg:px-5 lg:py-7">
          <div className="hidden items-center gap-2.5 border-b border-white/10 px-1.5 pb-5 lg:flex">
            <AnimatedRoosterLogo variant="icon" size={32} tone="light" decorative className="shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium leading-snug tracking-[0.02em] text-white">
                Panel Administrasi
              </p>
              <p className="text-sm leading-snug text-beige/65">Operasional hotel</p>
            </div>
          </div>

          <nav
            aria-label="Navigasi administrasi"
            className="flex max-w-full min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mt-6 lg:block lg:space-y-1 lg:overflow-visible"
          >
            {ADMIN_LINKS.map(({ href, label }) => {
              const Icon = ICONS[href] ?? LayoutDashboard;
              const active =
                href === "/admin"
                  ? pathname === "/admin"
                  : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "inline-flex min-h-12 shrink-0 items-center gap-3 whitespace-nowrap rounded-[2px] px-3.5 text-sm transition-colors lg:w-full lg:px-4",
                    active
                      ? "border-b-2 border-gold bg-white/[0.08] font-medium text-white lg:border-b-0 lg:border-l-2"
                      : "border-b-2 border-transparent text-beige/75 hover:bg-white/[0.04] hover:text-white lg:border-b-0 lg:border-l-2",
                  )}
                >
                  <Icon size={18} strokeWidth={1.5} className="shrink-0" aria-hidden />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 hidden border-t border-white/10 px-2 pt-5 text-sm leading-6 text-beige/65 lg:block">
            <p className="font-medium text-beige/85">Meja resepsionis</p>
            <p className="mt-1">Kelola reservasi, verifikasi pembayaran, dan pantau kesiapan kamar.</p>
          </div>
        </div>
      </aside>

      <div className="min-w-0 bg-ivory">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-5 py-3.5 sm:px-6 lg:px-10">
          <nav aria-label="Rute halaman" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
              {crumbs.map((crumb, index) => (
                <li key={`${crumb.href}-${index}`} className="flex items-center gap-1.5">
                  {index > 0 && <ChevronRight size={16} strokeWidth={1.5} className="shrink-0" aria-hidden />}
                  {index === crumbs.length - 1 ? (
                    <span aria-current="page" className="font-medium text-charcoal">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link href={crumb.href} className="inline-flex min-h-12 items-center transition-colors hover:text-charcoal">
                      {crumb.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <div className="flex items-center gap-4">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Buka palet perintah (⌘K)"
              className="inline-flex min-h-12 items-center gap-2.5 rounded-[2px] border border-line bg-ivory/60 px-3.5 text-sm text-charcoal transition-colors hover:border-gold hover:bg-white"
            >
              <Search size={17} strokeWidth={1.5} className="text-ink-muted" aria-hidden />
              <span>Cari halaman</span>
              <kbd className="hidden rounded-[2px] border border-line bg-white px-1.5 py-0.5 font-mono text-sm text-ink-muted sm:inline-block">⌘K</kbd>
            </button>
            <div className="hidden border-l border-line pl-4 text-right sm:block">
              <p className="text-sm text-ink-muted">Masuk sebagai</p>
              <p className="text-sm font-medium text-charcoal">{user.name}</p>
            </div>
          </div>
        </header>
        <div className="px-5 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </div>

      <CommandPalette
        key={paletteOpen ? "palette-open" : "palette-closed"}
        open={paletteOpen}
        onClose={closePalette}
      />
    </div>
  );
}
