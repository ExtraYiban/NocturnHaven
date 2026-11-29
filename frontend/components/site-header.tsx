import Link from "next/link";

import { AnimatedRoosterLogo } from "@/components/brand/animated-rooster-logo";
import { SiteHeaderNav } from "@/components/site-header-nav";
import { currentUser } from "@/lib/api/server";
import { site } from "@/lib/site";

export async function SiteHeader() {
  const user = await currentUser();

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
