/** Umrisse der Gegenstände mit Modelldatei für ihre Zeichen. Die Daten schreibt `node tools/modelle/umrisse.mjs` nach outlines.json. */
import type { Tone } from './solids';
import table from './outlines.json';

/** Eine Fläche in Vorderansicht; Lagen in Millimetern, abwechselnd x und y */
export interface Outline { m: Tone; /** eigene Farbe der Vorlage statt der Farbtafel */ c?: string; z: number; pts: number[]; hole?: number[]; halves?: [number[], number[]] }
/** Dateiname in imported/data → Flächen von hinten nach vorn */
export const OUTLINES = table as unknown as Record<string, Outline[]>;
