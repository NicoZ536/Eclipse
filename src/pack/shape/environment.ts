import type { Shape } from '../section';
import { type SceneSpec, sceneKey } from './scene';

/** Abschnitt `environment`: Licht, Himmel, Nebel, Wetter und Bewuchs. Kennung ist das Gebiet (`woods`) oder Gebiet und Auftrag (`woods/woods.fog`); das Genauere gewinnt je Feld. */
export type EnvValue = string | number;
export type EnvEdit = Record<string, EnvValue>;
export interface EnvData { scenes: Record<string, EnvEdit>; /** Stimmung einzelner Räume: Szene → Raum (`r3`, `type:treasure`) → Werte. Sie blendet ein, sobald der Held den Raum betritt. */ rooms?: Record<string, Record<string, EnvEdit>> }
export const envKeys = (s: SceneSpec): string[] => [...new Set([s.regionId, sceneKey(s), sceneKey(s, true)])];
export const envOf = (d: Readonly<EnvData>, s: SceneSpec): EnvEdit => Object.assign({}, ...envKeys(s).map((k) => d.scenes[k]));

export interface EnvField { key: string; label: string; type: 'number' | 'color' | 'select'; group: string; min?: number; max?: number; step?: number; unit?: string; hint?: string; options?: readonly (readonly [string, string])[]; /** wirkt erst mit neu gebauter Umgebung; das geschieht nebenher */ build?: true }
const n = (key: string, label: string, group: string, min: number, max: number, step: number, more: Partial<EnvField> = {}): EnvField => ({ key, label, group, type: 'number', min, max, step, ...more }), c = (key: string, label: string, group: string, hint?: string, build?: true): EnvField => ({ key, label, group, type: 'color', hint, build });
export const WEATHER = [['none', 'Klar'], ['fog', 'Nebelschwaden'], ['motes', 'Schwebeteilchen'], ['rain', 'Regen'], ['snow', 'Schnee'], ['ash', 'Asche'], ['embers', 'Glutflug']] as const;
export const ENV_FIELDS: readonly EnvField[] = [
  c('moon', 'Sonnenfarbe', 'Sonne'), n('moonI', 'Stärke', 'Sonne', 0, 8, 0.05), n('sunEl', 'Höhe', 'Sonne', 8, 88, 1, { unit: '°', hint: 'Tief = lange Schatten' }), n('sunAz', 'Richtung', 'Sonne', -180, 180, 1, { unit: '°' }),
  n('shade', 'Schatten: Stärke', 'Sonne', 0, 1, 0.01, { hint: '0 = keine Schatten' }), n('shadeSoft', 'Schatten: weich', 'Sonne', 0, 8, 0.1),
  c('ambSky', 'Himmel', 'Umgebungslicht', 'Licht von oben'), c('ambGround', 'Boden', 'Umgebungslicht', 'Licht von unten'), n('ambI', 'Stärke', 'Umgebungslicht', 0, 4, 0.02), c('rim', 'Kantenlicht', 'Umgebungslicht'), c('heroGlow', 'Schein der Helden', 'Umgebungslicht'),
  c('fog', 'Nebelfarbe', 'Nebel'), c('fogDeep', 'Tiefe und Ferne', 'Nebel'), n('fogNear', 'Beginnt bei', 'Nebel', 0, 80, 1, { unit: 'm' }), n('fogFar', 'Dicht ab', 'Nebel', 4, 160, 1, { unit: 'm' }), n('mist', 'Bodennebel', 'Nebel', 0, 1, 0.01),
  { key: 'weather', label: 'Wetter', group: 'Wetter', type: 'select', options: WEATHER, build: true }, n('weatherAmt', 'Menge', 'Wetter', 0, 4, 0.05, { unit: '×', build: true }), n('wet', 'Nässe', 'Wetter', 0, 1, 0.01, { hint: 'Glanz auf dem Boden' }),
  n('exposure', 'Helligkeit', 'Bild', 0.2, 2.5, 0.01), n('sat', 'Sättigung', 'Bild', 0, 2, 0.01), c('gradeLo', 'Dunkle Töne', 'Bild'), c('gradeHi', 'Helle Töne', 'Bild'),
  n('grass', 'Gras', 'Bewuchs und Wasser', 0, 2, 0.05, { unit: '×', build: true }), c('grassLo', 'Gras dunkel', 'Bewuchs und Wasser', undefined, true), c('grassHi', 'Gras hell', 'Bewuchs und Wasser', undefined, true), n('fern', 'Farn', 'Bewuchs und Wasser', 0, 2, 0.05, { unit: '×', build: true }), n('sickles', 'Lichtsicheln', 'Bewuchs und Wasser', 0, 1, 0.01, { build: true, hint: 'Lichtflecken unter Laub und Trümmern' }), c('waterLo', 'Wasser tief', 'Bewuchs und Wasser', undefined, true), c('waterHi', 'Wasser flach', 'Bewuchs und Wasser', undefined, true),
];
/** Diese Angaben kann ein einzelner Raum haben: Bewuchs, Wetter und Böden stehen fest, sobald die Umgebung gebaut ist */ export const roomField = (k: string): boolean => ENV_FIELDS.some((f) => f.key === k && !f.build);
export interface Where { x: number; z: number; r: number; type: string }
/** Kennungen, unter denen ein Raum Werte haben kann: seine Art gilt überall, seine Nummer nur auf einer festen Karte und zuletzt */ export const roomKeys = (i: number, type: string): string[] => [`type:${type}`, `r${i}`];
/** Nummer des Raums, in dem eine Stelle liegt, der engste zuerst; -1 = keiner */
export function roomAt(rooms: readonly Where[], x: number, z: number, slack = 0): number { let best = -1, size = Infinity; rooms.forEach((q, i) => { const d = Math.hypot(q.x - x, q.z - z); if (d <= q.r + slack && q.r < size) { best = i; size = q.r; } }); return best; }
/** Werte eines Raums aus allen Kennungen der Szene, das Genauere zuletzt */
export function roomOf(d: Readonly<EnvData>, s: SceneSpec, rooms: readonly Where[], i: number): EnvEdit | null { const q = rooms[i]; if (!q || !d.rooms) return null; const l = envKeys(s).flatMap((k) => roomKeys(i, q.type).map((r) => d.rooms![k]?.[r])).filter((e) => !!e); return l.length ? (Object.assign({}, ...l) as EnvEdit) : null; }
/** Bodenart → zwei Farben unter `floor<Nummer>Lo` und `…Hi`, ebenfalls erst mit neu gebauter Umgebung */ export const isFloor = (k: string) => /^floor\d+(Lo|Hi)$/.test(k);
export const needsBuild = (k: string) => isFloor(k) || !!ENV_FIELDS.find((f) => f.key === k)?.build;

/** Tageszeit: Eckwerte über 24 Stunden, dazwischen gemischt. Bewusst dieselben Felder wie die Regler, damit sich jeder Wert danach verfeinern lässt. */
const DAY: readonly [hour: number, v: EnvEdit][] = [
  [0, { moon: '#8fa4e0', moonI: 1.1, sunEl: 50, sunAz: 20, ambSky: '#4c568c', ambGround: '#2e2c48', ambI: 0.62, fog: '#1e2242', fogDeep: '#0b0d20', exposure: 0.86, sat: 0.88, gradeLo: '#080a1c', gradeHi: '#dfe6ff' }],
  [4.5, { moon: '#9aa0d8', moonI: 1.2, sunEl: 30, sunAz: -50, ambSky: '#5a5c94', ambGround: '#3a3450', ambI: 0.7, fog: '#33305a', fogDeep: '#14122c', exposure: 0.9, sat: 0.92, gradeLo: '#0c0c22', gradeHi: '#ece8ff' }],
  [6.5, { moon: '#ffc08a', moonI: 2.6, sunEl: 20, sunAz: -45, ambSky: '#9a96c8', ambGround: '#7a6270', ambI: 0.92, fog: '#a8809a', fogDeep: '#4a3658', exposure: 0.98, sat: 1.04, gradeLo: '#1c1230', gradeHi: '#ffeeda' }],
  [9, { moon: '#ffe6bc', moonI: 3.7, sunEl: 40, sunAz: -25, ambSky: '#c4cee8', ambGround: '#a08a72', ambI: 1.2, fog: '#c2c0cc', fogDeep: '#7c8098', exposure: 1.05, sat: 1.08, gradeLo: '#221c2c', gradeHi: '#fff8ea' }],
  [13, { moon: '#fff6e4', moonI: 4.3, sunEl: 66, sunAz: 0, ambSky: '#d2def0', ambGround: '#b0a084', ambI: 1.34, fog: '#ccd6e0', fogDeep: '#8a98ac', exposure: 1.08, sat: 1.08, gradeLo: '#241f2c', gradeHi: '#fffcf2' }],
  [17, { moon: '#ffdca4', moonI: 3.8, sunEl: 36, sunAz: 28, ambSky: '#c4c4dc', ambGround: '#ac8a6a', ambI: 1.16, fog: '#d2b49c', fogDeep: '#8a6e74', exposure: 1.04, sat: 1.1, gradeLo: '#241828', gradeHi: '#fff2da' }],
  [19.5, { moon: '#ff9a5c', moonI: 2.7, sunEl: 16, sunAz: 48, ambSky: '#8e80b4', ambGround: '#7a5660', ambI: 0.92, fog: '#a4607a', fogDeep: '#40284e', exposure: 0.98, sat: 1.08, gradeLo: '#1c0f2c', gradeHi: '#ffe6cc' }],
  [21.5, { moon: '#90a0dc', moonI: 1.3, sunEl: 40, sunAz: 40, ambSky: '#545c96', ambGround: '#38324e', ambI: 0.7, fog: '#2c2c54', fogDeep: '#100f28', exposure: 0.88, sat: 0.92, gradeLo: '#0a0a20', gradeHi: '#e4e6ff' }],
  [24, {}],
];
export const mix = (a: EnvValue, b: EnvValue, t: number): EnvValue => { if (typeof a === 'number') return Math.round((a + (Number(b) - a) * t) * 1000) / 1000; const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(String(b), i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('')}`; };
export function dayAt(hour: number): EnvEdit { const h = ((hour % 24) + 24) % 24, i = DAY.findIndex(([at], k) => h >= at && h < (DAY[k + 1]?.[0] ?? 24)), [a, va] = DAY[i]!, [b, next] = DAY[i + 1]!, vb = b === 24 ? DAY[0]![1] : next, t = (h - a) / (b - a); return Object.fromEntries(Object.keys(va).map((k) => [k, mix(va[k]!, vb[k]!, t)])); }
/** Fertige Stimmungen; sie setzen nur, was sie nennen */
export const MOODS: readonly { id: string; label: string; v: EnvEdit }[] = [
  { id: 'morning', label: 'Morgen', v: { ...dayAt(7.2), hour: 7.2 } }, { id: 'noon', label: 'Mittag', v: { ...dayAt(13), hour: 13 } }, { id: 'evening', label: 'Abendrot', v: { ...dayAt(19.3), hour: 19.3 } }, { id: 'night', label: 'Nacht', v: { ...dayAt(0), hour: 0 } },
  { id: 'fog', label: 'Dichter Nebel', v: { fog: '#8a90a0', fogDeep: '#5a6070', fogNear: 6, fogFar: 26, mist: 0.8, sat: 0.8, moonI: 1.8, shade: 0.45, weather: 'fog', weatherAmt: 2 } }, { id: 'rain', label: 'Regen', v: { moon: '#b8c4dc', moonI: 1.7, ambSky: '#7c88a8', ambI: 0.95, fog: '#4a5468', fogDeep: '#222a3a', shade: 0.4, shadeSoft: 5, sat: 0.86, wet: 0.9, weather: 'rain', weatherAmt: 1.4 } },
  { id: 'snow', label: 'Schneetreiben', v: { moon: '#e6eeff', moonI: 2.4, ambSky: '#b0bcdc', ambI: 1.3, fog: '#8a98b8', fogDeep: '#3a4666', fogNear: 12, fogFar: 36, sat: 0.9, weather: 'snow', weatherAmt: 2 } }, { id: 'ash', label: 'Ascheregen', v: { moon: '#ffb890', moonI: 2.2, ambSky: '#8a7a86', fog: '#5c4440', fogDeep: '#2a1614', sat: 0.88, weather: 'embers', weatherAmt: 1.6 } },
  { id: 'gloom', label: 'Finsternis', v: { moon: '#b07cff', moonI: 1.6, ambSky: '#5a35a8', ambGround: '#2c1c48', ambI: 0.8, fog: '#2a1450', fogDeep: '#0e0620', exposure: 0.92, gradeLo: '#0c041c', gradeHi: '#eedcff' } },
];

export const shape: Shape<EnvData> = {
  id: 'environment', title: 'Umgebung', empty: () => ({ scenes: {} }),
  check(raw) {
    const s = (raw as Partial<EnvData> | null)?.scenes; if (typeof s !== 'object' || !s) throw new Error('Die Umgebungen fehlen.'); const out: EnvData = { scenes: {} };
    const one = (key: string, e: unknown): EnvEdit => { const o: EnvEdit = {}; for (const [k, v] of Object.entries((e ?? {}) as Record<string, unknown>)) { const f = ENV_FIELDS.find((x) => x.key === k), color = f?.type === 'color' || isFloor(k); if (!f && k !== 'hour' && !isFloor(k)) continue; if (color ? !/^#[0-9a-f]{6}$/i.test(String(v)) : f?.type === 'select' ? !f.options!.some(([x]) => x === v) : typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`Umgebung „${key}“: Der Wert von „${f?.label ?? k}“ ist unbrauchbar.`); /* Außerhalb der Grenzen stünde etwa eine Wettermenge, an der die Grafikkarte erstickt */ o[k] = typeof v === 'number' ? Math.min(f?.max ?? 24, Math.max(f?.min ?? 0, v)) : (v as EnvValue); } return o; }; for (const [key, e] of Object.entries(s)) out.scenes[key] = one(key, e);
    const rooms = (raw as Partial<EnvData>).rooms; if (rooms !== undefined) { if (typeof rooms !== 'object' || !rooms || Array.isArray(rooms)) throw new Error('Die Stimmungen der Räume sind unlesbar.'); for (const [key, l] of Object.entries(rooms)) { if (typeof l !== 'object' || !l) throw new Error(`Umgebung „${key}“: Die Räume sind unlesbar.`); for (const [r, e] of Object.entries(l)) { if (!/^(r\d{1,3}|type:[a-z]{2,12})$/.test(r)) throw new Error(`Umgebung „${key}“: Den Raum „${r.slice(0, 30)}“ gibt es nicht.`); const v = Object.fromEntries(Object.entries(one(key, e)).filter(([k]) => k === 'hour' || roomField(k))); if (Object.keys(v).length) ((out.rooms ??= {})[key] ??= {})[r] = v; } } }
    return out;
  },
  count: (d) => [...Object.values(d.scenes), ...Object.values(d.rooms ?? {}).flatMap((l) => Object.values(l))].reduce((x, e) => x + Object.keys(e).filter((k) => k !== 'hour').length, 0),
};
