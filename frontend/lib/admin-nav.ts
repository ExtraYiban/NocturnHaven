export const ADMIN_LINKS = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/users", label: "Pengguna" },
  { href: "/admin/room-types", label: "Tipe kamar" },
  { href: "/admin/rooms", label: "Kamar" },
  { href: "/admin/bookings", label: "Reservasi" },
  { href: "/admin/payments", label: "Pembayaran" },
  { href: "/admin/reports", label: "Laporan" },
] as const;

const LABELS: Record<string, string> = Object.fromEntries(
  ADMIN_LINKS.map((link) => [link.href, link.label]),
);

export interface Crumb {
  href: string;
  label: string;
}

export function breadcrumbsFor(pathname: string | null): Crumb[] {
  const parts = (pathname ?? "/admin").split("/").filter(Boolean);
  if (parts[0] !== "admin") return [{ href: "/admin", label: "Administrasi" }];

  const crumbs: Crumb[] = [{ href: "/admin", label: "Administrasi" }];
  let href = "/admin";
  for (const part of parts.slice(1)) {
    href += `/${part}`;
    const label =
      LABELS[href] ??
      (/^\d+$/.test(part) ? `Detail #${part}` : decodeURIComponent(part).replace(/-/g, " "));
    crumbs.push({ href, label });
  }
  return crumbs;
}
