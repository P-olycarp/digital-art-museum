import { Router } from 'express';
import { BadCursorError, getFeed } from '../services/aggregation.service';
import { warmSource } from './image.route';

const router = Router();
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
const num = (v: unknown) => (Number.isFinite(Number(v)) && v !== undefined ? Number(v) : undefined);

router.get('/artworks', async (req, res) => {
  const fresh = req.query.fresh === 'true' || req.query.fresh === '1';
  try {
    const page = await getFeed({
      q: str(req.query.q),
      cursor: str(req.query.cursor),
      limit: num(req.query.limit),
      seed: num(req.query.seed),
      fresh,
    });
    res.set('Cache-Control', fresh ? 'no-store' : 'public, max-age=60, stale-while-revalidate=600');
    for (const a of page.items.slice(0, 8)) warmSource(a.thumbnailUrl || a.imageUrl);
    res.json(page);
  } catch (e) {
    if (e instanceof BadCursorError) return res.status(400).json({ error: 'bad cursor' });
    console.error(e);
    res.status(502).json({ error: 'upstream failure' });
  }
});

export default router;
