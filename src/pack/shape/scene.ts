import type { Shape } from '../section';
import { GATE_PARAMS, ROOM_PARAMS, THING_PARAMS } from './things';

/**
 * Abschnitt `scene`: Änderungen an der Karte, nach Szene getrennt. Reine Daten samt der Rechnungen, die Editor und Spiel gleich machen müssen.
 *
 * Karten entstehen aus Gebiet, Auftrag und Startwert. Eine Szene heißt deshalb `woods`, `woods/woods.fog` (jede Karte davon) oder `woods/woods.fog#7` (nur Startwert 7);
 * beides gilt zusammen, das Genauere zuletzt. Dinge der Karte erkennt man an Art und Lage: `prop:tree_pine@12.50,40.25`.
 */
export type Vec = [x: number, y: number, z: number];
export type Value = string | number | boolean | null;
export type MadeKind = 'empty' | 'prop' | 'shape' | 'light' | 'camera' | 'trigger' | 'collider' | 'spawn' | 'sound' | 'particles' | 'waypoint' | 'path' | /** Benutzbares: Truhe, Schrein, Schalter … (things.ts) */ 'thing' | 'gate' | 'room';
/** Selbst erstelltes Objekt. `rot` in Grad; `p` sind die Eigenschaften seiner Art (MADE). */
export interface Made { kind: MadeKind; at: Vec; rot: Vec; size: Vec; p: Record<string, Value>; /** hängt an einem Ort, den jede Karte hat (`start`, `boss`, `r3`), statt an festen Koordinaten */ anchor?: string; /** wo dieser Ort beim Bearbeiten lag */ from?: [x: number, z: number] }
/** Eigene Angaben zu jedem Objekt, auch zu denen der Karte */
export interface About { name?: string; parent?: string; locked?: boolean; /** unsichtbar, hält aber weiter auf */ hidden?: boolean; /** gar nicht da */ off?: boolean; tags?: string[]; layer?: string; /** Teil einer Vorlage; `own` = Änderungen gelten nur hier */ link?: { t: string; part: string; own?: true } }
/** Vorlage: Objekte, die an vielen Stellen gleich vorkommen. Lage der Teile bezogen auf den Kopf (`ROOT`), der selbst im Ursprung steht. Das Spiel braucht sie nicht: Jede Stelle steht vollständig in `made`, der Editor hält sie gleich. */
export interface TemplatePart { m: Made; name?: string; parent?: string }
export interface Template { name: string; parts: Record<string, TemplatePart> }
export const ROOT = 'kopf';
/** Eigene leere Karte: ersetzt die gewürfelte ganz */
export interface Blank { title: string; w: number; h: number; /** GROUND */ ground: number; /** SOLID, was die Fläche umgibt */ fill: number; /** Halbmesser des Startraums; 0 = die ganze Fläche ist offen */ room: number }
export interface SceneEdits { blank?: Blank; /** ref → geänderte Werte eines Dings der Karte */ changed: Record<string, Record<string, Value>>; made: Record<string, Made>; about: Record<string, About> }
export interface SceneData { scenes: Record<string, SceneEdits>; /** Ebenen: gelten für alle Szenen */ layers: Record<string, { hidden?: boolean; locked?: boolean }>; templates?: Record<string, Template> }

export const emptyEdits = (): SceneEdits => ({ changed: {}, made: {}, about: {} });
export interface SceneSpec { regionId: string; seed: number; scene?: string; quest?: { id: string } }
/** Kennung der Szene; mit `seed` nur für genau diese Karte */
export const sceneKey = (s: SceneSpec, seed = false): string => `${s.regionId}${s.scene ? `:${s.scene}` : ''}${s.quest ? `/${s.quest.id}` : ''}${seed && s.regionId !== 'hub' ? `#${s.seed}` : ''}`;
/** Beide Kennungen, die für eine Karte gelten, das Genauere zuletzt. Die Zuflucht ist immer dieselbe Karte. */
export const keysOf = (s: SceneSpec): string[] => [...new Set([sceneKey(s), sceneKey(s, true)])];

/** Schlüssel eines Dings der Karte aus Art und ursprünglicher Lage; Doppelte zählen durch. */
export function keysFor<T extends { x: number; z: number }>(list: readonly T[], kind: (v: T) => string): string[] {
  const seen = new Map<string, number>(); return list.map((v) => { const k = `${kind(v)}@${v.x.toFixed(2)},${v.z.toFixed(2)}`, n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return n > 1 ? `${k}~${n}` : k; });
}

// ---------------------------------------------------------------- Arten eigener Objekte
export type ParamType = 'number' | 'text' | 'bool' | 'select' | 'color' | /** Auswahl aus dem Spiel oder der Szene */ 'enemy' | 'elite' | 'sound' | 'loop' | 'model' | /** eigener Effekt */ 'effect' | 'propKind' | 'spawn' | 'gate' | 'camera' | 'path' | 'place' | 'event' | 'trigger' | 'lever' | 'key' | 'room' | /** Baustein für Räume */ 'module' | /** Raum am anderen Ende des Durchgangs */ 'link';
export interface Param { key: string; label: string; type: ParamType; of: Value; group?: string; hint?: string; unit?: string; min?: number; max?: number; step?: number; slider?: boolean; options?: readonly (readonly [value: string, label: string])[]; /** nur zeigen, wenn eine andere Angabe diesen Wert hat */ when?: readonly [key: string, ...values: Value[]] }
export interface Kind { title: string; icon: string; branch: string; move: string; rotate: string; scale: 'none' | 'uniform' | 'free'; size: Vec; /** Höhe beim Erstellen */ y: number; /** Kurzbeschreibung für Menü und Tooltip */ hint: string; params: readonly Param[] }
const num = (key: string, label: string, of: number, min: number, max: number, more: Partial<Param> = {}): Param => ({ key, label, type: 'number', of, min, max, step: 0.1, ...more });
/** Wert, der ohne Angabe wie im Spiel bleibt */ const own = (key: string, label: string, min: number, max: number, more: Partial<Param>): Param => ({ key, label, type: 'number', of: null, min, max, step: 0.1, group: 'Werte', hint: 'Gilt für jeden Gegner dieses Spawnpunkts. Leer = wie die Art', ...more });
export const FORMS = [['box', 'Würfel'], ['sphere', 'Kugel'], ['cylinder', 'Zylinder'], ['cone', 'Kegel'], ['wedge', 'Rampe'], ['plane', 'Fläche']] as const;
/** Form eines Grundkörpers mit eigenem Netz: Die Datei steht in `file`, `size` ist seine Größe in Metern. */ export const MODEL_FORM = 'model';
/** Verweis auf ein Netz im Format des Spiels: eingeführt oder aus dem Bestand */ export const isModelRef = (v: unknown): v is string => typeof v === 'string' && /^(asset:[a-z0-9][a-z0-9_-]{2,47}|src\/render\/imported\/(data|close)\/[\w#-]{1,80}\.bin)$/.test(v);
const BASIC = ['form', ...FORMS.map(([id]) => id)] as const;
export const PARTICLES = [['embers', 'Glut'], ['sparks', 'Funken'], ['smoke', 'Rauch'], ['dust', 'Staub'], ['fireflies', 'Glühwürmchen'], ['leaves', 'Blätter'], ['snow', 'Schnee'], ['bubbles', 'Blasen']] as const;
/** Partikel eines eigenen Effekts (Abschnitt `effects`) statt einer der Arten oben */ export const OWN_EFFECT = 'own';
const DRIFTING = ['style', ...PARTICLES.map(([id]) => id)] as const;
export const MADE: Record<MadeKind, Kind> = {
  empty: { title: 'Gruppe', icon: 'folder', branch: 'helpers', move: 'xyz', rotate: 'y', scale: 'uniform', size: [1, 1, 1], y: 0, hint: 'Leeres Objekt; was man daran hängt, bewegt sich mit', params: [] },
  prop: { title: 'Requisite', icon: 'cube', branch: 'decorations', move: 'xz', rotate: 'y', scale: 'uniform', size: [1, 1, 1], y: 0, hint: 'Baum, Kiste, Mauer, Gebäude …', params: [{ key: 'kind', label: 'Art', type: 'propKind', of: 'crate' }, num('variant', 'Spielart', 0, 0, 1023, { step: 1 }), num('collide', 'Platzbedarf', 0.5, 0, 12, { unit: 'm', step: 0.05, hint: '0 = man kann hindurchgehen' }), { key: 'glow', label: 'Eigenes Licht', type: 'bool', of: true, hint: 'Fackeln, Laternen und Kristalle leuchten von selbst' }] },
  shape: { title: 'Grundkörper', icon: 'cube', branch: 'decorations', move: 'xyz', rotate: 'xyz', scale: 'free', size: [1, 1, 1], y: 0.5, hint: 'Einfacher Körper in jeder Größe und Farbe', params: [{ key: 'form', label: 'Form', type: 'select', of: 'box', options: [...FORMS, [MODEL_FORM, 'Eigenes Modell']] }, { key: 'file', label: 'Modell', type: 'model', of: '', when: ['form', MODEL_FORM], hint: 'Neue kommen aus „Dateien“: GLB einführen und ins Bild ziehen' }, { key: 'color', label: 'Farbe', type: 'color', of: '#b8a688', when: BASIC }, num('glow', 'Leuchten', 0, 0, 1, { slider: true, step: 0.01, when: BASIC }), num('gloss', 'Glanz', 0, 0, 1, { slider: true, step: 0.01, when: BASIC }), { key: 'solid', label: 'Hält auf', type: 'bool', of: true, hint: 'Figuren und Geschosse stoßen daran' }] },
  light: { title: 'Licht', icon: 'light', branch: 'lights', move: 'xyz', rotate: 'xyz', scale: 'none', size: [1, 1, 1], y: 2, hint: 'Punktlicht, Scheinwerfer oder Sonnenlicht', params: [{ key: 'type', label: 'Art', type: 'select', of: 'point', options: [['point', 'Punktlicht'], ['spot', 'Scheinwerfer'], ['sun', 'Richtungslicht']] }, { key: 'color', label: 'Farbe', type: 'color', of: '#ffb04a' }, num('intensity', 'Stärke', 14, 0, 80, { slider: true, step: 0.5 }), num('range', 'Reichweite', 10, 1, 60, { unit: 'm', step: 0.5, when: ['type', 'point', 'spot'] }), num('flicker', 'Flackern', 0.05, 0, 1, { slider: true, step: 0.01, when: ['type', 'point'] }), num('angle', 'Öffnung', 40, 5, 160, { unit: '°', step: 1, when: ['type', 'spot'] }), num('soft', 'Weicher Rand', 0.4, 0, 1, { slider: true, step: 0.01, when: ['type', 'spot'] })] },
  camera: { title: 'Kamera', icon: 'camera', branch: 'cameras', move: 'xyz', rotate: 'xy', scale: 'none', size: [1, 1, 1], y: 8, hint: 'Blickwinkel zum Durchsehen; Auslöser können darauf umschalten', params: [num('fov', 'Bildwinkel', 35, 10, 100, { unit: '°', step: 1, slider: true })] },
  trigger: { title: 'Auslöser', icon: 'trigger', branch: 'triggers', move: 'xyz', rotate: 'y', scale: 'free', size: [4, 3, 4], y: 0, hint: 'Bereich, der beim Betreten etwas geschehen lässt', params: [
    { key: 'form', label: 'Form', type: 'select', of: 'circle', options: [['circle', 'Kreis'], ['box', 'Rechteck']] }, { key: 'who', label: 'Reagiert auf', type: 'select', of: 'players', options: [['players', 'Spieler'], ['heroes', 'Spieler und Begleiter'], ['foes', 'Gegner']] }, { key: 'on', label: 'Wann', type: 'select', of: 'enter', options: [['enter', 'Beim Betreten'], ['leave', 'Beim Verlassen'], ['stay', 'Solange jemand darin steht']] },
    num('times', 'Wie oft', 1, 0, 999, { step: 1, hint: '0 = beliebig oft' }), num('delay', 'Verzögerung', 0, 0, 60, { unit: 's' }), num('every', 'Abstand', 1, 0.1, 60, { unit: 's', hint: 'Mindestzeit zwischen zwei Auslösungen' }),
    { key: 'text', label: 'Meldung', type: 'text', of: '', group: 'Dann: Meldung' }, { key: 'tone', label: 'Tonfall', type: 'select', of: 'info', group: 'Dann: Meldung', options: [['info', 'Hinweis'], ['good', 'Gut'], ['bad', 'Warnung'], ['epic', 'Großer Moment']] },
    { key: 'spawn', label: 'Spawnpunkt starten', type: 'spawn', of: null, group: 'Dann: Welt' }, { key: 'gate', label: 'Tor oder Truhe', type: 'gate', of: null, group: 'Dann: Welt' }, { key: 'gateDo', label: 'Das soll', type: 'select', of: 'open', group: 'Dann: Welt', options: [['open', 'sich öffnen'], ['close', 'sich schließen'], ['toggle', 'wechseln']] },
    num('heal', 'Heilen', 0, 0, 100, { unit: '%', step: 1, group: 'Dann: Figuren', hint: 'Anteil des höchsten Lebens' }), num('hurt', 'Schaden', 0, 0, 100, { unit: '%', step: 1, group: 'Dann: Figuren', hint: 'Anteil des höchsten Lebens' }), { key: 'to', label: 'Versetzen nach', type: 'place', of: null, group: 'Dann: Figuren' },
    { key: 'sound', label: 'Klang', type: 'sound', of: '', group: 'Dann: Bild und Klang' }, { key: 'camera', label: 'Kamera zeigen', type: 'camera', of: null, group: 'Dann: Bild und Klang' }, num('shot', 'Dauer', 3, 0.2, 60, { unit: 's', group: 'Dann: Bild und Klang' }), num('shake', 'Erschütterung', 0, 0, 1, { slider: true, step: 0.05, group: 'Dann: Bild und Klang' })] },
  collider: { title: 'Kollisionskörper', icon: 'physics', branch: 'helpers', move: 'xz', rotate: 'y', scale: 'free', size: [2, 2, 2], y: 0, hint: 'Unsichtbare Sperre', params: [{ key: 'form', label: 'Form', type: 'select', of: 'box', options: [['box', 'Rechteck'], ['circle', 'Kreis']] }, { key: 'cover', label: 'Hält Geschosse auf', type: 'bool', of: true }] },
  spawn: { title: 'Spawnpunkt', icon: 'spawn', branch: 'triggers', move: 'xz', rotate: 'y', scale: 'none', size: [1, 1, 1], y: 0, hint: 'Hier erscheinen Gegner, auf Wunsch in Wellen', params: [
    { key: 'enemy', label: 'Gegner', type: 'enemy', of: '' }, num('count', 'Anzahl', 3, 1, 24, { step: 1 }), num('radius', 'Streuung', 2.5, 0, 20, { unit: 'm' }), num('level', 'Level', 0, 0, 100, { step: 1, hint: '0 = Level des Gebiets' }), { key: 'elite', label: 'Elite', type: 'elite', of: '' },
    own('hp', 'Leben', 1, 10_000_000, { step: 1 }), own('power', 'Schaden', 0, 100_000, { step: 1 }), own('speed', 'Tempo', 0, 40, { unit: 'm/s' }), own('armor', 'Rüstung', 0, 100_000, { step: 1 }),
    { key: 'when', label: 'Wann', type: 'select', of: 'start', group: 'Ablauf', options: [['start', 'Von Anfang an'], ['near', 'Wenn jemand näher kommt'], ['trigger', 'Durch einen Auslöser'], ['after', 'Nach einem anderen Spawnpunkt']] }, num('near', 'Entfernung', 14, 1, 80, { unit: 'm', step: 1, group: 'Ablauf', when: ['when', 'near'] }), { key: 'after', label: 'Nach', type: 'spawn', of: null, group: 'Ablauf', when: ['when', 'after'] },
    num('waves', 'Wellen', 1, 1, 50, { step: 1, group: 'Ablauf' }), num('pause', 'Pause zwischen Wellen', 3, 0, 120, { unit: 's', group: 'Ablauf' }), { key: 'path', label: 'Läuft den Pfad', type: 'path', of: null, group: 'Ablauf', hint: 'Streife, bis ein Held auffällt' }] },
  sound: { title: 'Klangquelle', icon: 'audio', branch: 'audio', move: 'xyz', rotate: '', scale: 'none', size: [1, 1, 1], y: 1, hint: 'Klang an einer Stelle: durchgehend oder in Abständen', params: [{ key: 'name', label: 'Klang', type: 'loop', of: 'em_fire' }, num('db', 'Lautstärke', 0, -30, 12, { unit: 'dB', step: 0.5, slider: true }), num('range', 'Hörweite', 14, 1, 60, { unit: 'm', step: 0.5 }), num('rate', 'Tempo', 1, 0.5, 2, { unit: '×', step: 0.05 }), num('every', 'Alle', 0, 0, 600, { unit: 's', step: 0.5, hint: '0 = durchgehend, sonst einmal in diesem Abstand' })] },
  particles: { title: 'Partikel', icon: 'effect', branch: 'effects', move: 'xyz', rotate: 'y', scale: 'free', size: [2, 1, 2], y: 0.5, hint: 'Glut, Staub, Nebel, Blätter …', params: [{ key: 'style', label: 'Art', type: 'select', of: 'embers', options: [...PARTICLES, [OWN_EFFECT, 'Eigener Effekt']] }, { key: 'effect', label: 'Effekt', type: 'effect', of: '', when: ['style', OWN_EFFECT], hint: 'Eigene Effekte entstehen im Fenster „Effekte“' }, num('scale', 'Größe', 1, 0.2, 5, { unit: '×', step: 0.05, slider: true, when: ['style', OWN_EFFECT] }), num('pause', 'Pause dazwischen', 0, 0, 120, { unit: 's', when: ['style', OWN_EFFECT], hint: '0 = geht ohne Lücke weiter' }), { key: 'color', label: 'Farbe', type: 'color', of: '#ff9a3c', when: DRIFTING }, num('count', 'Menge', 60, 1, 400, { step: 1, slider: true, when: DRIFTING }), num('dot', 'Größe', 0.06, 0.02, 3, { unit: 'm', step: 0.01, when: DRIFTING }), num('life', 'Lebensdauer', 3, 0.3, 20, { unit: 's', when: DRIFTING }), num('rise', 'Steigen', 0.8, -4, 6, { unit: 'm/s', hint: 'Negativ = fallen', when: DRIFTING }), num('drift', 'Wind', 0.3, 0, 4, { unit: 'm/s', when: DRIFTING })] },
  waypoint: { title: 'Wegpunkt', icon: 'pin', branch: 'helpers', move: 'xz', rotate: '', scale: 'none', size: [1, 1, 1], y: 0, hint: 'Station eines Pfads', params: [num('order', 'Reihenfolge', 0, 0, 999, { step: 1 }), num('wait', 'Warten', 0, 0, 60, { unit: 's' })] },
  path: { title: 'Pfad', icon: 'link', branch: 'helpers', move: 'xz', rotate: 'y', scale: 'uniform', size: [1, 1, 1], y: 0, hint: 'Weg aus Wegpunkten, dem Gegner folgen', params: [{ key: 'loop', label: 'Am Ende', type: 'select', of: 'circle', options: [['circle', 'von vorn'], ['back', 'zurück']] }] },
  thing: { title: 'Benutzbares', icon: 'chest', branch: 'triggers', move: 'xz', rotate: 'y', scale: 'none', size: [1, 1, 1], y: 0, hint: 'Truhe, Schrein, Händler, Schalter, Schlüssel …', params: THING_PARAMS },
  gate: { title: 'Tor', icon: 'lock', branch: 'buildings', move: 'xz', rotate: 'y', scale: 'none', size: [1, 1, 1], y: 0, hint: 'Sperrt einen Weg, bis seine Bedingung erfüllt ist', params: GATE_PARAMS },
  room: { title: 'Raum', icon: 'grid', branch: 'terrain', move: 'xz', rotate: 'y', scale: 'free', size: [18, 1, 18], y: 0, hint: 'Neue begehbare Fläche mit Durchgang, eingerichtet wie im Gebiet', params: ROOM_PARAMS },
};
export function make(kind: MadeKind, at: Vec, p: Record<string, Value> = {}, more: Partial<Made> = {}): Made { const k = MADE[kind]; return { kind, at: [at[0], at[1] + (p.style === OWN_EFFECT ? 0 /* bringt seine Höhen selbst mit */ : k.y), at[2]], rot: [0, 0, 0], size: [...k.size], p: { ...Object.fromEntries(k.params.map((q) => [q.key, q.of])), ...p }, ...more }; }

// ---------------------------------------------------------------- Rechnungen
/** Zustand samt allem, was von übergeordneten Objekten und Ebenen kommt */
export interface State { hidden: boolean; off: boolean; locked: boolean }
/** Fasst die Angaben mehrerer Kennungen zusammen, das Spätere gewinnt je Feld. */
export function merge(list: readonly (SceneEdits | undefined)[]): SceneEdits {
  const out = emptyEdits(); for (const e of list) { if (!e) continue; if (e.blank) out.blank = e.blank; for (const [r, c] of Object.entries(e.changed)) out.changed[r] = { ...out.changed[r], ...c }; Object.assign(out.made, e.made); for (const [r, a] of Object.entries(e.about)) out.about[r] = { ...out.about[r], ...a }; } return out;
}
export const editsOf = (d: Readonly<SceneData>, s: SceneSpec): SceneEdits => merge(keysOf(s).map((k) => d.scenes[k]));
export function stateOf(e: SceneEdits, layers: SceneData['layers'], ref: string): State {
  const s: State = { hidden: false, off: false, locked: false }, seen = new Set<string>(); for (let r: string | undefined = ref; r && !seen.has(r); r = e.about[r]?.parent) { seen.add(r); const a = e.about[r]; if (!a) continue; const l = a.layer ? layers[a.layer] : undefined; s.hidden ||= !!a.hidden || !!l?.hidden; s.off ||= !!a.off; s.locked ||= !!a.locked || !!l?.locked; } return s;
}
/** Kinder je übergeordnetem Objekt */
export function childrenOf(e: SceneEdits): Map<string, string[]> { const m = new Map<string, string[]>(); for (const [r, a] of Object.entries(e.about)) if (a.parent) { const l = m.get(a.parent); if (l) l.push(r); else m.set(a.parent, [r]); } return m; }
export function below(kids: Map<string, string[]>, ref: string): string[] { const out: string[] = [], seen = new Set([ref]), walk = (r: string) => { for (const k of kids.get(r) ?? []) if (!seen.has(k)) { seen.add(k); out.push(k); walk(k); } }; walk(ref); return out; }
/** Wegpunkte eines Pfads in ihrer Reihenfolge */
export function stationsOf(e: SceneEdits, path: string): string[] { return Object.keys(e.made).filter((id) => e.made[id]!.kind === 'waypoint' && e.about[`made:${id}`]?.parent === path).sort((a, b) => Number(e.made[a]!.p.order ?? 0) - Number(e.made[b]!.p.order ?? 0) || (a < b ? -1 : 1)); }

// ---------------------------------------------------------------- Eigene Karten
/** Startwerte ab hier gehören eigenen Karten; gewürfelte liegen darunter */ export const OWN_SEED = 900_000_000;
export const SMALLEST = 24, LARGEST = 240;
const between = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(v)));
/** Bringt die Angaben in den erlaubten Bereich */
export const blankOf = (b: Partial<Blank>): Blank => ({ title: (b.title ?? '').trim().slice(0, 80) || 'Testgelände', w: between(b.w ?? 80, SMALLEST, LARGEST), h: between(b.h ?? 80, SMALLEST, LARGEST), ground: between(b.ground ?? 0, 0, 15), fill: between(b.fill ?? 2, 1, 7), room: Math.max(0, Math.min(100, b.room ?? 0)) });
/** Alle eigenen Karten eines Projekts */
export const blanksOf = (d: Readonly<SceneData>): { key: string; region: string; seed: number; blank: Blank }[] => Object.entries(d.scenes).flatMap(([key, e]) => { const m = e.blank && /^([a-z]+)#(\d+)$/.exec(key); return m ? [{ key, region: m[1]!, seed: Number(m[2]), blank: e.blank! }] : []; });

// ---------------------------------------------------------------- Prüfung
const plain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const value = (v: unknown) => v === null || typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)), vec = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
const fail = (t: string): never => { throw new Error(t); };
/**
 * Grenzen für fremde Dateien. Die Felder im Editor halten sie ohnehin ein; ohne sie genügte eine Zahl wie 1e12, um Kartenbau, Kollisionsraster oder Wellen endlos rechnen zu lassen.
 * Zu große Werte rücken an die Grenze, zu viele Objekte lehnt die Prüfung ab.
 */
type Range = readonly [min: number, max: number];
const PLACE: Range = [-200, 1000], HEIGHT: Range = [-100, 200], SIZE: Range = [0.01, 500], TURN: Range = [-36000, 36000], ANY: Range = [-1e6, 1e6];
/** Angaben zu Dingen der Karte (`changed`), nach Namen */
const NUMBERS: Record<string, Range> = { x: PLACE, z: PLACE, y: HEIGHT, rot: TURN, facing: TURN, scale: [0.01, 20], collide: [0, 60], r: [0, 200], radius: [0, 60], len: [0.1, 60], range: [0, 200], intensity: [0, 1000], flicker: [0, 5], hold: [0, 60], ...Object.fromEntries([...GATE_PARAMS, ...THING_PARAMS, ...ROOM_PARAMS].flatMap((q) => (q.type === 'number' ? [[q.key, [q.min ?? ANY[0], q.max ?? ANY[1]] as const]] : []))) };
export const SCENE_LIMITS = { made: 5000, changed: 20_000, spawns: 300, rooms: 60, templates: 200, parts: 200, /** Grundfläche aller eigenen Objekte in m²; die größte Karte misst 57 600 */ area: 2e6, text: 2000 } as const;
const clamp = (v: number, [lo, hi]: Range) => Math.min(hi, Math.max(lo, v));
const tame = (v: unknown, range: Range | undefined): Value => (typeof v === 'number' ? clamp(v, range ?? ANY) : typeof v === 'string' ? v.slice(0, SCENE_LIMITS.text) : (v as Value));
const changesOf = (c: Record<string, unknown>) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, tame(v, Object.hasOwn(NUMBERS, k) ? NUMBERS[k] : undefined)]));
const each = (v: unknown, range: Range | readonly Range[]) => (v as number[]).map((n, i) => clamp(n, (typeof range[0] === 'number' ? range : range[i]) as Range)) as Vec;
function madeOf(m: Record<string, unknown>): Made {
  const kind = m.kind as MadeKind, limits = new Map(MADE[kind].params.map((q) => [q.key, q])), p = Object.fromEntries(Object.entries(m.p as object).map(([k, v]) => { const q = limits.get(k); return [k, tame(v, q && [q.min ?? ANY[0], q.max ?? ANY[1]])]; }));
  const from = m.from, near = Array.isArray(from) && from.length === 2 && from.every((n) => typeof n === 'number' && Number.isFinite(n)) ? { from: [clamp(from[0], PLACE), clamp(from[1], PLACE)] as [number, number] } : {};
  return { kind, at: each(m.at, [PLACE, HEIGHT, PLACE]), rot: each(m.rot, TURN), size: each(m.size, kind === 'prop' ? [0.01, 20] : SIZE), p, ...(typeof m.anchor === 'string' ? { anchor: m.anchor.slice(0, 40) } : {}), ...near };
}
const ID = /^[a-z0-9][\w-]{0,39}$/i;
/** Unbekannte Angaben bleiben stehen, bekannte müssen ihre Art haben. */
function aboutOf(a: Record<string, unknown>): About {
  const out = structuredClone(a) as Record<string, unknown>; for (const k of ['name', 'parent', 'layer']) if (out[k] !== undefined) { if (typeof out[k] === 'string') out[k] = out[k].slice(0, 200); else delete out[k]; } for (const k of ['locked', 'hidden', 'off']) if (out[k] !== undefined) out[k] = out[k] === true;
  if (out.tags !== undefined) out.tags = Array.isArray(out.tags) ? out.tags.filter((t) => typeof t === 'string').slice(0, 50) : []; if (out.link !== undefined) { const l = out.link as Record<string, unknown>; if (plain(l) && ID.test(String(l.t)) && ID.test(String(l.part))) out.link = { t: String(l.t), part: String(l.part), ...(l.own === true ? { own: true } : {}) }; else delete out.link; } return out as About;
}
function measure(key: string, e: SceneEdits): void {
  const made = Object.values(e.made), many = (n: number, most: number, what: string) => { if (n > most) fail(`Szene „${key}“: ${n} ${what} sind zu viele, erlaubt sind ${most}.`); };
  many(made.length, SCENE_LIMITS.made, 'eigene Objekte'); many(Object.keys(e.changed).length, SCENE_LIMITS.changed, 'geänderte Dinge'); many(made.filter((m) => m.kind === 'spawn').length, SCENE_LIMITS.spawns, 'Spawnpunkte'); many(made.filter((m) => m.kind === 'room').length, SCENE_LIMITS.rooms, 'eigene Räume');
  if (made.reduce((n, m) => n + (m.kind === 'prop' ? (m.size[0] * 6) ** 2 : m.size[0] * m.size[2]), 0) > SCENE_LIMITS.area) fail(`Szene „${key}“: Die eigenen Objekte bedecken zusammen eine zu große Fläche.`);
}
function templateOf(id: string, t: unknown): Template {
  if (!ID.test(id) || !plain(t) || !plain(t.parts)) return fail(`Die Vorlage „${id.slice(0, 40)}“ ist unlesbar.`); const l = Object.entries(t.parts), name = String(t.name ?? '').trim().slice(0, 80) || 'Vorlage'; if (!l.length || l.length > SCENE_LIMITS.parts || !t.parts[ROOT]) return fail(`Vorlage „${name}“: Sie braucht einen Kopf und höchstens ${SCENE_LIMITS.parts} Teile.`);
  const parts = Object.fromEntries(l.map(([k, p]): [string, TemplatePart] => { const m = plain(p) ? p.m : null; if (!ID.test(k) || !plain(p) || !plain(m) || !Object.hasOwn(MADE, String(m.kind)) || !vec(m.at) || !vec(m.rot) || !vec(m.size) || !plain(m.p) || !Object.values(m.p).every(value)) return fail(`Vorlage „${name}“: Das Teil „${k.slice(0, 40)}“ ist unlesbar.`); const { anchor: _a, from: _f, ...own } = madeOf(m); return [k, { m: own, ...(typeof p.name === 'string' && p.name ? { name: p.name.slice(0, 200) } : {}), ...(typeof p.parent === 'string' && Object.hasOwn(t.parts as object, p.parent) && p.parent !== k ? { parent: p.parent } : {}) }]; }));
  return { name, parts };
}
export const shape: Shape<SceneData> = {
  id: 'scene', title: 'Szene', empty: () => ({ scenes: {}, layers: {} }),
  check(raw) {
    if (!plain(raw) || !plain(raw.scenes)) return fail('Die Szenen fehlen.'); const out: SceneData = { scenes: {}, layers: Object.fromEntries(Object.entries(plain(raw.layers) ? raw.layers : {}).flatMap(([k, l]) => (plain(l) ? [[k, { ...(l.hidden ? { hidden: true } : {}), ...(l.locked ? { locked: true } : {}) }]] : []))) };
    for (const [key, e] of Object.entries(raw.scenes)) {
      if (!plain(e)) return fail(`Szene „${key}“ ist unlesbar.`); const edits = emptyEdits(); if (e.blank !== undefined) { if (!plain(e.blank) || typeof e.blank.title !== 'string' || !['w', 'h', 'ground', 'fill', 'room'].every((k) => typeof (e.blank as Record<string, unknown>)[k] === 'number')) return fail(`Die Karte „${key}“ ist unlesbar.`); edits.blank = blankOf(e.blank as unknown as Blank); }
      for (const [ref, c] of Object.entries(plain(e.changed) ? e.changed : {})) { if (!plain(c) || !Object.values(c).every(value)) return fail(`Szene „${key}“: Die Änderung an „${ref}“ ist unlesbar.`); edits.changed[ref] = changesOf(c); }
      for (const [id, m] of Object.entries(plain(e.made) ? e.made : {})) { if (!plain(m) || !Object.hasOwn(MADE, String(m.kind)) || !vec(m.at) || !vec(m.rot) || !vec(m.size) || !plain(m.p) || !Object.values(m.p).every(value)) return fail(`Szene „${key}“: Das Objekt „${id}“ ist unlesbar.`); edits.made[id] = madeOf(m); }
      for (const [ref, a] of Object.entries(plain(e.about) ? e.about : {})) if (plain(a)) edits.about[ref] = aboutOf(a); else return fail(`Szene „${key}“: Die Angaben zu „${ref}“ sind unlesbar.`);
      measure(key, edits); out.scenes[key] = edits;
    }
    if (raw.templates !== undefined) { const l = Object.entries(plain(raw.templates) ? raw.templates : fail('Die Vorlagen sind unlesbar.')); if (l.length > SCENE_LIMITS.templates) return fail(`${l.length} Vorlagen sind zu viele, erlaubt sind ${SCENE_LIMITS.templates}.`); if (l.length) out.templates = Object.fromEntries(l.map(([id, t]) => [id, templateOf(id, t)])); } return out;
  },
  count: (d) => Object.values(d.scenes).reduce((n, e) => n + new Set([...Object.keys(e.changed), ...Object.keys(e.made).map((id) => `made:${id}`), ...Object.keys(e.about)]).size + (e.blank ? 1 : 0), Object.keys(d.templates ?? {}).length),
};
