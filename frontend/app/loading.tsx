import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[70vh] flex-col items-center justify-center gap-7 px-6 text-center"
    >
      <AnimatedRoosterLogo variant="icon" size="lg" decorative />
      <p className="text-sm uppercase tracking-[0.16em] text-gold-deep">Memuat halaman</p>
    </div>
  );
}
