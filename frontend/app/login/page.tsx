import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { currentUser } from "@/lib/api/server";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Masuk ke Akun Anda",
  description: "Masuk ke akun Nocturn Haven untuk melanjutkan reservasi.",
};

export default async function LoginPage() {
  const user = await currentUser();
  if (user?.role === "ADMIN") redirect("/admin");

  return (
    <AuthCard
      eyebrow="Akses tamu dan admin"
      title="Masuk ke Akun Anda"
      description="Gunakan email dan kata sandi yang terdaftar untuk melanjutkan."
      footer={
        <p className="text-center text-sm text-slate-600">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-navy underline underline-offset-4">
            Daftar
          </Link>
        </p>
      }
    >
      <Suspense fallback={<p className="text-sm text-slate-500">Menyiapkan formulir...</p>}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
