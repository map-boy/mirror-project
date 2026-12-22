import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Read from .env in the top folder. Only this server uses these values: they never reach the browser.
const env = loadEnv("", "../..", ["API_URL", "VISION_"]);
const visionUrl = env["VISION_URL"] || "http://localhost:8001";
const visionToken = env["VISION_TOKEN"];
if (visionToken && !visionUrl.startsWith("https://"))
  throw new Error("VISION_TOKEN is set, so VISION_URL must start with https://");

const api = {
  "/api": env["API_URL"] || "http://localhost:8787",
  "/vision-api": {
    target: visionUrl,
    changeOrigin: true,
    ...(visionToken ? { headers: { authorization: `Bearer ${visionToken}` } } : {}),
  },
};

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "WoMirror",
        short_name: "WoMirror",
        description: "See clothes on you in the mirror, and know they fit before you buy.",
        theme_color: "#15110f",
        background_color: "#15110f",
        display: "standalone",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg}", "**/*latin-wght*.woff2"],
        // The last catalog stays readable offline. Orders always need the network.
        runtimeCaching: [
          // The scanner is large. Download it once, then never again until its folder name changes.
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/vision/"),
            handler: "CacheFirst",
            options: { cacheName: "vision-1" },
          },
          {
            urlPattern: /\/api\/catalog$/,
            handler: "NetworkFirst",
            options: { networkTimeoutSeconds: 5 },
          },
        ],
      },
    }),
  ],
  server: { proxy: api },
  preview: { proxy: api },
});
