"use client";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          backgroundColor: "#F7F4ED",
          color: "#222321",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: "560px" }}>
          <p style={{ fontSize: "13px", letterSpacing: "0.18em", textTransform: "uppercase", color: "#8C6F36" }}>
            Gangguan sistem
          </p>
          <h1 style={{ fontSize: "32px", marginTop: "12px", fontWeight: 500 }}>
            Terjadi kesalahan pada aplikasi
          </h1>
          <p style={{ lineHeight: 1.7, color: "#4A4843" }}>
            Server mengalami gangguan sementara. Silakan muat ulang halaman untuk melanjutkan.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: "20px",
              minHeight: "48px",
              padding: "0 24px",
              border: "1px solid #222321",
              backgroundColor: "#222321",
              color: "#F7F4ED",
              cursor: "pointer",
              fontSize: "15px",
            }}
          >
            Muat ulang
          </button>
        </main>
      </body>
    </html>
  );
}
