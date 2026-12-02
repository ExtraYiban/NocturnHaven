"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { Drawer } from "@/components/ui/drawer";
import { Field, Select, TextArea } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api/client";
import { formatDateShort, formatIDR } from "@/lib/format";
import type { Payment, PaymentStatus } from "@/lib/api/types";

const STATUS_OPTIONS: { value: PaymentStatus | "ALL"; label: string }[] = [
  { value: "PENDING_VERIFICATION", label: "Menunggu verifikasi" },
  { value: "VERIFIED", label: "Terverifikasi" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "UNPAID", label: "Belum dibayar" },
  { value: "ALL", label: "Semua status" },
];

const VALID_STATUSES = new Set<string>(STATUS_OPTIONS.map((opt) => opt.value));

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

export function PaymentsPanel() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const searchParams = useSearchParams();
  const paramStatus = searchParams.get("status") ?? "";
  const initialStatus: PaymentStatus | "ALL" = VALID_STATUSES.has(paramStatus)
    ? (paramStatus as PaymentStatus | "ALL")
    : "PENDING_VERIFICATION";
  const [status, setStatus] = useState<PaymentStatus | "ALL">(initialStatus);
  const [page, setPage] = useState(1);
  const [rejecting, setRejecting] = useState<Payment | null>(null);
  const [previewing, setPreviewing] = useState<Payment | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const query = useQuery({
    queryKey: ["admin-payments", status, page],
    queryFn: () => api.adminPayments({ status, page }),
  });
  const detailId = previewing?.id ?? null;
  const detailQuery = useQuery({
    queryKey: ["admin-payment", detailId],
    queryFn: () => api.adminPayment(detailId ?? 0),
    enabled: detailId !== null,
  });

  const verify = useMutation({
    mutationFn: ({
      id,
      decision,
      reason: rejectReason,
    }: {
      id: number;
      decision: "APPROVE" | "REJECT";
      reason?: string;
    }) => api.verifyPayment(id, decision, rejectReason),
    onSuccess: (_payment, variables) => {
      setRejecting(null);
      setPreviewing(null);
      setReason("");
      setReasonError("");
      toast.success(
        variables.decision === "APPROVE" ? "Pembayaran berhasil diverifikasi." : "Pembayaran ditolak.",
      );
      void queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-payment"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-needing-action"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-report"] });
    },
    onError: (error: unknown) => {
      setRejecting(null);
      toast.error(errorMessage(error));
    },
  });

  const openReject = (payment: Payment) => {
    setReason("");
    setReasonError("");
    setPreviewing(null);
    setRejecting(payment);
  };

  const data = query.data;

  return (
    <div>
      <p className="text-sm text-ink-muted">Administrasi</p>
      <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Verifikasi pembayaran</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-ink-secondary">
        Antrean pembayaran menunggu verifikasi secara default. Periksa bukti sebelum menyetujui.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-line bg-white p-5">
        <label htmlFor="payment-status" className="flex flex-wrap items-center gap-3 text-sm font-medium text-charcoal-soft">
          <span>Filter status</span>
          <Select
            id="payment-status"
            name="payment-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as PaymentStatus | "ALL");
              setPage(1);
            }}
            className="w-64"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </label>
        {data && (
          <p className="rounded-[2px] border border-line bg-ivory px-3 py-1.5 text-sm tabular-nums text-ink-secondary">
            {data.total} pembayaran
          </p>
        )}
      </div>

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
                <article key={payment.id} className="rounded-[2px] border border-line border-t-2 border-t-gold bg-white p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-charcoal">
                        Pembayaran #{payment.id} · Reservasi #{booking?.id ?? payment.booking_id}
                      </p>
                      <p className="mt-1 text-sm text-ink-secondary">
                        {booking ? `${booking.guest_name} · Kamar ${booking.room_number}` : "Detail reservasi tidak tersedia"}
                      </p>
                      {booking && (
                        <p className="mt-1 text-sm tabular-nums text-ink-muted">
                          {formatDateShort(booking.check_in_date)} — {formatDateShort(booking.check_out_date)}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end sm:text-right">
                      <StatusBadge status={payment.status} />
                      <p className="font-serif text-xl tabular-nums text-charcoal">{formatIDR(payment.amount)}</p>
                      <p className="text-sm text-ink-muted">{payment.method_label}</p>
                    </div>
                  </div>

                  {payment.rejection_reason && (
                    <p role="status" className="mt-4 rounded-[2px] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
                      Alasan penolakan: {payment.rejection_reason}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-line pt-4 text-sm">
                    {payment.proof_available ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewing(payment)}
                          className="inline-flex min-h-12 items-center rounded-[2px] border border-line px-4 text-sm text-charcoal transition-colors hover:bg-ivory"
                        >
                          Pratinjau bukti
                        </button>
                        <a
                          href={api.proofUrl(payment.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-12 items-center text-charcoal underline underline-offset-4"
                        >
                          Buka di tab baru
                        </a>
                      </>
                    ) : (
                      <span className="text-ink-muted">Tidak ada bukti untuk metode tunai</span>
                    )}
                    {booking && (
                      <Link href={`/bookings/${booking.id}`} className="inline-flex min-h-12 items-center text-charcoal underline underline-offset-4">
                        Detail reservasi
                      </Link>
                    )}
                    {payment.status === "PENDING_VERIFICATION" && (
                      <div className="ml-auto flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={verify.isPending}
                          onClick={() => verify.mutate({ id: payment.id, decision: "APPROVE" })}
                          className="inline-flex min-h-12 items-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep disabled:opacity-60"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          disabled={verify.isPending}
                          onClick={() => openReject(payment)}
                          className="inline-flex min-h-12 items-center rounded-[2px] border border-danger/30 px-5 text-sm font-medium text-danger transition-colors hover:bg-danger/10 disabled:opacity-60"
                        >
                          Tolak
                        </button>
                      </div>
                    )}
                  </div>

                  {payment.instructions && (
                    <details className="mt-4 border-t border-line pt-4 text-sm">
                      <summary className="min-h-12 cursor-pointer text-charcoal">Instruksi pembayaran</summary>
                      <p className="mt-2 whitespace-pre-line leading-6 text-ink-secondary">{payment.instructions}</p>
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
        open={previewing !== null}
        title={previewing ? `Detail pembayaran #${previewing.id}` : "Detail pembayaran"}
        description={
          previewing?.booking_summary
            ? `${previewing.booking_summary.guest_name} · Kamar ${previewing.booking_summary.room_number} · ${formatIDR(previewing.amount)}`
            : undefined
        }
        onClose={() => setPreviewing(null)}
      >
        {previewing && (
          <div className="space-y-5 text-sm">
            <div className="overflow-hidden rounded-[2px] border border-line bg-ivory">
              {previewing.proof_mime?.startsWith("image/") ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={api.proofUrl(previewing.id)}
                  alt={`Bukti pembayaran #${previewing.id}`}
                  className="max-h-126 w-full object-contain"
                />
              ) : (
                <iframe
                  src={api.proofUrl(previewing.id)}
                  title={`Bukti pembayaran #${previewing.id}`}
                  className="h-126 w-full"
                />
              )}
            </div>
            <a
              href={api.proofUrl(previewing.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center text-charcoal underline underline-offset-4"
            >
              Buka bukti aktif di tab baru
            </a>

            <section className="border-t border-line pt-4">
              <h3 className="font-serif text-base text-charcoal">Riwayat bukti</h3>
              {detailQuery.isPending && <div className="mt-3"><LoadingState label="Memuat riwayat bukti" /></div>}
              {detailQuery.isError && (
                <div className="mt-3">
                  <ErrorState message={errorMessage(detailQuery.error)} onRetry={() => void detailQuery.refetch()} />
                </div>
              )}
              {detailQuery.data && detailQuery.data.proofs.length === 0 && (
                <p className="mt-3 text-ink-muted">Belum ada bukti yang diunggah.</p>
              )}
              {detailQuery.data && detailQuery.data.proofs.length > 0 && (
                <ol className="mt-3 space-y-3">
                  {detailQuery.data.proofs.map((proof, index) => (
                    <li key={proof.id} className="rounded-[2px] border border-line bg-ivory px-3 py-2">
                      <p className="font-medium text-charcoal">{proof.original_name}</p>
                      <p className="mt-1 text-sm text-ink-muted">
                        Diunggah {formatDateTime(proof.uploaded_at)}
                        {index === detailQuery.data.proofs.length - 1 ? " · Bukti aktif" : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
              {detailQuery.data?.rejection_reason && (
                <p role="status" className="mt-4 rounded-[2px] border border-danger/30 bg-danger/10 px-3 py-2 text-danger">
                  Alasan penolakan terakhir: {detailQuery.data.rejection_reason}
                </p>
              )}
            </section>

            {previewing.status === "PENDING_VERIFICATION" && (
              <div className="flex flex-wrap gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={verify.isPending}
                  onClick={() => verify.mutate({ id: previewing.id, decision: "APPROVE" })}
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep disabled:opacity-60"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  disabled={verify.isPending}
                  onClick={() => openReject(previewing)}
                  className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[2px] border border-danger/30 px-5 text-sm font-medium text-danger transition-colors hover:bg-danger/10 disabled:opacity-60"
                >
                  Tolak
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Drawer
        open={rejecting !== null}
        title={rejecting ? `Tolak pembayaran #${rejecting.id}` : "Tolak pembayaran"}
        description="Reservasi tetap menunggu pembayaran dan tamu dapat mengirim bukti baru."
        onClose={() => setRejecting(null)}
      >
        {rejecting && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!reason.trim()) {
                setReasonError("Alasan penolakan wajib diisi.");
                return;
              }
              verify.mutate({ id: rejecting.id, decision: "REJECT", reason: reason.trim() });
            }}
            className="space-y-5 text-sm"
          >
            <Field
              label="Alasan penolakan"
              name="reject-reason"
              error={reasonError}
              hint="Ditampilkan kepada tamu pada detail reservasi. Maksimal 500 karakter."
            >
              <TextArea
                id="reject-reason"
                name="reject-reason"
                value={reason}
                maxLength={500}
                onChange={(event) => {
                  setReason(event.target.value);
                  setReasonError("");
                }}
                placeholder="Contoh: Nominal pada bukti tidak sesuai dengan total reservasi."
                invalid={Boolean(reasonError)}
              />
            </Field>
            <div className="flex flex-wrap gap-3 border-t border-line pt-4">
              <button
                type="submit"
                disabled={verify.isPending}
                className="inline-flex min-h-12 flex-1 items-center justify-center rounded-[2px] bg-danger px-5 font-medium text-white transition-colors hover:bg-danger/85 disabled:opacity-60"
              >
                {verify.isPending ? "Memproses..." : "Ya, tolak pembayaran"}
              </button>
              <button
                type="button"
                onClick={() => setRejecting(null)}
                className="inline-flex min-h-12 items-center justify-center rounded-[2px] border border-line px-5 text-charcoal transition-colors hover:bg-ivory"
              >
                Kembali
              </button>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
