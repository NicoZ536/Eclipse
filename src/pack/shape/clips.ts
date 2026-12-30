import type { Shape } from '../section';
import { type Key, checkKeys } from './keys';
import { isKept } from './kept';
import { type PartTrack, checkTracks, forbiddenParts } from './parts';

/** Animierbare Eigenschaften und wie viele Teilwerte jede hat. Winkel in Grad, Längen in Metern, Farben 0..1. */
export const PROPS = {
  rot: { n: 3, label: 'Drehung', parts: ['X', 'Y', 'Z'], unit: '°', rest: [0, 0, 0] },
  pos: { n: 3, label: 'Position', parts: ['X', 'Y', 'Z'], unit: ' m', rest: [0, 0, 0] },
  scale: { n: 1, label: 'Größe', parts: ['Größe'], unit: '×', rest: [1] },
  color: { n: 4, label: 'Farbe', parts: ['Rot', 'Grün', 'Blau', 'Stärke'], unit: '', rest: [1, 0.85, 0.4, 0] },
  opacity: { n: 1, label: 'Deckkraft', parts: ['Deckkraft'], unit: '', rest: [1] },
  visible: { n: 1, label: 'Sichtbar', parts: ['Sichtbar'], unit: '', rest: [1] },
  fov: { n: 1, label: 'Bildwinkel', parts: ['Winkel'], unit: '°', rest: [0] },
  roll: { n: 1, label: 'Neigung', parts: ['Neigung'], unit: '°', rest: [0] },
} as const satisfies Record<string, { n: number; label: string; parts: readonly string[]; unit: string; rest: readonly number[] }>;
export type Prop = keyof typeof PROPS;

/** Eine Eigenschaft eines Knochens; `bone` leer = die ganze Figur, das Objekt oder die Kamera */
export interface Track { bone: string; prop: Prop; keys: Key[]; mute?: boolean; lock?: boolean }
export type EventKind = 'sound' | 'step' | 'hit' | 'effect' | 'note';
export const EVENT_NAMES: Record<EventKind, string> = { sound: 'Klang', step: 'Schritt', hit: 'Schlag', effect: 'Effekt', note: 'Notiz' };
/** Ereignis auf der Zeitleiste. `hit` schüttelt das Bild und lässt Funken fliegen; den Schaden selbst bestimmt die Spielregel. */
export interface ClipEvent { id: string; t: number; kind: EventKind; /** Klang, Effekt oder Text */ name?: string; gain?: number; rate?: number }
/**
 * Wofür ein Clip da ist.
 * figure: `move` nennt die Bewegung der Figur, auf der er liegt: `clip:attack1`, `act:at_gore`, `idle`, `gait` (Gehen und Laufen), `walk`, `run` oder `sprint` für nur eine Gangart, `always`. Ohne `move` läuft er nur auf Zuruf (Film, Vorschau, Skript).
 * object: ein Objekt der Karte (`thing:<Art>` für jede Truhe, jeden Schrein …, `node:<Kennung>` für ein Objekt des Szenen-Editors). camera: die Spielkamera.
 */
export type ClipTarget = { kind: 'figure'; figure: string; move?: string; /** nur diese Fassung der Bewegung (ab 0) */ take?: number } | { kind: 'object'; object: string; when: When } | { kind: 'camera'; when: When };
/** Auslöser für Objekte und Kamera */
export type When = { on: 'always' } | { on: 'near'; radius: number } | { on: 'move'; figure: string; move: string } | { on: 'call' };
export interface ClipDoc {
  name: string; target: ClipTarget; /** layer: Abweichung von der berechneten Haltung · full: ersetzt sie */ mode: 'layer' | 'full';
  /** `sec`: Schlüssel in Sekunden · `move`: in Clipzeit der Bewegung (0..3 Ausholen, Schlag, Ausklang, sonst 0..1), damit Treffer bei jedem Tempo sitzen · `gait`: 0..1 über einen Doppelschritt */ clock: 'sec' | 'move' | 'gait';
  /** Länge in der Einheit von `clock` */ dur: number; fps: number; loop: boolean; /** Ein- und Ausblenden (s) */ fadeIn: number; fadeOut: number;
  /** Knochen (Füße, Hände), die ihren berechneten Ort behalten, während der Rest sich ändert */ pin: string[];
  tracks: Track[]; events: ClipEvent[];
  /** Namen der Haltungen auf der Zeitleiste */ poses?: PoseMark[]; /** Stärke gegenüber der berechneten Bewegung, 0..1; ohne Angabe 1 */ weight?: number; /** Zusätze über der Bewegung, der Reihe nach */ layers?: ClipLayer[]; /** Teile, die ihren eigenen Weg gehen: Schwert, Hut, Umhang … Zeiten in der Einheit von `clock` */ parts?: PartTrack[];
}
/** Benannte Haltung auf der Zeitleiste */ export interface PoseMark { t: number; name: string }
/** Zusatz über einer Bewegung: Seine Spuren sind Abweichungen und wirken mit `weight` */ export interface ClipLayer { id: string; name: string; weight: number; mute?: boolean; tracks: Track[] }
/** Haltung aus der Bibliothek: örtliche Drehung und Lage je Knochen; `img` ist ein kleines Bild davon */
export interface PoseDoc { name: string; /** Figur, an der sie entstand */ figure: string; bones: Record<string, { rot?: number[]; pos?: number[] }>; img?: string }
export interface ClipData { /** Haltungsbibliothek */ library?: Record<string, PoseDoc>; clips: Record<string, ClipDoc>; /** eigene Anzeigenamen für vorhandene Bewegungen: `<Figur>/<Bewegung>` */ names: Record<string, string> }

export const blankClip = (name: string, target: ClipTarget): ClipDoc => ({ name, target, mode: 'full', clock: 'sec', dur: 2, fps: 30, loop: true, fadeIn: 0.15, fadeOut: 0.2, pin: [], tracks: [], events: [] });

/** Kuschel und Gizmo: Ihnen stößt nie etwas zu. Auf ihnen liegen nur friedliche Bewegungen. */
export const isCat = (figure: string) => /(^|_)cat_|kuschel|gizmo/i.test(figure);
const HARM = /death|downed|stagger|stun|hit|spawn|freeze/i;
/** Verständlicher Grund, warum das nicht geht, sonst null */
export function forbidden(d: Pick<ClipDoc, 'target' | 'events' | 'tracks'> & Pick<Partial<ClipDoc>, 'parts'>): string | null {
  if (d.target.kind === 'object' && isKept(d.target.object.replace(/^thing:/, ''))) return 'Kuschel, Gizmo und ihr Holzschild bleiben, wie sie sind.';
  const t = d.target, figure = t.kind === 'figure' ? t.figure : t.kind !== 'object' && t.when.on === 'move' ? t.when.figure : ''; if (!isCat(figure)) return null; if (t.kind === 'figure' && HARM.test(t.move ?? '')) return 'Den Katern stößt nichts zu: Diese Bewegung gibt es für sie nicht.'; if (d.events.some((e) => e.kind === 'hit')) return 'Den Katern stößt nichts zu: Schläge gibt es bei ihnen nicht.'; return forbiddenParts(figure, d.parts);
}

const text = (x: unknown, where: string, max = 120): string => { if (typeof x !== 'string' || x.length > max) throw new Error(`${where}: Hier wird Text erwartet.`); return x; }, num = (x: unknown, where: string, lo: number, hi: number): number => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`${where}: Hier wird eine Zahl erwartet.`); return Math.min(hi, Math.max(lo, x)); }, one = <T extends string>(x: unknown, l: readonly T[], where: string): T => { if (x === undefined) throw new Error(`${where}: Eine Angabe fehlt (möglich sind ${l.join(', ')}).`); if (!l.includes(x as T)) throw new Error(`${where}: „${String(x)}“ ist hier nicht möglich.`); return x as T; };
function checkWhen(raw: unknown, where: string): When { const w = raw as Partial<{ on: string; radius: number; figure: string; move: string }> | null, on = one(w?.on, ['always', 'near', 'move', 'call'] as const, where); return on === 'near' ? { on, radius: num(w!.radius, where, 0.5, 60) } : on === 'move' ? { on, figure: text(w!.figure, where), move: text(w!.move, where) } : { on }; }
export function checkClip(raw: unknown, where = 'Animation'): ClipDoc {
  const d = raw as Partial<ClipDoc> | null; if (!d || typeof d !== 'object') throw new Error(`${where}: Das ist keine Animation.`); const name = text(d.name, where), at = `${where} „${name}“`, t = d.target as unknown as Record<string, unknown> | undefined, kind = one(t?.kind, ['figure', 'object', 'camera'] as const, at);
  const target: ClipTarget = kind === 'figure' ? { kind, figure: text(t!.figure, at), ...(t!.move === undefined ? {} : { move: text(t!.move, at) }), ...(t!.take === undefined ? {} : { take: Math.round(num(t!.take, at, 0, 99)) }) } : kind === 'object' ? { kind, object: text(t!.object, at), when: checkWhen(t!.when, at) } : { kind, when: checkWhen(t!.when, at) };
  if (!Array.isArray(d.tracks)) throw new Error(`${at}: Die Spuren fehlen.`); const readTracks = (l: readonly Track[]): Track[] => l.map((q): Track => { const prop = one(q?.prop, Object.keys(PROPS) as Prop[], at), bone = text(q.bone, at); return { bone, prop, keys: checkKeys(q.keys, PROPS[prop].n, `${at}, ${bone || PROPS[prop].label}`), ...(q.mute ? { mute: true } : {}), ...(q.lock ? { lock: true } : {}) }; }), tracks = readTracks(d.tracks);
  const layers = (Array.isArray(d.layers) ? d.layers : []).map((l, i): ClipLayer => { if (!Array.isArray(l?.tracks)) throw new Error(`${at}: Die Spuren einer Ebene fehlen.`); return { id: typeof l.id === 'string' ? l.id : `l${i}`, name: text(l.name, at), weight: num(l.weight ?? 1, at, 0, 1), ...(l.mute ? { mute: true } : {}), tracks: readTracks(l.tracks) }; }), poses = (Array.isArray(d.poses) ? d.poses : []).map((x): PoseMark => ({ t: num(x?.t, at, 0, 3600), name: text(x.name, at, 60) }));
  const events = (Array.isArray(d.events) ? d.events : []).map((e, i): ClipEvent => ({ id: typeof e?.id === 'string' ? e.id : `e${i}`, t: num(e?.t, at, 0, 3600), kind: one(e?.kind, Object.keys(EVENT_NAMES) as EventKind[], at), ...(e.name === undefined ? {} : { name: text(e.name, at) }), ...(e.gain === undefined ? {} : { gain: num(e.gain, at, 0, 4) }), ...(e.rate === undefined ? {} : { rate: num(e.rate, at, 0.1, 4) }) }));
  const out: ClipDoc = { name, target, mode: one(d.mode ?? 'full', ['layer', 'full'] as const, at), clock: one(d.clock ?? 'sec', ['sec', 'move', 'gait'] as const, at), dur: num(d.dur ?? 1, at, 0.02, 3600), fps: num(d.fps ?? 30, at, 1, 240), loop: !!d.loop, fadeIn: num(d.fadeIn ?? 0, at, 0, 10), fadeOut: num(d.fadeOut ?? 0, at, 0, 10), pin: Array.isArray(d.pin) ? d.pin.map((p) => text(p, at)) : [], tracks, events, ...(poses.length ? { poses } : {}), ...(d.weight === undefined ? {} : { weight: num(d.weight, at, 0, 1) }), ...(layers.length ? { layers } : {}), ...(Array.isArray(d.parts) && d.parts.length ? { parts: checkTracks(d.parts, at) } : {}) };
  const why = forbidden(out); if (why) throw new Error(`${at}: ${why}`); return out;
}
/** Größte Länge eines Bibliotheksbilds: Es reist mit dem Projekt */ export const IMAGE_MAX = 24_000;
export function checkPose(raw: unknown): PoseDoc {
  const d = raw as Partial<PoseDoc> | null, name = text(d?.name, 'Haltung'), at = `Haltung „${name}“`; if (!d!.bones || typeof d!.bones !== 'object') throw new Error(`${at}: Die Knochen fehlen.`); const three = (x: unknown) => { if (!Array.isArray(x) || x.length !== 3) throw new Error(`${at}: Ein Knochen braucht drei Werte.`); return x.map((v) => num(v, at, -1e5, 1e5)); };
  const bones = Object.fromEntries(Object.entries(d!.bones).map(([b, x]) => [text(b, at), { ...(x?.rot ? { rot: three(x.rot) } : {}), ...(x?.pos ? { pos: three(x.pos) } : {}) }])); /* Nur eingebettete Bilder: Eine Adresse von außen lüde der Browser beim Öffnen des Projekts */ const img = typeof d!.img === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d!.img) && d!.img.length <= IMAGE_MAX ? d!.img : undefined; return { name, figure: text(d!.figure, at), bones, ...(img ? { img } : {}) };
}
export const shape: Shape<ClipData> = {
  id: 'clips', title: 'Animationen', empty: () => ({ clips: {}, names: {} }),
  check(raw) { const d = raw as Partial<ClipData> | null; if (!d || typeof d !== 'object') throw new Error('Das sind keine Animationen.'); return { clips: Object.fromEntries(Object.entries(d.clips ?? {}).map(([id, c]) => [id, checkClip(c)])), names: Object.fromEntries(Object.entries(d.names ?? {}).map(([k, v]) => [k, text(v, 'Namen')])), ...(d.library && Object.keys(d.library).length ? { library: Object.fromEntries(Object.entries(d.library).map(([k, v]) => [k, checkPose(v)])) } : {}) }; },
  count: (d) => Object.keys(d.clips).length + Object.keys(d.names).length + Object.keys(d.library ?? {}).length,
};
