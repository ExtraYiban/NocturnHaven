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
import { ADMIN_LINKS, breadcrumbsFor } from "@/lib/admin-nav";
import { site } from "@/lib/site";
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
      <aside className="bg-navy px-4 py-8 text-white lg:min-h-screen">
        <div className="px-3">
          <p className="text-xs text-slate-400">Panel administrasi</p>
          <p className="signature-rule mt-2 font-display text-xl text-gold">{site.name}</p>
        </div>
        <nav
          aria-label="Navigasi administrasi"
          className="mt-8 flex gap-2 overflow-x-auto lg:block lg:space-y-1 lg:overflow-visible"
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
                  "inline-flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-4 text-sm transition-colors",
                  active
                    ? "border-l-2 border-gold bg-navy-deep text-white"
                    : "border-l-2 border-transparent text-slate-300 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon size={18} strokeWidth={1.5} aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-10 hidden border-t border-white/10 px-3 pt-6 text-xs leading-6 text-slate-400 lg:block">
          <p>Operasional hotel</p>
          <p>Kelola reservasi, pembayaran, dan katalog kamar.</p>
        </div>
      </aside>

      <div className="min-w-0 bg-slate-canvas">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-line bg-surface px-6 py-4 lg:px-10">
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              {crumbs.map((crumb, index) => (
                <li key={`${crumb.href}-${index}`} className="flex items-center gap-2">
                  {index > 0 && <ChevronRight size={14} strokeWidth={1.5} aria-hidden />}
                  {index === crumbs.length - 1 ? (
                    <span aria-current="page" className="font-medium text-navy">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link href={crumb.href} className="transition-colors hover:text-navy">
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
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-line px-4 text-sm text-slate-600 transition-colors hover:border-navy hover:text-navy"
            >
              <Search size={17} strokeWidth={1.5} aria-hidden />
              <span>Cari halaman</span>
              <kbd className="rounded border border-slate-line px-1.5 py-0.5 text-[10px] text-slate-500">⌘K</kbd>
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-[11px] text-slate-500">Masuk sebagai</p>
              <p className="text-sm font-medium text-navy">{user.name}</p>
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
