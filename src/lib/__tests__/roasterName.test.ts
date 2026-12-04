import { matchRoasters } from "../roasterName";

const shelf = [
  { name: "Picapau" },
  { name: "Aliena Coffee Roasters" },
  { name: "Bialetti" },
  { name: "Arcioni" },
];
const names = (q: string) => matchRoasters(q, shelf).map((r) => r.name);

describe("matchRoasters", () => {
  it("offers every roaster, in the caller's order, for an empty query", () => {
    expect(names("  ")).toEqual(["Picapau", "Aliena Coffee Roasters", "Bialetti", "Arcioni"]);
  });

  it("puts an exact name (any case or spacing) ahead of names that merely start with it", () => {
    const list = [{ name: "Sey Coffee Roasters" }, { name: "Sey" }];
    expect(matchRoasters(" sey ", list).map((r) => r.name)).toEqual(["Sey", "Sey Coffee Roasters"]);
  });

  it("finds a roaster by a later word of its name", () => {
    expect(names("coffee")).toEqual(["Aliena Coffee Roasters"]);
  });

  it("catches a one-letter slip against a word, so a typo doesn't file a second roaster", () => {
    expect(names("Alena")).toEqual(["Aliena Coffee Roasters"]);
    expect(names("Bialeti")).toEqual(["Bialetti"]);
  });

  it("catches slips in a longer name typed out in full", () => {
    expect(names("Aliena Cofee Roastrs")).toEqual(["Aliena Coffee Roasters"]);
  });

  it("gives short queries no slack, and offers nothing for an unrelated name", () => {
    expect(names("Ali")).toEqual(["Aliena Coffee Roasters"]);
    expect(names("Pia")).toEqual([]);
    expect(names("Gardelli")).toEqual([]);
  });
});
