import { LRUCache } from 'lru-cache';
import { fetchJson } from '../utils/http';
import { Cursor, decodeCursor, encodeCursor, seededShuffle } from '../utils/cursor';

export interface Artwork {
  id: string;
  source: 'met' | 'aic' | 'smithsonian';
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
export class BadCursorError extends Error {}

const MET = 'https://collectionapi.metmuseum.org/public/collection/v1';
const MET_SEARCH = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
const AIC = 'https://api.artic.edu/api/v1';
const SI = 'https://api.si.edu/openaccess/api/v1.0';
const enc = encodeURIComponent;

const TOPICS = ['van gogh', 'monet', 'cezanne', 'hokusai', 'rembrandt', 'vermeer', 'landscape', 'portrait', 'still life', 'impressionism', 'seascape', 'flowers'];

const pageCache = new LRUCache<string, FeedPage>({ max: 300, ttl: 10 * 60_000 });
const metObjects = new LRUCache<number, Artwork | undefined>({ max: 5000, ttl: 24 * 3600_000 });
const inflight = new Map<string, Promise<FeedPage>>();

interface Part { items: Artwork[]; next: number | null; attempted: boolean; failed: boolean }
const EMPTY: Part = { items: [], next: null, attempted: false, failed: false };

async function getMetObject(id: number): Promise<Artwork | null> {
  if (metObjects.has(id)) return metObjects.get(id) ?? null;
  try {
    const o = await fetchJson<any>(`${MET}/objects/${id}`);
    const thumb = o.primaryImageSmall || '';
    const full = o.primaryImage || thumb;
    const a: Artwork | null = full
      ? {
          id: `met-${o.objectID}`,
          source: 'met',
          title: o.title || 'Untitled',
          artist: o.artistDisplayName || undefined,
          date: o.objectDate || undefined,
          medium: o.medium || undefined,
          museum: 'The Met',
          imageUrl: full.replace(/^http:\/\//, 'https://'),
          thumbnailUrl: (thumb || full).replace(/^http:\/\//, 'https://'),
          sourceUrl: o.objectURL,
        }
      : null;
    metObjects.set(id, a ?? undefined);
    return a;
  } catch {
    return null;
  }
}

async function fetchMet(q: string, seed: number, offset: number, take: number): Promise<Part> {
  const r = await fetchJson<{ objectIDs: number[] | null }>(
    `${MET_SEARCH}?hasImages=true&isPublicDomain=true&q=${enc(q)}&limit=${take + 4}&offset=${offset}`
  );
  const ids = r.objectIDs ?? [];
  if (ids.length === 0) return { items: [], next: null, attempted: true, failed: false };
  const objs = await Promise.all(ids.slice(0, take + 4).map(getMetObject));
  const valid = objs.filter(Boolean) as Artwork[];
  const next = valid.length < take + 2 ? null : offset + ids.length;
  return { items: valid, next, attempted: true, failed: false };
}

async function fetchAic(q: string, page: number, limit: number): Promise<Part> {
  const r = await fetchJson<any>(
    `${AIC}/artworks/search?q=${enc(q)}&page=${page}&limit=${limit}&fields=id,title,artist_display,date_display,medium_display,image_id,is_public_domain&query[term][is_public_domain]=true`
  );
  const iiif: string = r.config?.iiif_url || 'https://www.artic.edu/iiif/2';
  const items: Artwork[] = (r.data as any[])
    .filter((d) => d.image_id)
    .map((d) => ({
      id: `aic-${d.id}`,
      source: 'aic' as const,
      title: d.title || 'Untitled',
      artist: d.artist_display || undefined,
      date: d.date_display || undefined,
      medium: d.medium_display || undefined,
      museum: 'AIC',
      thumbnailUrl: `${iiif}/${d.image_id}/full/400,/0/default.jpg`,
      imageUrl: `${iiif}/${d.image_id}/full/843,/0/default.jpg`,
      sourceUrl: `https://www.artic.edu/artworks/${d.id}`,
    }));
  const totalPages = r.pagination?.total_pages ?? page;
  return { items, next: page >= totalPages ? null : page + 1, attempted: true, failed: false };
}

async function fetchSi(q: string, start: number, rows: number): Promise<Part> {
  const key = process.env.SMITHSONIAN_API_KEY;
  if (!key) return EMPTY;
  const r = await fetchJson<any>(
    `${SI}/search?api_key=${key}&start=${start}&rows=${rows}&q=${enc(`${q} AND online_media_type:"Images"`)}`
  );
  const items: Artwork[] = [];
  for (const row of r.response?.rows ?? []) {
    const dnr = row.content?.descriptiveNonRepeating;
    const media = dnr?.online_media?.media?.find((m: any) => m.type === 'Images');
    if (!media?.content) continue;
    items.push({
      id: `si-${row.id}`,
      source: 'smithsonian',
      title: row.title || dnr?.title?.content || 'Untitled',
      artist: row.content?.freetext?.name?.[0]?.content,
      date: row.content?.freetext?.date?.[0]?.content,
      medium: row.content?.freetext?.physicalDescription?.[0]?.content,
      museum: 'Smithsonian',
      imageUrl: media.content,
      thumbnailUrl: media.thumbnail || media.content,
      sourceUrl: `https://collections.si.edu/search/detail/edanmdm:${row.id}`,
    });
  }
  const total: number = r.response?.rowCount ?? 0;
  return { items, next: start + rows >= total ? null : start + rows, attempted: true, failed: false };
}

const settle = (r: PromiseSettledResult<Part>, prev: number | null): Part =>
  r.status === 'fulfilled' ? r.value : { items: [], next: prev, attempted: true, failed: true };

function interleave(lists: Artwork[][]): Artwork[] {
  const out: Artwork[] = [];
  for (let i = 0; ; i++) {
    let any = false;
    for (const l of lists) if (i < l.length) { out.push(l[i]); any = true; }
    if (!any) return out;
  }
}

async function build(start: Cursor, limit: number): Promise<FeedPage> {
  const per = Math.ceil(limit / 3);
  let cur = { ...start };
  const out: Artwork[] = [];
  const seen = new Set<string>();

  for (let round = 0; round < 3 && out.length < limit * 0.7; round++) {
    const [m, a, s] = await Promise.allSettled([
      cur.met !== null ? fetchMet(cur.q, cur.seed, cur.met, per + 2) : EMPTY,
      cur.aic !== null ? fetchAic(cur.q, cur.aic, per) : EMPTY,
      cur.si !== null ? fetchSi(cur.q, cur.si, per) : EMPTY,
    ]);
    const parts = [settle(m, cur.met), settle(a, cur.aic), settle(s, cur.si)];
    const attempted = parts.filter((p) => p.attempted);
    if (attempted.length && attempted.every((p) => p.failed)) {
      if (!out.length) throw new Error('All sources failed');
      break;
    }
    for (const it of interleave(parts.map((p) => p.items))) {
      if (!seen.has(it.id)) { seen.add(it.id); out.push(it); }
    }
    cur = { ...cur, met: parts[0].next, aic: parts[1].next, si: parts[2].next };
    if (cur.met === null && cur.aic === null && cur.si === null) break;
  }
  const done = cur.met === null && cur.aic === null && cur.si === null;
  return { items: out, nextCursor: done ? null : encodeCursor(cur) };
}

export interface FeedOpts { q?: string; cursor?: string; limit?: number; seed?: number; fresh?: boolean; }

export async function getFeed(opts: FeedOpts): Promise<FeedPage> {
  const limit = Math.min(Math.max(opts.limit ?? 12, 6), 24);
  const per = Math.ceil(limit / 3);

  let cur: Cursor;
  if (opts.cursor) {
    const d = decodeCursor(opts.cursor);
    if (!d) throw new BadCursorError();
    cur = d;
  } else {
    const seed = opts.seed ?? Math.floor(Date.now() / 600_000);
    const q = opts.q?.trim() || TOPICS[seed % TOPICS.length];
    const k = seed % 8;
    cur = { q, seed, met: 0, aic: 1 + k, si: k * per };
  }

  const key = `${limit}|${encodeCursor(cur)}`;
  if (!opts.fresh) {
    const hit = pageCache.get(key);
    if (hit) return hit;
  }
  const running = inflight.get(key);
  if (running) return running;

  const p = build(cur, limit)
    .then((page) => { pageCache.set(key, page); return page; })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// Compatibility wrappers for the controller
export async function searchArtworks(query: any): Promise<Artwork[]> {
  const page = await getFeed({ q: query?.q, museum: query?.museum, medium: query?.medium, limit: query?.limit });
  return page.items;
}

export async function getArtworkById(id: string): Promise<Artwork | null> {
  // The feed items already carry full data; for a single ID we can return null
  // or implement a lookup. For now return null so the route returns 404.
  return null;
}