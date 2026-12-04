import type { Db } from "./types";
import type { Roaster, RoasterRow } from "../models/types";
import { makeId } from "../lib/ids";
import { roasterKey, tidyRoasterName } from "../lib/roasterName";

// Thrown when a create/rename would give two roasters the same name (see roasterName.ts
// for what "same" means). Screens catch it by class to show their own copy.
export class RoasterNameTakenError extends Error {
  constructor(name: string) {
    super(`A roaster named "${name}" is already in the ledger.`);
    this.name = "RoasterNameTakenError";
  }
}

export function rowToRoaster(r: RoasterRow): Roaster {
  return {
    id: r.id, name: r.name, location: r.location, website: r.website, photoUri: r.photo_uri,
    notes: r.notes, createdAt: r.created_at,
  };
}

export async function listRoasters(db: Db): Promise<Roaster[]> {
  const rows = await db.getAllAsync<RoasterRow>("SELECT * FROM roasters ORDER BY name COLLATE NOCASE");
  return rows.map(rowToRoaster);
}

export async function getRoaster(db: Db, id: string): Promise<Roaster | null> {
  const row = await db.getFirstAsync<RoasterRow>("SELECT * FROM roasters WHERE id = ?", [id]);
  return row ? rowToRoaster(row) : null;
}

// The roaster this name refers to, if the ledger has one. Matched in JS by roasterKey:
// SQLite's NOCASE folds ASCII only, so it can't be the arbiter of sameness.
export async function findRoasterByName(db: Db, name: string): Promise<Roaster | null> {
  const key = roasterKey(name);
  return (await listRoasters(db)).find((r) => roasterKey(r.name) === key) ?? null;
}

async function assertNameFree(db: Db, name: string, ownId: string | null): Promise<void> {
  const clash = await findRoasterByName(db, name);
  if (clash && clash.id !== ownId) throw new RoasterNameTakenError(clash.name);
}

export async function createRoaster(db: Db, r: Roaster): Promise<void> {
  const name = tidyRoasterName(r.name);
  await assertNameFree(db, name, null);
  await db.runAsync(
    "INSERT INTO roasters (id, name, location, website, photo_uri, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [r.id, name, r.location ?? null, r.website ?? null, r.photoUri ?? null, r.notes ?? null, r.createdAt]
  );
}

// Coffees carry a copy of their roaster's name (Coffee.roaster), so a rename rewrites
// those copies in the same transaction: no reader ever sees the two disagree.
export async function updateRoaster(db: Db, r: Roaster): Promise<void> {
  const name = tidyRoasterName(r.name);
  await assertNameFree(db, name, r.id);
  await db.execAsync("BEGIN");
  try {
    await db.runAsync(
      "UPDATE roasters SET name=?, location=?, website=?, photo_uri=?, notes=? WHERE id = ?",
      [name, r.location ?? null, r.website ?? null, r.photoUri ?? null, r.notes ?? null, r.id]
    );
    await db.runAsync("UPDATE coffees SET roaster=? WHERE roaster_id = ?", [name, r.id]);
    await db.execAsync("COMMIT");
  } catch (e) {
    await db.execAsync("ROLLBACK");
    throw e;
  }
}

export async function countCoffeesForRoaster(db: Db, id: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM coffees WHERE roaster_id = ?", [id]);
  return row?.n ?? 0;
}

// Only an empty roaster can go: coffees reference it, and the foreign key refuses the
// delete while any do. Callers check countCoffeesForRoaster first to explain why.
export async function deleteRoaster(db: Db, id: string): Promise<void> {
  await db.runAsync("DELETE FROM roasters WHERE id = ?", [id]);
}

// The roaster a typed name belongs to: the existing one when the name matches, otherwise a
// new roaster filed under that name. Runs inside the caller's transaction, if any.
export async function resolveRoaster(db: Db, name: string, createdAt: number): Promise<Roaster> {
  const existing = await findRoasterByName(db, name);
  if (existing) return existing;
  const roaster: Roaster = { id: makeId(), name: tidyRoasterName(name), createdAt };
  await createRoaster(db, roaster);
  return roaster;
}

// Gives every coffee written before roasters existed its roaster: one per distinct name
// (roasterKey), named with its first spelling and dated by the first coffee that used it.
// Also realigns those coffees' copy of the name with the roaster's. Idempotent: coffees
// that already have a roaster are left alone, so a second run does nothing.
export async function backfillRoasters(db: Db): Promise<void> {
  const orphans = await db.getAllAsync<{ id: string; roaster: string; created_at: number }>(
    "SELECT id, roaster, created_at FROM coffees WHERE roaster_id IS NULL ORDER BY created_at, id"
  );
  if (orphans.length === 0) return;
  await db.execAsync("BEGIN");
  try {
    for (const c of orphans) {
      const r = await resolveRoaster(db, c.roaster, c.created_at);
      await db.runAsync("UPDATE coffees SET roaster_id = ?, roaster = ? WHERE id = ?", [r.id, r.name, c.id]);
    }
    await db.execAsync("COMMIT");
  } catch (e) {
    await db.execAsync("ROLLBACK");
    throw e;
  }
}

// A roaster with its shelf aggregates: how many bags, how many brews across them, their
// mean rating, the last brew, and a cover (the roaster's own picture, else the first photo
// of its newest photographed coffee). One grouped pass; COUNT(DISTINCT c.id) because the
// brew join repeats each coffee.
export type RoasterWithStats = Roaster & {
  coffeeCount: number; brewCount: number; avg: number | null; lastBrewedAt: number | null;
  coverPhotoUri: string | null;
};

export async function listRoastersWithStats(db: Db, opts: { id?: string } = {}): Promise<RoasterWithStats[]> {
  const rows = await db.getAllAsync<
    RoasterRow & {
      coffee_count: number; brew_count: number; avg_rating: number | null;
      last_brewed_at: number | null; cover_photo_uri: string | null;
    }
  >(
    `SELECT r.*, COUNT(DISTINCT c.id) AS coffee_count, COUNT(b.id) AS brew_count,
            AVG(b.rating) AS avg_rating, MAX(b.brewed_at) AS last_brewed_at,
            COALESCE(r.photo_uri, (SELECT p.uri FROM coffee_photos p JOIN coffees pc ON pc.id = p.coffee_id
              WHERE pc.roaster_id = r.id ORDER BY pc.created_at DESC, p.position LIMIT 1)) AS cover_photo_uri
       FROM roasters r
       LEFT JOIN coffees c ON c.roaster_id = r.id
       LEFT JOIN brews b ON b.coffee_id = c.id
      ${opts.id ? "WHERE r.id = ?" : ""}
      GROUP BY r.id
      ORDER BY MAX(b.brewed_at) IS NULL, MAX(b.brewed_at) DESC, r.name COLLATE NOCASE`,
    opts.id ? [opts.id] : []
  );
  return rows.map((r) => ({
    ...rowToRoaster(r), coffeeCount: r.coffee_count, brewCount: r.brew_count, avg: r.avg_rating,
    lastBrewedAt: r.last_brewed_at, coverPhotoUri: r.cover_photo_uri,
  }));
}
