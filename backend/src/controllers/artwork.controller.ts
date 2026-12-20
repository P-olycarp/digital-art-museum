import { Request, Response } from 'express';
import { searchArtworks, getArtworkById } from '../services/aggregation.service';

export async function listArtworks(req: Request, res: Response) {
  try {
    const { q, museum, medium, limit } = req.query;
    const artworks = await searchArtworks({
      q: typeof q === 'string' ? q : undefined,
      museum: typeof museum === 'string' ? museum : undefined,
      medium: typeof medium === 'string' ? medium : undefined,
      limit: limit ? Number(limit) : undefined,
    });
    res.json({ count: artworks.length, artworks });
  } catch (err) {
    console.error('listArtworks error', err);
    res.status(500).json({ error: 'Failed to fetch artworks' });
  }
}

export async function getArtwork(req: Request, res: Response) {
  try {
    const artwork = await getArtworkById(req.params.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });
    res.json(artwork);
  } catch (err) {
    console.error('getArtwork error', err);
    res.status(500).json({ error: 'Failed to fetch artwork' });
  }
}
