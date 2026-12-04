import type { BrewMethodId, MokaHeat, Swirl } from "../lib/brewMethods";

// Camel-case domain models used throughout the app.
export type Roaster = {
  id: string;
  name: string;
  location?: string | null; // free text, e.g. "Milan, Italy"
  website?: string | null;
  photoUri?: string | null; // the roaster's own picture, a file under the app's photo dir
  notes?: string | null;
  createdAt: number;
};

export type Coffee = {
  id: string;
  // The roaster's name. On disk it mirrors roasters.name (kept in sync by the data layer),
  // so every read that shows a coffee can stay a single-table query.
  roaster: string;
  // Which roaster this bag belongs to. Absent on a coffee that hasn't been written yet:
  // createCoffee/updateCoffee then resolve `roaster` (the name) to an existing roaster,
  // or file a new one.
  roasterId?: string | null;
  name: string;
  origin?: string | null;
  process?: string | null;
  roastLevel?: string | null;
  roastDate?: string | null; // ISO date "YYYY-MM-DD"
  notes?: string | null;
  archived?: boolean | null; // a finished bag, hidden from the active shelf
  createdAt: number;
};

export type Brew = {
  id: string;
  coffeeId: string;
  brewedAt: number;
  method: BrewMethodId;
  doseG: number;
  waterG: number;
  ratio: number;
  grind?: string | null;
  waterTempC?: number | null;
  dripper?: string | null;
  pours?: number | null;
  pourIntervalS?: number | null;
  totalTimeS?: number | null;
  filterType?: string | null;
  preheat?: boolean | null;
  heat?: MokaHeat | null;
  swirl?: Swirl | null;  // pour-over only: the final swirl after the last pour
  tds?: number | null;   // refractometer reading, percent
  ey?: number | null;    // extraction yield, percent
  acidity?: number | null;
  sweetness?: number | null;
  bitterness?: number | null;
  body?: number | null;
  clarity?: number | null;
  rating?: number | null;
  notes?: string | null;
  createdAt: number;
};

export type CoffeePhoto = { id: string; coffeeId: string; uri: string; position: number; createdAt: number };

export type Recipe = {
  coffeeId: string;
  method: BrewMethodId;
  doseG: number | null;
  waterG: number | null;
  grind: string | null;
  waterTempC: number | null;
  notes: string | null;
  updatedAt: number;
};

export type NewCoffee = Omit<Coffee, "id" | "createdAt">;
export type NewBrew = Omit<Brew, "id" | "ratio" | "createdAt">;

// Snake-case shapes as returned from SQLite.
export type RoasterRow = {
  id: string; name: string; location: string | null; website: string | null;
  notes: string | null; photo_uri: string | null; created_at: number;
};
export type CoffeeRow = {
  id: string; roaster: string; roaster_id: string | null; name: string;
  origin: string | null; process: string | null; roast_level: string | null;
  roast_date: string | null; notes: string | null; archived: number; created_at: number;
};
export type BrewRow = {
  id: string; coffee_id: string; brewed_at: number; method: string;
  dose_g: number; water_g: number; ratio: number;
  grind: string | null; water_temp_c: number | null; dripper: string | null;
  pours: number | null; pour_interval_s: number | null; total_time_s: number | null;
  filter_type: string | null; preheat: number | null; heat: string | null;
  swirl: string | null; tds: number | null; ey: number | null;
  acidity: number | null; sweetness: number | null; bitterness: number | null;
  body: number | null; clarity: number | null; rating: number | null;
  notes: string | null; created_at: number;
};
export type CoffeePhotoRow = { id: string; coffee_id: string; uri: string; position: number; created_at: number };
export type RecipeRow = {
  coffee_id: string;
  method: string;
  dose_g: number | null;
  water_g: number | null;
  grind: string | null;
  water_temp_c: number | null;
  notes: string | null;
  updated_at: number;
};
