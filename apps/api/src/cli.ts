/** Small jobs for the founder. Run: pnpm.cmd cli help */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { sqliteCatalog } from "./catalog/sqlite-catalog";
import { readConfig } from "./config";
import { openDb } from "./db/open";
import { hashKey, newShopKey } from "./desk/shop-key";
import { readNumbers } from "./events/numbers";

// The same settings as `pnpm start`, or a job could write to another database than the server.
const settings = join(import.meta.dirname, "../../../.env");
if (existsSync(settings)) process.loadEnvFile(settings);

const [command, ...args] = process.argv.slice(2);
const db = openDb(readConfig(process.env).dbFile);

switch (command) {
  case "shop-add": {
    const [name, district] = args;
    if (!name || !district) throw new Error('Use: shop-add "Shop name" "District"');
    const key = newShopKey();
    await sqliteCatalog(db).addShop(
      { id: randomUUID(), name, district, isDemo: false },
      hashKey(key),
    );
    console.log(`Shop added: ${name}, ${district}`);
    console.log(`Its key, shown only once: ${key}`);
    console.log("Give it to the shop in person. They open the app at #/desk and paste it.");
    break;
  }
  case "shop-new-key": {
    const [name] = args;
    const shops = db.prepare("SELECT id FROM shops WHERE name = ?").all(name ?? "");
    if (shops.length !== 1) throw new Error(`${shops.length} shops have exactly this name`);
    const key = newShopKey();
    db.prepare("UPDATE shops SET key_hash = ? WHERE name = ?").run(hashKey(key), name ?? "");
    console.log(`The old key of ${name} stopped working. New key, shown only once: ${key}`);
    break;
  }
  case "numbers":
    console.table(readNumbers(db));
    break;
  case "backup": {
    const [file] = args;
    if (!file || existsSync(file)) throw new Error("Use: backup new-file.db (it must not exist)");
    db.prepare("VACUUM INTO ?").run(file);
    console.log(`Saved to ${file}. It holds names and phone numbers: keep it safe.`);
    break;
  }
  default:
    console.log(
      'Jobs: shop-add "Name" "District" | shop-new-key "Name" | numbers | backup file.db',
    );
}
db.close();
