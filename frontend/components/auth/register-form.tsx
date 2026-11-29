"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Field, TextInput } from "@/components/ui/field";
import { useHydrated } from "@/hooks/use-hydrated";
import { api, errorMessage, fieldErrors } from "@/lib/api/client";
import { registerSchema, type RegisterValues } from "@/lib/validations/forms";

const defaultValues: RegisterValues = {
  name: "",
  email: "",
  phone: "",
  password: "",
};

export function RegisterForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onBlur",
    defaultValues,
  });

  const mutation = useMutation({
    mutationFn: (values: RegisterValues) => api.register(values),
    onSuccess: (_data, values) => {
      const query = new URLSearchParams({
        registered: "1",
        email: values.email,
      });
      router.push(`/login?${query.toString()}`);
      router.refresh();
    },
    onError: (error: unknown) => {
      const mapped = fieldErrors(error);
      for (const [field, message] of Object.entries(mapped)) {
        if (field in defaultValues) {
          setError(field as keyof RegisterValues, { message });
        }
      }
      if (Object.keys(mapped).length === 0) {
        setError("root", { message: errorMessage(error) });
      }
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      noValidate
      className="flex flex-col gap-5"
    >
      <Field label="Nama Lengkap" name="name" error={errors.name?.message}>
        <TextInput
          id="name"
          {...register("name")}
          autoComplete="name"
          placeholder="Nama sesuai identitas"
          invalid={Boolean(errors.name)}
        />
      </Field>

      <Field label="Email" name="email" error={errors.email?.message}>
        <TextInput
          id="email"
          type="email"
          {...register("email")}
          autoComplete="email"
          placeholder="nama@email.com"
          invalid={Boolean(errors.email)}
        />
      </Field>

      <Field label="Nomor Telepon" name="phone" error={errors.phone?.message}>
        <TextInput
          id="phone"
          type="tel"
          {...register("phone")}
          autoComplete="tel"
          placeholder="081234567890"
          invalid={Boolean(errors.phone)}
        />
      </Field>

      <Field
        label="Kata Sandi"
        name="password"
        error={errors.password?.message}
        hint="Minimal 8 karakter, mengandung huruf dan angka"
      >
        <div className="relative">
          <TextInput
            id="password"
            type={showPassword ? "text" : "password"}
            {...register("password")}
            autoComplete="new-password"
            className="pr-12"
            invalid={Boolean(errors.password)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-ink-muted transition-colors hover:text-charcoal"
          >
            {showPassword ? <EyeOff size={18} strokeWidth={1.5} aria-hidden /> : <Eye size={18} strokeWidth={1.5} aria-hidden />}
          </button>
        </div>
      </Field>

      {errors.root?.message && (
        <p role="alert" className="text-sm text-danger">
          {errors.root.message}
        </p>
      )}

      <button
        type="submit"
        disabled={!hydrated || mutation.isPending}
        className={`mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep ${mutation.isPending ? "opacity-60" : ""}`}
      >
        {mutation.isPending ? "Membuat akun..." : "Buat Akun"}
      </button>

      <p aria-live="polite" className="sr-live">
        {mutation.isPending ? "Sedang membuat akun" : ""}
      </p>
    </form>
  );
}
