import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const PORT = Number(process.env.E2E_PORT ?? 3000);
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires" },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // Safari y Firefox: en GitHub Actions, o con E2E_TODOS=1 si están instalados.
    ...(process.env.CI || process.env.E2E_TODOS ? [{ name: "iphone", use: { ...devices["iPhone 14"] } }, { name: "firefox", use: { ...devices["Desktop Firefox"] } }] : []),
  ],
  webServer: { command: `npx next start -p ${PORT}`, url: `http://localhost:${PORT}/robots.txt`, reuseExistingServer: true, timeout: 60_000 },
});
