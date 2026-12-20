import { Router } from 'express';
import sharp from 'sharp';
import pLimit from 'p-limit';
import { LRUCache } from 'lru-cache';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { pipeline } from 'node:stream/promises';
import { Readable, Transform } from 'node:stream';
import { UA } from '../utils/http';

const CACHE_DIR = path.join(os.tmpdir(), 'digital-art-museum-cache');
const SRC_DIR = path.join(CACHE_DIR, 'src');
const OUT_DIR = path.join(CACHE_DIR, 'out');
fs.mkdirSync(SRC_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const ALLOWED_HOSTS = [/^images\.metmuseum\.org$/, /^www\.artic\.edu$/, /(^|\.)si\.edu$/];
const isAllowed = (u: URL) => u.protocol === 'https:' && ALLOWED_HOSTS.some((r) => r.test(u.hostname));
const WIDTHS = [320, 480, 720, 1080, 1440, 2048];
const snap = (w: number) => WIDTHS.find((b) => b >= w) ?? 2048;
const MAX_BYTES = 60 * 1024 * 1024;

sharp.concurrency(2);
const resizeLimit = pLimit(3);
const downloadLimit = pLimit(6);
const mem = new LRUCache<string, Buffer>({ maxSize: 96 * 1024 * 1024, sizeCalculation: (b) => b.length });
const inflight = new Map<string, Promise<Buffer>>();
const sha = (s: string) => crypto.createHash('sha1').update(s).digest('hex');

async function getSource(url: string): Promise<string> {
  const file = path.join(SRC_DIR, sha(url));
  if (fs.existsSync(file)) return file;
  await downloadLimit(async () => {
    if (fs.existsSync(file)) return;
    const tmp = `${file}.tmp`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok || !res.body) throw new Error(`upstream ${res.status}`);
    if (!isAllowed(new URL(res.url))) throw new Error('redirected to disallowed host');
    await pipeline(Readable.fromWeb(res.body as any), fs.createWriteStream(tmp));
    await fsp.rename(tmp, file);
  });
  return file;
}

function encode(file: string, width: number, fmt: 'webp' | 'jpeg'): Promise<Buffer> {
  let img = sharp(file, { failOn: 'none' }).rotate().resize({ width, withoutEnlargement: true });
  img = fmt === 'webp' ? img.webp({ quality: 75 }) : img.jpeg({ quality: 80, mozjpeg: true });
  return img.toBuffer();
}

const router = Router();
router.get('/image', async (req, res) => {
  let u: URL;
  try { u = new URL(String(req.query.url ?? '')); } catch { return res.status(400).send('bad url'); }
  if (!isAllowed(u)) return res.status(400).send('host not allowed');
  const w = snap(Number(req.query.w) || 720);
  const fmt = String(req.query.f) === 'jpeg' ? 'jpeg' : 'webp';
  const key = sha(`${u.href}|${w}|${fmt}`);

  if (req.headers['if-none-match']?.includes(key)) return res.status(304).end();
  const hot = mem.get(key);
  if (hot) return res.set({ 'Cache-Control': 'public, max-age=31536000, immutable', ETag: `"${key}"` }).type(fmt === 'webp' ? 'image/webp' : 'image/jpeg').send(hot);

  let p = inflight.get(key);
  if (!p) {
    p = (async () => {
      const outFile = path.join(OUT_DIR, `${key}.${fmt}`);
      try { const b = await fsp.readFile(outFile); mem.set(key, b); return b; } catch {}
      const src = await getSource(u.href);
      const b = await resizeLimit(() => encode(src, w, fmt));
      await fsp.writeFile(outFile, b);
      mem.set(key, b);
      return b;
    })().finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  try {
    const buf = await p;
    res.set({ 'Cache-Control': 'public, max-age=31536000, immutable', ETag: `"${key}"`, 'Cross-Origin-Resource-Policy': 'cross-origin' });
    res.type(fmt === 'webp' ? 'image/webp' : 'image/jpeg').send(buf);
  } catch (e) {
    res.status(502).send('upstream image error');
  }
});
export default router;

export function warmSource(url: string) {
  try {
    const u = new URL(url);
    if (!isAllowed(u)) return;
    getSource(u.href).catch(() => {});
  } catch {}
}