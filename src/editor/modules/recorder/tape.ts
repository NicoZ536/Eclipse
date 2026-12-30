import type { GameCommand, MapSpec, PlayerInput, WorldState } from '../../../contracts/sim';
import type { Start } from '../../game/kit';

/**
 * Band: alles, was nötig ist, um eine Szene Schritt für Schritt zu wiederholen (Startwert, Held, Eingaben, Befehle),
 * dazu was dabei geschah (Ereignisse, Orte der Figuren) und je Schritt eine Quersumme der Welt, an der eine Wiedergabe erkennt, ob sie abweicht.
 * Reine Daten ohne Spiel und Oberfläche.
 */
export const KINDS = { input: 'Eingaben', move: 'Bewegung', hit: 'Kollisionen', trigger: 'Auslöser', anim: 'Animationen', ai: 'KI', game: 'Geschehen', value: 'Werte', fault: 'Fehler' } as const;
export type Kind = keyof typeof KINDS;
export interface Happening { /** Schritt der Simulation */ t: number; k: Kind; text: string; /** Figur, um die es geht */ a?: number; x?: number; z?: number; /** Einzelheiten, reines JSON */ d?: unknown }
export interface Mark { t: number; why: 'fault' | 'hand' | 'guard'; text: string; stack?: string }
/** Befehl des Spielers, der vor diesem Schritt ankam */ export interface Order { t: number; c: GameCommand }
/** Befehl des Editors, der die Welt veränderte */ export interface Tool { t: number; id: string; args: unknown[] }
/** Eingriff von außen (Feld, Ziehen, Eingriff im Gameplay-Fenster): der ganze Stand der Welt vor diesem Schritt und die Schalter, die dann gelten */ export interface Patch { t: number; sim: unknown; mode?: unknown }
/** Wer mitspielt: einmal je Figur */ export interface Cast { name: string; kind: string; def: string; team: string; r: number; hp: number }
/** Orte aller Figuren zu einem Schritt: Kennung, x, z, Blick, Leben */ export interface Frame { t: number; a: number[] }
/** So viele Eingriffe von Hand trägt ein Band; jeder kostet einige Kilobyte */ export const PATCHES = 200;
/** Schalter aus einer Datei: nur Listen der erwarteten Art. Ob es die Namen gibt, prüft, wer sie anlegt. */
function modeOf(raw: unknown): { on: string[]; held: [string, number][]; muted: string[] } | undefined {
  if (raw === undefined || raw === null || typeof raw !== 'object') return undefined; const m = raw as Record<string, unknown>, words = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 200) : []);
  return { on: words(m.on), held: Array.isArray(m.held) ? m.held.filter((x): x is [string, number] => Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' && Number.isFinite(x[1])).slice(0, 200) : [], muted: words(m.muted) };
}
export const FRAME_WIDTH = 5, FRAME_EVERY = 6;
export interface Origin { start: Start; spec: MapSpec; /** Spielstand des Sandkastens beim Betreten */ profile: unknown; /** Projektabschnitte, die galten */ project: Record<string, unknown>; hero: { id: number; name: string; cls: string; level: number }; /** Die Szene begann nicht von vorn, sondern mit einem geladenen Testzustand: dessen Schritt und Inhalt */ base?: { t: number; file: unknown }; /** dauerhafte Eingriffe, die von Anfang an galten */ mode?: unknown }
export interface Circumstance { build: string; browser: string; screen: string; gpu: string; at: number }
export interface TapeFile {
  app: 'eclipse-recording'; format: 1; name: string; note: string; place: string; origin: Origin; made: Circumstance;
  ticks: number; /** Ereignisse und Orte liegen erst ab hier vor */ from: number;
  inputs: number[][]; prints: string; orders: Order[]; tools: Tool[]; patches?: Patch[]; events: Happening[]; frames: Frame[]; cast: Record<string, Cast>; marks: Mark[]; /** JPEG als Daten-URL */ picture?: string; logs?: { at: number; level: string; from: string; text: string; count: number }[];
}

// ---------------------------------------------------------------- Quersumme
/** Bereiche, die getrennt verglichen werden: So nennt eine Abweichung gleich, wo sie begann. */
export const PARTS = ['Zufall', 'Spieler', 'andere Figuren', 'Geschosse und Flächen', 'Objekte und Auftrag'] as const;
const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
const mix = (h: number, v: number) => { f64[0] = v; h = Math.imul(h ^ u32[0]!, 16777619); return Math.imul(h ^ u32[1]! ^ (h >>> 13), 16777619); };
const fold = (h: number) => (h ^ (h >>> 16)) & 0xffff;
export function print(s: WorldState, seed: number, out: Uint16Array | number[], at: number): void {
  let p = 1, o = 2, z = 3, r = 4;
  for (const a of s.actors) {
    let h = mix(mix(mix(mix(a.id, a.x), a.z), a.hp), a.facing); h = mix(mix(mix(h, a.anim.seq), a.shield), a.dead ? 1 : a.downed ? 2 : 0);
    if (a.kind === 'player') p = mix(mix(mix(mix(mix(p, h), a.energy), a.stamina), a.ult), a.potions); else o = mix(o, h);
  }
  for (const q of s.projectiles) z = mix(mix(mix(z, q.id), q.x), q.z);
  for (const q of s.zones) z = mix(mix(mix(z, q.id), q.x), q.t);
  for (const q of s.pickups) z = mix(mix(z, q.id), q.x);
  for (const i of s.interactables) r = mix(mix(r, i.state), i.progress);
  for (const g of s.gates) r = mix(r, g.closed ? 1 : 0);
  r = mix(mix(mix(r, s.run.phase.length), s.run.quest?.done ?? 0), s.run.cleared.length);
  out[at] = fold(mix(0, seed)); out[at + 1] = fold(p); out[at + 2] = fold(o); out[at + 3] = fold(z); out[at + 4] = fold(r);
}

// ---------------------------------------------------------------- Aufnahme
const STEP = 4096;
/** Länger als zwei Stunden nimmt ein Band nicht auf. */ export const LONGEST = 2 * 3600 * 60;
export class Tape {
  name = ''; note = ''; place = ''; ticks = 0; /** Ereignisse ab hier */ from = 0;
  orders: Order[] = []; tools: Tool[] = []; patches: Patch[] = []; events: Happening[] = []; frames: Frame[] = []; cast: Record<string, Cast> = {}; marks: Mark[] = []; picture?: string; logs: NonNullable<TapeFile['logs']> = [];
  /** Bis zu diesem Schritt sind Ereignisse aus einer Wiedergabe nachgetragen; null = die Aufnahme bringt eigene mit */ filled: number | null = null;
  private move = new Float64Array(STEP * 4); private keys = new Float64Array(STEP * 2); private sums = new Uint16Array((STEP + 1) * PARTS.length);
  constructor(readonly origin: Origin, public made: Circumstance) {}

  private room(n: number) {
    if ((n + 1) * PARTS.length <= this.sums.length) return;
    const size = Math.max(n + 1, Math.floor((this.sums.length / PARTS.length) * 1.7)), grow = <T extends Float64Array | Uint16Array>(old: T, fresh: T): T => { fresh.set(old as never); return fresh; };
    this.move = grow(this.move, new Float64Array(size * 4)); this.keys = grow(this.keys, new Float64Array(size * 2)); this.sums = grow(this.sums, new Uint16Array((size + 1) * PARTS.length));
  }
  /** Zustand vor dem ersten Schritt */
  begin(s: WorldState, seed: number) { const t = this.origin.base?.t ?? 0; this.room(t); this.ticks = this.from = t; print(s, seed, this.sums, t * PARTS.length); }
  /** erster Schritt, zu dem es zurückgeht */ get first() { return this.origin.base?.t ?? 0; }
  /** Ein Schritt ist gerechnet: seine Eingabe und die Quersumme danach. Schritte kommen lückenlos ab 1. */
  step(i: PlayerInput, s: WorldState, seed: number) {
    const n = this.ticks++; this.room(n + 1);
    this.move[n * 4] = i.mx; this.move[n * 4 + 1] = i.mz; this.move[n * 4 + 2] = i.aimX; this.move[n * 4 + 3] = i.aimZ; this.keys[n * 2] = i.buttons; this.keys[n * 2 + 1] = i.targetId;
    print(s, seed, this.sums, (n + 1) * PARTS.length);
  }
  /** Eingabe für den Schritt `t` (ab 1) */
  input(t: number): PlayerInput { const n = t - 1; return { seq: 0, mx: this.move[n * 4]!, mz: this.move[n * 4 + 1]!, aimX: this.move[n * 4 + 2]!, aimZ: this.move[n * 4 + 3]!, buttons: this.keys[n * 2]!, targetId: this.keys[n * 2 + 1]! }; }
  /** Vergleicht die Welt nach Schritt `t` mit der Aufnahme; leer = gleich */
  differs(t: number, s: WorldState, seed: number): string[] { print(s, seed, probe, 0); const at = t * PARTS.length; return PARTS.filter((_p, i) => probe[i] !== this.sums[at + i]); }

  /** Orte der Figuren, die zuletzt vor `t` festgehalten wurden */
  frameAt(t: number): Frame | null { const l = this.frames; let a = 0, b = l.length - 1; if (b < 0 || l[0]!.t > t) return null; while (a < b) { const m = (a + b + 1) >> 1; if (l[m]!.t <= t) a = m; else b = m - 1; } return l[a]!; }
  /** Vergisst Ereignisse und Orte vor `t`. Eingaben bleiben, denn ohne sie gäbe es keine Wiederholung. */
  forget(t: number) {
    if (t <= this.from) return; this.from = t; const cut = <T extends { t: number }>(l: T[]) => { let n = 0; while (n < l.length && l[n]!.t < t) n++; if (n) l.splice(0, n); };
    cut(this.events); cut(this.frames); this.marks = this.marks.filter((m) => m.t >= t);
  }

  /** Spult auf den Stand nach Schritt `t` zurück; was danach kam, ist nie geschehen. */
  rewind(t: number) { this.ticks = t; const keep = <T extends { t: number }>(l: T[], last: number) => l.filter((x) => x.t <= last); this.orders = keep(this.orders, t); this.tools = keep(this.tools, t); this.patches = keep(this.patches, t); this.events = keep(this.events, t); this.frames = keep(this.frames, t); this.marks = keep(this.marks, t); this.from = Math.min(this.from, t); }

  toFile(from = this.from): TapeFile {
    const inputs: number[][] = []; let last: number[] | null = null;
    for (let n = 0; n < this.ticks; n++) {
      const m = this.move, k = this.keys, a = n * 4, b = n * 2;
      if (last && last[1] === m[a] && last[2] === m[a + 1] && last[3] === m[a + 2] && last[4] === m[a + 3] && last[5] === k[b] && last[6] === k[b + 1]) last[0]!++; else inputs.push((last = [1, m[a]!, m[a + 1]!, m[a + 2]!, m[a + 3]!, k[b]!, k[b + 1]!]));
    }
    const since = <T extends { t: number }>(l: T[]) => l.filter((x) => x.t >= from);
    return structuredClone({ app: 'eclipse-recording', format: 1, name: this.name, note: this.note, place: this.place, origin: this.origin, made: this.made, ticks: this.ticks, from: Math.max(from, this.from), inputs, prints: pack(this.sums.subarray(0, (this.ticks + 1) * PARTS.length)), orders: this.orders, tools: this.tools, ...(this.patches.length ? { patches: this.patches } : {}), events: since(this.events), frames: since(this.frames), cast: this.cast, marks: since(this.marks), ...(this.picture ? { picture: this.picture } : {}), logs: this.logs } satisfies TapeFile);
  }
  static fromFile(raw: unknown): Tape {
    const f = raw as Partial<TapeFile> | null, bad = (why: string): never => { throw new Error(`Diese Aufzeichnung ist unbrauchbar: ${why}`); };
    if (!f || f.app !== 'eclipse-recording') return bad('Sie stammt nicht aus diesem Editor.'); if (f.format !== 1) return bad('Sie kommt aus einer neueren Fassung.');
    if (!f.origin?.start || !f.origin.spec || !Array.isArray(f.inputs) || typeof f.prints !== 'string' || !Number.isInteger(f.ticks) || f.ticks! < 0 || f.ticks! > LONGEST) return bad('Es fehlen Angaben.');
    const { hero, base } = f.origin; if (!hero || !Number.isInteger(hero.id) || typeof hero.name !== 'string' || typeof f.origin.start.place !== 'string' || typeof f.origin.spec.regionId !== 'string') return bad('Die Angaben zu Szene oder Held sind beschädigt.'); if (base && (!Number.isInteger(base.t) || base.t < 0 || base.t > f.ticks!)) return bad('Ihr Anfang liegt hinter ihrem Ende.');
    const { mode: _mode, ...origin } = f.origin, lent = modeOf(f.origin.mode), t = new Tape({ ...origin, ...(lent ? { mode: lent } : {}) }, f.made ?? { build: '', browser: '', screen: '', gpu: '', at: 0 }); t.room(f.ticks!); let n = 0;
    for (const r of f.inputs) { if (!Array.isArray(r) || r.length !== 7 || !r.every((v) => typeof v === 'number' && Number.isFinite(v))) return bad('Eine Eingabe ist beschädigt.'); for (let i = 0; i < r[0]! && n < f.ticks!; i++, n++) { t.move.set([r[1]!, r[2]!, r[3]!, r[4]!], n * 4); t.keys.set([r[5]!, r[6]!], n * 2); } }
    if (n !== f.ticks) return bad('Es fehlen Eingaben.'); const sums = unpack(f.prints); if (sums.length < (n + 1) * PARTS.length) return bad('Es fehlen Prüfwerte.'); t.sums.set(sums.subarray(0, (n + 1) * PARTS.length)); t.ticks = n; t.from = Number(f.from) || 0;
    const list = <T extends { t: number }>(l: unknown): T[] => (Array.isArray(l) ? l.filter((x): x is T => !!x && typeof x.t === 'number') : []);
    t.name = String(f.name ?? ''); t.note = String(f.note ?? ''); t.place = String(f.place ?? ''); t.orders = list<Order>(f.orders).filter((o) => !!o.c && typeof o.c === 'object'); t.tools = list<Tool>(f.tools).filter((o) => typeof o.id === 'string' && Array.isArray(o.args)); t.patches = list<Patch>(f.patches).filter((x) => { const g = (x.sim as { graph?: { nodes?: unknown }; nav?: unknown } | null)?.graph; return Array.isArray(g?.nodes) && !!(x.sim as { nav?: unknown }).nav && Number.isInteger(x.t); }).slice(0, PATCHES).map((x) => { const mode = modeOf(x.mode); return { t: x.t, sim: x.sim, ...(mode ? { mode } : {}) }; }); t.events = list<Happening>(f.events).filter((e) => e.k in KINDS); t.frames = list<Frame>(f.frames).filter((x) => Array.isArray(x.a) && x.a.length % FRAME_WIDTH === 0 && x.a.every(Number.isFinite)); t.marks = list(f.marks); t.cast = f.cast && typeof f.cast === 'object' ? f.cast : {}; t.logs = Array.isArray(f.logs) ? f.logs : [];
    if (typeof f.picture === 'string' && f.picture.startsWith('data:image/')) t.picture = f.picture; return t;
  }
}
const probe: number[] = [0, 0, 0, 0, 0];
function pack(a: Uint16Array): string { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
function unpack(s: string): Uint16Array { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); return new Uint16Array(b.buffer, 0, b.length >> 1); }

/** `1:05,3` */
export function timeText(t: number): string { const s = Math.max(0, t) / 60, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0').replace('.', ',')}`; }
