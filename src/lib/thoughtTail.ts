// The live line under "Thinking…" in chat: the end of the model's reasoning so far, as one
// run of plain text. Whitespace and newlines collapse to single spaces; when the trace is
// longer than `max` it is cut at a word boundary and led by an ellipsis, so the line always
// reads as the latest words rather than a clipped fragment.
export function thoughtTail(trace: string, max = 140): string {
  const flat = trace.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(flat.length - max);
  const space = cut.indexOf(" ");
  const start = space >= 0 && space < cut.length - 1 ? cut.slice(space + 1) : cut;
  return `…${start}`;
}
