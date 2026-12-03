import type { Db } from "./types";
import type { Coffee, Brew, CoffeePhoto, Recipe, Roaster } from "../models/types";
import { createCoffee } from "./coffees";
import { createBrew } from "./brews";
import { createCoffeePhoto } from "./coffeePhotos";
import { upsertRecipe } from "./recipes";
import { createRoaster } from "./roasters";

// Replaces the entire ledger with the payload inside one transaction: a failure at
// any point rolls back to the pre-import state, so a poisoned file can't leave the
// user with half a ledger. Roasters go in first so coffees can point at them; a coffee
// without a roasterId (any file before v5) is filed under the roaster its name matches.
export async function replaceLedger(
  db: Db,
  payload: { coffees: Coffee[]; brews: Brew[]; photos?: CoffeePhoto[]; recipes?: Recipe[]; roasters?: Roaster[] }
): Promise<void> {
  await db.execAsync("BEGIN");
  try {
    await db.execAsync(
      "DELETE FROM recipes; DELETE FROM coffee_photos; DELETE FROM brews; DELETE FROM coffees; DELETE FROM roasters;"
    );
    for (const r of payload.roasters ?? []) await createRoaster(db, r);
    for (const c of payload.coffees) await createCoffee(db, c);
    for (const b of payload.brews) await createBrew(db, b);
    for (const p of payload.photos ?? []) await createCoffeePhoto(db, p);
    for (const r of payload.recipes ?? []) await upsertRecipe(db, r);
    await db.execAsync("COMMIT");
  } catch (e) {
    await db.execAsync("ROLLBACK");
    throw e;
  }
}
