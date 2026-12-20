import fetch from 'node-fetch';
import { Artwork } from '../../models/artwork.model';

const SI_BASE = 'https://api.si.edu/openaccess/api/v1.0';
const SI_KEY = process.env.SMITHSONIAN_API_KEY || 'DEMO_KEY';

interface SiContent {
  descriptiveNonRepeating?: {
    title?: { content?: string };
    record_ID?: string;
  };
  freetext?: {
    name?: Array<{ content?: string }>;
    date?: Array<{ content?: string }>;
    physicalDescription?: Array<{ content?: string }>;
  };
  indexedStructured?: {
    date?: string;
    media_usage?: string[];
    online_media_type?: string;
  };
}

function extractImage(row: any): string | undefined {
  const media = row?.content?.descriptiveNonRepeating?.online_media?.media;
  if (Array.isArray(media) && media.length > 0) {
    const m = media.find((x: any) => x?.content);
    return m?.content;
  }
  return undefined;
}

export async function searchSmithsonian(
  query: string,
  limit = 8
): Promise<Artwork[]> {
  const url = `${SI_BASE}/search?api_key=${SI_KEY}&q=${encodeURIComponent(
    query
  )}&rows=${limit}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const json: any = await res.json();
  const rows: any[] = json?.response?.rows || [];
  return rows
    .map((row): Artwork | null => {
      const content: SiContent = row.content || {};
      const imageUrl = extractImage(row);
      if (!imageUrl) return null;
      const title = content.descriptiveNonRepeating?.title?.content || 'Untitled';
      const artist =
        content.freetext?.name?.[0]?.content || 'Unknown artist';
      const date =
        content.indexedStructured?.date || content.freetext?.date?.[0]?.content || 'Unknown date';
      const medium =
        content.freetext?.physicalDescription?.[0]?.content || 'Unknown medium';
      return {
        id: `si-${row.id}`,
        title,
        artist,
        date,
        medium,
        museum: 'Smithsonian',
        imageUrl,
        thumbnailUrl: imageUrl,
        rightsLabel: content.indexedStructured?.media_usage?.join(', ') || 'See museum record',
        sourceUrl: `https://collections.si.edu/search/detail/edanmdm:${row.id}`,
      };
    })
    .filter((a): a is Artwork => a !== null);
}
