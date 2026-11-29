"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Field, TextInput } from "@/components/ui/field";
import { useHydrated } from "@/hooks/use-hydrated";
import { api, errorMessage, fieldErrors } from "@/lib/api/client";
import type { User } from "@/lib/api/types";
import { loginSchema, type LoginValues } from "@/lib/validations/forms";

function safeDestination(next: string | null, role: User["role"]): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return role === "ADMIN" ? "/admin" : "/rooms";
}

export function LoginForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
    defaultValues: {
      email: searchParams.get("email") ?? "",
      password: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (values: LoginValues) => api.login(values),
    onSuccess: (user) => {
      queryClient.invalidateQueries();
      router.replace(safeDestination(searchParams.get("next"), user.role));
      router.refresh();
    },
    onError: (error: unknown) => {
      const mapped = fieldErrors(error);
      if (Object.keys(mapped).length === 0) {
        setError("root", { message: errorMessage(error) });
        return;
      }
      for (const [field, message] of Object.entries(mapped)) {
        if (["email", "password"].includes(field)) {
          setError(field as keyof LoginValues, { message });
        }
      }
      if (!mapped.email && !mapped.password) {
        setError("root", { message: errorMessage(error) });
      }
    },
  });

  const justRegistered = searchParams.get("registered") === "1";

  return (
    <form
      onSubmit={handleSubmit((values) => mutation.mutate(values))}
      noValidate
      className="flex flex-col gap-5"
    >
      {justRegistered && (
        <p role="status" className="rounded-[2px] border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          Akun berhasil dibuat. Masuk untuk melanjutkan reservasi.
        </p>
      )}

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

      <Field label="Kata Sandi" name="password" error={errors.password?.message}>
        <div className="relative">
          <TextInput
            id="password"
            type={showPassword ? "text" : "password"}
            {...register("password")}
            autoComplete="current-password"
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
        {mutation.isPending ? "Memeriksa..." : "Masuk"}
      </button>

      <p aria-live="polite" className="sr-live">
        {mutation.isPending ? "Sedang memeriksa akun" : ""}
      </p>
    </form>
  );
}
