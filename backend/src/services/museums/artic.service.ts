import fetch from 'node-fetch';
import { Artwork } from '../../models/artwork.model';

const AIC_BASE = 'https://api.artic.edu/api/v1';
const IIIF_BASE = 'https://www.artic.edu/iiif/2';

interface AicArtwork {
  id: number;
  title?: string;
  artist_display?: string;
  date_display?: string;
  medium_display?: string;
  dimensions?: string;
  place_of_origin?: string;
  image_id?: string;
  is_public_domain?: boolean;
}

function mapAic(a: AicArtwork): Artwork | null {
  if (!a.image_id) return null;
  return {
    id: `aic-${a.id}`,
    title: a.title || 'Untitled',
    artist: a.artist_display || 'Unknown artist',
    date: a.date_display || 'Unknown date',
    medium: a.medium_display || 'Unknown medium',
    dimensions: a.dimensions,
    museum: 'AIC',
    culture: a.place_of_origin,
    imageUrl: `${IIIF_BASE}/${a.image_id}/full/843,/0/default.jpg`,
    thumbnailUrl: `${IIIF_BASE}/${a.image_id}/full/400,/0/default.jpg`,
    rightsLabel: a.is_public_domain ? 'Public Domain' : 'Restricted',
    sourceUrl: `https://www.artic.edu/artworks/${a.id}`,
  };
}

export async function searchAic(query: string, limit = 8): Promise<Artwork[]> {
  const url = `${AIC_BASE}/artworks/search?q=${encodeURIComponent(
    query
  )}&limit=${limit}&fields=id,title,artist_display,date_display,medium_display,dimensions,place_of_origin,image_id,is_public_domain`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const json: any = await res.json();
  const data: AicArtwork[] = json.data || [];
  return data.map(mapAic).filter((a): a is Artwork => a !== null);
}

export async function getAicArtwork(id: string): Promise<Artwork | null> {
  const url = `${AIC_BASE}/artworks/${id}?fields=id,title,artist_display,date_display,medium_display,dimensions,place_of_origin,image_id,is_public_domain`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json: any = await res.json();
  return json.data ? mapAic(json.data) : null;
}
