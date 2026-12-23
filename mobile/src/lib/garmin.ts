import { createGarmin } from '@garmin/shared/client';
import { loadKey, readCache, writeCache } from './storage';

export const { fetchToken, forgetToken, useGarmin, syncOffline } = createGarmin({
  baseUrl: 'https://personal.connectapi.garmin.com',
  loadKey,
  readCache,
  writeCache,
});
