// Mise à jour depuis les releases GitHub : détection, téléchargement, installation.
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';
import * as SecureStore from 'expo-secure-store';

const RELEASES = 'https://api.github.com/repos/The-Night7/garmin-scan/releases?per_page=20';
const TOKEN = 'github_token';

// La version Google Play se met à jour uniquement par le Play Store.
export const selfUpdate = process.env.EXPO_PUBLIC_DISTRIBUTION !== 'play';

export const currentVersion = Constants.expoConfig?.version ?? '0.0.0';

// Dépôt privé : il faut un jeton GitHub en lecture seule, gardé dans le trousseau chiffré.
export const loadToken = () => SecureStore.getItemAsync(TOKEN);
export const saveToken = (value: string) =>
  value ? SecureStore.setItemAsync(TOKEN, value) : SecureStore.deleteItemAsync(TOKEN);

export type Update = { version: string; notes: string; url: string; size: number };

const parts = (v: string) => v.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
export function isNewer(a: string, b: string): boolean {
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0);
    if (diff) return diff > 0;
  }
  return false;
}

async function headers(accept: string): Promise<Record<string, string>> {
  const token = await loadToken();
  return { Accept: accept, ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

type Release = {
  tag_name: string; body: string | null; draft: boolean; prerelease: boolean;
  assets: { name: string; url: string; size: number; state: string }[];
};

/** La release la plus récente qui a son APK, si elle est plus neuve que l'application. */
export async function checkUpdate(): Promise<Update | null> {
  const res = await fetch(RELEASES, { headers: await headers('application/vnd.github+json'), credentials: 'omit' });
  if (res.status === 401) throw new Error('Jeton GitHub refusé ou expiré.');
  if (res.status === 404) throw new Error('Dépôt introuvable : il est privé, ajoute un jeton GitHub ci-dessous.');
  if (!res.ok) throw new Error(`GitHub ne répond pas correctement (code ${res.status}).`);
  let best: Update | null = null;
  for (const release of (await res.json()) as Release[]) {
    const apk = release.assets.find((a) => a.name.endsWith('.apk') && a.state === 'uploaded');
    if (!apk || release.draft || release.prerelease) continue;
    if (!isNewer(release.tag_name, best?.version ?? currentVersion)) continue;
    best = { version: release.tag_name.replace(/^v/, ''), notes: release.body ?? '', url: apk.url, size: apk.size };
  }
  return best;
}

export async function downloadAndInstall(update: Update, onProgress: (ratio: number) => void): Promise<void> {
  const target = new File(Paths.cache, `garmin-scan-${update.version.replace(/[^\w.-]/g, '_')}.apk`);
  // Déjà téléchargé en entier (installation annulée par exemple) : on ne recommence pas.
  if (!target.exists || target.size !== update.size) {
    await File.downloadFileAsync(update.url, target, {
      headers: await headers('application/octet-stream'),
      idempotent: true,
      onProgress: ({ bytesWritten }) => onProgress(Math.min(bytesWritten / update.size, 1)),
    });
  }
  // Android affiche sa propre confirmation, et demande l'autorisation la première fois.
  await startActivityAsync('android.intent.action.VIEW', {
    data: target.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
}
