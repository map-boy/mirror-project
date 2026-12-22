// Runs the built app the way the internet will see it: one server, one address. Run: pnpm start
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
if (existsSync(join(root, ".env"))) process.loadEnvFile(join(root, ".env"));
process.chdir(join(root, "apps/api"));
process.env.NODE_ENV ??= "production";
process.env.WEB_DIR ??= join(root, "apps/web/dist");
await import("../apps/api/dist/server.js");
