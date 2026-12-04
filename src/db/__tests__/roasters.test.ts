import { makeTestDb } from "../testdb";
import { createCoffee, getCoffee, listCoffeesWithStats, updateCoffee } from "../coffees";
import { createBrew } from "../brews";
import { createCoffeePhoto } from "../coffeePhotos";
import { replaceLedger } from "../importLedger";
import {
  countCoffeesForRoaster, createRoaster, deleteRoaster, getRoaster, listRoasters, listRoastersWithStats,
  RoasterNameTakenError, updateRoaster,
} from "../roasters";
import type { Brew, Coffee, Roaster } from "../../models/types";

const coffee = (over: Partial<Coffee> = {}): Coffee => ({
  id: "c1", roaster: "Sey Coffee", name: "Kenya", createdAt: 1, ...over,
});
const brew = (over: Partial<Brew> = {}): Brew => ({
  id: "b1", coffeeId: "c1", brewedAt: 10, method: "filter", doseG: 15, waterG: 250, ratio: 16.7,
  rating: 4, createdAt: 10, ...over,
});
const roaster = (over: Partial<Roaster> = {}): Roaster => ({ id: "r1", name: "Sey Coffee", createdAt: 1, ...over });

describe("filing coffees under roasters", () => {
  it("files spellings of one name under one roaster, in the roaster's own spelling", async () => {
    const db = await makeTestDb();
    await createCoffee(db, coffee({ id: "a", roaster: "Sey Coffee" }));
    await createCoffee(db, coffee({ id: "b", roaster: "  sey   COFFEE " }));
    const [only, ...rest] = await listRoasters(db);
    expect(rest).toEqual([]);
    expect(only.name).toBe("Sey Coffee");
    expect((await getCoffee(db, "b"))?.roaster).toBe("Sey Coffee");
    expect((await getCoffee(db, "b"))?.roasterId).toBe(only.id);
  });

  it("moves a coffee to another roaster when its roaster name changes, filing a new one if needed", async () => {
    const db = await makeTestDb();
    await createRoaster(db, roaster({ id: "r2", name: "La Cabra" }));
    await createCoffee(db, coffee());
    await updateCoffee(db, coffee({ roaster: "la cabra" }));
    expect((await getCoffee(db, "c1"))?.roasterId).toBe("r2");
    await updateCoffee(db, coffee({ roaster: "Tim Wendelboe" }));
    const c = await getCoffee(db, "c1");
    expect(c?.roaster).toBe("Tim Wendelboe");
    expect((await getRoaster(db, c!.roasterId!))?.name).toBe("Tim Wendelboe");
  });

  it("files a coffee under the roaster its roasterId names, whatever the typed name says", async () => {
    const db = await makeTestDb();
    await createRoaster(db, roaster());
    await createCoffee(db, coffee({ roaster: "something else", roasterId: "r1" }));
    expect(await getCoffee(db, "c1")).toMatchObject({ roaster: "Sey Coffee", roasterId: "r1" });
  });
});

describe("roasters", () => {
  it("refuses a second roaster with the same name in another spelling", async () => {
    const db = await makeTestDb();
    await createRoaster(db, roaster());
    await expect(createRoaster(db, roaster({ id: "r2", name: "SEY  coffee" }))).rejects.toBeInstanceOf(RoasterNameTakenError);
    await createRoaster(db, roaster({ id: "r3", name: "La Cabra" }));
    await expect(updateRoaster(db, roaster({ id: "r3", name: "sey coffee" }))).rejects.toBeInstanceOf(RoasterNameTakenError);
  });

  it("renames a roaster on every coffee of theirs", async () => {
    const db = await makeTestDb();
    await createRoaster(db, roaster());
    await createCoffee(db, coffee({ id: "a", roasterId: "r1" }));
    await createCoffee(db, coffee({ id: "b", roasterId: "r1" }));
    await updateRoaster(db, roaster({ name: "Sey", location: "Brooklyn" }));
    expect((await getCoffee(db, "a"))?.roaster).toBe("Sey");
    expect((await getCoffee(db, "b"))?.roaster).toBe("Sey");
    expect(await getRoaster(db, "r1")).toMatchObject({ name: "Sey", location: "Brooklyn" });
  });

  it("can't delete a roaster that still holds coffees, can once it's empty", async () => {
    const db = await makeTestDb();
    await createRoaster(db, roaster());
    await createCoffee(db, coffee({ roasterId: "r1" }));
    expect(await countCoffeesForRoaster(db, "r1")).toBe(1);
    await expect(deleteRoaster(db, "r1")).rejects.toThrow();
    await updateCoffee(db, coffee({ roaster: "Elsewhere" }));
    expect(await countCoffeesForRoaster(db, "r1")).toBe(0);
    await deleteRoaster(db, "r1");
    expect(await getRoaster(db, "r1")).toBeNull();
  });

  it("aggregates a roaster's shelf: bags, brews, mean rating, cover from its newest photographed bag", async () => {
    const db = await makeTestDb();
    await createRoaster(db, roaster());
    await createRoaster(db, roaster({ id: "r2", name: "Quiet Roaster" }));
    await createCoffee(db, coffee({ id: "old", roasterId: "r1", createdAt: 1 }));
    await createCoffee(db, coffee({ id: "new", roasterId: "r1", createdAt: 2 }));
    await createCoffee(db, coffee({ id: "bare", roasterId: "r1", createdAt: 3 }));
    await createBrew(db, brew({ id: "x", coffeeId: "old", rating: 5, brewedAt: 10 }));
    await createBrew(db, brew({ id: "y", coffeeId: "old", rating: 3, brewedAt: 20 }));
    await createBrew(db, brew({ id: "z", coffeeId: "new", rating: 4, brewedAt: 30 }));
    await createCoffeePhoto(db, { id: "p-old", coffeeId: "old", uri: "file:///old.jpg", position: 0, createdAt: 1 });
    await createCoffeePhoto(db, { id: "p-new", coffeeId: "new", uri: "file:///new.jpg", position: 0, createdAt: 1 });

    const [sey, quiet] = await listRoastersWithStats(db);
    expect(sey).toMatchObject({ id: "r1", coffeeCount: 3, brewCount: 3, avg: 4, lastBrewedAt: 30, coverPhotoUri: "file:///new.jpg" });
    expect(quiet).toMatchObject({ id: "r2", coffeeCount: 0, brewCount: 0, avg: null, lastBrewedAt: null, coverPhotoUri: null });
    expect((await listCoffeesWithStats(db, { roasterId: "r1" })).map((c) => c.id).sort()).toEqual(["bare", "new", "old"]);
    expect(await listCoffeesWithStats(db, { roasterId: "r2" })).toEqual([]);
  });

  it("covers a roaster with its own picture first, then a bag's", async () => {
    const db = await makeTestDb();
    await createRoaster(db, roaster());
    await createCoffee(db, coffee({ roasterId: "r1" }));
    await createCoffeePhoto(db, { id: "p", coffeeId: "c1", uri: "file:///bag.jpg", position: 0, createdAt: 1 });
    expect((await listRoastersWithStats(db))[0].coverPhotoUri).toBe("file:///bag.jpg");
    await updateRoaster(db, roaster({ photoUri: "file:///roaster.jpg" }));
    expect((await listRoastersWithStats(db))[0].coverPhotoUri).toBe("file:///roaster.jpg");
    expect((await getRoaster(db, "r1"))?.photoUri).toBe("file:///roaster.jpg");
  });
});

describe("importing a ledger", () => {
  it("files a pre-roasters ledger's coffees under one roaster per name", async () => {
    const db = await makeTestDb();
    await replaceLedger(db, {
      coffees: [coffee({ id: "a", roaster: "Sey Coffee" }), coffee({ id: "b", roaster: "sey coffee" })],
      brews: [],
    });
    const all = await listRoasters(db);
    expect(all.map((r) => r.name)).toEqual(["Sey Coffee"]);
    expect((await getCoffee(db, "b"))?.roasterId).toBe(all[0].id);
  });

  it("restores a v5 ledger's roasters with their ids, replacing the old ones", async () => {
    const db = await makeTestDb();
    await createCoffee(db, coffee({ id: "gone", roaster: "Old Roaster" }));
    await replaceLedger(db, {
      roasters: [roaster({ id: "r9", name: "La Cabra", location: "Aarhus" })],
      coffees: [coffee({ id: "a", roaster: "La Cabra", roasterId: "r9" })],
      brews: [],
    });
    expect(await listRoasters(db)).toEqual([
      { id: "r9", name: "La Cabra", location: "Aarhus", website: null, photoUri: null, notes: null, createdAt: 1 },
    ]);
    expect((await getCoffee(db, "a"))?.roasterId).toBe("r9");
  });
});
