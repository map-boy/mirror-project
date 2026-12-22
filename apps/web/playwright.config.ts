import { defineConfig, devices } from "@playwright/test";

const camera = {
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  // In cloud sandboxes the browser is already installed at a fixed place.
  ...(process.env["CHROMIUM_PATH"] ? { executablePath: process.env["CHROMIUM_PATH"] } : {}),
};

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure", launchOptions: camera },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"], locale: "en-US" } }],
  webServer: [
    {
      command: "pnpm --filter @womirror/api start",
      url: "http://localhost:8787/health",
      reuseExistingServer: false,
    },
    {
      command: "pnpm preview --port 4173 --strictPort",
      url: "http://localhost:4173",
      reuseExistingServer: false,
    },
  ],
});
