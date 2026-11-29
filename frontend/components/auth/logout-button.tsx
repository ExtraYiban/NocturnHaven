"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { api, errorMessage } from "@/lib/api/client";

export function LogoutButton() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => api.logout(),
    onSuccess: () => {
      queryClient.clear();
      router.replace("/login");
      router.refresh();
    },
  });

  return (
    <>
      <button
      type="button"
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
      className="min-h-11 rounded-lg border border-slate-line px-4 text-sm text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60"
    >
        {mutation.isPending ? "Keluar..." : "Keluar"}
      </button>
      <span aria-live="polite" className="sr-live">
        {mutation.isError ? errorMessage(mutation.error) : ""}
      </span>
    </>
  );
}
