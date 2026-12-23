import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Cached } from '@garmin/shared/client';
import * as SecureStore from 'expo-secure-store';

const KEY = 'garmin_api_key';
const CACHE = 'cache:';

// La clé reste sur l'appareil, dans le trousseau chiffré.
export const loadKey = () => SecureStore.getItemAsync(KEY);
export const saveKey = (value: string) => SecureStore.setItemAsync(KEY, value);
export const deleteKey = () => SecureStore.deleteItemAsync(KEY);

export async function readCache(path: string): Promise<Cached | null> {
  const raw = await AsyncStorage.getItem(CACHE + path);
  return raw ? (JSON.parse(raw) as Cached) : null;
}

export async function writeCache(path: string, data: unknown): Promise<boolean> {
  try {
    await AsyncStorage.setItem(CACHE + path, JSON.stringify({ data, savedAt: Date.now() }));
    return true;
  } catch {
    return false; // quota plein : l'affichage en direct continue de fonctionner
  }
}

const cacheKeys = async () => (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(CACHE));
export const cacheCount = async () => (await cacheKeys()).length;
export async function clearCache() {
  for (const k of await cacheKeys()) await AsyncStorage.removeItem(k);
}
