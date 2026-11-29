import { defineConfig, devices } from "@playwright/test";

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql+psycopg://nocturnhaven@/nocturnhaven?host=/tmp/opencode&port=55432";
const python = process.env.PYTHON_BIN ?? "/tmp/opencode/hms-venv/bin/python";
const backendPort = process.env.BACKEND_PORT ?? "8000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: "list",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    ...devices["Desktop Chrome"],
    channel: "chrome",
  },
  projects: [{ name: "chromium" }],
  webServer: [
    {
      command: `${python} -m uvicorn app.main:app --host 127.0.0.1 --port ${backendPort}`,
      cwd: "../backend",
      env: {
        DATABASE_URL: databaseUrl,
        JWT_SECRET: "e2e-secret-yang-cukup-panjang-dan-unik",
        ENVIRONMENT: "development",
        PROOF_STORAGE_DIR: "./proofs",
      },
      url: `http://127.0.0.1:${backendPort}/api/v1/room-types`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
      url: "http://127.0.0.1:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
