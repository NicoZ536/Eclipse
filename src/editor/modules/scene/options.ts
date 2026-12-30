import type { Mode } from './game/gizmo';

/** Einstellungen der Werkzeuge. Sie gehören zum Arbeitsplatz, nicht zum Projekt, und bleiben im Browser. */
export interface Options { mode: Mode; local: boolean; snap: boolean; grid: number; turn: number; scale: number; /** Symbole im Bild überhaupt */ symbols: boolean; marks: { own: boolean; lights: boolean; gates: boolean; rooms: boolean } }
const KEY = 'eclipse-editor.scene', FIRST: Options = { mode: 'move', local: false, snap: false, grid: 0.5, turn: 15, scale: 0.1, symbols: true, marks: { own: true, lights: false, gates: true, rooms: false } };
const read = (): Options => { try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Options>; return { ...FIRST, ...o, marks: { ...FIRST.marks, ...o.marks } }; } catch { return structuredClone(FIRST); } };
export const options: Options = typeof localStorage === 'undefined' ? structuredClone(FIRST) : read();
export const changed = new Set<() => void>();
export function setOptions(o: Partial<Options>) { Object.assign(options, o); try { localStorage.setItem(KEY, JSON.stringify(options)); } catch { /* voller oder gesperrter Speicher: gilt dann nur für diese Sitzung */ } for (const f of changed) f(); }
export const iconFor = (src: string) => (src === 'light' ? 'light' : src === 'gate' ? 'lock' : 'grid');
