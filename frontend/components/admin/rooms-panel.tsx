"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { refreshRoomTypes } from "@/app/admin/room-types/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Drawer } from "@/components/ui/drawer";
import { Field, Select, TextInput } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage, fieldErrors } from "@/lib/api/client";
import { formatIDR, statusLabel } from "@/lib/format";
import { roomTypeName } from "@/lib/labels";
import type { Room, RoomStatus } from "@/lib/api/types";
import { roomSchema, type RoomValues } from "@/lib/validations/forms";

type Editor = { mode: "create" | "edit"; item?: Room } | null;
const STATUSES: RoomStatus[] = ["CLEAN", "DIRTY", "MAINTENANCE"];
const VALID_STATUSES = new Set<string>(STATUSES);

export function RoomsPanel() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const searchParams = useSearchParams();
  const paramStatus = searchParams.get("status") ?? "";
  const initialStatus: RoomStatus | "" = VALID_STATUSES.has(paramStatus)
    ? (paramStatus as RoomStatus)
    : "";
  const [filterOverride, setFilterOverride] = useState<{
    base: string;
    value: RoomStatus | "";
  } | null>(null);
  const statusFilter =
    filterOverride && filterOverride.base === paramStatus ? filterOverride.value : initialStatus;
  const [editor, setEditor] = useState<Editor>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);
  const rooms = useQuery({ queryKey: ["admin-rooms"], queryFn: () => api.adminRooms() });
  const types = useQuery({ queryKey: ["room-types"], queryFn: () => api.roomTypes() });

  const form = useForm<RoomValues>({
    resolver: zodResolver(roomSchema),
    mode: "onBlur",
    defaultValues: { room_number: "", room_type_id: 0, status: "CLEAN" },
  });

  const invalidateCatalog = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin-rooms"] });
    void queryClient.invalidateQueries({ queryKey: ["rooms"] });
    void queryClient.invalidateQueries({ queryKey: ["availability"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-report"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
    void refreshRoomTypes();
  };

  const mutation = useMutation({
    mutationFn: ({ mode, id, values }: { mode: "create" | "edit"; id?: number; values: RoomValues }) =>
      mode === "create" ? api.createRoom(values) : api.updateRoom(id ?? 0, values),
    onSuccess: (_data, variables) => {
      setEditor(null);
      toast.success(
        variables.mode === "create" ? "Kamar berhasil ditambahkan." : "Kamar berhasil diperbarui.",
      );
      invalidateCatalog();
    },
    onError: (error: unknown) => {
      const mapped = fieldErrors(error);
      for (const [field, msg] of Object.entries(mapped)) {
        if (field === "room_number" || field === "room_type_id" || field === "status") {
          form.setError(field, { message: msg });
        }
      }
      form.setError("root", { message: errorMessage(error) });
    },
  });

  const quickStatus = useMutation({
    mutationFn: ({ room, status }: { room: Room; status: RoomStatus }) =>
      api.updateRoom(room.id, {
        room_number: room.room_number,
        room_type_id: room.room_type_id,
        status,
      }),
    onSuccess: (updated) => {
      toast.success(
        `Status kamar ${updated.room_number} berhasil diubah menjadi ${statusLabel(updated.status)}.`,
      );
      invalidateCatalog();
    },
    onError: (error: unknown) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.deleteRoom(id),
    onSuccess: () => {
      setDeleting(null);
      toast.success("Kamar berhasil dihapus.");
      invalidateCatalog();
    },
    onError: (error: unknown) => {
      setDeleting(null);
      toast.error(errorMessage(error));
    },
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

  const filteredRooms = (rooms.data ?? []).filter((room) =>
    statusFilter ? room.status === statusFilter : true,
  );

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-sm text-ink-muted">Administrasi</p>
          <h1 className="signature-rule mt-2 font-serif text-3xl text-charcoal sm:text-4xl">Kelola kamar</h1>
          <p className="mt-5 max-w-2xl text-sm leading-6 text-ink-secondary">
            Nomor kamar harus unik. Kamar yang sedang dipakai reservasi tidak dapat dihapus.
          </p>
        </div>
        <button
          type="button"
          disabled={(types.data?.length ?? 0) === 0}
          onClick={() => setEditor({ mode: "create" })}
          className="inline-flex min-h-12 items-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep disabled:opacity-50"
        >
          Tambah kamar
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-line bg-white p-5">
        <label htmlFor="room-status-filter" className="flex flex-wrap items-center gap-3 text-sm font-medium text-charcoal-soft">
          <span>Filter kondisi</span>
          <Select
            id="room-status-filter"
            name="room-status-filter"
            value={statusFilter}
            onChange={(event) =>
              setFilterOverride({
                base: paramStatus,
                value: event.target.value as RoomStatus | "",
              })
            }
            className="w-64"
          >
            <option value="">Semua kondisi</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{statusLabel(status)}</option>
            ))}
          </Select>
        </label>
        {rooms.data && (
          <p className="rounded-[2px] border border-line bg-ivory px-3 py-1.5 text-sm tabular-nums text-ink-secondary">
            {filteredRooms.length} kamar
          </p>
        )}
      </div>

      {rooms.isPending && <div className="mt-8"><LoadingState label="Memuat kamar" /></div>}
      {rooms.isError && (
        <div className="mt-8">
          <ErrorState message={errorMessage(rooms.error)} onRetry={() => void rooms.refetch()} />
        </div>
      )}
      {rooms.isSuccess && filteredRooms.length === 0 && (
        <div className="mt-8">
          <EmptyState
            title={rooms.data.length === 0 ? "Belum ada kamar" : "Tidak ada kamar pada kondisi ini"}
            description={
              rooms.data.length === 0
                ? "Tambahkan unit kamar setelah tipe kamar tersedia."
                : "Pilih kondisi lain untuk melihat seluruh unit kamar."
            }
          />
        </div>
      )}

      {filteredRooms.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-[2px] border border-line bg-white">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-line bg-ivory text-left text-sm text-ink-muted">
              <tr>
                <th scope="col" className="px-3.5 py-3.5 font-medium">Nomor</th>
                <th scope="col" className="px-3.5 py-3.5 font-medium">Tipe kamar</th>
                <th scope="col" className="px-3.5 py-3.5 font-medium">Kapasitas</th>
                <th scope="col" className="px-3.5 py-3.5 text-right font-medium">Harga</th>
                <th scope="col" className="px-3.5 py-3.5 font-medium">Status</th>
                <th scope="col" className="px-3.5 py-3.5 font-medium">Ubah cepat</th>
                <th scope="col" className="px-3.5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredRooms.map((room) => (
                <tr key={room.id} className="border-t border-line first:border-t-0">
                  <td className="whitespace-nowrap px-3.5 py-3.5 font-medium text-charcoal">{room.room_number}</td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 text-ink-secondary">{roomTypeName(room.room_type_name)}</td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 tabular-nums text-ink-secondary">{room.capacity} tamu</td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 text-right tabular-nums text-charcoal">{formatIDR(room.price_per_night)}</td>
                  <td className="px-3.5 py-3.5"><StatusBadge status={room.status} /></td>
                  <td className="px-3.5 py-3.5">
                    <Select
                      aria-label={`Ubah status cepat kamar ${room.room_number}`}
                      value={room.status}
                      disabled={quickStatus.isPending}
                      onChange={(event) => {
                        const nextStatus = event.target.value as RoomStatus;
                        if (nextStatus !== room.status) {
                          quickStatus.mutate({ room, status: nextStatus });
                        }
                      }}
                      className="w-48 min-w-[12rem]"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>{statusLabel(status)}</option>
                      ))}
                    </Select>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-3.5 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditor({ mode: "edit", item: room })}
                        aria-label={`Ubah kamar ${room.room_number}`}
                        className="grid h-12 w-12 place-items-center rounded-[2px] border border-line text-charcoal transition-colors hover:bg-ivory"
                      >
                        <Pencil size={18} strokeWidth={1.5} aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(room)}
                        aria-label={`Hapus kamar ${room.room_number}`}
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
        title={editor?.mode === "edit" ? "Ubah kamar" : "Tambah kamar"}
        description="Status kamar menentukan ketersediaan untuk reservasi baru."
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
                <option key={type.id} value={type.id}>{roomTypeName(type.name)}</option>
              ))}
            </Select>
          </Field>
          <Field label="Status kamar" name="status" error={form.formState.errors.status?.message}>
            <Select id="status" {...form.register("status")}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>{statusLabel(status)}</option>
              ))}
            </Select>
          </Field>
          {form.formState.errors.root?.message && (
            <p role="alert" className="text-sm text-danger">{form.formState.errors.root.message}</p>
          )}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-[2px] bg-gold px-5 text-sm font-medium text-charcoal transition-colors hover:bg-gold-deep disabled:opacity-60"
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
