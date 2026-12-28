/** Umrisse der Gegenstände mit Modelldatei für ihre Zeichen, je Art eine Datei in outlines/. Die Daten schreibt `node tools/modelle/umrisse.mjs`. */
import type { ItemSlotType } from '../../../contracts/meta';
import type { Tone } from './solids';

/** Eine Fläche in Vorderansicht; Lagen in Millimetern, abwechselnd x und y */
export interface Outline { m: Tone; /** eigene Farbe der Vorlage statt der Farbtafel */ c?: string; z: number; pts: number[]; hole?: number[]; /** weitere Durchbrüche, etwa zwischen Speichen */ more?: number[][]; halves?: [number[], number[]] }
/** Dateiname in imported/data → Flächen von hinten nach vorn. In der Datei stehen statt der Lagen die Schritte von Punkt zu Punkt (`stepped`), das spart ein Fünftel. */
export type Outlines = Record<string, Outline[]>;

/** Jede Art kommt erst, wenn ein Zeichen aus ihr gebraucht wird */
export const OUTLINE_KINDS = ['weapons', 'offhands', 'armor', 'jewels'] as const;
export type OutlineKind = (typeof OUTLINE_KINDS)[number];
export const outlineKind = (slot: ItemSlotType): OutlineKind => (slot === 'weapon' ? 'weapons' : slot === 'offhand' ? 'offhands' : slot === 'amulet' || slot === 'ring' ? 'jewels' : 'armor');

/** Schritte von Punkt zu Punkt; der erste zählt von (0, 0) */
export const stepped = (flat: readonly number[]): number[] => flat.map((v, i) => v - (i < 2 ? 0 : flat[i - 2]!));
/** Gegenstück zu `stepped` */
export function unstepped(steps: readonly number[]): number[] {
  const flat = [...steps];
  for (let i = 2; i < flat.length; i++) flat[i]! += flat[i - 2]!;
  return flat;
}
