import pLimit from 'p-limit';
export const UA = 'ArtFeed/1.0 (contact: you@example.com)';
export class HttpError extends Error {
  constructor(public status: number, public url: string) { super(`HTTP ${status}`); }
}
const CONCURRENCY: Record<string, number> = { 'collectionapi.metmuseum.org': 4, 'api.artic.edu': 6, 'api.si.edu': 4 };
const limiters = new Map<string, ReturnType<typeof pLimit>>();
function limiterFor(url: string) {
  const host = new URL(url).host;
  let l = limiters.get(host);
  if (!l) { l = pLimit(CONCURRENCY[host] ?? 4); limiters.set(host, l); }
  return l;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export function fetchJson<T>(url: string, { retries = 3, timeoutMs = 10000 } = {}): Promise<T> {
  return limiterFor(url)(async () => {
    for (let attempt = 0; ; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      let delay = 0;
      try {
        const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: ctrl.signal });
        if (res.ok) return (await res.json()) as T;
        const retryable = res.status === 403 || res.status === 429 || res.status >= 500;
        if (!retryable || attempt >= retries) throw new HttpError(res.status, url);
        const retryAfter = Number(res.headers.get('retry-after'));
        delay = retryAfter > 0 ? retryAfter * 1000 : 500 * 2 ** attempt;
      } catch (err) {
        if (err instanceof HttpError || attempt >= retries) throw err;
        delay = 500 * 2 ** attempt;
      } finally { clearTimeout(timer); }
      await sleep(Math.min(delay, 8000) + Math.random() * 250);
    }
  });
}
