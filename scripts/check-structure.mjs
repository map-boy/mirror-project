// Guards the promises the project makes about itself. Run: pnpm check:structure
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], {
  encoding: "utf8",
})
  .split("\0")
  .filter((f) => f && existsSync(f));
const problems = [];

// 1. Every folder says what it is for. (Package "src" folders are explained one level up.)
const folders = new Set();
for (const file of files) {
  for (let d = dirname(file); d !== "."; d = dirname(d)) folders.add(d);
}
for (const folder of folders) {
  if (
    folder.startsWith(".github") ||
    /^packages\/[^/]+\/src$/.test(folder) ||
    folder === "apps/web/public"
  )
    continue;
  if (!existsSync(`${folder}/README.md`)) problems.push(`${folder}: README.md is missing`);
}

// 2. PowerShell files are plain ASCII, or Windows PowerShell 5 can misread them.
for (const file of files.filter((f) => f.endsWith(".ps1"))) {
  // eslint-disable-next-line no-control-regex
  if (/[^\x00-\x7f]/.test(readFileSync(file, "utf8"))) problems.push(`${file}: must be ASCII only`);
}

// 3. Links between our own documents work.
for (const file of files.filter((f) => f.endsWith(".md"))) {
  for (const [, target] of readFileSync(file, "utf8").matchAll(
    /\]\((?!https?:|mailto:|#)([^)#\s]+)/g,
  )) {
    if (!existsSync(new URL(target, new URL(file, `file://${process.cwd()}/`)))) {
      problems.push(`${file}: broken link to ${target}`);
    }
  }
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Structure OK: ${folders.size} folders, ${files.length} files`);
