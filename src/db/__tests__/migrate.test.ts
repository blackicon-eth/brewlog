import Database from "better-sqlite3";
import { wrapSqlite } from "../testdb";
import { migrate } from "../migrate";

// The schema of a ledger written by v1.1.1 (no roasters, no swirl/TDS/EY), column for
// column as `PRAGMA table_info` reports it on a real install.
const V111_SCHEMA = `
CREATE TABLE coffees (
  id TEXT PRIMARY KEY NOT NULL, roaster TEXT NOT NULL, name TEXT NOT NULL, origin TEXT, process TEXT,
  roast_level TEXT, roast_date TEXT, notes TEXT, created_at INTEGER NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE brews (
  id TEXT PRIMARY KEY NOT NULL,
  coffee_id TEXT NOT NULL REFERENCES coffees(id) ON DELETE CASCADE,
  brewed_at INTEGER NOT NULL, method TEXT NOT NULL DEFAULT 'filter', dose_g REAL NOT NULL,
  water_g REAL NOT NULL, ratio REAL NOT NULL, grind TEXT, water_temp_c REAL, dripper TEXT,
  pours INTEGER, pour_interval_s INTEGER, total_time_s INTEGER, filter_type TEXT, preheat INTEGER,
  heat TEXT, acidity INTEGER, sweetness INTEGER, bitterness INTEGER, body INTEGER, clarity INTEGER,
  rating INTEGER, notes TEXT, created_at INTEGER NOT NULL
);
CREATE INDEX idx_brews_coffee ON brews(coffee_id, brewed_at DESC);
CREATE TABLE coffee_photos (
  id TEXT PRIMARY KEY NOT NULL,
  coffee_id TEXT NOT NULL REFERENCES coffees(id) ON DELETE CASCADE,
  uri TEXT NOT NULL, position INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX idx_coffee_photos_coffee ON coffee_photos(coffee_id, position);
CREATE TABLE recipes (
  coffee_id TEXT NOT NULL REFERENCES coffees(id) ON DELETE CASCADE, method TEXT NOT NULL,
  dose_g REAL, water_g REAL, grind TEXT, water_temp_c REAL, notes TEXT, updated_at INTEGER NOT NULL,
  PRIMARY KEY (coffee_id, method)
);
INSERT INTO coffees (id, roaster, name, created_at, archived) VALUES
  ('jardin', 'Aliena Coffee Roasters', 'Jardin', 100, 0),
  ('gutiti', 'aliena  coffee roasters ', 'Gutiti', 300, 0),
  ('kirura', 'Aliena Coffee Roasters', 'Kirura', 200, 1),
  ('robusta', 'Arcioni', 'Robusta', 150, 0);
INSERT INTO brews (id, coffee_id, brewed_at, dose_g, water_g, ratio, rating, created_at) VALUES
  ('b1', 'jardin', 1000, 15, 250, 16.7, 5, 1000),
  ('b2', 'gutiti', 2000, 15, 250, 16.7, 4, 2000),
  ('b3', 'robusta', 1500, 18, 36, 2, 3, 1500);
INSERT INTO coffee_photos (id, coffee_id, uri, position, created_at) VALUES ('p1', 'jardin', 'file:///p1.jpg', 0, 1);
INSERT INTO recipes (coffee_id, method, dose_g, updated_at) VALUES ('jardin', 'filter', 15, 1);
`;

function v111Ledger() {
  const sqlite = new Database(":memory:");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(V111_SCHEMA);
  return sqlite;
}

const rows = (sqlite: Database.Database, sql: string) => sqlite.prepare(sql).all();

describe("migrate a v1.1.1 ledger", () => {
  it("files every coffee under one roaster per name, spellings merged, first spelling kept", async () => {
    const sqlite = v111Ledger();
    await migrate(wrapSqlite(sqlite));

    expect(rows(sqlite, "SELECT name, created_at FROM roasters ORDER BY name")).toEqual([
      { name: "Aliena Coffee Roasters", created_at: 100 },
      { name: "Arcioni", created_at: 150 },
    ]);
    const coffees = rows(sqlite,
      "SELECT c.id, c.roaster, r.name AS roaster_name FROM coffees c JOIN roasters r ON r.id = c.roaster_id ORDER BY c.id");
    expect(coffees).toEqual([
      { id: "gutiti", roaster: "Aliena Coffee Roasters", roaster_name: "Aliena Coffee Roasters" },
      { id: "jardin", roaster: "Aliena Coffee Roasters", roaster_name: "Aliena Coffee Roasters" },
      { id: "kirura", roaster: "Aliena Coffee Roasters", roaster_name: "Aliena Coffee Roasters" },
      { id: "robusta", roaster: "Arcioni", roaster_name: "Arcioni" },
    ]);
    expect(rows(sqlite, "PRAGMA foreign_key_check")).toEqual([]);
  });

  it("keeps every brew, photo and recipe as it was, and adds empty swirl/TDS/EY", async () => {
    const sqlite = v111Ledger();
    const before = {
      brews: rows(sqlite, "SELECT * FROM brews ORDER BY id"),
      photos: rows(sqlite, "SELECT * FROM coffee_photos ORDER BY id"),
      recipes: rows(sqlite, "SELECT * FROM recipes ORDER BY coffee_id"),
      coffees: rows(sqlite, "SELECT id, name, origin, process, roast_level, roast_date, notes, archived, created_at FROM coffees ORDER BY id"),
    };
    await migrate(wrapSqlite(sqlite));

    expect(rows(sqlite, "SELECT * FROM brews ORDER BY id")).toEqual(
      before.brews.map((b) => ({ ...(b as object), swirl: null, tds: null, ey: null })),
    );
    expect(rows(sqlite, "SELECT * FROM coffee_photos ORDER BY id")).toEqual(before.photos);
    expect(rows(sqlite, "SELECT * FROM recipes ORDER BY coffee_id")).toEqual(before.recipes);
    expect(rows(sqlite,
      "SELECT id, name, origin, process, roast_level, roast_date, notes, archived, created_at FROM coffees ORDER BY id",
    )).toEqual(before.coffees);
  });

  it("is a no-op the second time", async () => {
    const sqlite = v111Ledger();
    const db = wrapSqlite(sqlite);
    await migrate(db);
    const snapshot = () => ({
      roasters: rows(sqlite, "SELECT * FROM roasters ORDER BY id"),
      coffees: rows(sqlite, "SELECT * FROM coffees ORDER BY id"),
    });
    const first = snapshot();
    await migrate(db);
    expect(snapshot()).toEqual(first);
  });
});
