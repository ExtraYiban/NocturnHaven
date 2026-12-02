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
import { roomTypeName } from "@/lib/labels";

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
      <p className="text-sm text-ink-muted">Administrasi</p>
      <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Ringkasan operasional</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-ink-secondary">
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
            className="group rounded-[2px] border border-line border-t-2 border-t-gold bg-white p-5 transition-colors hover:border-charcoal/40 hover:border-t-gold"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-ink-muted">{label}</p>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[2px] border border-line bg-ivory text-charcoal transition-colors group-hover:border-gold">
                <Icon size={17} strokeWidth={1.5} aria-hidden />
              </span>
            </div>
            <p className="mt-4 font-serif text-2xl leading-tight tabular-nums text-charcoal">{value}</p>
            <p aria-live="polite" className="sr-live">
              {summary.isPending ? "Memuat indikator utama" : ""}
            </p>
          </Link>
        ))}
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        <section className="min-w-0 rounded-[2px] border border-line bg-white p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl text-charcoal">Reservasi terbaru</h2>
              <p className="mt-1 text-sm text-ink-secondary">Lima reservasi yang paling baru dibuat.</p>
            </div>
            <Link href="/admin/bookings" className="inline-flex min-h-12 items-center gap-2 text-sm text-charcoal underline underline-offset-4">
              Semua reservasi <ArrowRight size={17} strokeWidth={1.5} aria-hidden />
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
              <div className="overflow-x-auto rounded-[2px] border border-line">
                <table className="w-full border-collapse text-sm">
                  <thead className="border-b border-line bg-ivory text-left text-sm text-ink-muted">
                    <tr>
                      <th scope="col" className="px-3 py-3 font-medium">Reservasi</th>
                      <th scope="col" className="px-3 py-3 font-medium">Tamu</th>
                      <th scope="col" className="px-3 py-3 font-medium">Check-in</th>
                      <th scope="col" className="px-3 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentQuery.data.items.map((booking) => (
                      <tr key={booking.id} className="border-t border-line first:border-t-0">
                        <td className="whitespace-nowrap px-3 py-3">
                          <Link href={`/bookings/${booking.id}`} className="inline-flex min-h-12 items-center font-medium text-charcoal underline underline-offset-4">
                            #{booking.id}
                          </Link>
                          <p className="text-sm text-ink-muted">Kamar {booking.room.room_number}</p>
                        </td>
                        <td className="px-3 py-3 text-charcoal-soft">{booking.guest_name || `Tamu #${booking.guest_id}`}</td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-secondary">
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

        <section className="min-w-0 rounded-[2px] border border-line bg-white p-6 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl text-charcoal">Kondisi kamar</h2>
              <p className="mt-1 text-sm text-ink-secondary">Kamar yang perlu tindak lanjut.</p>
            </div>
            <Link href="/admin/rooms" className="inline-flex min-h-12 items-center text-sm text-charcoal underline underline-offset-4">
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
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                {roomsNeedingAction.map((room) => (
                  <li key={room.id} className="min-w-0">
                    <Link
                      href={`/admin/rooms?status=${room.status}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-line bg-ivory/70 p-4 transition-colors hover:border-charcoal hover:bg-ivory"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-charcoal">Kamar {room.room_number}</p>
                        <p className="mt-0.5 text-sm text-ink-muted">{roomTypeName(room.room_type_name)}</p>
                      </div>
                      <StatusBadge status={room.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-[2px] border border-line bg-white p-6">
        <div className="flex flex-wrap items-center gap-3">
          <ClipboardList size={18} strokeWidth={1.5} className="text-charcoal" aria-hidden />
          <h2 className="font-serif text-xl text-charcoal">Akses cepat</h2>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_LINKS.map(({ href, label, detail, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex min-h-20 items-start gap-3.5 rounded-[2px] border border-line bg-ivory/60 p-4 transition-colors hover:border-gold hover:bg-white"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[2px] border border-line bg-white text-charcoal transition-colors group-hover:border-gold">
                <Icon size={18} strokeWidth={1.5} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-charcoal">{label}</span>
                <span className="mt-1 block text-sm text-ink-muted">{detail}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-[2px] border border-line border-t-2 border-t-gold bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl text-charcoal">Perlu tindakan</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Pembayaran menunggu verifikasi, kedatangan hari ini, dan tamu yang sedang menginap.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 text-sm">
            <Link
              href="/admin/payments?status=PENDING_VERIFICATION"
              className="inline-flex min-h-12 items-center rounded-[2px] border border-line bg-ivory/60 px-3.5 text-charcoal transition-colors hover:border-charcoal hover:bg-white"
            >
              Pembayaran pending
            </Link>
            <Link
              href="/admin/bookings?status=CONFIRMED"
              className="inline-flex min-h-12 items-center rounded-[2px] border border-line bg-ivory/60 px-3.5 text-charcoal transition-colors hover:border-charcoal hover:bg-white"
            >
              Siap check-in
            </Link>
            <Link
              href="/admin/rooms?status=DIRTY"
              className="inline-flex min-h-12 items-center rounded-[2px] border border-line bg-ivory/60 px-3.5 text-charcoal transition-colors hover:border-charcoal hover:bg-white"
            >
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
            <div className="overflow-x-auto rounded-[2px] border border-line">
              <table className="w-full min-w-[680px] border-collapse text-sm">
                <thead className="border-b border-line bg-ivory text-left text-sm text-ink-muted">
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
                      <tr key={booking.id} className="border-t border-line first:border-t-0">
                        <td className="whitespace-nowrap px-4 py-3">
                          <Link href={`/bookings/${booking.id}`} className="inline-flex min-h-12 items-center font-medium text-charcoal underline underline-offset-4">
                            #{booking.id}
                          </Link>
                          <p className="text-sm text-ink-muted">Kamar {booking.room.room_number}</p>
                        </td>
                        <td className="px-4 py-3 text-charcoal-soft">{booking.guest_name || `Tamu #${booking.guest_id}`}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-secondary">
                          {formatDateShort(booking.check_in_date)} — {formatDateShort(booking.check_out_date)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <StatusBadge status={booking.status} />
                            {booking.payment && <StatusBadge status={booking.payment.status} />}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Link href={target.href} className="inline-flex min-h-12 items-center font-medium text-charcoal underline underline-offset-4 hover:text-gold-ink">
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
