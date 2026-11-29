"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DayPicker, type DateRange } from "react-day-picker";
import { id as localeId } from "react-day-picker/locale/id";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Field, TextInput } from "@/components/ui/field";
import { useHydrated } from "@/hooks/use-hydrated";
import { fromISODate, toISODate } from "@/lib/format";
import { searchSchema, type SearchValues } from "@/lib/validations/forms";

export function SearchForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const today = new Date();
  const initial = {
    check_in: toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)),
    check_out: toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3)),
    guests: 2,
  };
  const [range, setRange] = useState<DateRange>({
    from: fromISODate(initial.check_in),
    to: fromISODate(initial.check_out),
  });
  const {
    register,
    handleSubmit,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<SearchValues>({
    resolver: zodResolver(searchSchema),
    mode: "onBlur",
    defaultValues: initial,
  });

  const submit = handleSubmit((values) => {
    const query = new URLSearchParams({
      check_in: values.check_in,
      check_out: values.check_out,
      guests: String(values.guests),
    });
    router.push(`/rooms?${query.toString()}`);
  });

  return (
    <form
      onSubmit={submit}
      noValidate
      className="rounded-xl border-t-4 border-navy-deep bg-surface p-6 shadow-[0_16px_40px_rgba(17,24,39,0.18)]"
    >
      <h2 className="font-display text-2xl text-navy">Cari kamar yang tersedia</h2>
      <p className="mt-2 text-sm text-slate-600">Pilih tanggal masuk dan keluar untuk melihat pilihan kamar.</p>

      <input type="hidden" {...register("check_in")} />
      <input type="hidden" {...register("check_out")} />

      <div className="mt-6 flex justify-center rounded-lg border border-slate-line bg-slate-canvas p-3">
        <DayPicker
          mode="range"
          locale={localeId}
          selected={range}
          numberOfMonths={1}
          disabled={{ before: new Date(today.getFullYear(), today.getMonth(), today.getDate()) }}
          onSelect={(next) => {
            if (!next?.from) return;
            setRange(next);
            setValue("check_in", toISODate(next.from), { shouldValidate: true });
            setValue("check_out", next.to ? toISODate(next.to) : "", { shouldValidate: true });
            void trigger(["check_in", "check_out"]);
          }}
        />
      </div>

      {errors.check_out?.message && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {errors.check_out.message}
        </p>
      )}

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-line px-4 py-3">
          <p className="text-xs text-slate-500">Check-in</p>
          <p className="mt-1 font-medium tabular-nums text-navy">
            {range.from ? fromISODate(toISODate(range.from)).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "—"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-line px-4 py-3">
          <p className="text-xs text-slate-500">Check-out</p>
          <p className="mt-1 font-medium tabular-nums text-navy">
            {range.to ? fromISODate(toISODate(range.to)).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "—"}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <Field label="Jumlah tamu" name="guests" error={errors.guests?.message}>
          <TextInput
            id="guests"
            type="number"
            min={1}
            max={20}
            {...register("guests", { valueAsNumber: true })}
            invalid={Boolean(errors.guests)}
          />
        </Field>
      </div>

      <button
        type="submit"
        disabled={!hydrated}
        className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f]"
      >
        Lihat kamar tersedia
      </button>
    </form>
  );
}
