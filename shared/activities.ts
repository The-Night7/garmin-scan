import { duration, isObj, label } from './format';
import { C, num, find, type Stat } from './insights';

export type Activity = {
  id: string; name: string; type: string; sport: string; icon: string; color: string; date: string;
  distance: number; duration: number; elevation: number; calories: number; avgHR?: number; lat?: number; lon?: number;
};

const SPORTS: [RegExp, string, string, string][] = [
  [/run|jog|trail/, 'Course', '🏃', C.orange], [/cycl|bik|ride/, 'Vélo', '🚴', C.blue],
  [/walk/, 'Marche', '🚶', C.green], [/hik|mountaineer/, 'Randonnée', '🥾', '#a3e635'],
  [/swim/, 'Natation', '🏊', '#22d3ee'], [/strength|fitness|cardio|hiit/, 'Renforcement', '🏋️', C.violet],
  [/yoga|pilates|breath|meditat/, 'Yoga & détente', '🧘', '#f0abfc'], [/ski|snow/, 'Glisse', '🎿', '#e2e8f0'],
];

export function toActivities(data: unknown): Activity[] {
  if (!Array.isArray(data)) return [];
  return data.filter(isObj).map((a) => {
    const type = String(find(a.activityType, 'typeKey') ?? 'other');
    const [, sport, icon, color] = SPORTS.find(([re]) => re.test(type)) ?? [null, type === 'other' ? 'Autre' : label(type), '🏅', C.red];
    return {
      id: String(a.activityId), name: String(a.activityName ?? sport), type, sport, icon, color,
      date: String(a.startTimeLocal ?? ''),
      distance: num(a, 'distance') ?? 0, duration: num(a, 'duration') ?? 0,
      elevation: num(a, 'elevationGain') ?? 0, calories: num(a, 'calories') ?? 0,
      avgHR: num(a, 'averageHR'), lat: num(a, 'startLatitude'), lon: num(a, 'startLongitude'),
    };
  });
}

const fr = (n: number, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const sum = (list: Activity[], k: 'distance' | 'duration' | 'elevation' | 'calories') => list.reduce((t, a) => t + a[k], 0);

export const prettyDate = (date: string) =>
  date ? new Date(date.replace(' ', 'T')).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const activityLine = (a: Activity) =>
  [a.distance ? `${fr(a.distance / 1000, 2)} km` : '', a.duration ? duration(a.duration) : '',
    a.avgHR ? `${fr(a.avgHR)} bpm` : '', a.elevation ? `${fr(a.elevation)} m D+` : ''].filter(Boolean).join(' · ');

export const totals = (list: Activity[]): Stat[] => [
  { label: 'Sorties', value: fr(list.length), color: C.blue },
  { label: 'Distance', value: `${fr(sum(list, 'distance') / 1000, 1)} km`, color: C.green },
  { label: 'Temps', value: duration(sum(list, 'duration')), color: C.violet },
  { label: 'Dénivelé +', value: `${fr(sum(list, 'elevation'))} m`, color: C.orange },
  { label: 'Calories', value: `${fr(sum(list, 'calories'))} kcal`, color: C.red },
];

export function bySport(list: Activity[]) {
  const groups = new Map<string, Activity[]>();
  for (const a of list) groups.set(a.sport, [...(groups.get(a.sport) ?? []), a]);
  return [...groups].sort((a, b) => b[1].length - a[1].length).map(([sport, items]) => ({
    sport, icon: items[0]!.icon, count: items.length,
    detail: `${fr(sum(items, 'distance') / 1000, 1)} km · ${duration(sum(items, 'duration'))}`,
  }));
}

export function records(list: Activity[]) {
  const best = (title: string, key: 'distance' | 'duration' | 'elevation' | 'calories', text: (n: number) => string) => {
    const a = list.reduce<Activity | undefined>((top, x) => (!top || x[key] > top[key] ? x : top), undefined);
    return a && a[key] > 0 ? [{ title, value: text(a[key]), activity: a }] : [];
  };
  return [
    ...best('Plus longue distance', 'distance', (n) => `${fr(n / 1000, 2)} km`),
    ...best('Plus longue durée', 'duration', duration),
    ...best('Plus gros dénivelé', 'elevation', (n) => `${fr(n)} m`),
    ...best('Plus de calories', 'calories', (n) => `${fr(n)} kcal`),
  ];
}

export function activityStats(data: unknown): Stat[] {
  const items: [string, number | undefined, (n: number) => string, string][] = [
    ['Distance', num(data, 'distance'), (n) => `${fr(n / 1000, 2)} km`, C.green],
    ['Durée', num(data, 'duration'), duration, C.violet],
    ['Vitesse moyenne', num(data, 'averageSpeed'), (n) => `${fr(n * 3.6, 1)} km/h`, C.blue],
    ['Vitesse max', num(data, 'maxSpeed'), (n) => `${fr(n * 3.6, 1)} km/h`, C.blue],
    ['FC moyenne', num(data, 'averageHR'), (n) => `${fr(n)} bpm`, C.red],
    ['FC max', num(data, 'maxHR'), (n) => `${fr(n)} bpm`, C.red],
    ['Dénivelé +', num(data, 'elevationGain'), (n) => `${fr(n)} m`, C.orange],
    ['Dénivelé −', num(data, 'elevationLoss'), (n) => `${fr(n)} m`, C.orange],
    ['Calories', num(data, 'calories'), (n) => `${fr(n)} kcal`, C.red],
  ];
  return items.flatMap(([l, v, text, color]) => (v === undefined ? [] : [{ label: l, value: text(v), color }]));
}
