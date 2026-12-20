import { Platform } from 'react-native';
import { Image } from 'expo-image';

const done = new Set<string>();

export function prefetchImages(urls: string[]) {
  const todo = urls.filter((u) => u && !done.has(u));
  if (!todo.length) return;
  if (done.size > 300) done.clear();
  todo.forEach((u) => done.add(u));

  if (Platform.OS === 'web') {
    todo.forEach((u) => {
      const Ctor = (globalThis as any).Image;
      if (!Ctor) return;
      const img = new Ctor();
      img.decoding = 'async';
      img.src = u;
    });
  } else {
    Image.prefetch(todo, 'memory-disk').catch(() => {});
  }
}