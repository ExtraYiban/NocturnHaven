"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { LogoutButton } from "@/components/auth/logout-button";
import { useSite } from "@/components/providers";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { User } from "@/lib/api/types";

interface NavItem {
  href: string;
  label: string;
}

export function SiteHeaderNav({ user }: { user: User | null }) {
  const pathname = usePathname();
  const site = useSite();
  const [menuOpen, setMenuOpen] = useState(false);
  const isAuthPage = pathname === "/login" || pathname === "/register";

  const items: NavItem[] = [
    { href: "/rooms", label: "Kamar" },
    ...(user?.role === "GUEST" ? [{ href: "/my-bookings", label: "Reservasi Saya" }] : []),
    ...(user?.role === "ADMIN" ? [{ href: "/admin", label: "Panel Admin" }] : []),
  ];

  const isActive = (href: string) => {
    const aliases = href === "/my-bookings" ? [href, "/bookings"] : [href];
    return aliases.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  };

  const linkClass = (href: string) =>
    `inline-flex min-h-12 items-center border-b text-base tracking-[0.04em] transition-colors ${
      isActive(href)
        ? "border-gold text-charcoal"
        : "border-transparent text-ink-muted hover:border-gold hover:text-charcoal"
    }`;

  return (
    <>
      <nav aria-label="Navigasi utama" className="ml-auto hidden items-center gap-9 lg:flex">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className={linkClass(item.href)}>
            {item.label}
          </Link>
        ))}
        {user?.role !== "ADMIN" && (
          <Button asChild size="sm" variant="outline" className="ml-2">
            <Link href="/booking">Pesan kamar</Link>
          </Button>
        )}
        {user ? (
          <div className="flex items-center gap-4 border-l border-line pl-7">
            <span className="hidden text-sm text-ink-muted xl:inline">{user.name}</span>
            <LogoutButton />
          </div>
        ) : isAuthPage ? null : (
          <div className="flex items-center gap-5 border-l border-line pl-7">
            <Link href="/login" className={linkClass("/login")}>
              Masuk
            </Link>
            <Link href="/register" className={linkClass("/register")}>
              Daftar
            </Link>
          </div>
        )}
      </nav>

      <div className="ml-auto lg:hidden">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Buka menu navigasi">
              <Menu size={20} strokeWidth={1.5} aria-hidden />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[min(20rem,88vw)] border-line bg-white p-0">
            <SheetHeader className="border-b border-line px-6 py-6 text-left">
              <SheetTitle className="text-charcoal">
                <AnimatedRoosterLogo variant="full" size="sm" siteName={site.name} />
              </SheetTitle>
            </SheetHeader>
            <nav aria-label="Navigasi seluler" className="flex flex-col gap-1 px-6 py-6">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="min-h-12 border-b border-line py-3 text-base text-charcoal"
                >
                  {item.label}
                </Link>
              ))}
              {!user && !isAuthPage && (
                <>
                  <Link href="/login" onClick={() => setMenuOpen(false)} className="min-h-12 border-b border-line py-3 text-base text-charcoal">
                    Masuk
                  </Link>
                  <Link href="/register" onClick={() => setMenuOpen(false)} className="min-h-12 border-b border-line py-3 text-base text-charcoal">
                    Daftar
                  </Link>
                </>
              )}
              {user?.role !== "ADMIN" && (
                <Button
                  asChild
                  variant="outline"
                  className="mt-6 w-full"
                  onClick={() => setMenuOpen(false)}
                >
                  <Link href="/booking">Pesan kamar</Link>
                </Button>
              )}
              {user && (
                <div className="mt-4">
                  <LogoutButton />
                </div>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
