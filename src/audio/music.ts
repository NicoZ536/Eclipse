import type { BossId, RegionId } from '../contracts/ids';
import { PIECES, type Piece } from './manifest';
import type { Loop } from './track';

/** Datei (die erste des Stücks) -> Stück. Nicht genannte Dateien laufen über Audio-Elemente. */
export const TRACKS: Record<string, Piece> = Object.fromEntries(Object.values(PIECES).map((p) => [p.files[0]!, p]));
/** Schleife je Datei; bei Bossen die der ersten Phase; null = ohne Schleife */
export const LOOPS: Record<string, Loop> = Object.fromEntries(Object.values(PIECES).flatMap((p) => p.files.map((f) => [f, p.loops[0] ?? null])));

/** Ziel am Ausgang in LUFS, integriert, bei Standardreglern */
export const LOUDNESS = { title: -24, hub: -27, region: -27, fight: -26, boss: -23.5, end: -22 };
/** Grundton je Gebiet: Akzente gibt es in fünf Tonarten. */
export const KEY: Record<RegionId, 'd' | 'e' | 'f' | 'g'> = { hub: 'd', woods: 'e', valtheris: 'g', sanctum: 'g', ashlands: 'f', citadel: 'd' };
export const BOSS_KEY: Record<BossId, 'c' | 'd' | 'f'> = { hollow_stag: 'd', fallen_guardian: 'c', drowned_oracle: 'c', ash_tyrant: 'f', eclipse_heart: 'd' };
/** Der Puls hängt am Tempo: Zwei Gebiete in einer Tonart haben je einen eigenen. */ const PULSE: Partial<Record<RegionId, string>> = { valtheris: 'valtheris', sanctum: 'sanctum' };
export const pulseOf = (id: RegionId): string => `ak_puls_${PULSE[id] ?? KEY[id]}`;

/** Verstärkung in dB für ein Stück. `level` 0..2: Bett, mit Schlagwerk, mit Blech – jede Schicht macht das Ganze lauter, das gleicht der Regler aus. */
export function trimOf(name: string, level = 0, section = 1): number {
  const p = PIECES[name]; if (!p) return 0; const layered = p.files.length > 1, target = name === 'title' ? LOUDNESS.title : name === 'hub' ? LOUDNESS.hub : name.startsWith('boss_') ? LOUDNESS.boss : p.loops.length ? (level ? LOUDNESS.fight : LOUDNESS.region) : LOUDNESS.end;
  /* Boss: die zweite Phase liegt auf dem Ziel, die anderen je halb so weit daneben wie aufgenommen */ if (p.loops.length > 1) return target - (p.lufs[1]! + (p.lufs[Math.min(section, p.lufs.length - 1)] ?? p.lufs[1]!)) / 2;
  return target - (layered ? p.lufs[Math.min(level, p.lufs.length - 1)]! : p.lufs[0]!);
}
