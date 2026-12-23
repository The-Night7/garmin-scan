export type Obj = Record<string, unknown>;
export type Point = { x: string; y: number };

export const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isScalar = (v: unknown): v is string | number | boolean =>
  ['string', 'number', 'boolean'].includes(typeof v);

const LABELS: Record<string, string> = {
  totalSteps: 'Pas', dailyStepGoal: 'Objectif de pas', stepGoal: 'Objectif de pas',
  totalKilocalories: 'Calories totales', activeKilocalories: 'Calories actives', bmrKilocalories: 'Métabolisme de base',
  calories: 'Calories', totalDistanceMeters: 'Distance', totalDistance: 'Distance', distance: 'Distance',
  restingHeartRate: 'FC au repos', minHeartRate: 'FC min', maxHeartRate: 'FC max', averageHR: 'FC moyenne', maxHR: 'FC max',
  lastSevenDaysAvgRestingHeartRate: 'FC repos (7 j)', averageStressLevel: 'Stress moyen', maxStressLevel: 'Stress max',
  overallStressLevel: 'Stress global', sleepTimeSeconds: 'Temps de sommeil', deepSleepSeconds: 'Sommeil profond',
  lightSleepSeconds: 'Sommeil léger', remSleepSeconds: 'Sommeil paradoxal', awakeSleepSeconds: 'Éveil',
  duration: 'Durée', movingDuration: 'En mouvement', elapsedDuration: 'Durée totale', elevationGain: 'Dénivelé +',
  elevationLoss: 'Dénivelé −', averageSpeed: 'Vitesse moyenne', maxSpeed: 'Vitesse max', weight: 'Poids', bmi: 'IMC',
  bodyFat: 'Masse grasse', floorsAscended: 'Étages montés', floorsDescended: 'Étages descendus',
  charged: 'Rechargé', drained: 'Dépensé', weeklyAvg: 'Moyenne 7 j', lastNightAvg: 'Moyenne de la nuit',
  vo2MaxValue: 'VO2 max', fitnessAge: 'Âge physique', chronologicalAge: 'Âge réel', calendarDate: 'Date',
  from: 'Du', until: 'Au', totalAverage: 'Moyenne sur la période', mealDate: 'Date', dayStartTime: 'Début de journée',
  dayEndTime: 'Fin de journée', status: 'Statut', activityName: 'Nom', startTimeLocal: 'Début',
};

export function label(key: string): string {
  if (LABELS[key]) return LABELS[key];
  const text = key.split('.').pop()!.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// Identifiants internes, sans intérêt à l'écran.
export const hidden = (key: string) => /(^|[a-z])(Id|ID|Pk|PK|UUID|Uuid)$|^(uuid|id|userProfile\w*)$/.test(key);

export function duration(seconds: number): string {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, '0')}` : m ? `${m} min` : `${s} s`;
}

const num = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const lastPart = (key: string) => key.split('.').pop()!;

export function format(key: string, value: unknown): string {
  const k = lastPart(key);
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  // Codes Garmin du type « multi_sport » : rendus lisibles.
  if (typeof value === 'string' && /^[a-z]+(_[a-z\d]+)+$/i.test(value)) return label(value.toLowerCase());
  if (typeof value !== 'number') return String(value);
  if (/timestamp/i.test(k) && value > 1e11) return new Date(value).toLocaleString('fr-FR');
  // Horodatage en millisecondes, quel que soit le nom du champ.
  if (value > 1e11 && value < 1e13) return new Date(value).toLocaleDateString('fr-FR');
  if (/milliseconds/i.test(k)) return duration(value / 1000);
  if (/seconds$|duration/i.test(k)) return duration(value);
  if (/distance|meters$/i.test(k)) return value >= 1000 ? `${num(value / 1000)} km` : `${num(value)} m`;
  if (/speed$/i.test(k)) return `${num(value * 3.6)} km/h`;
  if (/^weight$/i.test(k) && value > 1000) return `${num(value / 1000)} kg`;
  return num(value);
}

// Séries du type [[horodatage, valeur], …] (fréquence cardiaque, stress, Body Battery).
export function timeSeries(key: string, arr: unknown[]): Point[] | null {
  if (!arr.every((r) => Array.isArray(r) && typeof r[0] === 'number' && r[0] > 1e11)) return null;
  const points: Point[] = [];
  for (const row of arr as unknown[][]) {
    const y = row.slice(1).find((v) => typeof v === 'number') as number | undefined;
    if (y === undefined || (/stress|heart/i.test(key) && y < 0)) continue;
    const x = new Date(row[0] as number).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    points.push({ x, y });
  }
  return points;
}

function flatten(o: Obj): Obj {
  const out: Obj = {};
  for (const [k, v] of Object.entries(o)) {
    if (isObj(v)) for (const [k2, v2] of Object.entries(v)) out[`${k}.${k2}`] = v2;
    else out[k] = v;
  }
  return out;
}

// Listes datées (un objet par jour) : une courbe par champ numérique.
export function dailySeries(arr: unknown[]): { key: string; points: Point[] }[] {
  if (arr.length < 2 || !arr.every(isObj)) return [];
  const rows = (arr as Obj[]).map(flatten);
  const dateKey = ['calendarDate', 'date', 'startDate', 'summaryDate', 'startTimeLocal'].find((c) =>
    Object.keys(rows[0]!).some((k) => lastPart(k) === c),
  );
  if (!dateKey) return [];
  const full = Object.keys(rows[0]!).find((k) => lastPart(k) === dateKey)!;
  rows.sort((a, b) => String(a[full]).localeCompare(String(b[full])));
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter(
    (k) => !hidden(lastPart(k)) && !/timestamp|version|offset/i.test(k),
  );
  return keys
    .map((key) => ({
      key,
      points: rows
        .filter((r) => typeof r[key] === 'number' && !(/stress/i.test(key) && (r[key] as number) < 0))
        .map((r) => ({ x: String(r[full]).slice(5, 10), y: r[key] as number })),
    }))
    .filter((s) => s.points.length >= 2 && new Set(s.points.map((p) => p.y)).size > 1);
}
