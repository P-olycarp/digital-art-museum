import { PixelRatio, Platform } from 'react-native';

export interface Artwork {
  id: string;
  source?: string;
  title: string;
  artist?: string;
  date?: string;
  medium?: string;
  museum: string;
  imageUrl: string;
  thumbnailUrl?: string;
  sourceUrl?: string;
}
export interface FeedPage { items: Artwork[]; nextCursor: string | null }

export const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export async function fetchArtworks(opts: {
  q?: string; cursor?: string | null; limit?: number; fresh?: boolean; seed?: number; signal?: AbortSignal;
} = {}): Promise<FeedPage> {
  const p = new URLSearchParams();
  if (opts.q) p.set('q', opts.q);
  if (opts.cursor) p.set('cursor', opts.cursor);
  p.set('limit', String(opts.limit ?? 12));
  if (opts.fresh) p.set('fresh', 'true');
  if (opts.seed) p.set('seed', String(opts.seed));
  const res = await fetch(`${API_BASE}/api/artworks?${p}`, { signal: opts.signal });
  if (!res.ok) throw new Error(`Feed request failed (${res.status})`);
  return res.json();
}

const BUCKETS = [320, 480, 720, 1080, 1440, 2048];
const pickBucket = (px: number) => BUCKETS.find((b) => b >= px * 0.9) ?? 2048;

export function proxiedImage(src: string, cssWidth: number) {
  if (!src) return '';

  // AIC IIIF serves exact sizes directly. No proxy needed.
  if (src.includes('artic.edu/iiif/2')) {
    const width = Math.min(pickBucket(cssWidth * Math.min(PixelRatio.get(), 2)), 843);
    return src.replace(/\/full\/\d+,\//, `/full/${width},/`);
  }

  // The Met's primaryImageSmall is already small; use it directly.
  if (src.includes('images.metmuseum.org') && /small/i.test(src)) {
    return src;
  }

  // Everything else goes through the resize proxy.
  const dpr = Math.min(PixelRatio.get(), 2);
  const w = pickBucket(cssWidth * dpr);
  const q = new URLSearchParams({ url: src, w: String(w) });
  if (Platform.OS !== 'web') q.set('f', 'webp');
  return `${API_BASE}/api/image?${q}`;
}

export async function fetchArtworkById(id: string): Promise<Artwork | undefined> {
  try {
    const res = await fetch(`${API_BASE}/api/artworks/${id}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Artwork;
  } catch {
    return undefined;
  }
}