"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";

import { PageTransition } from "@/components/brand/page-transition";
import { ToastProvider } from "@/components/ui/toast";
import { defaultSite, type SiteConfig } from "@/lib/site";

const SiteContext = createContext<SiteConfig>(defaultSite);

export function useSite(): SiteConfig {
  return useContext(SiteContext);
}

export function Providers({
  children,
  siteConfig = defaultSite,
}: {
  children: ReactNode;
  siteConfig?: SiteConfig;
}) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  return (
    <SiteContext.Provider value={siteConfig}>
      <QueryClientProvider client={client}>
        <ToastProvider>
          {children}
          <PageTransition />
        </ToastProvider>
      </QueryClientProvider>
    </SiteContext.Provider>
  );
}
