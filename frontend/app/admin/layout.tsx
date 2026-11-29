import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { currentUser } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fadmin");
  if (user.role !== "ADMIN") redirect("/rooms");

  return <AdminShell user={user}>{children}</AdminShell>;
}
