// Roaster-name identity. Pure module: no React, no Expo.
//
// A roaster is typed by hand on every coffee form, so the same house shows up as
// "Aliena Coffee Roasters", "aliena coffee roasters " or "Aliena  Coffee Roasters".
// All of those name one roaster: two names match once trimmed, inner whitespace
// collapsed, and case-folded. toLowerCase (not toLocaleLowerCase) keeps the key the same
// on every device locale.

// The spelling we store: trimmed, inner whitespace collapsed, case kept as typed.
export function tidyRoasterName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

// The matching key: two names with the same key are the same roaster.
export function roasterKey(name: string): string {
  return tidyRoasterName(name).toLowerCase();
}
