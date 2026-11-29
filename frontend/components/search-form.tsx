"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { id as localeId } from "react-day-picker/locale/id";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, TextInput } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useHydrated } from "@/hooks/use-hydrated";
import { fromISODate, toISODate } from "@/lib/format";
import { searchSchema, type SearchValues } from "@/lib/validations/forms";

const dateLabel = (date: Date | undefined) =>
  date
    ? date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : "Belum dipilih";

interface SearchFormProps {
  destination?: string;
  submitLabel?: string;
  heading?: string;
  initialValues?: { check_in: string; check_out: string; guests: number };
}

export function SearchForm({
  destination = "/rooms",
  submitLabel = "Lihat kamar tersedia",
  heading = "Rencanakan menginap Anda",
  initialValues,
}: SearchFormProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const today = new Date();
  const initial = initialValues ?? {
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
    router.push(`${destination}?${query.toString()}`);
  });

  return (
    <form onSubmit={submit} noValidate className="border border-line bg-white p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Reservasi langsung</p>
          <h2 className="mt-3 font-serif text-2xl font-normal text-charcoal">
            {heading}
          </h2>
        </div>
        <CalendarDays size={22} strokeWidth={1.5} className="mt-1 shrink-0 text-gold-deep" aria-hidden />
      </div>
      <p className="mt-3 text-sm leading-6 text-ink-muted">
        Pilih tanggal masuk dan keluar untuk melihat kamar yang benar-benar tersedia.
      </p>

      <input type="hidden" {...register("check_in")} />
      <input type="hidden" {...register("check_out")} />

      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="flex min-h-14 flex-col items-start justify-center border border-line bg-white px-4 text-left transition-colors hover:border-gold"
            >
              <span className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-in</span>
              <span className="mt-1 text-sm tabular-nums text-charcoal">{dateLabel(range.from)}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto border-line bg-white p-3">
            <Calendar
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
          </PopoverContent>
        </Popover>
        <div className="flex min-h-14 flex-col justify-center border border-line bg-beige/40 px-4">
          <span className="text-sm uppercase tracking-[0.1em] text-ink-muted">Check-out</span>
          <span className="mt-1 text-sm tabular-nums text-charcoal">{dateLabel(range.to)}</span>
        </div>
      </div>

      {errors.check_in?.message && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {errors.check_in.message}
        </p>
      )}
      {errors.check_out?.message && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {errors.check_out.message}
        </p>
      )}

      <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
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
        <Button type="submit" size="lg" disabled={!hydrated} className="w-full sm:w-auto">
          {submitLabel} <ArrowRight size={18} strokeWidth={1.5} aria-hidden />
        </Button>
      </div>
    </form>
  );
}
