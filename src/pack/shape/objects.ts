import type { Shape } from '../section';
import { plain, text } from './kit/check';

/**
 * Abschnitt `objects`: in der Werkstatt geänderte und neue Gegenstände. Gespeichert wird kein fertiges Netz, sondern ein Rezept aus Teilen: woher jedes Teil kommt, wo es sitzt und was mit ihm
 * geschah. So bleibt die Farbwelt der Gebiete erhalten, die Datei klein und jeder Schritt umkehrbar.
 * Was Regeln betrifft (Körper, Lichter, Klänge), steht zusätzlich als fertige Zahl darin: Kartenbau und Spielserver rechnen dann nichts aus Winkeln nach.
 */
export type V3 = [x: number, y: number, z: number];
export type PartKind = 'mesh' | 'group' | 'light' | 'fire' | 'smoke' | 'sparks' | 'sound';
/** Herkunft eines Netzes */
export interface Source {
  /** `form:box` · `prop:barrel/1` · `item:w_sword#side` · `asset:<Kennung>` · `figure:<Figur>/<Teil>` · Modelldatei des Spiels · `text` */ from: string;
  /** Zahl der Dreiecke der ganzen Vorlage, als das Teil entstand; passt sie nicht, gilt die Vorlage aus `region` des Gegenstands */ n?: number;
  /** nur diese Dreiecke, siehe `unpack`; fehlt = alle */ tris?: string;
  /** Schrift: geschlossene Umrisse [x, y, …], Grundlinie 0, Höhe 1 */ ink?: number[][];
}
/** Lage: ein Punkt p des Teils landet bei `at + rot · size · (p − pin)`; `rot` in Grad, Reihenfolge YXZ */
export interface Lay { at: V3; rot: V3; size: V3; /** Drehpunkt in den Maßen der Vorlage */ pin: V3 }
/** Ändert die Gestalt des ganzen Teils, `axis` ist seine lange Achse */
export interface Bend { axis: 0 | 1 | 2; /** Ende im Verhältnis zum Anfang, −1..1 */ taper: number; /** Grad über die ganze Länge */ bend: number; twist: number; /** Bauch (+) oder Taille (−), −1..1 */ bulge: number }
/** Schritt am Netz. Punkte und Flächen heißen nach ihrer Nummer im Netz davor; `*` = alle. */
export type Op =
  | ({ do: 'lay'; pts: string } & Lay)
  | { do: 'pull'; faces: string; /** m */ by: number; /** Größe des neuen Endes */ k: number }
  | { do: 'bevel'; /** `a:b`-Paare von Punkten, `*` = jede harte Kante */ edges: string; by: number }
  | { do: 'round'; pts: string; n: number }
  | { do: 'dense'; faces: string }
  | ({ do: 'bend' } & Bend)
  | { do: 'thin'; /** Anteil der Dreiecke, der bleibt */ to: number }
  | { do: 'cut'; faces: string }
  | { do: 'dye'; faces: string; c: string }
  | { do: 'paint'; /** Weg des Pinsels, x y z nacheinander */ path: number[]; r: number; c: string; /** Deckkraft */ k: number; /** Farbe, dunkler, heller */ way: 'c' | 'd' | 'l' };
export const STUFFS = { plain: 'Glatt', stone: 'Stein', wood: 'Holz', leaf: 'Fell, Schnee, Sand', foliage: 'Laub', metal: 'Metall', cloth: 'Stoff' } as const;
export type StuffId = keyof typeof STUFFS;
export interface PartLook { color?: string; /** Deckkraft der Farbe 0..1 */ mix?: number; stuff?: StuffId; /** Leuchten 0..1 */ glow?: number; gloss?: number; /** heller, dunkler: Faktor */ shade?: number; /** eigenes Bild */ picture?: { ref: string; /** m je Kachel; 0 = einmal über das ganze Teil */ tile: number; side: 'front' | 'top' | 'all' } }
export interface MoveKey { t: number; at: V3; rot: V3; size: V3 }
/** Bewegung eines Teils: Abweichung von seiner Lage je Schlüsselbild */
export interface PartMove { when: 'always' | 'near'; /** m, bei `near` */ near: number; dur: number; /** hin und zurück statt von vorn */ back: boolean; soft: boolean; keys: MoveKey[] }
export interface PartDoc extends Lay { kind: PartKind; name: string; /** Gruppe, in der es liegt */ up?: string; off?: true; lock?: true; /** gespiegelte Achsen, etwa `x` oder `xz` */ flip?: string; src?: Source; bend?: Bend; ops?: Op[]; look?: PartLook; /** Licht, Feuer, Klang */ p?: Record<string, number | string>; move?: PartMove }
/** Körper am Boden bei Größe 1: Kreise [x, z, r] und Kapseln [x, z, r, x2, z2] */
export interface Footing { /** rechnet die Werkstatt nach jeder Änderung selbst aus */ auto: boolean; forms: number[][]; /** hält Geschosse auf */ cover: boolean }
export interface Lamp { x: number; y: number; z: number; color: string; intensity: number; range: number; flicker: number }
export interface Noise { x: number; y: number; z: number; name: string; db: number; range: number; every: number }
export interface ObjectDoc {
  name: string; /** was es im Spiel ersetzt: `prop:barrel/1`, `item:w_…`; null = eigener Gegenstand */ of: string | null; /** woraus er entstand */ from?: string;
  /** Gebiet, in dessen Farben er bearbeitet wurde */ region: string; order: string[]; parts: Record<string, PartDoc>;
  body?: Footing; /** ersetzt die Lichter der Vorlage */ lamps?: Lamp[]; noises?: Noise[]; /** verdeckt Figuren: bekommt im Spiel ein Sichtfenster */ tall?: boolean;
}
export interface ObjectsData { objects: Record<string, ObjectDoc> }

export const LIMITS = { objects: 300, parts: 400, ops: 400, indices: 60_000, strokes: 6000, one: 200_000, all: 360_000, forms: 40, lamps: 8, noises: 6, keys: 60 } as const;
export const FORMS = { box: 'Würfel', sphere: 'Kugel', cylinder: 'Zylinder', cone: 'Kegel', wedge: 'Rampe', plane: 'Platte', ring: 'Ring', stone: 'Stein' } as const;
export type FormId = keyof typeof FORMS;
const ID = /^[a-z0-9][a-z0-9_]{2,39}$/, FROM = new RegExp(`^(form:(${Object.keys(FORMS).join('|')})|prop:[a-z0-9_]{1,60}/\\d{1,4}|item:[a-z0-9_]{1,60}(#(side|shoulder|back))?|asset:[a-z0-9][a-z0-9_-]{2,47}|figure:[a-z][a-z0-9_]{1,59}/[A-Za-z][\\w-]{0,59}|src/render/imported/(data|close)/[\\w#-]{1,80}\\.bin|text)$`), COLOR = /^#[0-9a-f]{6}$/i, SET = /^(\*|\d{1,6}(-\d{1,6})?(,\d{1,6}(-\d{1,6})?)*|)$/, PAIRS = /^(\*|\d{1,6}:\d{1,6}(,\d{1,6}:\d{1,6})*|)$/;
/** Kuschel, Gizmo, ihr Körbchen und das Holzschild bleiben, wie sie sind: nicht öffnen, nicht ausleihen, nicht ersetzen. */
export const locked = (from: string): boolean => /^(prop:)?(cat_|keepsake)/.test(from) || /^figure:(npc_)?cat_/.test(from) || /imported\/(data|close)\/(cat_|keepsake)/.test(from) || /andenken|schild\.(webp|png)|kuschel|gizmo/i.test(from);
/** Art eines eigenen Gegenstands auf der Karte */ export const OWN = 'own_', kindOf = (id: string) => OWN + id;
export const isOwnKind = (kind: string): boolean => kind.startsWith(OWN);

// ---------------------------------------------------------------- Mengen von Nummern
/** `[0,1,2,7]` → `0-2,7` */
export function pack(list: Iterable<number>): string {
  const l = [...new Set(list)].sort((a, b) => a - b), out: string[] = [];
  for (let i = 0; i < l.length; ) { let j = i; while (j + 1 < l.length && l[j + 1] === l[j]! + 1) j++; out.push(j > i ? `${l[i]}-${l[j]}` : `${l[i]}`); i = j + 1; }
  return out.join(',');
}
/** Nummern unter `n`; `*` = alle */
export function unpack(s: string, n: number): number[] {
  if (s === '*') return Array.from({ length: n }, (_, i) => i); const out: number[] = []; if (!s) return out;
  for (const p of s.split(',')) { const cut = p.indexOf('-'), a = Number(cut < 0 ? p : p.slice(0, cut)), b = Math.min(n - 1, cut < 0 ? a : Number(p.slice(cut + 1))); for (let i = a; i <= b; i++) out.push(i); }
  return out;
}

export const REST: Lay = { at: [0, 0, 0], rot: [0, 0, 0], size: [1, 1, 1], pin: [0, 0, 0] };
export const layAt = (pin: V3): Lay => ({ at: [...pin], rot: [0, 0, 0], size: [1, 1, 1], pin: [...pin] });
export const still = (t = 0): MoveKey => ({ t, at: [0, 0, 0], rot: [0, 0, 0], size: [1, 1, 1] });
/** Angaben der Teile ohne eigenes Netz: Vorgabe und Grenzen */
export const PARAMS: Record<'light' | 'fire' | 'smoke' | 'sparks' | 'sound', readonly { key: string; label: string; of: number | string; min?: number; max?: number; step?: number; unit?: string; hint?: string }[]> = {
  light: [{ key: 'color', label: 'Farbe', of: '#ffb04a' }, { key: 'intensity', label: 'Stärke', of: 10, min: 0, max: 80, step: 0.5 }, { key: 'range', label: 'Reichweite', of: 8, min: 1, max: 40, step: 0.5, unit: 'm' }, { key: 'flicker', label: 'Flackern', of: 0.05, min: 0, max: 1, step: 0.01 }],
  fire: [{ key: 'size', label: 'Größe', of: 0.3, min: 0.05, max: 2, step: 0.01, unit: 'm' }, { key: 'color', label: 'Farbe', of: '#ffb04a' }],
  smoke: [{ key: 'height', label: 'Steigt', of: 1.6, min: 0.3, max: 4, step: 0.1, unit: 'm' }, { key: 'size', label: 'Dicke', of: 0.06, min: 0.02, max: 0.4, step: 0.01, unit: 'm' }, { key: 'color', label: 'Farbe', of: '#e6dfe0' }],
  sparks: [{ key: 'count', label: 'Menge', of: 8, min: 1, max: 40, step: 1 }, { key: 'height', label: 'Steigen', of: 1.2, min: 0.2, max: 4, step: 0.1, unit: 'm' }, { key: 'size', label: 'Größe', of: 0.07, min: 0.02, max: 0.4, step: 0.01, unit: 'm' }, { key: 'color', label: 'Farbe', of: '#ffb840' }],
  sound: [{ key: 'name', label: 'Klang', of: 'em_fire' }, { key: 'db', label: 'Lautstärke', of: 0, min: -30, max: 12, step: 0.5, unit: 'dB' }, { key: 'range', label: 'Hörweite', of: 10, min: 1, max: 40, step: 0.5, unit: 'm' }, { key: 'every', label: 'Alle', of: 0, min: 0, max: 600, step: 0.5, unit: 's', hint: '0 = durchgehend' }],
};

// ---------------------------------------------------------------- Prüfung
const fail = (t: string): never => { throw new Error(t); };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const num = (v: unknown, lo: number, hi: number, at: string, of?: number): number => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : v === undefined && of !== undefined ? of : fail(`${at}: Hier fehlt eine brauchbare Zahl.`));
const vec = (v: unknown, lo: number, hi: number, at: string): V3 => (Array.isArray(v) && v.length === 3 ? (v.map((n) => num(n, lo, hi, at)) as V3) : fail(`${at}: Eine Lage braucht drei Zahlen.`));
const lay = (o: Record<string, unknown>, at: string): Lay => ({ at: vec(o.at, -200, 200, at), rot: vec(o.rot, -36_000, 36_000, at), size: (vec(o.size, -100, 100, at).map((n) => (Math.abs(n) < 1e-3 ? 1e-3 : n)) as V3), pin: vec(o.pin, -200, 200, at) });
const colour = (v: unknown, at: string): string => (typeof v === 'string' && COLOR.test(v) ? v.toLowerCase() : fail(`${at}: Das ist keine Farbe.`));
const set = (v: unknown, at: string, re = SET): string => (typeof v === 'string' && v.length <= LIMITS.indices && re.test(v) ? v : fail(`${at}: Die Auswahl der Punkte oder Flächen ist unlesbar.`));
const numbers = (v: unknown, most: number, lo: number, hi: number, at: string): number[] => (Array.isArray(v) && v.length <= most ? v.map((n) => num(n, lo, hi, at)) : fail(`${at}: Zu viele oder unlesbare Zahlen.`));

function sourceOf(raw: unknown, at: string): Source {
  const o = plain(raw, at); if (typeof o.from !== 'string' || !FROM.test(o.from)) return fail(`${at}: Die Herkunft des Netzes ist unbekannt.`); if (locked(o.from)) return fail(`${at}: Dieses Modell ist gesperrt und lässt sich nicht verwenden.`); /* Eigene Gegenstände geben ihre Teile her, nicht sich selbst: Sonst könnten zwei einander enthalten */ if (o.from.startsWith(`prop:${OWN}`)) return fail(`${at}: Ein eigener Gegenstand lässt sich nicht als Vorlage verwenden, nur seine Teile.`);
  const out: Source = { from: o.from }; if (o.n !== undefined) out.n = Math.round(num(o.n, 0, 1e6, at)); if (o.tris !== undefined) out.tris = set(o.tris, at);
  if (o.from === 'text') { if (!Array.isArray(o.ink) || o.ink.length > 400) return fail(`${at}: Der Schrift fehlen ihre Umrisse.`); out.ink = o.ink.map((l) => numbers(l, 800, -200, 200, at)); if (out.ink.some((l) => l.length < 6 || l.length % 2)) return fail(`${at}: Ein Umriss der Schrift ist unvollständig.`); }
  return out;
}
const bendOf = (b: Record<string, unknown>, at: string): Bend => ({ axis: b.axis === 0 || b.axis === 2 ? b.axis : 1, taper: num(b.taper, -1, 1, at, 0), bend: num(b.bend, -360, 360, at, 0), twist: num(b.twist, -1440, 1440, at, 0), bulge: num(b.bulge, -1, 1, at, 0) });
function opOf(raw: unknown, at: string): Op {
  const o = plain(raw, at);
  switch (o.do) {
    case 'lay': return { do: 'lay', pts: set(o.pts, at), ...lay(o, at) };
    case 'pull': return { do: 'pull', faces: set(o.faces, at), by: num(o.by, -50, 50, at), k: num(o.k, 0.01, 20, at, 1) };
    case 'bevel': return { do: 'bevel', edges: set(o.edges, at, PAIRS), by: num(o.by, 0, 5, at) };
    case 'round': return { do: 'round', pts: set(o.pts, at), n: Math.round(num(o.n, 1, 20, at)) };
    case 'dense': return { do: 'dense', faces: set(o.faces, at) };
    case 'bend': return { do: 'bend', ...bendOf(o, at) };
    case 'thin': return { do: 'thin', to: num(o.to, 0.02, 1, at) };
    case 'cut': return { do: 'cut', faces: set(o.faces, at) };
    case 'dye': return { do: 'dye', faces: set(o.faces, at), c: colour(o.c, at) };
    case 'paint': { const path = numbers(o.path, LIMITS.strokes, -200, 200, at); if (!path.length || path.length % 3) return fail(`${at}: Ein Pinselstrich ist unvollständig.`); return { do: 'paint', path, r: num(o.r, 0.005, 10, at), c: colour(o.c, at), k: num(o.k, 0, 1, at), way: o.way === 'd' || o.way === 'l' ? o.way : 'c' }; }
    default: return fail(`${at}: Unbekannter Arbeitsschritt.`);
  }
}
function lookOf(raw: unknown, at: string): PartLook {
  const o = plain(raw, at), out: PartLook = {}; if (o.color !== undefined) out.color = colour(o.color, at); for (const k of ['mix', 'glow', 'gloss'] as const) if (o[k] !== undefined) out[k] = num(o[k], 0, 1, at); if (o.shade !== undefined) out.shade = num(o.shade, 0.2, 2, at);
  if (typeof o.stuff === 'string' && Object.hasOwn(STUFFS, o.stuff)) out.stuff = o.stuff as StuffId;
  if (o.picture !== undefined) { const p = plain(o.picture, at); if (typeof p.ref !== 'string' || !/^(asset:[a-z0-9][a-z0-9_-]{2,47}|(src|public)\/[\w@./-]{1,160}\.(png|webp|jpe?g|svg))$/.test(p.ref) || p.ref.includes('..') || locked(p.ref)) return fail(`${at}: Dieses Bild lässt sich nicht auflegen.`); out.picture = { ref: p.ref, tile: num(p.tile, 0, 50, at, 0), side: p.side === 'top' || p.side === 'all' ? p.side : 'front' }; }
  return out;
}
function moveOf(raw: unknown, at: string): PartMove {
  const o = plain(raw, at), dur = num(o.dur, 0.1, 120, at); if (!Array.isArray(o.keys) || o.keys.length < 2 || o.keys.length > LIMITS.keys) return fail(`${at}: Eine Bewegung braucht 2 bis ${LIMITS.keys} Schlüsselbilder.`);
  return { when: o.when === 'near' ? 'near' : 'always', near: num(o.near, 0.5, 30, at, 3), dur, back: o.back === true, soft: o.soft !== false, keys: o.keys.map((k) => { const q = plain(k, at); return { t: num(q.t, 0, dur, at), at: vec(q.at, -50, 50, at), rot: vec(q.rot, -36_000, 36_000, at), size: vec(q.size, 0.001, 50, at) }; }).sort((a, b) => a.t - b.t) };
}
function partOf(raw: unknown, at: string): PartDoc {
  const o = plain(raw, at), kind = o.kind as PartKind; if (!['mesh', 'group', 'light', 'fire', 'smoke', 'sparks', 'sound'].includes(kind)) return fail(`${at}: Diese Art von Teil gibt es nicht.`);
  const out: PartDoc = { kind, name: text(o.name, 60) ?? 'Teil', ...lay(o, at) }; if (typeof o.up === 'string' && ID.test(o.up)) out.up = o.up; if (o.off === true) out.off = true; if (o.lock === true) out.lock = true; if (typeof o.flip === 'string' && /^x?y?z?$/.test(o.flip) && o.flip) out.flip = o.flip;
  if (kind === 'mesh') {
    out.src = sourceOf(o.src, at);
    if (o.bend !== undefined) { out.bend = bendOf(plain(o.bend, at), at); }
    if (o.ops !== undefined) { if (!Array.isArray(o.ops) || o.ops.length > LIMITS.ops) return fail(`${at}: Mehr als ${LIMITS.ops} Arbeitsschritte an einem Teil.`); if (o.ops.length) out.ops = o.ops.map((x) => opOf(x, at)); }
    if (o.look !== undefined) { const l = lookOf(o.look, at); if (Object.keys(l).length) out.look = l; }
  } else if (kind !== 'group') {
    const p = plain(o.p, at); out.p = Object.fromEntries(PARAMS[kind].map((q) => { const v = p[q.key]; return [q.key, typeof q.of === 'number' ? num(v, q.min!, q.max!, at, q.of) : q.key === 'color' ? (v === undefined ? q.of : colour(v, at)) : typeof v === 'string' && /^(asset:)?[\w/-]{1,80}$/.test(v) && !/^cat_/.test(v) ? v : q.of]; }));
  }
  if (o.move !== undefined && (kind === 'mesh' || kind === 'group')) out.move = moveOf(o.move, at); return out;
}
const formsOf = (raw: unknown, at: string): number[][] => (Array.isArray(raw) && raw.length <= LIMITS.forms ? raw.map((f) => { if (!Array.isArray(f) || (f.length !== 3 && f.length !== 5)) return fail(`${at}: Ein Körper am Boden ist unlesbar.`); const l = numbers(f, 5, -40, 40, at); if (!(l[2]! > 0)) return fail(`${at}: Ein Körper am Boden braucht einen Halbmesser über 0.`); return l; }) : fail(`${at}: Zu viele Körper am Boden.`));

/** Prüft einen Gegenstand. Bekannte Angaben werden in ihre Grenzen gerückt, unbekannte fallen weg. */
export function checkObject(raw: unknown, id: string): ObjectDoc {
  const o = plain(raw, id), at = `Gegenstand „${text(o.name, 60) ?? id}“`, name = text(o.name, 60); if (!name) return fail(`Dem Gegenstand „${id}“ fehlt der Name.`); const of = o.of === null || o.of === undefined ? null : typeof o.of === 'string' && /^(prop|item):/.test(o.of) && FROM.test(o.of) && !o.of.startsWith(`prop:${OWN}`) ? o.of : fail(`${at}: Was er ersetzt, ist unlesbar.`); if (of && locked(of)) return fail(`${at}: Dieses Vorbild ist gesperrt.`);
  const parts: Record<string, PartDoc> = {}, given = Object.entries(plain(o.parts, at)); if (given.length > LIMITS.parts) return fail(`${at}: ${given.length} Teile sind zu viele, erlaubt sind ${LIMITS.parts}.`);
  for (const [k, v] of given) { if (!ID.test(k)) return fail(`${at}: Ein Teil hat eine unzulässige Kennung.`); parts[k] = partOf(v, `${at}, Teil „${k}“`); }
  for (const [k, p] of Object.entries(parts)) { if (p.up && parts[p.up]?.kind !== 'group') delete p.up; const seen = new Set([k]); for (let u = p.up; u; u = parts[u]?.up) { if (seen.has(u)) { delete p.up; break; } seen.add(u); } }
  const order = [...new Set([...(Array.isArray(o.order) ? o.order.filter((k): k is string => typeof k === 'string' && Object.hasOwn(parts, k)) : []), ...Object.keys(parts)])], out: ObjectDoc = { name, of, region: typeof o.region === 'string' && /^[a-z]{2,20}$/.test(o.region) ? o.region : 'woods', order, parts };
  if (typeof o.from === 'string' && FROM.test(o.from) && !locked(o.from)) out.from = o.from; if (typeof o.tall === 'boolean') out.tall = o.tall;
  if (o.body !== undefined) { const b = plain(o.body, at); out.body = { auto: b.auto !== false, forms: formsOf(b.forms, at), cover: b.cover !== false }; }
  const spot = (q: Record<string, unknown>) => ({ x: num(q.x, -60, 60, at), y: num(q.y, -20, 60, at), z: num(q.z, -60, 60, at) }), list = (v: unknown, most: number, what: string) => (Array.isArray(v) && v.length <= most ? v.map((x) => plain(x, at)) : fail(`${at}: Mehr als ${most} ${what}.`));
  if (o.lamps !== undefined) out.lamps = list(o.lamps, LIMITS.lamps, 'Lichter').map((q) => ({ ...spot(q), color: colour(q.color, at), intensity: num(q.intensity, 0, 80, at), range: num(q.range, 0.1, 60, at), flicker: num(q.flicker, 0, 1, at, 0) }));
  if (o.noises !== undefined) out.noises = list(o.noises, LIMITS.noises, 'Klänge').map((q) => ({ ...spot(q), name: typeof q.name === 'string' && /^(asset:)?[\w/-]{1,80}$/.test(q.name) && !/^cat_/.test(q.name) ? q.name : fail(`${at}: Diesen Klang gibt es nicht.`), db: num(q.db, -30, 12, at, 0), range: num(q.range, 1, 60, at, 10), every: num(q.every, 0, 600, at, 0) }));
  const size = JSON.stringify(out).length; if (size > LIMITS.one) return fail(`${at} ist mit ${Math.round(size / 1000)} kB zu groß, erlaubt sind ${LIMITS.one / 1000} kB. Weniger Pinselstriche oder „Vereinfachen“ helfen.`); return out;
}
export const shape: Shape<ObjectsData> = {
  id: 'objects', title: 'Gegenstände', empty: () => ({ objects: {} }),
  check(raw) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return fail('Die Gegenstände sind unlesbar.'); const given = Object.entries(plain((raw as { objects?: unknown }).objects, 'Gegenstände')), out: ObjectsData = { objects: {} }, taken = new Set<string>();
    if (given.length > LIMITS.objects) return fail(`${given.length} Gegenstände sind zu viele, erlaubt sind ${LIMITS.objects}.`);
    for (const [id, v] of given) { if (!ID.test(id)) return fail(`„${id.slice(0, 40)}“ ist keine gültige Kennung für einen Gegenstand.`); const d = checkObject(v, id); if (d.of) { if (taken.has(d.of)) return fail(`„${d.of}“ wird zweimal ersetzt.`); taken.add(d.of); } out.objects[id] = d; }
    const size = JSON.stringify(out).length; if (size > LIMITS.all) return fail(`Alle Gegenstände zusammen sind mit ${Math.round(size / 1000)} kB zu groß, erlaubt sind ${LIMITS.all / 1000} kB.`); return out;
  },
  count: (d) => Object.keys(d.objects).length,
};
/** Kennung aus einem Namen, noch nicht vergeben */
export function newObjectId(name: string, taken: (id: string) => boolean): string {
  const base = (name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'gegenstand').padEnd(3, '_'); let id = base; for (let n = 2; taken(id); n++) id = `${base}_${n}`; return id;
}
