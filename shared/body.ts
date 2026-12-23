// Silhouette interactive : géométrie commune au web et au mobile (repère de 360 × 600).
import { bodyEndpoints, dayEndpoints, heartEndpoints, sleepEndpoints, trendEndpoints, type Endpoint, type Kind } from './endpoints';
import { C } from './insights';

export const VIEW = { w: 360, h: 600, label: 98 };
const CX = VIEW.w / 2;

// Moitié droite du corps, du cou à l'entrejambe : [écart au centre, hauteur].
const HALF: [number, number][] = [
  [10, 74], [11, 98], [27, 108], [45, 116], [54, 134], [57, 170], [61, 208], [65, 250], [68, 288], [70, 312], [64, 326],
  [57, 314], [56, 288], [50, 250], [45, 212], [40, 172], [37, 196], [33, 228], [36, 262], [41, 296], [41, 340], [36, 388],
  [31, 424], [32, 458], [26, 506], [19, 544], [26, 562], [22, 570], [8, 568], [8, 544], [9, 500], [7, 458], [9, 424], [6, 372], [2, 318],
];

// Courbe lisse fermée passant par tous les points (Catmull-Rom).
function smooth(p: [number, number][]): string {
  const at = (i: number) => p[(i + p.length) % p.length]!;
  const f = (n: number) => n.toFixed(1);
  return p.reduce((d, [x, y], i) => {
    const [a, c, e] = [at(i - 1), at(i + 1), at(i + 2)];
    return `${d} C${f(x + (c[0] - a[0]) / 6)},${f(y + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - x) / 6)},${f(c[1] - (e[1] - y) / 6)} ${f(c[0])},${f(c[1])}`;
  }, `M${at(0)[0]},${at(0)[1]}`) + ' Z';
}

export const OUTLINE = smooth([
  ...HALF.map(([x, y]): [number, number] => [CX + x, y]),
  ...[...HALF].reverse().map(([x, y]): [number, number] => [CX - x, y]),
]);
export const HEAD = { cx: CX, cy: 54, rx: 23, ry: 30 };

export const ORGANS: { d: string; color: string }[] = [
  { d: 'M174,128 C160,126 150,146 149,176 C149,190 160,190 168,184 C174,180 174,150 174,128 Z', color: C.blue },
  { d: 'M186,128 C200,126 210,146 211,176 C211,190 200,190 192,184 C186,180 186,150 186,128 Z', color: C.blue },
  { d: 'M190,176 C182,168 176,162 179,155 C182,149 188,150 190,155 C192,150 199,149 202,155 C204,162 198,168 190,176 Z', color: C.red },
  { d: 'M180,204 C188,198 202,202 202,214 C202,228 186,236 172,230 C168,228 169,223 174,222 C182,221 180,212 180,204 Z', color: C.orange },
];

export type Spot = {
  id: string; icon: string; label: string; color: string; side: 'left' | 'right';
  y: number; // milieu de l'étiquette
  to: [number, number]; // point visé sur le corps
  main: Endpoint; // donnée résumée dans l'étiquette
  cards: Endpoint[]; // détail au toucher
};

export function bodySpots(day: string, days: number): Spot[] {
  const [dayE, trend, sleep, heart, body] =
    [dayEndpoints(day), trendEndpoints(day, days), sleepEndpoints(day, days), heartEndpoints(day, days), bodyEndpoints(day, days)];
  const pick = (list: Endpoint[], ...kinds: Kind[]) => list.filter((e) => kinds.includes(e.kind));
  const spot = (id: string, icon: string, label: string, color: string, side: 'left' | 'right', row: number, to: [number, number], cards: Endpoint[]): Spot =>
    ({ id, icon, label, color, side, y: 48 + row * 100, to, cards, main: cards[0]! });
  const titled = (word: string) => body.filter((e) => e.title.startsWith(word));

  return [
    spot('sleep', '🌙', 'Sommeil', C.indigo, 'left', 0, [166, 46], sleep),
    spot('vo2', '🫁', 'VO2 max', C.blue, 'left', 1, [158, 150], pick(heart, 'vo2')),
    spot('battery', '🔋', 'Body Battery', C.green, 'left', 2, [172, 196], [...pick(dayE, 'battery'), ...pick(trend, 'battery')]),
    spot('food', '🍽️', 'Nutrition', C.orange, 'left', 3, [178, 224], titled('Nutrition')),
    spot('weight', '⚖️', 'Poids', C.violet, 'left', 4, [150, 330], [...titled('Poids'), ...titled('Objectif')]),
    spot('steps', '👟', 'Pas', C.green, 'left', 5, [162, 556], pick(trend, 'steps')),
    spot('stress', '😮‍💨', 'Stress', C.orange, 'right', 0, [194, 46], [...pick(dayE, 'stress'), ...pick(trend, 'stress')]),
    spot('heart', '❤️', 'Cœur', C.red, 'right', 1, [194, 162], pick(heart, 'heart', 'hrv', 'hrvTrend', 'zones')),
    spot('spo2', '🩸', 'SpO2', C.red, 'right', 2, [241, 284], pick(heart, 'spo2')),
    spot('water', '💧', 'Hydratation', C.blue, 'right', 3, [194, 246], pick(body, 'hydration')),
    spot('cycle', '🗓️', 'Cycle', '#f0abfc', 'right', 4, [184, 288], titled('Cycle')),
    spot('age', '🎂', 'Âge physique', C.violet, 'right', 5, [202, 392], pick(heart, 'fitnessAge')),
  ];
}

// Flèche de l'étiquette vers le corps : un trait horizontal court, puis droit sur la cible.
export function arrow({ side, y, to: [x, ty] }: Spot): { line: string; head: string } {
  const dir = side === 'left' ? 1 : -1;
  const start = side === 'left' ? VIEW.label : VIEW.w - VIEW.label;
  const bend = start + dir * 8;
  const angle = Math.atan2(ty - y, x - bend);
  const wing = (a: number) => `${(x - 9 * Math.cos(angle + a)).toFixed(1)},${(ty - 9 * Math.sin(angle + a)).toFixed(1)}`;
  return { line: `M${start},${y} L${bend},${y} L${x},${ty}`, head: `M${x},${ty} L${wing(0.42)} L${wing(-0.42)} Z` };
}
