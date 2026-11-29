import Link from "next/link";

import { SiteHeaderNav } from "@/components/site-header-nav";
import { currentUser } from "@/lib/api/server";
import { site } from "@/lib/site";

export async function SiteHeader() {
  const user = await currentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/95">
      <div className="mx-auto flex h-[76px] w-full max-w-[1440px] items-center gap-8 px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3 text-charcoal" aria-label={`${site.name}, beranda`}>
          <span className="grid h-9 w-9 place-items-center border border-gold font-serif text-lg text-gold-deep">
            N
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-xl tracking-[0.16em]">{site.name}</span>
            <span className="mt-1 text-[0.5rem] uppercase tracking-[0.3em] text-gold-deep">
              Hotel &amp; Suites
            </span>
          </span>
        </Link>
        <SiteHeaderNav user={user} />
      </div>
    </header>
  );
}
