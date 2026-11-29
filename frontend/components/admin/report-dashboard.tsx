"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BedDouble,
  CalendarCheck,
  ChartNoAxesCombined,
  ClipboardList,
  CreditCard,
} from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import type { Booking } from "@/lib/api/types";
import { formatDateShort, formatIDR } from "@/lib/format";

const QUICK_LINKS: { href: string; label: string; detail: string; icon: LucideIcon }[] = [
  {
    href: "/admin/payments?status=PENDING_VERIFICATION",
    label: "Verifikasi pembayaran",
    detail: "Periksa bukti yang masuk",
    icon: CreditCard,
  },
  {
    href: "/admin/bookings?status=CONFIRMED",
    label: "Antrean check-in",
    detail: "Tamu yang dikonfirmasi",
    icon: CalendarCheck,
  },
  {
    href: "/admin/rooms?status=DIRTY",
    label: "Kamar perlu dibersihkan",
    detail: "Hasil check-out terbaru",
    icon: BedDouble,
  },
  {
    href: "/admin/reports",
    label: "Laporan operasional",
    detail: "Grafik dan ekspor CSV",
    icon: ChartNoAxesCombined,
  },
];

function actionTarget(booking: Booking): { href: string; label: string } {
  if (booking.status === "PENDING_PAYMENT") {
    return {
      href: "/admin/payments?status=PENDING_VERIFICATION",
      label: "Verifikasi pembayaran",
    };
  }
  if (booking.status === "CONFIRMED") {
    return {
      href: "/admin/bookings?status=CONFIRMED",
      label: "Proses check-in",
    };
  }
  return {
    href: "/admin/bookings?status=CHECKED_IN",
    label: "Pantau menginap",
  };
}

export function ReportDashboard() {
  const summary = useQuery({ queryKey: ["admin-report"], queryFn: () => api.report() });
  const actionsQuery = useQuery({
    queryKey: ["admin-needing-action"],
    queryFn: () => api.adminNeedingAction(),
  });
  const recentQuery = useQuery({
    queryKey: ["admin-recent-bookings"],
    queryFn: () => api.adminBookings({ page: 1, page_size: 5 }),
  });
  const roomsQuery = useQuery({ queryKey: ["admin-rooms"], queryFn: () => api.adminRooms() });

  const summaryData = summary.data;
  const activeBookings = summaryData
    ? Object.entries(summaryData.bookings)
        .filter(([status]) => status !== "CANCELLED")
        .reduce((total, [, count]) => total + count, 0)
    : null;
  const pendingCount = actionsQuery.data
    ? actionsQuery.data.filter((booking) => booking.payment?.status === "PENDING_VERIFICATION").length
    : null;
  const dirtyRooms = summaryData ? summaryData.rooms.DIRTY + summaryData.rooms.MAINTENANCE : null;
  const roomsNeedingAction = (roomsQuery.data ?? []).filter(
    (room) => room.status === "DIRTY" || room.status === "MAINTENANCE",
  );

  const kpis: { label: string; value: string; href: string; icon: LucideIcon }[] = [
    {
      label: "Reservasi aktif",
      value: activeBookings === null ? "—" : String(activeBookings),
      href: "/admin/bookings",
      icon: CalendarCheck,
    },
    {
      label: "Perlu verifikasi",
      value: pendingCount === null ? "—" : String(pendingCount),
      href: "/admin/payments?status=PENDING_VERIFICATION",
      icon: CreditCard,
    },
    {
      label: "Pendapatan terverifikasi",
      value: summaryData ? formatIDR(summaryData.payments.verified_total) : "—",
      href: "/admin/reports",
      icon: ChartNoAxesCombined,
    },
    {
      label: "Kamar perlu tindakan",
      value: dirtyRooms === null ? "—" : String(dirtyRooms),
      href: "/admin/rooms?status=DIRTY",
      icon: BedDouble,
    },
  ];

  return (
    <div>
      <p className="text-sm text-slate-500">Administrasi</p>
      <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Ringkasan operasional</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-600">
        Kondisi reservasi, pembayaran, dan kamar hotel hari ini. Setiap angka menaut ke daftar yang dapat ditindaklanjuti.
      </p>

      {summary.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(summary.error)} onRetry={() => void summary.refetch()} />
        </div>
      )}

      <section aria-label="Indikator utama" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="rounded-xl border-t-4 border-navy-deep bg-surface p-5 transition-colors hover:border-gold"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">{label}</p>
              <Icon size={18} strokeWidth={1.5} className="text-navy" aria-hidden />
            </div>
            <p className="mt-4 font-display text-2xl tabular-nums text-navy sm:text-3xl">{value}</p>
            <p aria-live="polite" className="sr-live">
              {summary.isPending ? "Memuat indikator utama" : ""}
            </p>
          </Link>
        ))}
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-slate-line bg-surface p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-navy">Reservasi terbaru</h2>
              <p className="mt-1 text-sm text-slate-600">Lima reservasi yang paling baru dibuat.</p>
            </div>
            <Link href="/admin/bookings" className="inline-flex min-h-11 items-center gap-2 text-navy underline underline-offset-4">
              Semua reservasi <ArrowRight size={16} strokeWidth={1.5} aria-hidden />
            </Link>
          </div>
          <div className="mt-6">
            {recentQuery.isPending && <LoadingState label="Memuat reservasi terbaru" />}
            {recentQuery.isError && (
              <ErrorState message={errorMessage(recentQuery.error)} onRetry={() => void recentQuery.refetch()} />
            )}
            {recentQuery.isSuccess && recentQuery.data.items.length === 0 && (
              <EmptyState title="Belum ada reservasi" description="Reservasi baru akan muncul di sini." />
            )}
            {recentQuery.data && recentQuery.data.items.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-slate-line">
                <table className="w-full min-w-[600px] border-collapse text-sm">
                  <thead className="bg-slate-canvas text-left text-xs text-slate-500">
                    <tr>
                      <th scope="col" className="px-3 py-3 font-medium">Reservasi</th>
                      <th scope="col" className="px-3 py-3 font-medium">Tamu</th>
                      <th scope="col" className="px-3 py-3 font-medium">Check-in</th>
                      <th scope="col" className="px-3 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentQuery.data.items.map((booking) => (
                      <tr key={booking.id} className="border-t border-slate-line">
                        <td className="px-3 py-3">
                          <Link href={`/bookings/${booking.id}`} className="font-medium text-navy underline underline-offset-4">
                            #{booking.id}
                          </Link>
                          <p className="mt-1 text-xs text-slate-500">Kamar {booking.room.room_number}</p>
                        </td>
                        <td className="px-3 py-3 text-slate-700">{booking.guest_name || `Tamu #${booking.guest_id}`}</td>
                        <td className="px-3 py-3 tabular-nums text-slate-600">
                          {formatDateShort(booking.check_in_date)}
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={booking.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-line bg-surface p-6 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-navy">Kondisi kamar</h2>
              <p className="mt-1 text-sm text-slate-600">Kamar yang perlu tindak lanjut.</p>
            </div>
            <Link href="/admin/rooms" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
              Kelola kamar
            </Link>
          </div>
          <div className="mt-6">
            {roomsQuery.isPending && <LoadingState label="Memuat kondisi kamar" />}
            {roomsQuery.isError && (
              <ErrorState message={errorMessage(roomsQuery.error)} onRetry={() => void roomsQuery.refetch()} />
            )}
            {roomsQuery.isSuccess && roomsNeedingAction.length === 0 && (
              <EmptyState title="Semua kamar bersih" description="Tidak ada kamar kotor atau dalam perawatan." />
            )}
            {roomsNeedingAction.length > 0 && (
              <ul className="grid gap-3 sm:grid-cols-2">
                {roomsNeedingAction.map((room) => (
                  <li key={room.id}>
                    <Link
                      href={`/admin/rooms?status=${room.status}`}
                      className="block rounded-lg border border-slate-line bg-slate-canvas p-4 transition-colors hover:border-navy"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-navy">Kamar {room.room_number}</p>
                        <StatusBadge status={room.status} />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">{room.room_type_name}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-slate-line bg-surface p-6">
        <div className="flex flex-wrap items-center gap-3">
          <ClipboardList size={18} strokeWidth={1.5} className="text-navy" aria-hidden />
          <h2 className="font-display text-xl text-navy">Akses cepat</h2>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_LINKS.map(({ href, label, detail, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-20 items-start gap-3 rounded-lg border border-slate-line bg-slate-canvas p-4 transition-colors hover:border-navy"
            >
              <Icon size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-navy" aria-hidden />
              <span>
                <span className="block text-sm font-medium text-navy">{label}</span>
                <span className="mt-1 block text-xs text-slate-500">{detail}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border-t-4 border-navy-deep bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-navy">Perlu tindakan</h2>
            <p className="mt-1 text-sm text-slate-600">
              Pembayaran menunggu verifikasi, kedatangan hari ini, dan tamu yang sedang menginap.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/admin/payments?status=PENDING_VERIFICATION" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
              Pembayaran pending
            </Link>
            <Link href="/admin/bookings?status=CONFIRMED" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
              Siap check-in
            </Link>
            <Link href="/admin/rooms?status=DIRTY" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
              Kamar perlu dibersihkan
            </Link>
          </div>
        </div>

        <div className="mt-6">
          {actionsQuery.isPending && <LoadingState label="Memuat daftar perlu tindakan" />}
          {actionsQuery.isError && (
            <ErrorState message={errorMessage(actionsQuery.error)} onRetry={() => void actionsQuery.refetch()} />
          )}
          {actionsQuery.isSuccess && actionsQuery.data.length === 0 && (
            <EmptyState
              title="Tidak ada tindakan mendesak"
              description="Seluruh pembayaran tertunda, check-in hari ini, dan tamu menginap sudah tertangani."
            />
          )}
          {actionsQuery.data && actionsQuery.data.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-line">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead className="bg-slate-canvas text-left text-xs text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Reservasi</th>
                    <th scope="col" className="px-4 py-3 font-medium">Tamu</th>
                    <th scope="col" className="px-4 py-3 font-medium">Tanggal</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Tindak lanjut</th>
                  </tr>
                </thead>
                <tbody>
                  {actionsQuery.data.map((booking) => {
                    const target = actionTarget(booking);
                    return (
                      <tr key={booking.id} className="border-t border-slate-line">
                        <td className="px-4 py-3">
                          <Link href={`/bookings/${booking.id}`} className="font-medium text-navy underline underline-offset-4">
                            #{booking.id}
                          </Link>
                          <p className="mt-1 text-xs text-slate-500">Kamar {booking.room.room_number}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{booking.guest_name || `Tamu #${booking.guest_id}`}</td>
                        <td className="px-4 py-3 tabular-nums text-slate-600">
                          {formatDateShort(booking.check_in_date)} — {formatDateShort(booking.check_out_date)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <StatusBadge status={booking.status} />
                            {booking.payment && <StatusBadge status={booking.payment.status} />}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link href={target.href} className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
                            {target.label}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <p className="sr-live" aria-live="polite">
        {summary.isPending ? "Memuat ringkasan operasional" : "Ringkasan operasional siap"}
      </p>
    </div>
  );
}
