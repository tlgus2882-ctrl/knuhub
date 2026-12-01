/** The lines a 줄 리뷰 points at: `start` to `end`, both 1-based and inclusive. */
export type LineRange = { start: number; end: number };

/** How many lines the code viewer shows for `text` (a trailing newline does not add an empty line). */
export function countLines(text: string): number {
  return text.replace(/\r?\n$/, "").split(/\r?\n/).length;
}

/** A range from two clicked lines, in either order. */
export function lineRangeBetween(a: number, b: number): LineRange {
  return { start: Math.min(a, b), end: Math.max(a, b) };
}

/** Whether `range` lies inside a file of `lineCount` lines. */
export function isLineRangeIn(range: LineRange, lineCount: number): boolean {
  return Number.isInteger(range.start) && Number.isInteger(range.end) && range.start >= 1 && range.end >= range.start && range.end <= lineCount;
}

/** Whether two ranges share a line. */
export function overlaps(a: LineRange, b: LineRange): boolean {
  return a.start <= b.end && b.start <= a.end;
}

/** The URL hash that opens the code viewer at `range`: `#L3`, or `#L3-L5` for several lines. */
export function lineHash({ start, end }: LineRange): string {
  return start === end ? `#L${start}` : `#L${start}-L${end}`;
}

/** The range in a `#L3` / `#L3-L5` hash, or null for any other hash. */
export function parseLineHash(hash: string): LineRange | null {
  const match = /^#L(\d+)(?:-L(\d+))?$/.exec(hash);
  if (!match) return null;
  const start = Number(match[1]);
  const end = Number(match[2] ?? match[1]);
  return start >= 1 && end >= 1 ? lineRangeBetween(start, end) : null;
}

/** `3줄` or `3–5줄`. */
export function lineRangeLabel({ start, end }: LineRange): string {
  return start === end ? `${start}줄` : `${start}–${end}줄`;
}
