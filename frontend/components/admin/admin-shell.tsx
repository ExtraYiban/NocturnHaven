"use client";

import {
  BedDouble,
  CalendarCheck,
  CreditCard,
  LayoutDashboard,
  Users,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

import { site } from "@/lib/site";

const NAVIGATION = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/room-types", label: "Tipe kamar", icon: BedDouble },
  { href: "/admin/rooms", label: "Kamar", icon: CalendarCheck },
  { href: "/admin/bookings", label: "Reservasi", icon: WalletCards },
  { href: "/admin/payments", label: "Pembayaran", icon: CreditCard },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-0 lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="bg-navy px-4 py-8 text-white lg:min-h-[calc(100vh-9rem)]">
        <div className="px-3">
          <p className="text-xs text-slate-400">Panel administrasi</p>
          <p className="signature-rule mt-2 font-display text-xl text-gold">{site.name}</p>
        </div>
        <nav aria-label="Navigasi administrasi" className="mt-8 flex gap-2 overflow-x-auto lg:block lg:space-y-1 lg:overflow-visible">
          {NAVIGATION.map(({ href, label, icon: Icon }) => {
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

      <div className="min-w-0 bg-slate-canvas px-6 py-10 lg:px-10">{children}</div>
    </div>
  );
}
