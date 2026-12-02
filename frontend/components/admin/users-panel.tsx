"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/api/client";
import { formatDateShort } from "@/lib/format";

export function UsersPanel() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const query = useQuery({
    queryKey: ["admin-users", page],
    queryFn: () => api.adminUsers(page),
  });
  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "ACTIVE" | "INACTIVE" }) =>
      api.setUserStatus(id, status),
    onSuccess: (user) => {
      setPendingId(null);
      toast.success(`Status ${user.name} berhasil diperbarui.`);
      void queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (error: unknown) => {
      setPendingId(null);
      toast.error(errorMessage(error));
    },
  });
  const data = query.data;
  const target = data?.items.find((user) => user.id === pendingId);

  return (
    <div>
      <p className="text-sm text-ink-muted">Administrasi</p>
      <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Kelola pengguna</h1>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-ink-secondary">
        Aktifkan atau nonaktifkan akun tamu. Status akun Admin tidak dapat diubah.
      </p>

      {query.isPending && <div className="mt-8"><LoadingState label="Memuat pengguna" /></div>}
      {query.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}
      {query.isSuccess && data?.items.length === 0 && (
        <div className="mt-8">
          <EmptyState title="Belum ada tamu terdaftar" description="Akun tamu baru akan muncul di sini setelah registrasi." />
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="mt-8 overflow-x-auto rounded-[2px] border border-line bg-white">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead className="border-b border-line bg-ivory text-left text-sm text-ink-muted">
                <tr>
                  <th scope="col" className="px-5 py-4 font-medium">Nama</th>
                  <th scope="col" className="px-5 py-4 font-medium">Email</th>
                  <th scope="col" className="px-5 py-4 font-medium">Telepon</th>
                  <th scope="col" className="px-5 py-4 font-medium">Bergabung</th>
                  <th scope="col" className="px-5 py-4 font-medium">Status</th>
                  <th scope="col" className="px-5 py-4 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => (
                  <tr key={user.id} className="border-t border-line first:border-t-0">
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-charcoal">{user.name}</td>
                    <td className="px-5 py-4 text-ink-secondary">{user.email}</td>
                    <td className="whitespace-nowrap px-5 py-4 tabular-nums text-ink-secondary">{user.phone ?? "—"}</td>
                    <td className="whitespace-nowrap px-5 py-4 tabular-nums text-ink-secondary">{formatDateShort(new Date(user.created_at))}</td>
                    <td className="px-5 py-4"><StatusBadge status={user.status} /></td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        onClick={() =>
                          user.status === "ACTIVE"
                            ? setPendingId(user.id)
                            : mutation.mutate({ id: user.id, status: "ACTIVE" })
                        }
                        className="inline-flex min-h-12 items-center rounded-[2px] border border-line bg-white px-4 text-charcoal transition-colors hover:border-charcoal disabled:opacity-40"
                      >
                        {user.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <nav aria-label="Halaman pengguna" className="mt-6 flex items-center justify-between text-sm">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="min-h-12 rounded-[2px] border border-line bg-white px-4 text-charcoal transition-colors hover:border-charcoal disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <p className="tabular-nums text-ink-muted">Halaman {data.page} dari {Math.max(1, data.total_pages)}</p>
            <button
              type="button"
              disabled={page >= data.total_pages}
              onClick={() => setPage((value) => Math.min(data.total_pages, value + 1))}
              className="min-h-12 rounded-[2px] border border-line bg-white px-4 text-charcoal transition-colors hover:border-charcoal disabled:opacity-40"
            >
              Berikutnya
            </button>
          </nav>
        </>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title="Nonaktifkan akun?"
        description={`Akun ${target?.name ?? "tamu"} tidak dapat digunakan untuk masuk sampai diaktifkan kembali.`}
        confirmLabel="Nonaktifkan"
        destructive
        onCancel={() => setPendingId(null)}
        onConfirm={() => {
          if (target) mutation.mutate({ id: target.id, status: "INACTIVE" });
        }}
      />
    </div>
  );
}
