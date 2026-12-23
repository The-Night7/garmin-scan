// Le fichier d'une activité est un ZIP contenant un FIT : on en tire le tracé et les courbes.
import { Decoder, Stream } from '@garmin/fitsdk';
import { unzipSync } from 'fflate';
import { C, type Block } from './insights';

export type Track = {
  path: [number, number][];
  samples: { t: number; alt?: number; hr?: number; speed?: number }[];
};

const SEMICIRCLE = 180 / 2 ** 31;
const thin = <T>(list: T[], max: number) => {
  const step = Math.ceil(list.length / max) || 1;
  return list.filter((_, i) => i % step === 0 || i === list.length - 1);
};

export function parseTrack(zip: Uint8Array): Track {
  const files = unzipSync(zip);
  const name = Object.keys(files).find((n) => n.toLowerCase().endsWith('.fit'));
  if (!name) return { path: [], samples: [] }; // activité importée dans un autre format
  const { messages } = new Decoder(Stream.fromByteArray(files[name]!)).read();
  const records = ((messages as Record<string, unknown>).recordMesgs ?? []) as Record<string, any>[];
  const path = records.flatMap((r): [number, number][] =>
    typeof r.positionLat === 'number' && typeof r.positionLong === 'number'
      ? [[r.positionLat * SEMICIRCLE, r.positionLong * SEMICIRCLE]] : []);
  const samples = records.map((r) => ({
    t: new Date(r.timestamp).getTime(),
    alt: r.enhancedAltitude ?? r.altitude,
    hr: r.heartRate,
    speed: r.enhancedSpeed ?? r.speed,
  }));
  return { path: thin(path, 1500), samples: thin(samples, 300) };
}

export function trackBlocks({ samples }: Track): Block[] {
  const start = samples[0]?.t ?? 0;
  const series = (title: string, unit: string, color: string, pick: (s: Track['samples'][number]) => number | undefined): Block[] => {
    const points = samples.flatMap((s) => {
      const y = pick(s);
      return typeof y === 'number' ? [{ x: `${Math.round((s.t - start) / 60000)} min`, y: Math.round(y * 10) / 10 }] : [];
    });
    return points.length >= 2 ? [{ type: 'chart', title, unit, color, points }] : [];
  };
  return [
    ...series('Altitude', 'm', C.orange, (s) => s.alt),
    ...series('Fréquence cardiaque', 'bpm', C.red, (s) => s.hr),
    ...series('Vitesse', 'km/h', C.blue, (s) => (s.speed === undefined ? undefined : s.speed * 3.6)),
  ];
}
