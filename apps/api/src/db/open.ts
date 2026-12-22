import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type Db = DatabaseSync;

/**
 * Each entry runs once, in order, and is never edited after it is merged.
 * To change the database, add a new entry at the end.
 */
const MIGRATIONS = [
  `
  CREATE TABLE shops (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    district TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 0,
    key_hash TEXT NOT NULL UNIQUE
  ) STRICT;

  CREATE TABLE products (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops(id),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    cut TEXT NOT NULL,
    color TEXT NOT NULL,
    price_rwf INTEGER NOT NULL CHECK (price_rwf > 0),
    stretch_percent REAL NOT NULL,
    tolerance_cm REAL NOT NULL,
    paused INTEGER NOT NULL DEFAULT 0,
    removed INTEGER NOT NULL DEFAULT 0,
    version INTEGER NOT NULL DEFAULT 1,
    photo BLOB,
    photo_type TEXT,
    photo_id TEXT
  ) STRICT;

  CREATE TABLE sizes (
    product_id TEXT NOT NULL REFERENCES products(id),
    label TEXT NOT NULL,
    position INTEGER NOT NULL,
    stock INTEGER NOT NULL CHECK (stock >= 0),
    bust REAL, waist REAL, hip REAL, shoulder REAL, inseam REAL,
    PRIMARY KEY (product_id, label)
  ) STRICT;

  CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops(id),
    product_id TEXT NOT NULL REFERENCES products(id),
    size TEXT NOT NULL,
    kind TEXT NOT NULL,
    status TEXT NOT NULL,
    total_rwf INTEGER NOT NULL,
    verdict TEXT NOT NULL,
    rules_version TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_address TEXT NOT NULL,
    feedback TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX orders_by_shop ON orders (shop_id, created_at);
  CREATE INDEX orders_by_phone ON orders (customer_phone, status);

  CREATE TABLE events (
    day TEXT NOT NULL,
    name TEXT NOT NULL,
    count INTEGER NOT NULL,
    PRIMARY KEY (day, name)
  ) STRICT;
  `,
];

export function openDb(file: string): Db {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  const { user_version: done } = db.prepare("PRAGMA user_version").get() as {
    user_version: number;
  };
  if (done > MIGRATIONS.length) throw new Error("This database was made by a newer WoMirror");
  MIGRATIONS.slice(done).forEach((sql, i) =>
    inTransaction(db, () => {
      db.exec(sql);
      db.exec(`PRAGMA user_version = ${done + i + 1}`);
    }),
  );
  return db;
}

/** All or nothing. If the power goes in the middle, nothing happened. */
export function inTransaction<T>(db: Db, work: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
