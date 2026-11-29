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
    <div className="mx-auto grid w-full max-w-[1440px] gap-0 lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="min-w-0 bg-charcoal px-4 py-8 text-beige lg:min-h-screen">
        <div className="px-3">
          <p className="text-sm uppercase tracking-[0.12em] text-beige/60">Panel administrasi</p>
          <AnimatedRoosterLogo variant="full" size="sm" tone="light" className="mt-3 text-white" />
        </div>
        <nav
          aria-label="Navigasi administrasi"
          className="mt-8 flex max-w-full min-w-0 gap-2 overflow-x-auto lg:block lg:space-y-1 lg:overflow-visible"
        >
          {ADMIN_LINKS.map(({ href, label }) => {
            const Icon = ICONS[href] ?? LayoutDashboard;
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "inline-flex min-h-12 shrink-0 items-center gap-3 rounded-[2px] px-4 text-sm transition-colors",
                  active
                    ? "border-l-2 border-gold bg-charcoal-deep text-white"
                    : "border-l-2 border-transparent text-beige/70 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon size={18} strokeWidth={1.5} aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-10 hidden border-t border-white/10 px-3 pt-6 text-sm leading-6 text-beige/60 lg:block">
          <p>Operasional hotel</p>
          <p>Kelola reservasi, pembayaran, dan katalog kamar.</p>
        </div>
      </aside>

      <div className="min-w-0 bg-ivory">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-white px-6 py-4 lg:px-10">
          <nav aria-label="Rute halaman" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              {crumbs.map((crumb, index) => (
                <li key={`${crumb.href}-${index}`} className="flex items-center gap-2">
                  {index > 0 && <ChevronRight size={16} strokeWidth={1.5} aria-hidden />}
                  {index === crumbs.length - 1 ? (
                    <span aria-current="page" className="font-medium text-charcoal">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link href={crumb.href} className="transition-colors hover:text-charcoal">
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
              className="inline-flex min-h-12 items-center gap-2 rounded-[2px] border border-line px-4 text-sm text-ink-secondary transition-colors hover:border-charcoal hover:text-charcoal"
            >
              <Search size={17} strokeWidth={1.5} aria-hidden />
              <span>Cari halaman</span>
              <kbd className="rounded border border-line px-1.5 py-0.5 text-sm text-ink-muted">⌘K</kbd>
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-sm text-ink-muted">Masuk sebagai</p>
              <p className="text-sm font-medium text-charcoal">{user.name}</p>
            </div>
          </div>
        </header>
        <div className="px-6 py-10 lg:px-10">{children}</div>
      </div>

      <CommandPalette
        key={paletteOpen ? "palette-open" : "palette-closed"}
        open={paletteOpen}
        onClose={closePalette}
      />
    </div>
  );
}
