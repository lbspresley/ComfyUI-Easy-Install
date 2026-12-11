export type ParsedGifName = {
  n: number;
  yyyymmdd: string;
};

const GIF_NAME_RE = /^(\d+)-(\d{8})\.gif$/;

/** Format UTC date as YYYYMMDD. */
export function formatUtcYyyymmdd(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

/** Build `{n}-{YYYYMMDD}.gif` using UTC date. */
export function buildGifName(n: number, date: Date = new Date()): string {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`n must be a positive integer, got ${n}`);
  }
  return `${n}-${formatUtcYyyymmdd(date)}.gif`;
}

/** Parse `{n}-{YYYYMMDD}.gif`; returns null if invalid. */
export function parseGifName(name: string): ParsedGifName | null {
  const m = GIF_NAME_RE.exec(name);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  if (!Number.isFinite(n) || n < 1) return null;
  return { n, yyyymmdd: m[2] };
}

export function compareByN(a: { n: number }, b: { n: number }): number {
  return a.n - b.n;
}
