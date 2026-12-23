// Transforme les réponses Garmin en blocs lisibles. Un champ absent est simplement ignoré.
import type { Kind } from './endpoints';
import { duration, isObj, label, timeSeries, type Obj, type Point } from './format';

export type Stat = { label: string; value: string; hint?: string; color?: string; progress?: number };
export type Block =
  | { type: 'stats'; items: Stat[] }
  | { type: 'chart'; title: string; bars?: boolean; unit: string; color: string; points: Point[] }
  | { type: 'split'; title: string; parts: { label: string; value: number; text: string; color: string }[] }
  | { type: 'rows'; rows: { label: string; value: string }[] };

export const C = {
  blue: '#3fb6ff', green: '#4ade80', red: '#ff6b81', orange: '#ffb454', violet: '#a78bfa', indigo: '#6366f1', grey: '#64748b',
};

// Première valeur trouvée pour l'une des clés, à n'importe quelle profondeur (la plus proche d'abord).
export function find(data: unknown, ...keys: string[]): unknown {
  const queue: unknown[] = [data];
  for (let i = 0; i < queue.length && i < 3000; i++) {
    const node = queue[i];
    if (isObj(node)) {
      for (const k of keys) if (node[k] !== undefined && node[k] !== null) return node[k];
      queue.push(...Object.values(node));
    } else if (Array.isArray(node)) queue.push(...node.slice(0, 200));
  }
  return undefined;
}
export function num(data: unknown, ...keys: string[]): number | undefined {
  const v = find(data, ...keys);
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

const DATE_KEYS = ['calendarDate', 'date', 'summaryDate', 'startDate'];

// Première liste d'objets datés de la réponse, triée par date.
export function rows(data: unknown): { day: string; item: Obj }[] {
  const queue: unknown[] = [data];
  for (let i = 0; i < queue.length && i < 500; i++) {
    const node = queue[i];
    if (Array.isArray(node)) {
      const out = node.filter(isObj).flatMap((item) => {
        const day = find(item, ...DATE_KEYS);
        return typeof day === 'string' ? [{ day, item }] : [];
      });
      if (out.length) return out.sort((a, b) => a.day.localeCompare(b.day));
      queue.push(...node);
    } else if (isObj(node)) queue.push(...Object.values(node));
  }
  return [];
}

// Champs qui décrivent la demande (période, horaires, identifiants) et non une mesure.
const META = /date|time|^from$|^until$|(Id|Pk|PK|UUID)$|^userProfile|version|offset|unit/i;

/** Faux quand la réponse ne contient que son cadre : aucune valeur à montrer. */
export function hasContent(data: unknown, key = ''): boolean {
  if (data === null || data === undefined || data === '' || data === false) return false;
  if (Array.isArray(data)) return data.some((v) => hasContent(v, key));
  if (isObj(data)) return Object.entries(data).some(([k, v]) => (isObj(v) || Array.isArray(v) || !META.test(k)) && hasContent(v, k));
  return true;
}

const fr = (n: number, digits = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: digits });
const shortDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

function chart(title: string, unit: string, color: string, points: Point[], bars = false): Block[] {
  return points.length >= 2 ? [{ type: 'chart', title, unit, color, points, bars }] : [];
}

function daily(data: unknown, pick: (item: Obj) => number | undefined): Point[] {
  return rows(data).flatMap(({ day, item }) => {
    const y = pick(item);
    return y === undefined || y < 0 ? [] : [{ x: shortDay(day), y }];
  });
}

function stats(items: (Stat | false | undefined)[]): Block[] {
  const list = items.filter((i): i is Stat => !!i);
  return list.length ? [{ type: 'stats', items: list }] : [];
}

function stat(label: string, value: number | undefined, text: (n: number) => string, more: Partial<Stat> = {}): Stat | false {
  return value !== undefined && value >= 0 && { label, value: text(value), ...more };
}

const ratio = (a?: number, b?: number) => (a !== undefined && b ? Math.min(a / b, 1) : undefined);
const stressWord = (n: number) => (n <= 25 ? 'Repos' : n <= 50 ? 'Faible' : n <= 75 ? 'Moyen' : 'Élevé');
const km = (m: number) => `${fr(m / 1000, 2)} km`;

function curve(data: unknown, key: string, title: string, unit: string, color: string): Block[] {
  const raw = find(data, key);
  return Array.isArray(raw) ? chart(title, unit, color, timeSeries(key, raw) ?? []) : [];
}

const PREFERENCES: Record<string, string> = {
  metric: 'Métriques', statute_us: 'Américaines', statute_uk: 'Britanniques', milliliter: 'Millilitres', cup: 'Tasses', ounce: 'Onces',
  time_twelve_hr: '12 heures', time_twenty_four_hr: '24 heures', monday: 'Lundi', sunday: 'Dimanche', saturday: 'Samedi',
};
const HRV_STATUS: Record<string, string> = { BALANCED: 'Équilibrée', UNBALANCED: 'Déséquilibrée', LOW: 'Basse', POOR: 'Faible', NONE: 'Indisponible' };

function summary(d: unknown): Block[] {
  const steps = num(d, 'totalSteps');
  const goal = num(d, 'dailyStepGoal', 'stepGoal');
  const moderate = num(d, 'moderateIntensityMinutes');
  const vigorous = num(d, 'vigorousIntensityMinutes');
  const intense = moderate === undefined && vigorous === undefined ? undefined : (moderate ?? 0) + 2 * (vigorous ?? 0);
  const active = num(d, 'activeKilocalories');
  const high = num(d, 'bodyBatteryHighestValue');
  const low = num(d, 'bodyBatteryLowestValue');
  return stats([
    stat('👟 Pas', steps, fr, { color: C.green, progress: ratio(steps, goal), hint: goal ? `objectif ${fr(goal)}` : undefined }),
    stat('📏 Distance', num(d, 'totalDistanceMeters'), km, { color: C.blue }),
    stat('🔥 Calories', num(d, 'totalKilocalories'), (n) => `${fr(n)} kcal`, {
      color: C.orange, hint: active !== undefined ? `dont ${fr(active)} actives` : undefined,
    }),
    stat('❤️ FC au repos', num(d, 'restingHeartRate'), (n) => `${fr(n)} bpm`, { color: C.red }),
    stat('⚡ Minutes intensives', intense, fr, { color: C.violet }),
    stat('🪜 Étages', num(d, 'floorsAscended'), (n) => fr(n), { color: C.blue }),
    stat('😮‍💨 Stress moyen', num(d, 'averageStressLevel'), fr, {
      color: C.orange, hint: stressWord(num(d, 'averageStressLevel') ?? 0),
    }),
    stat('🔋 Body Battery max', high, fr, { color: C.green, hint: low !== undefined ? `min ${fr(low)}` : undefined }),
    stat('🩸 SpO2 moyenne', num(d, 'averageSpo2'), (n) => `${fr(n)} %`, { color: C.red }),
    stat('🌬️ Respiration', num(d, 'avgWakingRespirationValue'), (n) => `${fr(n)} /min`, { color: C.blue }),
  ]);
}

export function blocks(kind: Kind, data: unknown): Block[] {
  switch (kind) {
    case 'summary':
      return summary(data);
    case 'summaries':
      return [
        ...chart('Pas', '', C.green, daily(data, (i) => num(i, 'totalSteps')), true),
        ...chart('Calories', 'kcal', C.orange, daily(data, (i) => num(i, 'totalKilocalories')), true),
        ...chart('Distance', 'km', C.blue, daily(data, (i) => {
          const m = num(i, 'totalDistanceMeters');
          return m === undefined ? undefined : m / 1000;
        }), true),
        ...chart('FC au repos', 'bpm', C.red, daily(data, (i) => num(i, 'restingHeartRate'))),
      ];
    case 'steps':
      return chart('Pas par jour', '', C.green, daily(data, (i) => num(i, 'totalSteps')), true);
    case 'stress': {
      const one = rows(data);
      if (one.length === 1) {
        const item = one[0]!.item;
        return stats([stat('Stress moyen', num(item, 'overallStressLevel', 'averageStressLevel'), fr, {
          color: C.orange, hint: stressWord(num(item, 'overallStressLevel', 'averageStressLevel') ?? 0),
        })]);
      }
      return chart('Stress moyen', '', C.orange, daily(data, (i) => num(i, 'overallStressLevel', 'averageStressLevel')), true);
    }
    case 'battery': {
      const list = rows(data);
      if (list.length > 1) {
        return [
          ...chart('Énergie rechargée', '', C.green, daily(data, (i) => num(i, 'charged')), true),
          ...chart('Énergie dépensée', '', C.red, daily(data, (i) => num(i, 'drained')), true),
        ];
      }
      return [
        ...stats([
          stat('Rechargé', num(data, 'charged'), (n) => `+${fr(n)}`, { color: C.green }),
          stat('Dépensé', num(data, 'drained'), (n) => `−${fr(n)}`, { color: C.red }),
        ]),
        ...curve(data, 'bodyBatteryValuesArray', 'Niveau au fil de la journée', '', C.green),
      ];
    }
    case 'heart':
      return [
        ...stats([
          stat('Au repos', num(data, 'restingHeartRate'), (n) => `${fr(n)} bpm`, { color: C.green }),
          stat('Minimum', num(data, 'minHeartRate'), (n) => `${fr(n)} bpm`, { color: C.blue }),
          stat('Maximum', num(data, 'maxHeartRate'), (n) => `${fr(n)} bpm`, { color: C.red }),
        ]),
        ...curve(data, 'heartRateValues', 'Au fil de la journée', 'bpm', C.red),
      ];
    case 'sleep': {
      const phases = ([
        ['Profond', 'deepSleepSeconds', C.indigo], ['Léger', 'lightSleepSeconds', C.blue],
        ['Paradoxal', 'remSleepSeconds', C.violet], ['Éveil', 'awakeSleepSeconds', C.orange],
      ] as const).flatMap(([label, key, color]) => {
        const value = num(data, key);
        return value ? [{ label, value, color, text: duration(value) }] : [];
      });
      const overall = find(data, 'overall');
      return [
        ...stats([
          stat('Temps de sommeil', num(data, 'sleepTimeSeconds'), duration, { color: C.indigo }),
          stat('Score de sommeil', num(overall, 'value'), (n) => `${fr(n)} / 100`, { color: C.violet, progress: ratio(num(overall, 'value'), 100) }),
          stat('FC au repos', num(data, 'restingHeartRate'), (n) => `${fr(n)} bpm`, { color: C.red }),
          stat('VFC de la nuit', num(data, 'avgOvernightHrv'), (n) => `${fr(n)} ms`, { color: C.green }),
        ]),
        ...(phases.length ? [{ type: 'split' as const, title: 'Phases de la nuit', parts: phases }] : []),
      ];
    }
    case 'sleepHistory':
      return [
        ...chart('Heures de sommeil', 'h', C.indigo, daily(data, (i) => {
          const s = num(i, 'sleepTimeSeconds', 'sleepTimeInSeconds', 'totalSleepSeconds');
          return s === undefined ? undefined : Math.round(s / 360) / 10;
        }), true),
        ...chart('Score de sommeil', '', C.violet, daily(data, (i) => num(find(i, 'overall'), 'value') ?? num(i, 'sleepScore', 'overallScore'))),
      ];
    case 'hrv':
      return stats([
        stat('Cette nuit', num(data, 'lastNightAvg'), (n) => `${fr(n)} ms`, { color: C.green }),
        stat('Moyenne 7 jours', num(data, 'weeklyAvg'), (n) => `${fr(n)} ms`, { color: C.blue }),
        typeof find(data, 'status') === 'string' && { label: 'État', value: HRV_STATUS[String(find(data, 'status'))] ?? label(String(find(data, 'status'))), color: C.violet },
      ]);
    case 'hrvTrend':
      return chart('VFC de nuit', 'ms', C.green, daily(data, (i) => num(i, 'lastNightAvg')));
    case 'vo2': {
      const points = daily(data, (i) => num(i, 'vo2MaxPreciseValue', 'vo2MaxValue'));
      return [
        ...stats([stat('VO2 max', points.at(-1)?.y ?? num(data, 'vo2MaxPreciseValue', 'vo2MaxValue'), (n) => fr(n, 1), { color: C.blue })]),
        ...chart('Évolution', '', C.blue, points),
      ];
    }
    case 'fitnessAge':
      return stats([
        stat('Âge physique', num(data, 'fitnessAge'), (n) => `${fr(n, 1)} ans`, { color: C.green }),
        stat('Âge réel', num(data, 'chronologicalAge'), (n) => `${fr(n)} ans`, { color: C.grey }),
        stat('Âge atteignable', num(data, 'achievableFitnessAge'), (n) => `${fr(n, 1)} ans`, { color: C.blue }),
      ]);
    case 'spo2':
      return stats([
        stat('Moyenne', num(data, 'averageSpO2', 'averageSpo2'), (n) => `${fr(n)} %`, { color: C.red }),
        stat('Plus basse', num(data, 'lowestSpO2', 'lowestSpo2'), (n) => `${fr(n)} %`, { color: C.orange }),
      ]);
    case 'zones': {
      const zone = Array.isArray(data) ? data.find(isObj) : data;
      const list = [1, 2, 3, 4, 5].flatMap((z) => {
        const floor = num(zone, `zone${z}Floor`);
        const next = z < 5 ? num(zone, `zone${z + 1}Floor`) : num(zone, 'maxHeartRateUsed');
        return floor === undefined ? [] : [{ label: `Zone ${z}`, value: next ? `${floor} – ${next} bpm` : `dès ${floor} bpm` }];
      });
      return list.length ? [{ type: 'rows', rows: list }] : [];
    }
    case 'weight': {
      const points = daily(data, (i) => {
        const g = num(i, 'weight', 'maxWeight');
        return g === undefined ? undefined : Math.round(g / 100) / 10;
      });
      return [
        ...stats([stat('Dernière pesée', points.at(-1)?.y, (n) => `${fr(n, 1)} kg`, { color: C.violet })]),
        ...chart('Évolution', 'kg', C.violet, points),
      ];
    }
    case 'hydration':
      return chart('Eau bue', 'ml', C.blue, daily(data, (i) => num(i, 'valueInML')), true);
    case 'profile': {
      const items = ([
        ['Unités', 'measurementSystem'], ['Hydratation', 'hydrationMeasurementUnit'],
        ["Format de l'heure", 'timeFormat'], ['Début de semaine', 'firstDayOfWeek'],
      ] as const).flatMap(([name, key]) => {
        const raw = find(data, key);
        const code = String((isObj(raw) ? raw.formatKey ?? raw.dayName : raw) ?? '').toLowerCase();
        return code ? [{ label: name, value: PREFERENCES[code] ?? label(code) }] : [];
      });
      return items.length ? [{ type: 'rows', rows: items }] : [];
    }
    default:
      return [];
  }
}

/** Une valeur courte pour une étiquette ; null quand il n'y a rien à montrer. */
export function headline(kind: Kind, data: unknown, day: string): { value: string; hint?: string } | null {
  if (data === null || data === undefined) return null;
  const list = blocks(kind, data);
  const line = list.find((b) => b.type === 'chart');
  const last = line?.type === 'chart' ? line.points.at(-1) : undefined;
  if (kind === 'battery' && last) return { value: fr(last.y), hint: `à ${last.x}` };
  const first = list.find((b) => b.type === 'stats');
  if (first?.type === 'stats') {
    const { value, label: name, hint } = first.items[0]!;
    return { value, hint: hint ?? (kind === 'heart' ? name : undefined) };
  }
  if (last && line?.type === 'chart') {
    return { value: `${fr(last.y, 1)} ${line.unit}`.trim(), hint: last.x === shortDay(day) ? undefined : `le ${last.x}` };
  }
  return hasContent(data) ? { value: 'Voir' } : null;
}
