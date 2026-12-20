import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Artwork, FeedPage, fetchArtworks } from '../api/client';

const PAGE_SIZE = 12;
const STALE_TTL_MS = 5 * 60_000;
const LOAD_MORE_AHEAD = 4;
const IDLE_MS = 600;
const MAX_PERSISTED = 48;

export function useFeed(query?: string) {
  const storageKey = `feed:v1:${query ?? 'auto'}`;

  const [items, setItems] = useState<Artwork[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<FeedPage | null>(null);

  const itemsRef = useRef<Artwork[]>([]);
  const cursorRef = useRef<string | null>(null);
  const seenRef = useRef(new Set<string>());
  const genRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const revalidatingRef = useRef(false);
  const pendingRef = useRef<FeedPage | null>(null);
  const lastScrollAt = useRef(0);
  const interacted = useRef(false);
  const lastFetchAt = useRef(0);

  const persist = useCallback(() => {
    const list = itemsRef.current;
    if (!list.length || list.length > MAX_PERSISTED) return;
    AsyncStorage.setItem(storageKey, JSON.stringify({ items: list, cursor: cursorRef.current, savedAt: Date.now() })).catch(() => {});
  }, [storageKey]);

  const applyPage = useCallback((page: FeedPage) => {
    genRef.current++;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    const list: Artwork[] = [];
    const seen = new Set<string>();
    for (const a of page.items) if (!seen.has(a.id)) { seen.add(a.id); list.push(a); }
    seenRef.current = seen;
    itemsRef.current = list;
    cursorRef.current = page.nextCursor;
    interacted.current = false;
    pendingRef.current = null;
    setPending(null);
    setItems(list);
    setHasMore(!!page.nextCursor);
    setError(null);
    setInitialLoading(false);
    persist();
  }, [persist]);

  const userIsBusy = () => interacted.current || Date.now() - lastScrollAt.current < IDLE_MS;

  const load = useCallback(async (kind: 'cold' | 'refresh' | 'revalidate') => {
    if (kind === 'revalidate') {
      if (revalidatingRef.current) return;
      revalidatingRef.current = true;
    }
    const gen = kind === 'revalidate' ? genRef.current : ++genRef.current;
    if (kind === 'refresh') setRefreshing(true);
    try {
      const page = await fetchArtworks({ q: query, limit: PAGE_SIZE, fresh: kind === 'refresh', seed: kind === 'refresh' ? Date.now() : undefined });
      if (gen !== genRef.current) return;
      lastFetchAt.current = Date.now();
      const hasContent = itemsRef.current.length > 0;
      if (kind === 'refresh' || !hasContent || !userIsBusy()) {
        applyPage(page);
      } else {
        pendingRef.current = page;
        setPending(page);
      }
    } catch (e) {
      if (itemsRef.current.length === 0) {
        setError((e as Error).message);
        setInitialLoading(false);
      }
    } finally {
      if (kind === 'refresh') setRefreshing(false);
      if (kind === 'revalidate') revalidatingRef.current = false;
    }
  }, [query, applyPage]);

  const loadMore = useCallback(async () => {
    const cursor = cursorRef.current;
    if (!cursor || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError(null);
    const gen = genRef.current;
    try {
      let next: string | null = cursor;
      let fresh: Artwork[] = [];
      for (let guard = 0; guard < 3 && next; guard++) {
        const page = await fetchArtworks({ cursor: next, limit: PAGE_SIZE });
        if (gen !== genRef.current) return;
        next = page.nextCursor;
        fresh = page.items.filter((a) => !seenRef.current.has(a.id));
        fresh.forEach((a) => seenRef.current.add(a.id));
        if (fresh.length) break;
      }
      cursorRef.current = next;
      setHasMore(!!next);
      if (fresh.length) {
        itemsRef.current = [...itemsRef.current, ...fresh];
        setItems(itemsRef.current);
        persist();
      }
    } catch (e) {
      if (gen === genRef.current) setError((e as Error).message);
    } finally {
      if (gen === genRef.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [persist]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw && alive && itemsRef.current.length === 0) {
          const c = JSON.parse(raw);
          if (Array.isArray(c.items) && c.items.length) {
            itemsRef.current = c.items;
            seenRef.current = new Set(c.items.map((a: Artwork) => a.id));
            cursorRef.current = c.cursor ?? null;
            setItems(c.items);
            setHasMore(!!c.cursor);
            setInitialLoading(false);
          }
        }
      } catch {}
      if (alive) load('cold');
    })();
    return () => { alive = false; };
  }, [storageKey, load]);

  useEffect(() => {
    const tick = () => {
      if (Date.now() - lastFetchAt.current > STALE_TTL_MS) load('revalidate');
    };
    const id = setInterval(tick, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => { clearInterval(id); sub.remove(); };
  }, [load]);

  useEffect(() => {
    if (!initialLoading && items.length === 0 && hasMore && cursorRef.current) loadMore();
  }, [initialLoading, items.length, hasMore, loadMore]);

  const noteScroll = useCallback((offsetY: number) => {
    lastScrollAt.current = Date.now();
    if (offsetY > 10) interacted.current = true;
  }, []);

  const onIndexChange = useCallback((i: number) => {
    if (i >= itemsRef.current.length - LOAD_MORE_AHEAD) loadMore();
  }, [loadMore]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const applyPending = useCallback(() => {
    if (pendingRef.current) applyPage(pendingRef.current);
  }, [applyPage]);

  return {
    items, initialLoading, refreshing, loadingMore, hasMore, error, pending,
    refresh, loadMore, applyPending, onIndexChange, noteScroll,
  };
}