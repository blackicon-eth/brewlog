import type { Db } from "./types";
import { SCHEMA_SQL } from "./schema";
import { backfillRoasters } from "./roasters";

// Columns added after a table first shipped. CREATE TABLE IF NOT EXISTS never alters an
// existing table, so installs from before each column get it here. Older bloom/agitation
// columns are left in place on existing DBs: harmless, just no longer read or written.
const ADDED_COLUMNS: [table: string, definition: string][] = [
  ["brews", "pours INTEGER"],
  ["brews", "pour_interval_s INTEGER"],
  ["brews", "method TEXT NOT NULL DEFAULT 'filter'"],
  ["brews", "preheat INTEGER"],
  ["brews", "heat TEXT"],
  ["brews", "swirl TEXT"],
  ["brews", "tds REAL"],
  ["brews", "ey REAL"],
  ["coffees", "archived INTEGER NOT NULL DEFAULT 0"],
  ["coffees", "roaster_id TEXT REFERENCES roasters(id)"],
  ["roasters", "photo_uri TEXT"],
];

async function addColumnIfMissing(db: Db, table: string, definition: string): Promise<void> {
  const column = definition.split(" ")[0];
  const existing = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  if (existing.some((c) => c.name === column)) return;
  await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${definition};`);
}

// Brings any ledger, fresh or from an older release, to the current schema. Safe to run on
// every open: each step is a no-op once applied. Only adds: no column, row or table is
// ever dropped here.
export async function migrate(db: Db): Promise<void> {
  await db.execAsync(SCHEMA_SQL);
  for (const [table, definition] of ADDED_COLUMNS) await addColumnIfMissing(db, table, definition);
  await db.execAsync("CREATE INDEX IF NOT EXISTS idx_coffees_roaster ON coffees(roaster_id);");
  await backfillRoasters(db);
}
