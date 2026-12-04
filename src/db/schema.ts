// CREATE statements only (fresh installs). Existing installs are brought forward by
// migrate.ts, which also owns anything that depends on a column added later (indexes,
// backfills). Foreign-key enforcement is enabled per-connection at runtime
// (PRAGMA foreign_keys = ON) in database.ts and testdb.ts.
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS roasters (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  location TEXT,
  website TEXT,
  notes TEXT,
  photo_uri TEXT,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_roasters_name ON roasters(name COLLATE NOCASE);
CREATE TABLE IF NOT EXISTS coffees (
  id TEXT PRIMARY KEY NOT NULL,
  roaster TEXT NOT NULL,
  roaster_id TEXT REFERENCES roasters(id),
  name TEXT NOT NULL,
  origin TEXT,
  process TEXT,
  roast_level TEXT,
  roast_date TEXT,
  notes TEXT,
  archived INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS brews (
  id TEXT PRIMARY KEY NOT NULL,
  coffee_id TEXT NOT NULL REFERENCES coffees(id) ON DELETE CASCADE,
  brewed_at INTEGER NOT NULL,
  method TEXT NOT NULL DEFAULT 'filter',
  dose_g REAL NOT NULL,
  water_g REAL NOT NULL,
  ratio REAL NOT NULL,
  grind TEXT,
  water_temp_c REAL,
  dripper TEXT,
  pours INTEGER,
  pour_interval_s INTEGER,
  total_time_s INTEGER,
  filter_type TEXT,
  preheat INTEGER,
  heat TEXT,
  swirl TEXT,
  tds REAL,
  ey REAL,
  acidity INTEGER,
  sweetness INTEGER,
  bitterness INTEGER,
  body INTEGER,
  clarity INTEGER,
  rating INTEGER,
  notes TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_brews_coffee ON brews(coffee_id, brewed_at DESC);
CREATE TABLE IF NOT EXISTS coffee_photos (
  id TEXT PRIMARY KEY NOT NULL,
  coffee_id TEXT NOT NULL REFERENCES coffees(id) ON DELETE CASCADE,
  uri TEXT NOT NULL,
  position INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_coffee_photos_coffee ON coffee_photos(coffee_id, position);
CREATE TABLE IF NOT EXISTS recipes (
  coffee_id TEXT NOT NULL REFERENCES coffees(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  dose_g REAL,
  water_g REAL,
  grind TEXT,
  water_temp_c REAL,
  notes TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (coffee_id, method)
);
`;
