"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { Select, TextInput } from "@/components/ui/field";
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

export function AdminBookingsPanel() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<BookingStatus | "">("");
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["admin-bookings", status, search, page],
    queryFn: () => api.adminBookings({ status: status || undefined, search: search || undefined, page }),
  });

  const action = useMutation({
    mutationFn: ({ id, type }: { id: number; type: "check_in" | "check_out" }) =>
      type === "check_in" ? api.checkIn(id) : api.checkOut(id),
    onSuccess: (_booking, variables) => {
      setMessage(variables.type === "check_in" ? "Check-in berhasil dicatat." : "Check-out berhasil dicatat.");
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-report"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-rooms"] });
    },
    onError: (error: unknown) => setMessage(errorMessage(error)),
  });

  const data = query.data;

  return (
    <div>
      <p className="text-sm text-slate-500">Administrasi</p>
      <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Kelola reservasi</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-600">
        Verifikasi kedatangan tamu dan catat check-out. Alasan kegagalan check-in ditampilkan pada baris yang bersangkutan.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(draftSearch.trim());
          setPage(1);
        }}
        className="mt-8 grid gap-4 rounded-xl border border-slate-line bg-surface p-5 sm:grid-cols-[minmax(0,1fr)_220px_auto]"
      >
        <label htmlFor="booking-search" className="flex flex-col gap-2 text-sm font-medium text-slate-700">
          Cari reservasi
          <TextInput
            id="booking-search"
            name="booking-search"
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            placeholder="Nama tamu, email, atau kamar"
          />
        </label>
        <label htmlFor="booking-status" className="flex flex-col gap-2 text-sm font-medium text-slate-700">
          Status
          <Select
            id="booking-status"
            name="booking-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as BookingStatus | "");
              setPage(1);
            }}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </label>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-lg bg-navy px-5 text-sm font-medium text-white transition-colors hover:bg-navy-mid"
          >
            Terapkan
          </button>
          {(search || status) && (
            <button
              type="button"
              onClick={() => {
                setDraftSearch("");
                setSearch("");
                setStatus("");
                setPage(1);
              }}
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-line px-4 text-sm text-navy transition-colors hover:bg-slate-canvas"
            >
              Atur ulang
            </button>
          )}
        </div>
      </form>

      <p aria-live="polite" className={`mt-4 text-sm ${message.includes("berhasil") ? "text-success" : "text-danger"}`}>
        {message}
      </p>

      {query.isPending && <div className="mt-8"><LoadingState label="Memuat reservasi" /></div>}
      {query.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}
      {query.isSuccess && data?.items.length === 0 && (
        <div className="mt-8">
          <EmptyState title="Tidak ada reservasi" description="Ubah filter atau kata kunci untuk melihat reservasi lain." />
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-line bg-surface">
            <table className="w-full min-w-[960px] border-collapse text-sm">
              <thead className="bg-slate-canvas text-left text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-4 font-medium">Reservasi</th>
                  <th scope="col" className="px-5 py-4 font-medium">Tamu</th>
                  <th scope="col" className="px-5 py-4 font-medium">Tanggal</th>
                  <th scope="col" className="px-5 py-4 font-medium">Status</th>
                  <th scope="col" className="px-5 py-4 text-right font-medium">Total</th>
                  <th scope="col" className="px-5 py-4 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((booking) => (
                  <tr key={booking.id} className="border-t border-slate-line align-top">
                    <td className="px-5 py-4">
                      <Link href={`/bookings/${booking.id}`} className="font-medium text-navy underline underline-offset-4">
                        #{booking.id}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">Kamar {booking.room.room_number}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-600">Tamu #{booking.guest_id}</td>
                    <td className="px-5 py-4 tabular-nums text-slate-600">
                      {formatDateShort(booking.check_in_date)} — {formatDateShort(booking.check_out_date)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={booking.status} />
                      {booking.payment && (
                        <div className="mt-2"><StatusBadge status={booking.payment.status} /></div>
                      )}
                      {!booking.actions.check_in.allowed && booking.actions.check_in.reason && (
                        <p className="mt-2 max-w-[240px] text-xs text-slate-500">
                          Check-in: {booking.actions.check_in.reason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums text-navy">{formatIDR(booking.total_amount)}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          disabled={!booking.actions.check_in.allowed || action.isPending}
                          onClick={() => action.mutate({ id: booking.id, type: "check_in" })}
                          className="inline-flex min-h-11 items-center rounded-lg bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy-mid disabled:opacity-40"
                        >
                          Check-in
                        </button>
                        <button
                          type="button"
                          disabled={!booking.actions.check_out.allowed || action.isPending}
                          onClick={() => action.mutate({ id: booking.id, type: "check_out" })}
                          className="inline-flex min-h-11 items-center rounded-lg border border-slate-line px-4 text-sm text-navy transition-colors hover:bg-slate-canvas disabled:opacity-40"
                        >
                          Check-out
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav aria-label="Halaman reservasi" className="mt-6 flex items-center justify-between text-sm">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="min-h-11 rounded-lg border border-slate-line px-4 text-navy transition-colors hover:bg-surface disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <p className="tabular-nums text-slate-500">Halaman {data.page} dari {Math.max(1, data.total_pages)}</p>
            <button
              type="button"
              disabled={page >= data.total_pages}
              onClick={() => setPage((value) => Math.min(data.total_pages, value + 1))}
              className="min-h-11 rounded-lg border border-slate-line px-4 text-navy transition-colors hover:bg-surface disabled:opacity-40"
            >
              Berikutnya
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
