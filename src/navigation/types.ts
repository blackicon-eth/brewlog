import type { ToolId } from "../screens/tools/types";
import type { BrewMethodId } from "../lib/brewMethods";

export type RootStackParamList = {
  Main: undefined;
  Tool: { toolId: ToolId };
  // roasterId prefills the roaster on a new coffee (opened from a roaster's page).
  CoffeeForm: { coffeeId?: string; cloneFrom?: string; roasterId?: string };
  CoffeeDetail: { coffeeId: string };
  RoasterDetail: { roasterId: string };
  RoasterForm: { roasterId?: string };
  BrewDetail: { coffeeId: string; brewId: string };
  BrewForm: { coffeeId: string; brewId?: string };
  Recipe: { coffeeId: string; method?: BrewMethodId };
  RecipeEdit: { coffeeId: string; method: BrewMethodId };
  AdvisorResult: {
    title: string;
    kind: "diagnose" | "bestRecipe";
    coffeeId: string;
    brewId?: string;
    method?: BrewMethodId;
  };
};
