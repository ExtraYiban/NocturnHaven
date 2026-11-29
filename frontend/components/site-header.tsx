import Link from "next/link";

import { LogoutButton } from "@/components/auth/logout-button";
import { currentUser } from "@/lib/api/server";
import { site } from "@/lib/site";

export async function SiteHeader() {
  const user = await currentUser();

  return (
    <header className="border-b border-slate-line bg-white">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-8 px-6">
        <Link href="/" className="flex items-center gap-3 text-navy" aria-label={`${site.name}, beranda`}>
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-slate-line bg-slate-canvas font-display text-lg text-navy">
            N
          </span>
          <span className="font-display text-xl">{site.name}</span>
        </Link>

        <nav aria-label="Navigasi utama" className="ml-auto flex items-center gap-6 text-sm">
          <Link href="/rooms" className="min-h-11 px-1 text-slate-600 transition-colors hover:text-navy">
            Kamar
          </Link>
          {user?.role === "GUEST" && (
            <Link href="/bookings" className="min-h-11 px-1 text-slate-600 transition-colors hover:text-navy">
              Reservasi Saya
            </Link>
          )}
          {user?.role === "ADMIN" && (
            <Link href="/admin" className="min-h-11 px-1 text-slate-600 transition-colors hover:text-navy">
              Panel Admin
            </Link>
          )}
          {user ? (
            <div className="flex items-center gap-4 border-l border-slate-line pl-6">
              <span className="hidden text-slate-500 sm:inline">{user.name}</span>
              <LogoutButton />
            </div>
          ) : (
            <>
              <Link href="/login" className="min-h-11 px-1 text-slate-600 transition-colors hover:text-navy">
                Masuk
              </Link>
              <Link href="/register" className="min-h-11 px-1 text-slate-600 transition-colors hover:text-navy">
                Daftar
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
