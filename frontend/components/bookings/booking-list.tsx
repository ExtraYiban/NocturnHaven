"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatDateShort, formatIDR } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import type { Booking, BookingStatus } from "@/lib/api/types";

const STATUS_OPTIONS: { value: BookingStatus | ""; label: string }[] = [
  { value: "", label: "Semua status" },
  { value: "PENDING_PAYMENT", label: "Menunggu pembayaran" },
  { value: "CONFIRMED", label: "Dikonfirmasi" },
  { value: "CHECKED_IN", label: "Check-in" },
  { value: "CHECKED_OUT", label: "Check-out" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

/** NFR-USE-02: aksi mengikuti status; invoice masuk Gate 3 sehingga belum tersedia. */
function contextualAction(booking: Booking): { label: string; href: string } | null {
  const paymentStatus = booking.payment?.status;
  if (
    paymentStatus === "REJECTED" ||
    (booking.status === "PENDING_PAYMENT" && paymentStatus !== "PENDING_VERIFICATION")
  ) {
    return { label: "Bayar Sekarang", href: `/bookings/${booking.id}#pembayaran` };
  }
  if (booking.status === "CHECKED_OUT" && booking.actions.review.allowed && !booking.review) {
    return { label: "Beri Ulasan", href: `/bookings/${booking.id}#ulasan` };
  }
  return null;
}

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
      <p className="text-sm text-ink-muted">Area tamu</p>
      <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Reservasi saya</h1>
      <p className="mt-5 max-w-xl text-sm leading-6 text-ink-secondary">
        Daftar reservasi yang Anda buat, diurutkan dari yang terbaru.
      </p>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <label htmlFor="status-filter" className="flex flex-col gap-2 text-sm font-medium text-charcoal-soft">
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
          <p className="text-sm tabular-nums text-ink-muted">{data.total} reservasi</p>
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
          <div className="mt-6 max-w-full overflow-x-auto rounded-[2px] border border-line bg-white">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-ivory text-left text-sm text-ink-muted">
                <tr>
                  <th scope="col" className="px-5 py-4 font-medium">Kamar</th>
                  <th scope="col" className="px-5 py-4 font-medium">Tanggal</th>
                  <th scope="col" className="px-5 py-4 font-medium">Status</th>
                  <th scope="col" className="px-5 py-4 text-right font-medium">Total</th>
                  <th scope="col" className="relative px-5 py-4"><span className="sr-live">Detail</span></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((booking) => {
                  const action = contextualAction(booking);
                  return (
                    <tr key={booking.id} className="border-t border-line">
                      <td className="px-5 py-4">
                        <p className="font-medium text-charcoal">Kamar {booking.room.room_number}</p>
                        <p className="mt-1 text-sm text-ink-muted">{roomTypeName(booking.room.room_type_name)}</p>
                      </td>
                      <td className="px-5 py-4 tabular-nums text-ink-secondary">
                        {formatDateShort(booking.check_in_date)} — {formatDateShort(booking.check_out_date)}
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={booking.status} /></td>
                      <td className="px-5 py-4 text-right tabular-nums text-charcoal">{formatIDR(booking.total_amount)}</td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2">
                          {action && (
                            <Link
                              href={action.href}
                              className="inline-flex min-h-12 items-center border-b border-gold text-charcoal"
                            >
                              {action.label}
                            </Link>
                          )}
                          <Link
                            href={`/bookings/${booking.id}`}
                            className="inline-flex min-h-12 items-center text-charcoal underline underline-offset-4"
                          >
                            Detail
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <nav aria-label="Halaman reservasi" className="mt-6 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1}
              className="min-h-12 rounded-[2px] border border-line px-4 text-charcoal transition-colors hover:bg-ivory disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <p className="tabular-nums text-ink-muted">Halaman {data.page} dari {Math.max(1, data.total_pages)}</p>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(data.total_pages, value + 1))}
              disabled={page >= data.total_pages}
              className="min-h-12 rounded-[2px] border border-line px-4 text-charcoal transition-colors hover:bg-ivory disabled:opacity-40"
            >
              Berikutnya
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
