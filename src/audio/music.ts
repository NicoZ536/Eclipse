import './standIns';
import type { BossId, RegionId } from '../contracts/ids';
import { PIECES, type Piece } from './manifest';
import type { Loop } from './track';
import { byKin } from './wardens';

/** Datei (die erste des Stücks) -> Stück. Nicht genannte Dateien laufen über Audio-Elemente. */
export const TRACKS: Record<string, Piece> = Object.fromEntries(Object.values(PIECES).map((p) => [p.files[0]!, p]));
/** Schleife je Datei; bei Bossen die der ersten Phase; null = ohne Schleife */
export const LOOPS: Record<string, Loop> = Object.fromEntries(Object.values(PIECES).flatMap((p) => p.files.map((f) => [f, p.loops[0] ?? null])));

/** So viel nimmt die Verdichtung einem dichten Bossstück am Ausgang wieder weg */ const PRESSED = 0.5;
/** Ziel am Ausgang in LUFS, integriert, bei Standardreglern. Auf derselben Prozentzahl sollen Musik und Klänge etwa gleich laut wirken. */
export const LOUDNESS = { title: -22.5, hub: -25, region: -25, fight: -23.9, boss: -21.5, end: -20.5 };
/** Grundton je Gebiet: Akzente gibt es in fünf Tonarten. */
export const KEY: Record<RegionId, 'd' | 'e' | 'f' | 'g'> = { morningland: 'e', hub: 'd', woods: 'e', valtheris: 'g', sanctum: 'g', ashlands: 'f', citadel: 'd', frostcrown: 'g', lightsands: 'f', skychain: 'd', mistsea: 'g', undercity: 'g' };
export const BOSS_KEY: Record<BossId, 'c' | 'd' | 'f'> = { house_steward: 'd', cloth_weaver: 'c', hollow_stag: 'd', fallen_guardian: 'c', drowned_oracle: 'c', ash_tyrant: 'f', eclipse_heart: 'd', frost_nurse: 'c', snow_warden: 'c', light_keeper: 'c', chain_marshal: 'c', councilman: 'c', town_crier: 'c', ...byKin((k) => (({ fallen_guardian: 'c', drowned_oracle: 'c', ash_tyrant: 'f', hollow_stag: 'd' }) as const)[k]) };
/** Der Puls hängt am Tempo: Zwei Gebiete in einer Tonart haben je einen eigenen. */ const PULSE: Partial<Record<RegionId, string>> = { valtheris: 'valtheris', sanctum: 'sanctum', frostcrown: 'valtheris', mistsea: 'sanctum', morningland: 'woods', undercity: 'valtheris' };
/** Ein Gebiet des Inhaltspakets klingt wie `like`; zurück kommt die Rücknahme */ export const pulseAs = (id: string, like: RegionId): (() => void) => { const t = PULSE as Record<string, string>; t[id] = PULSE[like] ?? KEY[like]; return () => { delete t[id]; }; };
export const pulseOf = (id: RegionId): string => `ak_puls_${PULSE[id] ?? KEY[id]}`;

/** Verstärkung in dB für ein Stück. `level` 0..2: Bett, mit Schlagwerk, mit Blech – jede Schicht macht das Ganze lauter, das gleicht der Regler aus. */
export function trimOf(name: string, level = 0, section = 1): number {
  const p = PIECES[name]; if (!p) return 0; const layered = p.files.length > 1, target = name === 'title' ? LOUDNESS.title : name === 'hub' ? LOUDNESS.hub : name.startsWith('boss_') ? LOUDNESS.boss : p.loops.length ? (level ? LOUDNESS.fight : LOUDNESS.region) : LOUDNESS.end;
  /* Boss: die zweite Phase liegt auf dem Ziel, die anderen je halb so weit daneben wie aufgenommen */ if (p.loops.length > 1) return target + PRESSED - (p.lufs[1]! + (p.lufs[Math.min(section, p.lufs.length - 1)] ?? p.lufs[1]!)) / 2;
  return target - (layered ? p.lufs[Math.min(level, p.lufs.length - 1)]! : p.lufs[0]!);
}
