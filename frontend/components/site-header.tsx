import Link from "next/link";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { SiteHeaderNav } from "@/components/site-header-nav";
import type { User } from "@/lib/api/types";
import { site } from "@/lib/site";

export function SiteHeader({ user }: { user: User | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/95">
      <div className="mx-auto flex h-[76px] w-full max-w-[1440px] items-center gap-8 px-6 lg:px-10">
        <Link href="/" className="flex items-center text-charcoal" aria-label={`${site.name}, beranda`}>
          <span className="lg:hidden">
            <AnimatedRoosterLogo variant="icon" size="sm" decorative />
          </span>
          <span className="hidden lg:inline-flex">
            <AnimatedRoosterLogo variant="full" size="sm" />
          </span>
        </Link>
        <SiteHeaderNav user={user} />
      </div>
    </header>
  );
}
