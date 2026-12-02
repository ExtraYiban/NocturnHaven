"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { refreshRoomTypes } from "@/app/admin/room-types/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Drawer } from "@/components/ui/drawer";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage, fieldErrors } from "@/lib/api/client";
import { formatIDR } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import type { RoomType } from "@/lib/api/types";
import { roomTypeSchema, type RoomTypeValues } from "@/lib/validations/forms";

type Editor = { mode: "create" | "edit"; item?: RoomType } | null;

export function RoomTypesPanel() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editor, setEditor] = useState<Editor>(null);
  const [deleting, setDeleting] = useState<RoomType | null>(null);
  const query = useQuery({ queryKey: ["room-types"], queryFn: () => api.roomTypes() });

  const form = useForm<RoomTypeValues>({
    resolver: zodResolver(roomTypeSchema),
    mode: "onBlur",
    defaultValues: { name: "", description: "", capacity: 2, price_per_night: 500000 },
  });

  const mutation = useMutation({
    mutationFn: ({ mode, id, values }: { mode: "create" | "edit"; id?: number; values: RoomTypeValues }) =>
      mode === "create" ? api.createRoomType(values) : api.updateRoomType(id ?? 0, values),
    onSuccess: (_data, variables) => {
      setEditor(null);
      toast.success(
        variables.mode === "create"
          ? "Tipe kamar berhasil ditambahkan."
          : "Tipe kamar berhasil diperbarui.",
      );
      void queryClient.invalidateQueries({ queryKey: ["room-types"] });
      void queryClient.invalidateQueries({ queryKey: ["rooms"] });
      void refreshRoomTypes();
    },
    onError: (error: unknown) => {
      const mapped = fieldErrors(error);
      for (const [field, msg] of Object.entries(mapped)) {
        if (field === "name" || field === "description" || field === "capacity" || field === "price_per_night") {
          form.setError(field, { message: msg });
        }
      }
      form.setError("root", { message: errorMessage(error) });
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteRoomType(id),
    onSuccess: () => {
      setDeleting(null);
      toast.success("Tipe kamar berhasil dihapus.");
      void queryClient.invalidateQueries({ queryKey: ["room-types"] });
      void refreshRoomTypes();
    },
    onError: (error: unknown) => {
      setDeleting(null);
      toast.error(errorMessage(error));
    },
  });

  useEffect(() => {
    if (!editor) return;
    form.reset({
      name: editor.item?.name ?? "",
      description: editor.item?.description ?? "",
      capacity: editor.item?.capacity ?? 2,
      price_per_night: Number(editor.item?.price_per_night ?? 500000),
    });
    form.clearErrors();
  }, [editor, form]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-sm text-ink-muted">Administrasi</p>
          <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Kelola tipe kamar</h1>
          <p className="mt-5 max-w-2xl text-sm leading-6 text-ink-secondary">
            Tentukan kapasitas dan harga per malam untuk setiap tipe kamar.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditor({ mode: "create" })}
          className="inline-flex min-h-12 items-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep"
        >
          Tambah tipe kamar
        </button>
      </div>

      {query.isPending && <div className="mt-8"><LoadingState label="Memuat tipe kamar" /></div>}
      {query.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        </div>
      )}
      {query.isSuccess && query.data.length === 0 && (
        <div className="mt-8">
          <EmptyState title="Belum ada tipe kamar" description="Tambahkan tipe kamar pertama untuk mulai menerima reservasi." />
        </div>
      )}

      {query.data && query.data.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-[2px] border border-line bg-white">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead className="border-b border-line bg-ivory text-left text-sm text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-4 font-medium">Nama</th>
                <th scope="col" className="px-5 py-4 font-medium">Deskripsi</th>
                <th scope="col" className="px-5 py-4 font-medium">Kapasitas</th>
                <th scope="col" className="px-5 py-4 text-right font-medium">Harga per malam</th>
                <th scope="col" className="px-5 py-4 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {query.data.map((item) => (
                <tr key={item.id} className="border-t border-line first:border-t-0">
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-charcoal">{roomTypeName(item.name)}</td>
                  <td className="max-w-xs px-5 py-4 text-ink-secondary">{item.description ?? "—"}</td>
                  <td className="whitespace-nowrap px-5 py-4 tabular-nums text-ink-secondary">{item.capacity} tamu</td>
                  <td className="whitespace-nowrap px-5 py-4 text-right tabular-nums text-charcoal">{formatIDR(item.price_per_night)}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditor({ mode: "edit", item })}
                        aria-label={`Ubah ${roomTypeName(item.name)}`}
                        className="grid h-12 w-12 place-items-center rounded-[2px] border border-line text-charcoal transition-colors hover:bg-ivory"
                      >
                        <Pencil size={18} strokeWidth={1.5} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(item)}
                        aria-label={`Hapus ${roomTypeName(item.name)}`}
                        className="grid h-12 w-12 place-items-center rounded-[2px] border border-danger/30 text-danger transition-colors hover:bg-danger/10"
                      >
                        <Trash2 size={18} strokeWidth={1.5} aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={editor !== null}
        title={editor?.mode === "edit" ? "Ubah tipe kamar" : "Tambah tipe kamar"}
        description="Perubahan pada katalog langsung terlihat di halaman pencarian."
        onClose={() => setEditor(null)}
      >
        <form
          onSubmit={form.handleSubmit((values) => {
            if (editor?.mode === "edit") mutation.mutate({ mode: "edit", id: editor.item?.id, values });
            else mutation.mutate({ mode: "create", values });
          })}
          noValidate
          className="flex flex-col gap-5"
        >
          <Field label="Nama tipe kamar" name="name" error={form.formState.errors.name?.message}>
            <TextInput id="name" {...form.register("name")} invalid={Boolean(form.formState.errors.name)} />
          </Field>
          <Field label="Deskripsi" name="description" error={form.formState.errors.description?.message}>
            <TextArea id="description" {...form.register("description")} />
          </Field>
          <Field label="Kapasitas tamu" name="capacity" error={form.formState.errors.capacity?.message}>
            <TextInput id="capacity" type="number" min={1} max={20} {...form.register("capacity", { valueAsNumber: true })} invalid={Boolean(form.formState.errors.capacity)} />
          </Field>
          <Field label="Harga per malam (IDR)" name="price_per_night" error={form.formState.errors.price_per_night?.message}>
            <TextInput id="price_per_night" type="number" min={1} step={1000} {...form.register("price_per_night", { valueAsNumber: true })} invalid={Boolean(form.formState.errors.price_per_night)} />
          </Field>
          {form.formState.errors.root?.message && (
            <p role="alert" className="text-sm text-danger">{form.formState.errors.root.message}</p>
          )}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep disabled:opacity-60"
          >
            {mutation.isPending ? "Menyimpan..." : editor?.mode === "edit" ? "Simpan perubahan" : "Tambah tipe kamar"}
          </button>
          <p aria-live="polite" className="sr-live">
            {mutation.isPending ? "Sedang menyimpan tipe kamar" : ""}
          </p>
        </form>
      </Drawer>

      <ConfirmDialog
        open={deleting !== null}
        title="Hapus tipe kamar?"
        description="Tipe kamar yang masih memiliki kamar tidak dapat dihapus. Pindahkan kamar terlebih dahulu."
        confirmLabel="Ya, hapus"
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
        }}
      />
    </div>
  );
}
