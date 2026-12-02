import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql+psycopg://nocturnhaven:nocturnhaven@localhost:5432/nocturnhaven";
const localVenvPython = path.resolve(process.cwd(), "../backend/.venv/bin/python");
const localWinVenvPython = path.resolve(process.cwd(), "../backend/.venv/Scripts/python.exe");
const defaultPython = existsSync(localVenvPython)
  ? localVenvPython
  : existsSync(localWinVenvPython)
    ? localWinVenvPython
    : "python3";
const python = process.env.PYTHON_BIN ?? defaultPython;
const backendPort = process.env.BACKEND_PORT ?? "8000";
const backendOrigin = process.env.BACKEND_ORIGIN ?? `http://127.0.0.1:${backendPort}`;
const browserChannel = process.env.PLAYWRIGHT_CHANNEL ?? "chrome";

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
    ...(browserChannel ? { channel: browserChannel } : {}),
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
      env: {
        BACKEND_ORIGIN: backendOrigin,
        API_INTERNAL_ORIGIN: process.env.API_INTERNAL_ORIGIN ?? backendOrigin,
      },
      url: "http://127.0.0.1:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
