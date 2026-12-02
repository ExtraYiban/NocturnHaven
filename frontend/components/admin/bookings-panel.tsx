"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { Drawer } from "@/components/ui/drawer";
import { Select, TextInput } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api/client";
import { formatDate, formatDateShort, formatIDR } from "@/lib/format";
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

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((opt) => opt.value));

export function AdminBookingsPanel() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const searchParams = useSearchParams();
  const paramStatus = searchParams.get("status") ?? "";
  const initialStatus = VALID_STATUSES.has(paramStatus) ? (paramStatus as BookingStatus | "") : "";
  const [status, setStatus] = useState<BookingStatus | "">(initialStatus);
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const query = useQuery({
    queryKey: ["admin-bookings", status, search, page],
    queryFn: () => api.adminBookings({ status: status || undefined, search: search || undefined, page }),
  });

  const action = useMutation({
    mutationFn: ({ id, type }: { id: number; type: "check_in" | "check_out" }) =>
      type === "check_in" ? api.checkIn(id) : api.checkOut(id),
    onSuccess: (_booking, variables) => {
      toast.success(
        variables.type === "check_in" ? "Check-in berhasil dicatat." : "Check-out berhasil dicatat.",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-needing-action"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-report"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-rooms"] });
    },
    onError: (error: unknown) => toast.error(errorMessage(error)),
  });

  const data = query.data;
  const selectedBooking: Booking | null =
    data?.items.find((item) => item.id === selectedId) ?? null;

  return (
    <div>
      <p className="text-sm text-ink-muted">Administrasi</p>
      <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Kelola reservasi</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-ink-secondary">
        Verifikasi kedatangan tamu dan catat check-out. Alasan kegagalan check-in ditampilkan pada baris yang bersangkutan.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(draftSearch.trim());
          setPage(1);
        }}
        className="mt-8 grid gap-4 rounded-[2px] border border-line bg-white p-5 sm:grid-cols-[minmax(0,1fr)_220px_auto]"
      >
        <label htmlFor="booking-search" className="flex flex-col gap-2 text-sm font-medium text-charcoal-soft">
          Cari reservasi
          <TextInput
            id="booking-search"
            name="booking-search"
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            placeholder="Nama tamu, email, atau kamar"
          />
        </label>
        <label htmlFor="booking-status" className="flex flex-col gap-2 text-sm font-medium text-charcoal-soft">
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
            className="inline-flex min-h-12 items-center rounded-[2px] bg-charcoal px-5 text-sm font-medium text-white transition-colors hover:bg-charcoal-soft"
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
              className="inline-flex min-h-12 items-center rounded-[2px] border border-line px-4 text-sm text-charcoal transition-colors hover:bg-ivory"
            >
              Atur ulang
            </button>
          )}
        </div>
      </form>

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
          <div className="mt-6 overflow-x-auto rounded-[2px] border border-line bg-white">
            <table className="w-full border-collapse text-sm">
              <thead className="border-b border-line bg-ivory text-left text-sm text-ink-muted">
                <tr>
                  <th scope="col" className="px-3.5 py-3.5 font-medium">Reservasi</th>
                  <th scope="col" className="px-3.5 py-3.5 font-medium">Tamu</th>
                  <th scope="col" className="px-3.5 py-3.5 font-medium">Tanggal</th>
                  <th scope="col" className="px-3.5 py-3.5 font-medium">Status</th>
                  <th scope="col" className="px-3.5 py-3.5 text-right font-medium">Total</th>
                  <th scope="col" className="px-3.5 py-3.5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((booking) => (
                  <tr key={booking.id} className="border-t border-line align-top first:border-t-0">
                    <td className="whitespace-nowrap px-3.5 py-3.5">
                      <Link href={`/bookings/${booking.id}`} className="inline-flex min-h-12 items-center font-medium text-charcoal underline underline-offset-4">
                        #{booking.id}
                      </Link>
                      <p className="text-sm text-ink-muted">Kamar {booking.room.room_number}</p>
                    </td>
                    <td className="px-3.5 py-3.5">
                      <p className="font-medium text-charcoal">{booking.guest_name || `Tamu #${booking.guest_id}`}</p>
                      {booking.guest_email && <p className="mt-1 break-all text-sm text-ink-muted">{booking.guest_email}</p>}
                    </td>
                    <td className="px-3.5 py-3.5 tabular-nums text-ink-secondary">
                      <span className="whitespace-nowrap">{formatDateShort(booking.check_in_date)}</span>
                      <span className="block whitespace-nowrap text-ink-muted">s.d. {formatDateShort(booking.check_out_date)}</span>
                    </td>
                    <td className="px-3.5 py-3.5">
                      <div className="flex flex-col items-start gap-1.5">
                        <StatusBadge status={booking.status} />
                        {booking.payment && <StatusBadge status={booking.payment.status} />}
                      </div>
                      {booking.status === "CONFIRMED" && !booking.actions.check_in.allowed && booking.actions.check_in.reason && (
                        <p className="mt-2 max-w-[220px] text-sm text-ink-muted">
                          Check-in: {booking.actions.check_in.reason}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-3.5 text-right tabular-nums text-charcoal">{formatIDR(booking.total_amount)}</td>
                    <td className="whitespace-nowrap px-3.5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {booking.status === "CONFIRMED" && (
                          <button
                            type="button"
                            disabled={!booking.actions.check_in.allowed || action.isPending}
                            title={!booking.actions.check_in.allowed ? booking.actions.check_in.reason : undefined}
                            onClick={() => action.mutate({ id: booking.id, type: "check_in" })}
                            className="inline-flex min-h-12 items-center rounded-[2px] bg-charcoal px-4 text-sm font-medium text-white transition-colors hover:bg-charcoal-soft disabled:opacity-40"
                          >
                            Check-in
                          </button>
                        )}
                        {booking.status === "CHECKED_IN" && (
                          <button
                            type="button"
                            disabled={!booking.actions.check_out.allowed || action.isPending}
                            onClick={() => action.mutate({ id: booking.id, type: "check_out" })}
                            className="inline-flex min-h-12 items-center rounded-[2px] border border-line bg-white px-4 text-sm text-charcoal transition-colors hover:bg-ivory disabled:opacity-40"
                          >
                            Check-out
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedId(booking.id)}
                          className="inline-flex min-h-12 items-center rounded-[2px] border border-line bg-white px-4 text-sm text-charcoal transition-colors hover:bg-ivory"
                        >
                          Detail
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
              className="min-h-12 rounded-[2px] border border-line bg-white px-4 text-charcoal transition-colors hover:border-charcoal disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <p className="tabular-nums text-ink-muted">Halaman {data.page} dari {Math.max(1, data.total_pages)}</p>
            <button
              type="button"
              disabled={page >= data.total_pages}
              onClick={() => setPage((value) => Math.min(data.total_pages, value + 1))}
              className="min-h-12 rounded-[2px] border border-line bg-white px-4 text-charcoal transition-colors hover:border-charcoal disabled:opacity-40"
            >
              Berikutnya
            </button>
          </nav>
        </>
      )}

      <Drawer
        open={selectedBooking !== null}
        title={selectedBooking ? `Reservasi #${selectedBooking.id}` : "Detail reservasi"}
        description={selectedBooking ? `Kamar ${selectedBooking.room.room_number} · ${roomTypeName(selectedBooking.room.room_type_name)}` : undefined}
        onClose={() => setSelectedId(null)}
      >
        {selectedBooking && (
          <div className="space-y-6 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selectedBooking.status} />
              {selectedBooking.payment && <StatusBadge status={selectedBooking.payment.status} />}
            </div>
            <dl className="space-y-3 border-t border-line pt-4">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Tamu</dt>
                <dd className="text-right text-charcoal">{selectedBooking.guest_name || `Tamu #${selectedBooking.guest_id}`}</dd>
              </div>
              {selectedBooking.guest_email && (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Email</dt>
                  <dd className="text-right text-charcoal-soft">{selectedBooking.guest_email}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Check-in</dt>
                <dd className="tabular-nums text-charcoal">{formatDate(selectedBooking.check_in_date)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Check-out</dt>
                <dd className="tabular-nums text-charcoal">{formatDate(selectedBooking.check_out_date)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Jumlah tamu</dt>
                <dd className="tabular-nums text-charcoal">{selectedBooking.guest_count} orang</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-3">
                <dt className="font-medium text-charcoal">Total ({selectedBooking.nights} malam)</dt>
                <dd className="font-serif text-lg tabular-nums text-charcoal">{formatIDR(selectedBooking.total_amount)}</dd>
              </div>
            </dl>

            <div className="space-y-3 border-t border-line pt-4">
              {selectedBooking.status === "CONFIRMED" && (
                <>
                  <button
                    type="button"
                    disabled={!selectedBooking.actions.check_in.allowed || action.isPending}
                    onClick={() => action.mutate({ id: selectedBooking.id, type: "check_in" })}
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-charcoal px-4 text-sm font-medium text-white transition-colors hover:bg-charcoal-soft disabled:opacity-40"
                  >
                    Check-in
                  </button>
                  {!selectedBooking.actions.check_in.allowed && selectedBooking.actions.check_in.reason && (
                    <p className="text-sm text-ink-muted">{selectedBooking.actions.check_in.reason}</p>
                  )}
                </>
              )}
              {selectedBooking.status === "CHECKED_IN" && (
                <button
                  type="button"
                  disabled={!selectedBooking.actions.check_out.allowed || action.isPending}
                  onClick={() => action.mutate({ id: selectedBooking.id, type: "check_out" })}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-gold px-4 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep disabled:opacity-40"
                >
                  Check-out
                </button>
              )}
              <Link
                href={`/bookings/${selectedBooking.id}`}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-[2px] border border-line px-4 text-sm text-charcoal transition-colors hover:bg-ivory"
              >
                Buka halaman detail lengkap
              </Link>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
