import { thoughtTail } from "../thoughtTail";

describe("thoughtTail", () => {
  it("collapses newlines and runs of spaces from the streamed trace", () => {
    expect(thoughtTail("Okay,\n\nthe user  asks about\ta bitter cup. ")).toBe("Okay, the user asks about a bitter cup.");
  });

  it("keeps a short trace whole", () => {
    expect(thoughtTail("Hmm.", 10)).toBe("Hmm.");
    expect(thoughtTail("", 10)).toBe("");
  });

  it("keeps the latest words, starting on a word boundary after an ellipsis", () => {
    // Last 20 chars are "ature is too high so"; the leading partial word "ature" is dropped.
    expect(thoughtTail("Maybe the water temperature is too high so", 20)).toBe("…is too high so");
  });

  it("falls back to a hard cut when the tail is one long word", () => {
    expect(thoughtTail("a supercalifragilistic", 10)).toBe("…ragilistic");
  });
});
