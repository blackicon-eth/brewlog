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

// Edit distance between two keys, capped: anything past `max` returns max + 1. Two rows
// of the classic table, enough for names a person types.
function withinEdits(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      row.push(v);
      if (v < best) best = v;
    }
    if (best > max) return false;
    prev = row;
  }
  return prev[b.length] <= max;
}

// How closely a typed query names a roaster, lower is closer; null when it doesn't.
// Exact, then the name's start, then a word's start, then anywhere in it, then a near
// miss: a slip of a letter or two against the whole name, one of its words, or its
// opening ("Alena" finds "Aliena Coffee Roasters"). Short queries get no slack, since
// two letters off a three-letter query is a different word.
function matchRank(query: string, name: string): number | null {
  const k = roasterKey(name);
  if (k === query) return 0;
  if (k.startsWith(query)) return 1;
  const words = k.split(" ");
  if (words.some((w) => w.startsWith(query))) return 2;
  if (k.includes(query)) return 3;
  if (query.length < 4) return null;
  const slack = query.length >= 8 ? 2 : 1;
  const near = withinEdits(query, k, slack)
    || withinEdits(query, k.slice(0, query.length), slack)
    || words.some((w) => withinEdits(query, w, slack));
  return near ? 4 : null;
}

// The roasters a typed query could mean, closest first; ties keep the caller's order (the
// form passes them most recently brewed first). An empty query means all of them.
export function matchRoasters<T extends { name: string }>(query: string, roasters: T[]): T[] {
  const q = roasterKey(query);
  if (q === "") return roasters.slice();
  const ranked: { r: T; rank: number; i: number }[] = [];
  roasters.forEach((r, i) => {
    const rank = matchRank(q, r.name);
    if (rank != null) ranked.push({ r, rank, i });
  });
  ranked.sort((a, b) => a.rank - b.rank || a.i - b.i);
  return ranked.map((x) => x.r);
}
