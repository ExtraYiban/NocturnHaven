import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/api/server";
import { getSiteConfig } from "@/lib/site";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

function safeMetadataBase(url: string): URL {
  try {
    return new URL(url);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = getSiteConfig();
  return {
    metadataBase: safeMetadataBase(siteConfig.url),
    title: {
      default: `${siteConfig.name} — Hotel butik untuk menginap yang tenang`,
      template: `%s · ${siteConfig.name}`,
    },
    description: `Temukan kamar ${siteConfig.name}, pesan menginap Anda, dan kelola reservasi dalam satu tempat.`,
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, siteConfig] = await Promise.all([currentUser(), Promise.resolve(getSiteConfig())]);

  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${playfair.variable} ${inter.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <Providers siteConfig={siteConfig}>
          <SiteHeader user={user} siteName={siteConfig.name} />
          <main className="min-w-0 w-full flex-1">{children}</main>
          <SiteFooter user={user} />
        </Providers>
      </body>
    </html>
  );
}
