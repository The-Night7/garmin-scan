import { useCallback, useEffect, useState } from 'react';
import { addDays, today } from './dates';
import { DEMO_KEY, demoResponse, demoTrack } from './demo';
import * as E from './endpoints';
import { isObj } from './format';
import { parseTrack, type Track } from './track';

export type Cached = { data: unknown; savedAt: number };
export type Platform = {
  baseUrl: string;
  loadKey: () => Promise<string | null>;
  readCache: (path: string) => Promise<Cached | null>;
  writeCache: (path: string, data: unknown) => Promise<boolean>;
};

const TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token';

export class GarminError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

function expiryOf(jwt: string): number {
  try {
    const payload = JSON.parse(atob(jwt.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number') return payload.exp * 1000;
  } catch {
    // jeton illisible : durée par défaut ci-dessous
  }
  return Date.now() + 23 * 3600_000;
}

function explain(status: number): string {
  if (status === 401) return 'Clé ou jeton refusé par Garmin. Vérifie que la clé est valide et non expirée.';
  if (status === 403) return 'Accès refusé par Garmin pour cette donnée.';
  if (status === 404) return 'Aucune donnée disponible.';
  if (status === 429) return 'Trop de requêtes : Garmin demande de patienter.';
  return `Erreur Garmin (${status}).`;
}

// Le jeton arrive soit brut (« eyJ… »), soit dans un objet JSON : les deux sont acceptés.
export function parseToken(text: string): string | null {
  let value: unknown = text.trim();
  try {
    value = JSON.parse(value as string);
  } catch {
    // réponse en texte brut
  }
  if (value && typeof value === 'object') {
    const body = value as Record<string, unknown>;
    value = body.access_token ?? body.accessToken ?? body.token;
  }
  return typeof value === 'string' && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(value) ? value : null;
}

const PAGE = 100;
const MAX_PAGES = 5;

export function createGarmin(platform: Platform) {
  // Jeton gardé en mémoire seulement (24 h, sans renouvellement : on en redemande un).
  let token: { value: string; expiresAt: number; key: string } | null = null;
  const forgetToken = () => { token = null; };
  // Plusieurs cartes peuvent demander la même chose en même temps : une seule requête part.
  const pending = new Map<string, Promise<unknown>>();
  function once<T>(id: string, run: () => Promise<T>): Promise<T> {
    const current = pending.get(id) as Promise<T> | undefined;
    if (current) return current;
    const next = run().finally(() => pending.delete(id));
    pending.set(id, next);
    return next;
  }

  async function request(path: string, init: RequestInit): Promise<Response> {
    try {
      return await fetch(platform.baseUrl + path, init);
    } catch {
      throw new GarminError('Pas de connexion à Garmin.');
    }
  }

  async function fetchToken(key: string): Promise<string> {
    if (token && token.key === key && token.expiresAt - Date.now() > 60_000) return token.value;
    return once(`token:${key}`, () => createToken(key));
  }

  async function createToken(key: string): Promise<string> {
    const res = await request(TOKEN_PATH, { method: 'POST', headers: { Authorization: `ApiKey ${key}` } });
    if (!res.ok) {
      const message = res.status === 401 ? explain(401) : `Garmin a refusé de créer le jeton (code ${res.status}).`;
      throw new GarminError(message, res.status);
    }
    const value = parseToken(await res.text());
    if (!value) {
      const type = res.headers.get('content-type') ?? 'inconnu';
      throw new GarminError(`Réponse inattendue de Garmin (pas de jeton, code ${res.status}, type ${type}).`);
    }
    token = { value, expiresAt: expiryOf(value), key };
    return token.value;
  }

  async function authorized(path: string): Promise<Response> {
    const key = await platform.loadKey();
    if (!key) throw new GarminError('Aucune clé enregistrée.');
    const call = async () => request(path, { headers: { Authorization: `Bearer ${await fetchToken(key)}` } });
    let res = await call();
    if (res.status === 401) {
      forgetToken();
      res = await call();
    }
    if (!res.ok) throw new GarminError(explain(res.status), res.status);
    return res;
  }

  async function get(path: string): Promise<unknown> {
    const key = await platform.loadKey();
    if (key === DEMO_KEY) return demoResponse(path);
    return once(`${key}:${path}`, () => download(path));
  }

  async function download(path: string): Promise<unknown> {
    const res = await authorized(path);
    const text = await res.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      throw new GarminError('Réponse illisible de Garmin (ce n’est pas du JSON).', res.status);
    }
  }

  type State = { path: string; data?: unknown; savedAt?: number; live: boolean; loading: boolean; error?: string };

  // Affiche d'abord le cache, puis remplace par les données en direct.
  function useGarmin(path: string) {
    const [state, setState] = useState<State>({ path, live: false, loading: true });
    const [tick, setTick] = useState(0);

    useEffect(() => {
      let cancelled = false;
      (async () => {
        const cached = await platform.readCache(path).catch(() => null);
        if (cancelled) return;
        setState({ path, data: cached?.data, savedAt: cached?.savedAt, live: false, loading: true });
        try {
          const data = await get(path);
          await platform.writeCache(path, data);
          if (!cancelled) setState({ path, data, savedAt: Date.now(), live: true, loading: false });
        } catch (e) {
          if (!cancelled) setState((s) => ({ ...s, loading: false, error: (e as Error).message }));
        }
      })();
      return () => { cancelled = true; };
    }, [path, tick]);

    const reload = useCallback(() => setTick((t) => t + 1), []);
    // Tant que l'effet n'a pas tourné pour le nouveau chemin, ne pas montrer l'ancien.
    const current: State = state.path === path ? state : { path, live: false, loading: true };
    return { ...current, reload };
  }

  // Toutes les activités, page par page (cache d'abord, puis en direct).
  function useActivities() {
    const [state, setState] = useState<{ items: unknown[]; loading: boolean; error?: string }>({ items: [], loading: true });
    useEffect(() => {
      let cancelled = false;
      (async () => {
        const cached: unknown[] = [];
        for (let i = 0; i < MAX_PAGES; i++) {
          const page = await platform.readCache(E.activitiesPath(i * PAGE, PAGE)).catch(() => null);
          if (!page || !Array.isArray(page.data)) break;
          cached.push(...page.data);
        }
        if (!cancelled && cached.length) setState({ items: cached, loading: true });
        const live: unknown[] = [];
        try {
          for (let i = 0; i < MAX_PAGES && !cancelled; i++) {
            const path = E.activitiesPath(i * PAGE, PAGE);
            const data = await get(path);
            await platform.writeCache(path, data);
            if (!Array.isArray(data)) break;
            live.push(...data);
            if (data.length < PAGE) break;
          }
          if (!cancelled) setState({ items: live, loading: false });
        } catch (e) {
          const items = live.length > cached.length ? live : cached;
          if (!cancelled) setState({ items, loading: false, error: (e as Error).message });
        }
      })();
      return () => { cancelled = true; };
    }, []);
    return state;
  }

  // Le tracé d'une activité ne change pas : une fois en cache, on ne le retélécharge pas.
  async function getTrack(id: string): Promise<Track> {
    if ((await platform.loadKey()) === DEMO_KEY) return demoTrack(id);
    const cacheKey = `track:${id}`;
    const cached = await platform.readCache(cacheKey).catch(() => null);
    if (cached) return cached.data as Track;
    const res = await authorized(`/download-service/files/activity/${encodeURIComponent(id)}`);
    const track = parseTrack(new Uint8Array(await res.arrayBuffer()));
    await platform.writeCache(cacheKey, track);
    return track;
  }

  function useTrack(id: string) {
    const [state, setState] = useState<{ track?: Track; error?: string }>({});
    useEffect(() => {
      let cancelled = false;
      setState({});
      getTrack(id).then(
        (track) => { if (!cancelled) setState({ track }); },
        (e) => { if (!cancelled) setState({ error: (e as Error).message }); },
      );
      return () => { cancelled = true; };
    }, [id]);
    return state;
  }

  // Télécharge à l'avance ce que les écrans affichent, pour la consultation hors ligne.
  async function syncOffline(onProgress: (done: number, total: number) => void) {
    const day = today();
    const list = E.activitiesPath(0, PAGE);
    const paths = new Set<string>([E.PROFILE.path, list]);
    for (let i = 0; i < 7; i++) {
      const d = addDays(day, -i);
      for (const fn of [E.trendEndpoints, E.sleepEndpoints, E.heartEndpoints, E.bodyEndpoints]) {
        for (const e of fn(d, 7)) paths.add(e.path);
      }
      for (const e of E.dayEndpoints(d)) paths.add(e.path);
    }
    for (const days of [7, 14, 28]) {
      for (const fn of [E.trendEndpoints, E.sleepEndpoints, E.heartEndpoints, E.bodyEndpoints]) {
        for (const e of fn(day, days)) paths.add(e.path);
      }
    }

    const queue = [...paths];
    let failed = 0;
    let done = 0;
    // Une requête à la fois pour ménager la limite de débit de Garmin.
    for (let i = 0; i < queue.length; i++) {
      const path = queue[i]!;
      try {
        const data = await get(path);
        if (!(await platform.writeCache(path, data))) failed++;
        if (path === list && Array.isArray(data)) {
          for (const a of data.filter(isObj).slice(0, 20)) {
            await getTrack(String(a.activityId)).catch(() => {}); // activité sans tracé : on continue
            queue.push(`/activity-service/activity/${a.activityId}`, `/activity-service/activity/${a.activityId}/workouts`);
          }
        }
      } catch (e) {
        const status = e instanceof GarminError ? e.status : undefined;
        if (status === undefined || status === 401 || status === 429) throw e; // inutile de continuer
        failed++;
      }
      onProgress(++done, queue.length);
    }
    return { done, failed };
  }

  return { get, fetchToken, forgetToken, useGarmin, useActivities, useTrack, syncOffline };
}
