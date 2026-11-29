import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Pendaftaran Akun Tamu Baru",
  description: "Buat akun tamu Nocturn Haven untuk memesan kamar.",
};

export default function RegisterPage() {
  return (
    <AuthCard
      eyebrow="Reservasi tamu"
      title="Pendaftaran Akun Tamu Baru"
      description="Daftar sekali untuk memesan kamar, melihat reservasi, dan meninggalkan ulasan setelah menginap."
      footer={
        <p className="text-center text-sm text-ink-secondary">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-charcoal underline underline-offset-4">
            Masuk
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
