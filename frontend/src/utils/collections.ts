import AsyncStorage from '@react-native-async-storage/async-storage';
import { Artwork } from '../api/client';

const KEY = 'saved:v1';

export async function getSaved(): Promise<Artwork[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function isSaved(id: string): Promise<boolean> {
  const list = await getSaved();
  return list.some((a) => a.id === id);
}

export async function toggleSaved(artwork: Artwork): Promise<boolean> {
  const list = await getSaved();
  const exists = list.some((a) => a.id === artwork.id);
  const next = exists
    ? list.filter((a) => a.id !== artwork.id)
    : [artwork, ...list];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return !exists;
}

export async function removeSaved(id: string): Promise<void> {
  const list = await getSaved();
  await AsyncStorage.setItem(KEY, JSON.stringify(list.filter((a) => a.id !== id)));
}