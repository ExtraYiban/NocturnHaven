import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk ke Akun Anda",
  description: "Masuk ke akun Nocturn Haven untuk melanjutkan reservasi.",
};

export default function LoginPage() {
  return (
    <AuthCard
      eyebrow="Akses tamu dan admin"
      title="Masuk ke Akun Anda"
      description="Gunakan email dan kata sandi yang terdaftar untuk melanjutkan."
      footer={
        <p className="text-center text-sm text-ink-secondary">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-charcoal underline underline-offset-4">
            Daftar
          </Link>
        </p>
      }
    >
      <Suspense fallback={<p className="text-sm text-ink-muted">Menyiapkan formulir...</p>}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
