import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import * as schema from "./schema";
import { loadVecExtension } from "./vec-loader";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.DB_PATH ?? path.join(DATA_DIR, "lesson-vault.db");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

let vecLoaded = false;
try {
  loadVecExtension(sqlite);
  vecLoaded = true;
} catch (err) {
  console.warn("[db] sqlite-vec extension failed to load:", err);
}

export const db = drizzle(sqlite, { schema });
export const rawDb = sqlite;
export const vectorEnabled = vecLoaded;
export { schema };
