import AsyncStorage from '@react-native-async-storage/async-storage';
import { Artwork } from '../api/client';

const KEY = 'viewed:v1';
const MAX = 30;

export async function addToHistory(artwork: Artwork) {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const list: Artwork[] = raw ? JSON.parse(raw) : [];
    const next = [artwork, ...list.filter((a) => a.id !== artwork.id)].slice(0, MAX);
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
}

export async function getHistory(): Promise<Artwork[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function clearHistory() {
  await AsyncStorage.removeItem(KEY).catch(() => {});
}