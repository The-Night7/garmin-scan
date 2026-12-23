import { createGarmin, type Cached } from '@garmin/shared/client';

const KEY = 'garmin_api_key';
const CACHE = 'cache:';

// La clé et le cache restent dans le stockage de ce navigateur.
export const loadKey = async () => localStorage.getItem(KEY);
export const saveKey = (value: string) => localStorage.setItem(KEY, value);
export const deleteKey = () => localStorage.removeItem(KEY);

const cacheKeys = () => Object.keys(localStorage).filter((k) => k.startsWith(CACHE));
export const cacheCount = () => cacheKeys().length;
export const clearCache = () => cacheKeys().forEach((k) => localStorage.removeItem(k));

export const { fetchToken, forgetToken, useGarmin, useActivities, useTrack, syncOffline } = createGarmin({
  baseUrl: '/garmin',
  loadKey,
  readCache: async (path) => {
    const raw = localStorage.getItem(CACHE + path);
    return raw ? (JSON.parse(raw) as Cached) : null;
  },
  writeCache: async (path, data) => {
    try {
      localStorage.setItem(CACHE + path, JSON.stringify({ data, savedAt: Date.now() }));
      return true;
    } catch {
      return false; // quota plein : l'affichage en direct continue de fonctionner
    }
  },
});
