import type { Piece } from './manifest';

/** Raster eines Stücks: Hier darf die Musik ihren Zustand wechseln (docs/SOUNDDESIGN.md, 8.2). */
export type Unit = /** Schlag */ 'beat' | /** Eins eines Takts */ 'bar' | /** jede zweite Eins */ 'two' | /** jede achte Eins */ 'eight';
export interface Grid extends Record<Unit, readonly number[]> { /** mittlere Dauer eines Takts in s */ barTime: number }

const cache = new WeakMap<Piece, Grid>();
/** Marken in Abtastwerten der Datei. Mehrtaktige zählen vom Anfang der Schleife, damit sie dort sitzen, wo die Phrase beginnt. */
export function gridOf(p: Piece): Grid {
  const known = cache.get(p); if (known) return known;
  const bar = p.bars.map((i) => p.beats[i]!), starts = p.loops.map((l) => bar.findIndex((b) => b >= l[0] - 2000)).filter((i) => i >= 0), nth = (n: number) => bar.filter((_, i) => { let from = starts[0] ?? 0; for (const s of starts) if (s <= i) from = s; return (((i - from) % n) + n) % n === 0; });
  const g: Grid = { beat: p.beats, bar, two: nth(2), eight: nth(8), barTime: bar.length > 1 ? (bar.at(-1)! - bar[0]!) / (bar.length - 1) / 48000 : 2 }; cache.set(p, g); return g;
}
/** Index der ersten Marke ab `x` in einer aufsteigenden Liste; Länge der Liste, wenn keine folgt */
export function firstFrom(list: readonly number[], x: number): number { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m]! < x) a = m + 1; else b = m; } return a; }
/** Letzte Marke bis `x`; null, wenn alle später liegen */
export function lastUpTo(list: readonly number[], x: number): number | null { const i = firstFrom(list, x + 1e-6); return i ? list[i - 1]! : null; }
