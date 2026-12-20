export interface Artwork {
  id: string;
  title: string;
  artist: string;
  date: string;
  medium: string;
  dimensions?: string;
  museum: string;
  culture?: string;
  description?: string;
  imageUrl: string;
  thumbnailUrl?: string;
  rightsLabel?: string;
  sourceUrl?: string;
}

export interface ArtworkQuery {
  q?: string;
  museum?: string;
  medium?: string;
  limit?: number;
}
