"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatDateShort, formatIDR } from "@/lib/format";
import type { Payment, PaymentStatus } from "@/lib/api/types";

const STATUS_OPTIONS: { value: PaymentStatus | ""; label: string }[] = [
  { value: "PENDING_VERIFICATION", label: "Menunggu verifikasi" },
  { value: "VERIFIED", label: "Terverifikasi" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "UNPAID", label: "Belum dibayar" },
  { value: "", label: "Semua status" },
];

export function PaymentsPanel() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<PaymentStatus | "">("PENDING_VERIFICATION");
  const [page, setPage] = useState(1);
  const [rejecting, setRejecting] = useState<Payment | null>(null);
  const [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["admin-payments", status, page],
    queryFn: () => api.adminPayments({ status: status || undefined, page }),
  });

  const verify = useMutation({
    mutationFn: ({ id, decision }: { id: number; decision: "APPROVE" | "REJECT" }) =>
      api.verifyPayment(id, decision),
    onSuccess: (_payment, variables) => {
      setRejecting(null);
      setMessage(variables.decision === "APPROVE" ? "Pembayaran berhasil diverifikasi." : "Pembayaran ditolak.");
      void queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-report"] });
    },
    onError: (error: unknown) => {
      setRejecting(null);
      setMessage(errorMessage(error));
    },
  });

  const data = query.data;

  return (
    <div>
      <p className="text-sm text-slate-500">Administrasi</p>
      <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Verifikasi pembayaran</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-600">
        Antrean pembayaran menunggu verifikasi secara default. Periksa bukti sebelum menyetujui.
      </p>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-slate-line bg-surface p-5">
        <label htmlFor="payment-status" className="flex flex-col gap-2 text-sm font-medium text-slate-700">
          Filter status
          <Select
            id="payment-status"
            name="payment-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as PaymentStatus | "");
              setPage(1);
            }}
            className="w-64"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </label>
        {data && <p className="text-sm tabular-nums text-slate-500">{data.total} pembayaran</p>}
      </div>

      <p aria-live="polite" className={`mt-4 text-sm ${message.includes("berhasil") || message.includes("ditolak") ? "text-success" : "text-danger"}`}>
        {message}
      </p>

      {query.isPending && <div className="mt-8"><LoadingState label="Memuat antrean pembayaran" /></div>}
      {query.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}
      {query.isSuccess && data?.items.length === 0 && (
        <div className="mt-8">
          <EmptyState
            title="Tidak ada pembayaran pada filter ini"
            description="Pilih status lain untuk melihat pembayaran yang sudah diproses."
          />
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="mt-6 space-y-4">
            {data.items.map((payment) => {
              const booking = payment.booking_summary;
              return (
                <article key={payment.id} className="rounded-xl border-t-4 border-navy-deep bg-surface p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-navy">
                        Pembayaran #{payment.id} · Reservasi #{booking?.id ?? payment.booking_id}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {booking ? `${booking.guest_name} · Kamar ${booking.room_number}` : "Detail reservasi tidak tersedia"}
                      </p>
                      {booking && (
                        <p className="mt-1 text-xs tabular-nums text-slate-500">
                          {formatDateShort(booking.check_in_date)} — {formatDateShort(booking.check_out_date)}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <StatusBadge status={payment.status} />
                      <p className="mt-2 font-display text-xl tabular-nums text-navy">{formatIDR(payment.amount)}</p>
                      <p className="text-xs text-slate-500">{payment.method_label}</p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-line pt-4 text-sm">
                    {payment.proof_available ? (
                      <a
                        href={api.proofUrl(payment.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center text-navy underline underline-offset-4"
                      >
                        Lihat bukti pembayaran
                      </a>
                    ) : (
                      <span className="text-slate-500">Tidak ada bukti untuk metode tunai</span>
                    )}
                    {booking && (
                      <Link href={`/bookings/${booking.id}`} className="inline-flex min-h-11 items-center text-navy underline underline-offset-4">
                        Detail reservasi
                      </Link>
                    )}
                    {payment.status === "PENDING_VERIFICATION" && (
                      <div className="ml-auto flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={verify.isPending}
                          onClick={() => verify.mutate({ id: payment.id, decision: "APPROVE" })}
                          className="inline-flex min-h-11 items-center rounded-lg bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f] disabled:opacity-60"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          disabled={verify.isPending}
                          onClick={() => setRejecting(payment)}
                          className="inline-flex min-h-11 items-center rounded-lg border border-rose-200 px-5 text-sm font-medium text-danger transition-colors hover:bg-rose-50 disabled:opacity-60"
                        >
                          Tolak
                        </button>
                      </div>
                    )}
                  </div>

                  {payment.instructions && (
                    <details className="mt-4 border-t border-slate-line pt-4 text-sm">
                      <summary className="min-h-11 cursor-pointer text-navy">Instruksi pembayaran</summary>
                      <p className="mt-2 whitespace-pre-line leading-6 text-slate-600">{payment.instructions}</p>
                    </details>
                  )}
                </article>
              );
            })}
          </div>

          <nav aria-label="Halaman pembayaran" className="mt-6 flex items-center justify-between text-sm">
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

      <ConfirmDialog
        open={rejecting !== null}
        title="Tolak pembayaran?"
        description="Reservasi akan tetap menunggu pembayaran dan tamu dapat mengirim bukti pembayaran baru."
        confirmLabel="Ya, tolak"
        destructive
        onCancel={() => setRejecting(null)}
        onConfirm={() => {
          if (rejecting) verify.mutate({ id: rejecting.id, decision: "REJECT" });
        }}
      />
    </div>
  );
}
