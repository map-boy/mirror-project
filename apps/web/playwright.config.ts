import { defineConfig, devices } from "@playwright/test";

const camera = {
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  // In cloud sandboxes the browser is already installed at a fixed place.
  ...(process.env["CHROMIUM_PATH"] ? { executablePath: process.env["CHROMIUM_PATH"] } : {}),
};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure", launchOptions: camera },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"], locale: "en-US" } }],
  webServer: [
    {
      // The real server with the built app, so the tests also cover its security headers.
      command: "node ../../scripts/start.mjs",
      url: "http://localhost:4173/health",
      reuseExistingServer: false,
      env: { PORT: "4173", DEMO: "1", DB_FILE: ":memory:", VISION_URL: "", WEB_DIR: "" },
    },
  ],
});
