export interface SiteConfig {
  name: string;
  address: string;
  phone: string;
  url: string;
}

export const defaultSite: SiteConfig = {
  name: process.env.NEXT_PUBLIC_HOTEL_NAME ?? "Nocturn Haven",
  address: process.env.NEXT_PUBLIC_HOTEL_ADDRESS ?? "Jalan Merdeka No. 12, Jakarta",
  phone: process.env.NEXT_PUBLIC_HOTEL_PHONE ?? "+62 21 5550 1200",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

export const site = defaultSite;

/** Baca konfigurasi branding saat runtime pada Server Component agar bebas rebuild. */
export function getSiteConfig(): SiteConfig {
  return {
    name: process.env.HOTEL_NAME || process.env.NEXT_PUBLIC_HOTEL_NAME || defaultSite.name,
    address:
      process.env.HOTEL_ADDRESS || process.env.NEXT_PUBLIC_HOTEL_ADDRESS || defaultSite.address,
    phone: process.env.HOTEL_PHONE || process.env.NEXT_PUBLIC_HOTEL_PHONE || defaultSite.phone,
    url: process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || defaultSite.url,
  };
}
