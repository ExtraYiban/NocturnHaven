"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { useHydrated } from "@/hooks/use-hydrated";
import { api, errorMessage, fieldErrors } from "@/lib/api/client";
import { formatDate, formatIDR } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import type { Booking, BookingStatus, Role } from "@/lib/api/types";
import {
  paymentSchema,
  reviewSchema,
  type PaymentValues,
  type ReviewValues,
} from "@/lib/validations/forms";

const STEPS: { status: BookingStatus; label: string }[] = [
  { status: "PENDING_PAYMENT", label: "Reservasi dibuat" },
  { status: "CONFIRMED", label: "Pembayaran terverifikasi" },
  { status: "CHECKED_IN", label: "Check-in" },
  { status: "CHECKED_OUT", label: "Check-out" },
];

const METHODS = [
  { value: "BANK_TRANSFER", label: "Transfer bank" },
  { value: "EWALLET", label: "E-wallet" },
  { value: "CASH", label: "Tunai di hotel" },
] as const;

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

export function BookingDetail({ id, role }: { id: number; role: Role }) {
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reviewSaved, setReviewSaved] = useState(false);
  const query = useQuery({
    queryKey: ["booking", id],
    queryFn: () => api.booking(String(id)),
  });
  const booking = query.data;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["booking", id] });
    void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
  };

  const cancel = useMutation({
    mutationFn: () => api.cancelBooking(id),
    onSuccess: () => {
      setCancelOpen(false);
      invalidate();
    },
  });
  const adminAction = useMutation({
    mutationFn: (action: "check_in" | "check_out") =>
      action === "check_in" ? api.checkIn(id) : api.checkOut(id),
    onSuccess: invalidate,
  });

  if (query.isPending) return <LoadingState label="Memuat detail reservasi" />;
  if (query.isError || !booking) {
    return (
      <ErrorState
        message={errorMessage(query.error) || "Reservasi tidak ditemukan"}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const activeStep = STEPS.findIndex((step) => step.status === booking.status);
  const isCancelled = booking.status === "CANCELLED";
  const isGuest = role === "GUEST";
  const payment = booking.payment;
  const canSubmitPayment =
    isGuest && booking.actions.payment.allowed && (payment?.status ?? "UNPAID") !== "PENDING_VERIFICATION";

  return (
    <div className="mx-auto w-full max-w-[1180px] px-6 py-12 lg:px-10">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-sm text-ink-muted">Detail reservasi</p>
          <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">
            Reservasi #{booking.id}
          </h1>
          <p className="mt-4 text-sm text-ink-secondary">
            Dibuat {formatDateTime(booking.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={booking.status} />
          {payment && <StatusBadge status={payment.status} />}
        </div>
      </div>

      {cancel.error && (
        <p role="alert" className="mt-6 rounded-[2px] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {errorMessage(cancel.error)}
        </p>
      )}
      {adminAction.error && (
        <p role="alert" className="mt-6 rounded-[2px] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {errorMessage(adminAction.error)}
        </p>
      )}

      <section className="mt-10 rounded-[2px] border-t border-gold bg-white p-6">
        <h2 className="font-serif text-xl text-charcoal">Perjalanan reservasi</h2>
        {isCancelled ? (
          <p className="mt-5 rounded-[2px] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            Reservasi ini dibatalkan dan tidak dapat diproses lebih lanjut.
          </p>
        ) : (
          <ol className="mt-6 grid gap-4 sm:grid-cols-4">
            {STEPS.map((step, index) => {
              const done = index < activeStep;
              const active = index === activeStep;
              return (
                <li
                  key={step.status}
                  aria-current={active ? "step" : undefined}
                  className={`rounded-[2px] border px-4 py-4 ${
                    active
                      ? "border-charcoal bg-ivory"
                      : done
                        ? "border-success/30 bg-success/10"
                        : "border-line bg-white"
                  }`}
                >
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full text-sm tabular-nums ${
                      active
                        ? "bg-charcoal text-white"
                        : done
                          ? "bg-success text-white"
                          : "bg-ivory text-ink-muted"
                    }`}
                  >
                    {done ? <CheckCircle2 size={18} strokeWidth={1.5} aria-hidden /> : index + 1}
                  </span>
                  <p className={`mt-3 text-sm ${active ? "font-medium text-charcoal" : "text-ink-secondary"}`}>
                    {step.label}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-[2px] border border-line bg-white p-6 lg:col-span-5">
          <h2 className="font-serif text-xl text-charcoal">Detail kamar</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-secondary">Kamar</dt>
              <dd className="font-medium text-charcoal">{booking.room.room_number}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-secondary">Tipe</dt>
              <dd className="text-charcoal">{roomTypeName(booking.room.room_type_name)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-secondary">Check-in</dt>
              <dd className="tabular-nums text-charcoal">{formatDate(booking.check_in_date)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-secondary">Check-out</dt>
              <dd className="tabular-nums text-charcoal">{formatDate(booking.check_out_date)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-secondary">Jumlah tamu</dt>
              <dd className="tabular-nums text-charcoal">{booking.guest_count} orang</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-4">
              <dt className="font-medium text-charcoal">Total ({booking.nights} malam)</dt>
              <dd className="font-serif text-xl tabular-nums text-charcoal">
                {formatIDR(booking.total_amount)}
              </dd>
            </div>
          </dl>
          {booking.checked_in_at && (
            <p className="mt-5 text-sm text-ink-muted">
              Check-in: {formatDateTime(booking.checked_in_at)}
            </p>
          )}
          {booking.checked_out_at && (
            <p className="mt-1 text-sm text-ink-muted">
              Check-out: {formatDateTime(booking.checked_out_at)}
            </p>
          )}
        </section>

        <div className="space-y-6 lg:col-span-7">
          <PaymentPanel booking={booking} canSubmit={canSubmitPayment} />
          {isGuest && booking.actions.review.allowed && booking.status === "CHECKED_OUT" && (
            <ReviewPanel id={id} onSaved={() => setReviewSaved(true)} />
          )}
          {isGuest && booking.review && (
            <section className="rounded-[2px] border border-line bg-white p-6">
              <h2 className="font-serif text-xl text-charcoal">Ulasan Anda</h2>
              {reviewSaved && (
                <p role="status" className="mt-2 text-sm text-success">
                  Terima kasih, ulasan Anda tersimpan.
                </p>
              )}
              <p className="mt-3 text-sm font-medium text-charcoal">Penilaian {booking.review.rating}/5</p>
              {booking.review.comment && (
                <p className="mt-2 text-sm leading-6 text-ink-secondary">{booking.review.comment}</p>
              )}
            </section>
          )}

          {role === "ADMIN" && (
            <section className="rounded-[2px] border border-line bg-white p-6">
              <h2 className="font-serif text-xl text-charcoal">Operasional</h2>
              <p className="mt-2 text-sm text-ink-secondary">
                Gunakan tombol di bawah sesuai tahap reservasi yang telah terpenuhi.
              </p>
              {booking.status === "CONFIRMED" && (
                <div className="mt-5 space-y-3">
                  <button
                    type="button"
                    disabled={!booking.actions.check_in.allowed || adminAction.isPending}
                    onClick={() => adminAction.mutate("check_in")}
                    className="inline-flex min-h-12 items-center rounded-[2px] bg-charcoal px-5 text-sm font-medium text-white transition-colors hover:bg-charcoal-soft disabled:opacity-40"
                  >
                    Check-in
                  </button>
                  {!booking.actions.check_in.allowed && booking.actions.check_in.reason && (
                    <p className="text-sm text-ink-muted">
                      Check-in: {booking.actions.check_in.reason}
                    </p>
                  )}
                </div>
              )}
              {booking.status === "CHECKED_IN" && (
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={!booking.actions.check_out.allowed || adminAction.isPending}
                    onClick={() => adminAction.mutate("check_out")}
                    className="inline-flex min-h-12 items-center rounded-[2px] border border-line px-5 text-sm text-charcoal transition-colors hover:bg-ivory disabled:opacity-40"
                  >
                    Check-out
                  </button>
                </div>
              )}
              {booking.status !== "CONFIRMED" && booking.status !== "CHECKED_IN" && (
                <p className="mt-4 text-sm text-ink-muted">
                  {booking.actions.check_in.reason || booking.actions.check_out.reason || "Tidak ada tindakan operasional untuk status ini."}
                </p>
              )}
              <p aria-live="polite" className="sr-live">
                {adminAction.isPending ? "Memproses operasional" : ""}
              </p>
            </section>
          )}

          {isGuest && booking.actions.cancel.allowed && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-line bg-white p-6">
              <div>
                <h2 className="font-serif text-xl text-charcoal">Batalkan reservasi</h2>
                <p className="mt-2 text-sm text-ink-secondary">
                  Pembatalan hanya dapat dilakukan sebelum tahap check-in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="inline-flex min-h-12 items-center rounded-[2px] border border-danger/30 px-5 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
              >
                Batalkan reservasi
              </button>
            </section>
          )}
          {isGuest && !booking.actions.cancel.allowed && booking.actions.cancel.reason && (
            <p className="text-sm text-ink-muted">{booking.actions.cancel.reason}</p>
          )}
        </div>
      </div>

      <div className="mt-8">
        <Link href={role === "ADMIN" ? "/admin/bookings" : "/bookings"} className="inline-flex min-h-12 items-center text-charcoal underline underline-offset-4">
          Kembali ke daftar reservasi
        </Link>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Batalkan reservasi?"
        description={
          booking.status === "CONFIRMED"
            ? "Pengembalian dana tidak diproses oleh sistem. Status reservasi akan berubah menjadi dibatalkan dan kamar kembali tersedia."
            : "Status reservasi akan berubah menjadi dibatalkan dan kamar kembali tersedia. Tindakan ini tidak dapat dibatalkan."
        }
        confirmLabel="Ya, batalkan"
        destructive
        onCancel={() => setCancelOpen(false)}
        onConfirm={() => cancel.mutate()}
      />
    </div>
  );
}

function PaymentPanel({
  booking,
  canSubmit,
}: {
  booking: Booking;
  canSubmit: boolean;
}) {
  const payment = booking.payment;
  const status = payment?.status ?? "UNPAID";

  return (
    <section id="pembayaran" className="rounded-[2px] border border-line bg-white p-6">
      <h2 className="font-serif text-xl text-charcoal">Pembayaran</h2>

      {status === "REJECTED" && (
        <div role="alert" className="mt-5 flex gap-3 rounded-[2px] border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertTriangle size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">Pembayaran ditolak</p>
            <p className="mt-1">
              {payment?.rejection_reason
                ? `Alasan Admin: ${payment.rejection_reason}. Periksa instruksi pembayaran, lalu kirim bukti yang baru.`
                : "Periksa kembali instruksi pembayaran, lalu kirim bukti pembayaran yang baru."}
            </p>
          </div>
        </div>
      )}

      {status === "PENDING_VERIFICATION" && (
        <div className="mt-5 flex gap-3 rounded-[2px] border border-gold/40 bg-gold-soft px-4 py-3 text-sm text-gold-deep">
          <Clock3 size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">Menunggu verifikasi Admin</p>
            <p className="mt-1">
              Bukti pembayaran sudah diterima. Status reservasi akan berubah setelah Admin memverifikasi.
            </p>
          </div>
        </div>
      )}

      {status === "VERIFIED" && (
        <div className="mt-5 flex gap-3 rounded-[2px] border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          <CheckCircle2 size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">Pembayaran terverifikasi</p>
            <p className="mt-1">Reservasi dikonfirmasi dan siap untuk check-in.</p>
          </div>
        </div>
      )}

      {payment && (
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-ink-muted">Metode</dt>
            <dd className="mt-1 text-charcoal">{payment.method_label}</dd>
          </div>
          <div>
            <dt className="text-ink-muted">Jumlah</dt>
            <dd className="mt-1 tabular-nums text-charcoal">{formatIDR(payment.amount)}</dd>
          </div>
        </dl>
      )}

      {payment?.proof_available && (
        <div className="mt-4 space-y-3">
          <a
            href={api.proofUrl(payment.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center text-charcoal underline underline-offset-4"
          >
            Lihat bukti pembayaran
          </a>
          <details className="rounded-[2px] border border-line bg-ivory p-3">
            <summary className="cursor-pointer text-sm font-medium text-charcoal">
              Pratinjau bukti
            </summary>
            <div className="mt-3 overflow-hidden rounded-[2px] border border-line bg-white">
              {payment.proof_mime?.startsWith("image/") ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={api.proofUrl(payment.id)}
                  alt="Pratinjau bukti pembayaran"
                  className="max-h-120 w-full object-contain"
                />
              ) : (
                <iframe
                  src={api.proofUrl(payment.id)}
                  title="Pratinjau bukti pembayaran"
                  className="h-120 w-full"
                />
              )}
            </div>
          </details>
        </div>
      )}

      {payment && payment.proofs.length > 0 && (
        <section className="mt-6 border-t border-line pt-5">
          <h3 className="font-serif text-base text-charcoal">Riwayat bukti pembayaran</h3>
          <ol className="mt-4 space-y-3">
            {payment.proofs.map((proof, index) => (
              <li key={proof.id} className="rounded-[2px] border border-line bg-ivory px-3 py-2 text-sm">
                <p className="font-medium text-charcoal">{proof.original_name}</p>
                <p className="mt-1 text-sm text-ink-muted">
                  Diunggah {formatDateTime(proof.uploaded_at)}
                  {index === payment.proofs.length - 1 ? " · Bukti aktif" : ""}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {canSubmit && <PaymentForm bookingId={booking.id} instructions={booking.payment_instructions} />}
      {!canSubmit && status === "UNPAID" && (
        <p className="mt-4 text-sm text-ink-secondary">
          {booking.actions.payment.reason || "Pembayaran tidak dapat dikirim untuk reservasi ini."}
        </p>
      )}
    </section>
  );
}

function PaymentForm({
  bookingId,
  instructions,
}: {
  bookingId: number;
  instructions: Record<string, string>;
}) {
  const queryClient = useQueryClient();
  const hydrated = useHydrated();
  const [success, setSuccess] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    resetField,
    setError,
    formState: { errors },
  } = useForm<PaymentValues>({
    resolver: zodResolver(paymentSchema),
    mode: "onBlur",
    defaultValues: { method: "BANK_TRANSFER", proof: null },
  });
  const [method, setMethod] = useState<PaymentValues["method"]>("BANK_TRANSFER");
  const mutation = useMutation({
    mutationFn: (values: PaymentValues) => api.submitPayment(bookingId, values.method, values.proof ?? null),
    onSuccess: () => {
      setSuccess(true);
      void queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
    },
    onError: (error: unknown) => {
      setSuccess(false);
      const mapped = fieldErrors(error);
      if (mapped.proof) setError("proof", { message: mapped.proof });
      else setError("root", { message: errorMessage(error) });
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      noValidate
      className="mt-6 border-t border-line pt-6"
    >
      <h3 className="font-serif text-lg text-charcoal">Kirim bukti pembayaran</h3>
      <p className="mt-2 text-sm text-ink-secondary">
        Pilih metode, ikuti instruksi, lalu unggah bukti pembayaran (JPG, PNG, atau PDF, maksimal 2 MB).
      </p>

      <div className="mt-5">
        <Field label="Metode pembayaran" name="method" error={errors.method?.message}>
          <Select
            id="method"
            {...register("method", {
              onChange: (event) => {
                setMethod(event.target.value as PaymentValues["method"]);
                resetField("proof");
              },
            })}
          >
            {METHODS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-5 rounded-[2px] border border-line bg-ivory p-4">
        <p className="text-sm font-medium text-ink-muted">Instruksi pembayaran</p>
        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-charcoal">
          {instructions[method] ?? "Ikuti instruksi pembayaran yang diberikan hotel."}
        </p>
      </div>

      {method !== "CASH" && (
        <div className="mt-5">
          <Field label="Bukti pembayaran" name="proof" error={errors.proof?.message}>
            <TextInput
              id="proof"
              name="proof"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
              onChange={(event) => setValue("proof", event.target.files?.[0] ?? null, { shouldValidate: true })}
              invalid={Boolean(errors.proof)}
            />
          </Field>
        </div>
      )}

      {errors.root?.message && (
        <p role="alert" className="mt-4 text-sm text-danger">{errors.root.message}</p>
      )}
      {success && (
        <p role="status" className="mt-4 text-sm text-success">
          Bukti pembayaran berhasil dikirim. Menunggu verifikasi Admin.
        </p>
      )}

      <button
        type="submit"
        disabled={!hydrated || mutation.isPending}
        className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep ${mutation.isPending ? "opacity-60" : ""}`}
      >
        {mutation.isPending ? "Mengirim..." : "Kirim pembayaran"}
      </button>
      <p aria-live="polite" className="sr-live">
        {mutation.isPending ? "Sedang mengirim bukti pembayaran" : ""}
      </p>
    </form>
  );
}

function ReviewPanel({ id, onSaved }: { id: number; onSaved: () => void }) {
  const queryClient = useQueryClient();
  const hydrated = useHydrated();
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    mode: "onBlur",
    defaultValues: { rating: 5, comment: "" },
  });
  const [rating, setRating] = useState(5);
  const mutation = useMutation({
    mutationFn: (values: ReviewValues) => api.review(id, values.rating, values.comment ?? ""),
    onSuccess: () => {
      onSaved();
      void queryClient.invalidateQueries({ queryKey: ["booking", id] });
    },
    onError: (error: unknown) => setError("root", { message: errorMessage(error) }),
  });

  return (
    <form
      id="ulasan"
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      noValidate
      className="rounded-[2px] border border-line bg-white p-6"
    >
      <h2 className="font-serif text-xl text-charcoal">Bagikan pengalaman menginap</h2>
      <p className="mt-2 text-sm text-ink-secondary">
        Penilaian hanya dapat dikirim sekali untuk reservasi yang sudah check-out.
      </p>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-charcoal-soft">Penilaian</legend>
        <div className="mt-3 flex gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setRating(value);
                setValue("rating", value, { shouldValidate: true });
              }}
              aria-pressed={rating === value}
              className={`grid h-12 w-12 place-items-center rounded-[2px] border text-sm tabular-nums transition-colors ${
                rating === value
                  ? "border-charcoal bg-charcoal text-white"
                  : "border-line text-charcoal hover:bg-ivory"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
        {errors.rating && <p className="mt-2 text-sm text-danger">{errors.rating.message}</p>}
      </fieldset>

      <div className="mt-5">
        <Field label="Komentar (opsional)" name="comment" error={errors.comment?.message}>
          <TextArea id="comment" {...register("comment")} placeholder="Ceritakan pengalaman Anda" />
        </Field>
      </div>

      {errors.root?.message && (
        <p role="alert" className="mt-4 text-sm text-danger">{errors.root.message}</p>
      )}
      <button
        type="submit"
        disabled={!hydrated || mutation.isPending}
        className={`mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep ${mutation.isPending ? "opacity-60" : ""}`}
      >
        {mutation.isPending ? "Mengirim..." : "Kirim ulasan"}
      </button>
      <p aria-live="polite" className="sr-live">
        {mutation.isPending ? "Sedang menyimpan ulasan" : ""}
      </p>
    </form>
  );
}
