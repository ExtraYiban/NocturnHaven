import type { Metadata } from "next";

import { UsersPanel } from "@/components/admin/users-panel";

export const metadata: Metadata = {
  title: "Kelola pengguna",
  description: "Kelola status akun tamu hotel.",
};

export default function AdminUsersPage() {
  return <UsersPanel />;
}
