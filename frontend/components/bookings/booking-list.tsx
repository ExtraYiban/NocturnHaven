"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatDateShort, formatIDR } from "@/lib/format";
import type { BookingStatus } from "@/lib/api/types";

const STATUS_OPTIONS: { value: BookingStatus | ""; label: string }[] = [
  { value: "", label: "Semua status" },
  { value: "PENDING_PAYMENT", label: "Menunggu pembayaran" },
  { value: "CONFIRMED", label: "Dikonfirmasi" },
  { value: "CHECKED_IN", label: "Check-in" },
  { value: "CHECKED_OUT", label: "Check-out" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

export function BookingList() {
  const [status, setStatus] = useState<BookingStatus | "">("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["my-bookings", status, page],
    queryFn: () => api.bookings({ status: status || undefined, page, page_size: 10 }),
  });
  const data = query.data;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-10">
      <p className="text-sm text-slate-500">Area tamu</p>
      <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Reservasi saya</h1>
      <p className="mt-5 max-w-xl text-sm leading-6 text-slate-600">
        Daftar reservasi yang Anda buat, diurutkan dari yang terbaru.
      </p>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <label htmlFor="status-filter" className="flex flex-col gap-2 text-sm font-medium text-slate-700">
          Filter status
          <Select
            id="status-filter"
            name="status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as BookingStatus | "");
              setPage(1);
            }}
            className="w-64"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>
        {data && (
          <p className="text-sm tabular-nums text-slate-500">{data.total} reservasi</p>
        )}
      </div>

      <div className="mt-6">
        {query.isPending && <LoadingState label="Memuat reservasi" />}
        {query.isError && (
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        )}
        {query.isSuccess && data?.items.length === 0 && (
          <EmptyState
            title="Belum ada reservasi"
            description="Cari kamar yang tersedia untuk membuat reservasi pertama Anda."
            actionLabel="Cari kamar"
            actionHref="/"
          />
        )}
      </div>

      {data && data.items.length > 0 && (
        <>
          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-line bg-surface">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-canvas text-left text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4 font-medium">Kamar</th>
                  <th scope="col" className="px-5 py-4 font-medium">Tanggal</th>
                  <th scope="col" className="px-5 py-4 font-medium">Status</th>
                  <th scope="col" className="px-5 py-4 text-right font-medium">Total</th>
                  <th scope="col" className="px-5 py-4"><span className="sr-live">Detail</span></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((booking) => (
                  <tr key={booking.id} className="border-t border-slate-line">
                    <td className="px-5 py-4">
                      <p className="font-medium text-navy">Kamar {booking.room.room_number}</p>
                      <p className="mt-1 text-xs text-slate-500">{booking.room.room_type_name}</p>
                    </td>
                    <td className="px-5 py-4 tabular-nums text-slate-600">
                      {formatDateShort(booking.check_in_date)} — {formatDateShort(booking.check_out_date)}
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={booking.status} /></td>
                    <td className="px-5 py-4 text-right tabular-nums text-navy">{formatIDR(booking.total_amount)}</td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/bookings/${booking.id}`}
                        className="inline-flex min-h-11 items-center text-navy underline underline-offset-4"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav aria-label="Halaman reservasi" className="mt-6 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1}
              className="min-h-11 rounded-lg border border-slate-line px-4 text-navy transition-colors hover:bg-slate-canvas disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <p className="tabular-nums text-slate-500">Halaman {data.page} dari {Math.max(1, data.total_pages)}</p>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(data.total_pages, value + 1))}
              disabled={page >= data.total_pages}
              className="min-h-11 rounded-lg border border-slate-line px-4 text-navy transition-colors hover:bg-slate-canvas disabled:opacity-40"
            >
              Berikutnya
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
