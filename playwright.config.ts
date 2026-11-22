import { defineConfig } from "@playwright/test";
// Usa el Chrome del sistema (CHROME_PATH) o el navegador que instale `playwright install`.
export default defineConfig({
  testDir: "./e2e",
  testIgnore: "**/qa/**",
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {},
  },
});
