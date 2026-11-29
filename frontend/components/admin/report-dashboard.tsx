"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatIDR, statusLabel } from "@/lib/format";

export function ReportDashboard() {
  const query = useQuery({ queryKey: ["admin-report"], queryFn: () => api.report() });

  return (
    <div>
      <p className="text-sm text-slate-500">Administrasi</p>
      <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Ringkasan operasional</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-600">
        Kondisi reservasi, pembayaran, dan kamar hotel saat ini.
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
                <div key={status} className="rounded-lg border border-slate-line bg-slate-canvas p-4">
                  <dt className="text-xs text-slate-500">{statusLabel(status)}</dt>
                  <dd className="mt-2 font-display text-2xl tabular-nums text-navy">{count}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border-t-4 border-navy-deep bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl text-navy">Pembayaran terverifikasi</h2>
                <Link href="/admin/payments" className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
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
                  <div key={status} className="rounded-lg border border-slate-line bg-slate-canvas p-4">
                    <dt className="text-xs text-slate-500">{statusLabel(status)}</dt>
                    <dd className="mt-2 font-display text-2xl tabular-nums text-navy">{count}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
