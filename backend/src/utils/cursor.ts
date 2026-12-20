export interface Cursor {
  q: string;
  seed: number;
  met: number | null;
  aic: number | null;
  si: number | null;
}

export const encodeCursor = (c: Cursor) => Buffer.from(JSON.stringify(c)).toString('base64url');

const n = (v: unknown): number | null =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1_000_000 ? (v as number) : null;

export function decodeCursor(s: string): Cursor | null {
  try {
    const c = JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));
    if (typeof c?.q !== 'string' || !Number.isInteger(c.seed)) return null;
    return { q: c.q.slice(0, 100), seed: c.seed, met: n(c.met), aic: n(c.aic), si: n(c.si) };
  } catch {
    return null;
  }
}

export function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const a = arr.slice();
  let s = seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
