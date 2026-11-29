"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import type { Booking } from "@/lib/api/types";
import { formatDateShort, formatIDR, statusLabel } from "@/lib/format";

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
  const query = useQuery({ queryKey: ["admin-report"], queryFn: () => api.report() });
  const actionsQuery = useQuery({
    queryKey: ["admin-needing-action"],
    queryFn: () => api.adminNeedingAction(),
  });

  return (
    <div>
      <p className="text-sm text-slate-500">Administrasi</p>
      <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Ringkasan operasional</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-600">
        Kondisi reservasi, pembayaran, kamar hotel, dan daftar yang memerlukan tindak lanjut.
      </p>

      {query.isPending && <div className="mt-8"><LoadingState label="Memuat laporan" /></div>}
      {query.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}

      {query.data && (
        <>
          <section className="mt-8 rounded-xl border-t-4 border-navy-deep bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl text-navy">Reservasi</h2>
              <Link href="/admin/bookings" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
                Lihat reservasi
              </Link>
            </div>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {Object.entries(query.data.bookings).map(([status, count]) => (
                <Link
                  key={status}
                  href={`/admin/bookings?status=${status}`}
                  className="rounded-lg border border-slate-line bg-slate-canvas p-4 transition-colors hover:border-navy"
                >
                  <dt className="text-xs text-slate-500">{statusLabel(status)}</dt>
                  <dd className="mt-2 font-display text-2xl tabular-nums text-navy">{count}</dd>
                </Link>
              ))}
            </dl>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border-t-4 border-navy-deep bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl text-navy">Pembayaran terverifikasi</h2>
                <Link href="/admin/payments?status=PENDING_VERIFICATION" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
                  Antrean verifikasi
                </Link>
              </div>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-line bg-slate-canvas p-4">
                  <dt className="text-xs text-slate-500">Jumlah transaksi</dt>
                  <dd className="mt-2 font-display text-2xl tabular-nums text-navy">
                    {query.data.payments.verified_count}
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-line bg-slate-canvas p-4">
                  <dt className="text-xs text-slate-500">Total diterima</dt>
                  <dd className="mt-2 font-display text-2xl tabular-nums text-navy">
                    {formatIDR(query.data.payments.verified_total)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-xl border-t-4 border-navy-deep bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl text-navy">Kondisi kamar</h2>
                <Link href="/admin/rooms" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
                  Kelola kamar
                </Link>
              </div>
              <dl className="mt-6 grid gap-4 sm:grid-cols-3">
                {Object.entries(query.data.rooms).map(([status, count]) => (
                  <Link
                    key={status}
                    href={`/admin/rooms?status=${status}`}
                    className="rounded-lg border border-slate-line bg-slate-canvas p-4 transition-colors hover:border-navy"
                  >
                    <dt className="text-xs text-slate-500">{statusLabel(status)}</dt>
                    <dd className="mt-2 font-display text-2xl tabular-nums text-navy">{count}</dd>
                  </Link>
                ))}
              </dl>
            </section>
          </div>
        </>
      )}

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
                        <td className="px-4 py-3 text-slate-700">
                          {booking.guest_name || `Tamu #${booking.guest_id}`}
                        </td>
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
                          <Link
                            href={target.href}
                            className="inline-flex min-h-11 items-center text-navy underline underline-offset-4"
                          >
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
    </div>
  );
}
