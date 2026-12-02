"use client";

import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { ADMIN_LINKS } from "@/lib/admin-nav";

interface PaletteItem {
  href: string;
  label: string;
  group: "Administrasi" | "Publik";
}

const ITEMS: PaletteItem[] = [
  ...ADMIN_LINKS.map((link) => ({ ...link, group: "Administrasi" as const })),
  { href: "/", label: "Beranda hotel", group: "Publik" },
  { href: "/rooms", label: "Kamar tersedia", group: "Publik" },
  { href: "/bookings", label: "Reservasi saya", group: "Publik" },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return ITEMS;
    return ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(needle) || item.href.toLowerCase().includes(needle),
    );
  }, [query]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (results.length === 0 ? 0 : (index + 1) % results.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (results.length === 0 ? 0 : (index - 1 + results.length) % results.length));
      return;
    }
    if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      go(results[active].href);
      return;
    }
    if (event.key === "Tab") {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-charcoal/55 px-4 pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="command-palette-title"
        onKeyDown={onKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-[2px] border border-line border-t-4 border-t-gold bg-white shadow-xl"
      >
        <div className="border-b border-line px-5 py-4">
          <h2 id="command-palette-title" className="font-serif text-lg text-charcoal">
            Palet perintah
          </h2>
          <p className="mt-1 text-sm text-ink-muted">Cari halaman, lalu tekan Enter untuk membuka.</p>
        </div>
        <div className="px-5 py-4">
          <div className="flex min-h-12 items-center gap-3 rounded-[2px] border border-line bg-white px-3 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/30">
            <Search size={18} strokeWidth={1.5} className="text-ink-muted" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              placeholder="Cari halaman…"
              aria-label="Cari halaman"
              aria-controls="command-palette-results"
              aria-activedescendant={results[active] ? `command-item-${active}` : undefined}
              className="w-full border-0 bg-transparent text-sm text-charcoal outline-none focus-visible:outline-none placeholder:text-ink-muted"
            />
            <kbd className="rounded border border-line px-2 py-0.5 text-sm text-ink-muted">Esc</kbd>
          </div>

          <div id="command-palette-results" role="listbox" aria-label="Daftar halaman" className="mt-4 max-h-[54vh] overflow-y-auto pb-2">
            {results.length === 0 ? (
              <p role="status" className="rounded-[2px] bg-ivory px-4 py-6 text-center text-sm text-ink-muted">
                Tidak ada halaman yang cocok.
              </p>
            ) : (
              results.map((item, index) => (
                <div key={item.href}>
                  {index === 0 || results[index - 1]?.group !== item.group ? (
                    <p className="mt-3 px-2 text-sm font-medium text-ink-muted first:mt-0">
                      {item.group}
                    </p>
                  ) : null}
                  <button
                    id={`command-item-${index}`}
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(item.href)}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-[2px] px-3 text-left text-sm transition-colors ${
                      index === active ? "bg-ivory text-charcoal" : "text-charcoal-soft hover:bg-ivory"
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={18} strokeWidth={1.5} className="shrink-0 text-ink-muted" aria-hidden />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
