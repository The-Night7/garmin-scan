// Données fictives du mode démo (essai sans clé, examen Google Play). Aucune requête à Garmin.
import { addDays, today } from './dates';
import type { Track } from './track';

export const DEMO_KEY = 'demo';

const at = (day: string, minutes: number) => new Date(`${day}T00:00:00`).getTime() + minutes * 60_000;
const wave = (i: number, base: number, amplitude: number, period: number) => Math.round(base + amplitude * Math.sin(i / period));
const series = (day: string, count: number, step: number, base: number, amp: number) =>
  Array.from({ length: count }, (_, i) => [at(day, i * step), wave(i, base, amp, count / 12)]);

function daysOf(path: string): string[] {
  const dates = path.match(/\d{4}-\d{2}-\d{2}/g) ?? [today()];
  const end = dates[1] ?? dates[0]!;
  const out = [end];
  while (out[0]! > dates[0]! && out.length < 60) out.unshift(addDays(out[0]!, -1));
  return out;
}

const SPORTS = [
  ['running', 'Footing du matin'], ['cycling', 'Sortie vélo'], ['walking', 'Balade'], ['hiking', 'Randonnée'],
];
const activity = (i: number) => ({
  activityId: 1000 + i,
  activityName: SPORTS[i % 4]![1],
  activityType: { typeKey: SPORTS[i % 4]![0] },
  startTimeLocal: `${addDays(today(), -i * 3)} 08:30:00`,
  distance: 3000 + ((i * 1700) % 22000), duration: 1500 + ((i * 640) % 7200),
  elevationGain: 20 + ((i * 37) % 420), calories: 200 + ((i * 83) % 900),
  averageHR: 118 + ((i * 7) % 40), maxHR: 165 + (i % 15), averageSpeed: 2.9, maxSpeed: 4.6,
  startLatitude: 48.82 + ((i * 7) % 11) * 0.008, startLongitude: 2.27 + ((i * 5) % 13) * 0.011,
});

export function demoResponse(path: string): unknown {
  const days = daysOf(path);
  const day = days[days.length - 1]!;
  const each = <T>(make: (d: string, i: number) => T) => days.map(make);

  if (path.includes('activities/search')) {
    return /[?&]start=0&/.test(path) ? Array.from({ length: 30 }, (_, i) => activity(i)) : [];
  }
  const id = /activity-service\/activity\/(\d+)(\/workouts)?$/.exec(path);
  if (id) return id[2] ? [] : activity(Number(id[1]) - 1000);
  if (path.includes('dailysummaries')) {
    return each((calendarDate, i) => ({
      calendarDate, totalSteps: wave(i, 8500, 2600, 1.3), dailyStepGoal: 10000, totalDistanceMeters: wave(i, 6500, 1900, 1.3),
      totalKilocalories: wave(i, 2150, 220, 2), activeKilocalories: wave(i, 520, 160, 2), restingHeartRate: wave(i, 55, 3, 2),
      averageStressLevel: wave(i, 34, 9, 1.7), bodyBatteryHighestValue: 87, bodyBatteryLowestValue: 22,
      moderateIntensityMinutes: 24, vigorousIntensityMinutes: 11, floorsAscended: 8,
    }));
  }
  if (path.includes('stats/steps')) return each((calendarDate, i) => ({ calendarDate, totalSteps: wave(i, 8500, 2600, 1.3) }));
  if (path.includes('stats/stress')) return each((calendarDate, i) => ({ calendarDate, overallStressLevel: wave(i, 34, 9, 1.7) }));
  if (path.includes('hydration')) return each((calendarDate, i) => ({ calendarDate, valueInML: wave(i, 1600, 450, 1.1) }));
  if (path.includes('bodyBattery')) {
    return each((date, i) => ({ date, charged: wave(i, 58, 10, 2), drained: wave(i, 52, 12, 1.5), bodyBatteryValuesArray: series(date, 96, 15, 55, 30) }));
  }
  if (path.includes('dailyHeartRate')) {
    return { restingHeartRate: 55, minHeartRate: 49, maxHeartRate: 148, heartRateValues: series(day, 360, 4, 76, 22) };
  }
  if (path.includes('dailySleep?')) {
    return { dailySleepDTO: { calendarDate: day, sleepTimeSeconds: 26700, deepSleepSeconds: 5400, lightSleepSeconds: 14700,
      remSleepSeconds: 6600, awakeSleepSeconds: 1500, sleepScores: { overall: { value: 82 } } } };
  }
  if (path.includes('dailySleepSummaries')) {
    return each((calendarDate, i) => ({ calendarDate, sleepTimeSeconds: wave(i, 26000, 2800, 1.2), sleepScore: wave(i, 78, 9, 1.2) }));
  }
  if (path.includes('/hrv/daily/')) return { hrvSummaries: each((calendarDate, i) => ({ calendarDate, lastNightAvg: wave(i, 54, 7, 1.6) })) };
  if (path.includes('/hrv/')) return { hrvSummary: { calendarDate: day, lastNightAvg: 56, weeklyAvg: 53, status: 'BALANCED' } };
  if (path.includes('maxmet')) return each((calendarDate, i) => ({ calendarDate, vo2MaxPreciseValue: 43 + i / 20 }));
  if (path.includes('fitnessage')) return { fitnessAge: 24.5, chronologicalAge: 28, achievableFitnessAge: 22 };
  if (path.includes('spo2')) return { averageSpO2: 97, lowestSpO2: 93 };
  if (path.includes('heartRateZones')) {
    return [{ zone1Floor: 98, zone2Floor: 117, zone3Floor: 137, zone4Floor: 156, zone5Floor: 176, maxHeartRateUsed: 195 }];
  }
  if (path.includes('weight-service')) return { dailyWeightSummaries: each((calendarDate, i) => ({ calendarDate, weight: wave(i, 64000, 500, 3) })) };
  if (path.includes('userprofile')) {
    return { measurementSystem: 'metric', hydrationMeasurementUnit: 'milliliter', timeFormat: { formatKey: 'time_twenty_four_hr' }, firstDayOfWeek: { dayName: 'monday' } };
  }
  return null;
}

export function demoTrack(id: string): Track {
  const a = activity(Number(id) - 1000);
  const n = 240;
  return {
    path: Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const t = (i / n) * Math.PI * 2;
      return [a.startLatitude + 0.009 * Math.sin(t), a.startLongitude + 0.015 * (Math.cos(t) - 1)];
    }),
    samples: Array.from({ length: n }, (_, i) => ({
      t: (i * a.duration * 1000) / n, alt: wave(i, 60, 18, 30), hr: wave(i, a.averageHR, 14, 17), speed: 2.9 + 0.4 * Math.sin(i / 11),
    })),
  };
}
