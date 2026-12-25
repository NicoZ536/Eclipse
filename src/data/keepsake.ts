/** Das Holzschild neben Kuschel und Gizmo: Abzüge und gemalte Schrift. Bild (tools/bilder/andenken.mjs), Modell und Vorlesetext lesen dieselben Angaben; Längen im Maß des Schilds, Mitte = 0. */
export interface Print { id: string; x: number; y: number; w: number; h: number; /** Drehung gegen den Uhrzeigersinn, rad */ turn: number; /** so weit wölbt sich die untere Kante vor */ curl: number; /** Aufnahme: Jahr, Monat (1–12) und Tag; steht handschriftlich unter dem Bild, sobald man es in der Hand hat */ taken: readonly [year: number, month: number, day: number] }
/** Breite und Höhe der Tafel */ export const FACE = { w: 1.74, h: 0.9 } as const;
export const PRINTS: readonly Print[] = [
  { id: 'a', x: -0.6, y: 0.212, w: 0.42, h: 0.355, turn: 0.028, curl: 0.012, taken: [2025, 12, 19] }, { id: 'b', x: -0.205, y: 0.218, w: 0.29, h: 0.36, turn: -0.028, curl: 0.018, taken: [2025, 1, 23] }, { id: 'd', x: 0.165, y: 0.212, w: 0.36, h: 0.362, turn: 0.024, curl: 0.014, taken: [2013, 3, 8] },
  { id: 'c', x: 0.6, y: 0.214, w: 0.42, h: 0.355, turn: -0.026, curl: 0.016, taken: [2012, 8, 17] }, { id: 'e', x: -0.65, y: -0.198, w: 0.295, h: 0.37, turn: 0.032, curl: 0.019, taken: [2024, 2, 18] }, { id: 'f', x: 0.65, y: -0.198, w: 0.295, h: 0.37, turn: -0.03, curl: 0.013, taken: [2025, 11, 5] },
];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'] as const;
/** „8. März 2013“ */ export const takenText = ({ taken: [year, month, day] }: Pick<Print, 'taken'>) => `${day}. ${MONTHS[month - 1]} ${year}`;
/** unterer weißer Rand eines Abzugs, m */ export const RIM = 0.05;
/** Einzelner Abzug, größer aufgelöst für die Nahansicht */ export const printFile = (id: string) => `${import.meta.env?.BASE_URL ?? './'}andenken/bild_${id}.webp`;
/** Mitte der Schrift: unten zwischen den beiden Abzügen */ export const MIDDLE = 0;
export const LINES = [{ text: 'In liebevollem Gedenken', y: -0.008, size: 0.066 }, { text: 'an meine beiden Kindheitskater.', y: -0.078, size: 0.066 }, { text: 'Ich vermisse euch', y: -0.15, size: 0.066 }] as const;
export const NAMES = [{ name: 'Kuschel', life: '* 25.03.\'09 - † 02.10.\'26', x: -0.265, y: -0.243 }, { name: 'Gizmo', life: '* 25.03.\'09 - † 05.12.\'26', x: 0.265, y: -0.243 }] as const;
/** Für Vorleseprogramme: dasselbe, was auf dem Schild steht */
export const KEEPSAKE_TEXT = `${LINES.map((l) => l.text).join(' ')} ♥ ${NAMES.map((n) => `${n.name} ${n.life}`).join(', ')}`;
/** Maße des Modells: Höhe der Tafelmitte über dem Boden (Kuschel und Gizmo sitzen beim Lesen darunter, mit Platz für die Heiligenscheine), Neigung nach hinten (rad), Verkleinerung */
export const SIGN = { mid: 1.46, lean: 0.1, size: 0.78 } as const;
/** Bildausschnitt beim Lesen, halbe Breite und Höhe in m: erst die Tafel allein, dann mit den beiden davor, auf kleinen Bildschirmen etwas enger; `last` = halbe Breite, auf die sie hochkant danach wieder heranrückt, `far` = weiteste Entfernung */
export const VIEW = { near: [0.72, 0.4875], both: [1.24, 0.73], tall: 0.95, last: 0.98, far: 5.2 } as const;
/** Versatz zum Feuer: im Bild rechts neben der Decke, so weit weg, dass beim Streicheln niemand daran steht */ export const SIGN_SPOT = [6.35, -1.15] as const;
