"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { refreshRoomTypes } from "@/app/admin/room-types/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select, TextInput } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { api, errorMessage } from "@/lib/api/client";
import { formatIDR } from "@/lib/format";
import type { Room, RoomStatus } from "@/lib/api/types";
import { roomSchema, type RoomValues } from "@/lib/validations/forms";

type Editor = { mode: "create" | "edit"; item?: Room } | null;
const STATUSES: RoomStatus[] = ["CLEAN", "DIRTY", "MAINTENANCE"];

export function RoomsPanel() {
  const queryClient = useQueryClient();
  const [editor, setEditor] = useState<Editor>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);
  const [message, setMessage] = useState("");
  const rooms = useQuery({ queryKey: ["admin-rooms"], queryFn: () => api.adminRooms() });
  const types = useQuery({ queryKey: ["room-types"], queryFn: () => api.roomTypes() });

  const mutation = useMutation({
    mutationFn: ({ mode, id, values }: { mode: "create" | "edit"; id?: number; values: RoomValues }) =>
      mode === "create" ? api.createRoom(values) : api.updateRoom(id ?? 0, values),
    onSuccess: (_data, variables) => {
      setEditor(null);
      setMessage(variables.mode === "create" ? "Kamar berhasil ditambahkan." : "Kamar berhasil diperbarui.");
      void queryClient.invalidateQueries({ queryKey: ["admin-rooms"] });
      void queryClient.invalidateQueries({ queryKey: ["rooms"] });
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-report"] });
      void refreshRoomTypes();
    },
    onError: (error: unknown) => setMessage(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteRoom(id),
    onSuccess: () => {
      setDeleting(null);
      setMessage("Kamar berhasil dihapus.");
      void queryClient.invalidateQueries({ queryKey: ["admin-rooms"] });
      void queryClient.invalidateQueries({ queryKey: ["rooms"] });
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
      void refreshRoomTypes();
    },
    onError: (error: unknown) => {
      setDeleting(null);
      setMessage(errorMessage(error));
    },
  });

  const form = useForm<RoomValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: { room_number: "", room_type_id: 0, status: "CLEAN" },
  });

  useEffect(() => {
    const availableTypes = types.data ?? [];
    if (!editor || availableTypes.length === 0) return;
    form.reset({
      room_number: editor.item?.room_number ?? "",
      room_type_id: editor.item?.room_type_id ?? availableTypes[0]?.id ?? 0,
      status: editor.item?.status ?? "CLEAN",
    });
    form.clearErrors();
  }, [editor, form, types.data]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-sm text-slate-500">Administrasi</p>
          <h1 className="signature-rule mt-2 font-display text-3xl text-navy sm:text-4xl">Kelola kamar</h1>
          <p className="mt-5 max-w-2xl text-sm leading-6 text-slate-600">
            Nomor kamar harus unik. Kamar yang sedang dipakai reservasi tidak dapat dihapus.
          </p>
        </div>
        <button
          type="button"
          disabled={(types.data?.length ?? 0) === 0}
          onClick={() => {
            setMessage("");
            setEditor({ mode: "create" });
          }}
          className="inline-flex min-h-12 items-center rounded-lg bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f] disabled:opacity-50"
        >
          Tambah kamar
        </button>
      </div>

      <p aria-live="polite" className={`mt-4 text-sm ${message.includes("berhasil") ? "text-success" : "text-danger"}`}>
        {message}
      </p>

      {rooms.isPending && <div className="mt-8"><LoadingState label="Memuat kamar" /></div>}
      {rooms.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(rooms.error)} onRetry={() => void rooms.refetch()} />
        </div>
      )}
      {rooms.isSuccess && rooms.data.length === 0 && (
        <div className="mt-8">
          <EmptyState title="Belum ada kamar" description="Tambahkan unit kamar setelah tipe kamar tersedia." />
        </div>
      )}

      {rooms.data && rooms.data.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-xl border border-slate-line bg-surface">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead className="bg-slate-canvas text-left text-xs text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-4 font-medium">Nomor</th>
                <th scope="col" className="px-5 py-4 font-medium">Tipe kamar</th>
                <th scope="col" className="px-5 py-4 font-medium">Kapasitas</th>
                <th scope="col" className="px-5 py-4 text-right font-medium">Harga</th>
                <th scope="col" className="px-5 py-4 font-medium">Status</th>
                <th scope="col" className="px-5 py-4 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rooms.data.map((room) => (
                <tr key={room.id} className="border-t border-slate-line">
                  <td className="px-5 py-4 font-medium text-navy">{room.room_number}</td>
                  <td className="px-5 py-4 text-slate-600">{room.room_type_name}</td>
                  <td className="px-5 py-4 tabular-nums text-slate-600">{room.capacity} tamu</td>
                  <td className="px-5 py-4 text-right tabular-nums text-navy">{formatIDR(room.price_per_night)}</td>
                  <td className="px-5 py-4"><StatusBadge status={room.status} /></td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditor({ mode: "edit", item: room })}
                        aria-label={`Ubah kamar ${room.room_number}`}
                        className="grid h-11 w-11 place-items-center rounded-lg border border-slate-line text-navy transition-colors hover:bg-slate-canvas"
                      >
                        <Pencil size={16} strokeWidth={1.5} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(room)}
                        aria-label={`Hapus kamar ${room.room_number}`}
                        className="grid h-11 w-11 place-items-center rounded-lg border border-rose-200 text-danger transition-colors hover:bg-rose-50"
                      >
                        <Trash2 size={16} strokeWidth={1.5} aria-hidden />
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
        title={editor?.mode === "edit" ? "Ubah kamar" : "Tambah kamar"}
        description="Status kamar menentukan ketersediaan untuk reservasi baru."
        onClose={() => setEditor(null)}
      >
        <form
          onSubmit={form.handleSubmit((values) => {
            setMessage("");
            if (editor?.mode === "edit") mutation.mutate({ mode: "edit", id: editor.item?.id, values });
            else mutation.mutate({ mode: "create", values });
          })}
          noValidate
          className="flex flex-col gap-5"
        >
          <Field label="Nomor kamar" name="room_number" error={form.formState.errors.room_number?.message}>
            <TextInput id="room_number" {...form.register("room_number")} invalid={Boolean(form.formState.errors.room_number)} />
          </Field>
          <Field label="Tipe kamar" name="room_type_id" error={form.formState.errors.room_type_id?.message}>
            <Select
              id="room_type_id"
              {...form.register("room_type_id", { valueAsNumber: true })}
              invalid={Boolean(form.formState.errors.room_type_id)}
            >
              {(types.data ?? []).map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status kamar" name="status" error={form.formState.errors.status?.message}>
            <Select id="status" {...form.register("status")}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>{status === "CLEAN" ? "Bersih" : status === "DIRTY" ? "Perlu dibersihkan" : "Perawatan"}</option>
              ))}
            </Select>
          </Field>
          {message && !message.includes("berhasil") && (
            <p role="alert" className="text-sm text-danger">{message}</p>
          )}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-gold px-5 text-sm font-medium text-navy transition-colors hover:bg-[#d9b35f] disabled:opacity-60"
          >
            {mutation.isPending ? "Menyimpan..." : editor?.mode === "edit" ? "Simpan perubahan" : "Tambah kamar"}
          </button>
          <p aria-live="polite" className="sr-live">
            {mutation.isPending ? "Sedang menyimpan kamar" : ""}
          </p>
        </form>
      </Drawer>

      <ConfirmDialog
        open={deleting !== null}
        title="Hapus kamar?"
        description={`Kamar ${deleting?.room_number ?? ""} tidak dapat dihapus jika masih memiliki reservasi.`}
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
