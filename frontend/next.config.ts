import type { NextConfig } from "next";

// `localhost` sudah diizinkan Next secara default. Origin lain (mis. `127.0.0.1`
// atau IP LAN) dapat didaftarkan melalui ALLOWED_DEV_ORIGINS saat pengembangan.
const allowedDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "127.0.0.1")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedServerActionOrigins = (process.env.SERVER_ACTIONS_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // SAMEORIGIN diperlukan agar pratinjau bukti pembayaran PDF di <iframe> tetap berjalan.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  poweredByHeader: false,
  allowedDevOrigins,
  ...(allowedServerActionOrigins.length > 0
    ? {
        experimental: {
          serverActions: {
            allowedOrigins: allowedServerActionOrigins,
          },
        },
      }
    : {}),
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
