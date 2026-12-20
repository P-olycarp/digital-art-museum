import fetch from 'node-fetch';
import { Artwork } from '../../models/artwork.model';

const MET_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1';
const MET_SEARCH = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';

interface MetObject {
  objectID: number;
  title?: string;
  artistDisplayName?: string;
  objectDate?: string;
  medium?: string;
  dimensions?: string;
  culture?: string;
  primaryImage?: string;
  primaryImageSmall?: string;
  objectURL?: string;
  isPublicDomain?: boolean;
  department?: string;
}

function mapMetObject(o: MetObject): Artwork | null {
  if (!o.primaryImageSmall && !o.primaryImage) return null;
  return {
    id: `met-${o.objectID}`,
    title: o.title || 'Untitled',
    artist: o.artistDisplayName || 'Unknown artist',
    date: o.objectDate || 'Unknown date',
    medium: o.medium || 'Unknown medium',
    dimensions: o.dimensions,
    museum: 'The Met',
    culture: o.culture,
    description: o.department ? `${o.department} collection.` : undefined,
    imageUrl: o.primaryImage || o.primaryImageSmall || '',
    thumbnailUrl: o.primaryImageSmall || o.primaryImage || '',
    rightsLabel: o.isPublicDomain ? 'Public Domain' : 'Restricted',
    sourceUrl: o.objectURL,
  };
}

export async function searchMet(query: string, limit = 8): Promise<Artwork[]> {
  const searchUrl = `${MET_SEARCH}?q=${encodeURIComponent(query)}&hasImages=true&limit=${limit * 4}`;
  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) return [];
  const searchJson: any = await searchRes.json();
  const candidateIds: number[] = (searchJson.objectIDs || []).slice(0, limit * 4);
  if (candidateIds.length === 0) return [];

  const results = await Promise.all(
    candidateIds.map(async (id) => {
      try {
        const res = await fetch(`${MET_BASE}/objects/${id}`);
        if (!res.ok) return null;
        const obj: MetObject = await res.json();
        return mapMetObject(obj);
      } catch {
        return null;
      }
    })
  );
  return results.filter((a): a is Artwork => a !== null).slice(0, limit);
}

export async function getMetObject(objectId: string): Promise<Artwork | null> {
  const res = await fetch(`${MET_BASE}/objects/${objectId}`);
  if (!res.ok) return null;
  const obj: MetObject = await res.json();
  return mapMetObject(obj);
}
