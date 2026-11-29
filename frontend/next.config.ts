import type { NextConfig } from "next";

const backendOrigin = process.env.BACKEND_ORIGIN ?? "http://localhost:8000";

// `localhost` sudah diizinkan Next secara default. Origin lain (mis. `127.0.0.1`
// atau IP LAN) harus didaftarkan agar WebSocket HMR tidak ditolak — penolakan
// itu membuat hidrasi gagal dan tombol formulir tetap disabled.
// Isi hanya hostname, tanpa skema dan port.
const allowedDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "127.0.0.1")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendOrigin}/api/:path*` }];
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
