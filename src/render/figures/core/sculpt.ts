/** Geometrie-Baukasten: Loft-Körper, Schalenplatten mit Kantenband, Tuch, Klingen, Hörner. Farben, Material und Gewichte liegen je Vertex. */
import * as THREE from 'three';
import type { MeshData } from '../../imported/format';
import type { Rig, V3 } from './rig';
import { occlusionSteps } from './occlusion';
import { AIRY, COAT, HAIR, HULL, PELT, STIPPLE } from './material';
import { borrowTable, finishSteps, hypot3, mark, pickPoints, returnTable, type KeyTable, type Steps } from './tables';

/** Oberflächenwerte: Metall (harte Glanzbänder), Rauheit (ohne Wirkung im Stich), Leuchten, Anteil der Spielerfarbe. */
export interface Mat { metal?: number; rough?: number; glow?: number; tint?: number }
export interface Paint extends Mat {
  /** Grundfarbe */ c: string | number; /** zweite Farbe am Ende des Verlaufs (v = 1) */ c2?: string | number;
  /** Fleckigkeit 0..1 */ noise?: number; /** Verschattung backen (Standard ja) */ ao?: boolean; /** Farbton unverändert übernehmen statt für den Stich aufzuhellen */ raw?: boolean; /** Schatten punktiert statt schraffiert (Haut, Fell, Stein, Moos) */ stipple?: boolean; /** feine Borsten: ohne Tuschekontur */ hair?: boolean; /** Fell mit eigener Zeichnung: punktiert, ohne Goldkante */ face?: boolean; /** dazu Fell zweier Farben: `metal` ist der Weißanteil, `c` die gemischte Farbe */ pelt?: boolean;
}
export type Skin = string | string[] | ((x: number, y: number, z: number, u: number, v: number) => (string | number)[]);
export interface PartOpt { skin: Skin; /** Knickwinkel in Grad, darunter wird geglättet */ crease?: number; /** wirft keine gebackene Verschattung */ noOcc?: boolean; /** Linienwinkel der Schraffur in Flächenkoordinaten: 0 = Linien längs (Stofffall), π/2 = quer (um den Körper) */ hatch?: number; /** Tuscherand (Standard ja) */ line?: boolean; /** Lage eines Tuchs, dessen Gegenlage am selben Ort liegt: Ihre Hülle liegt eine Spur tiefer im Bild (`AIRY`) */ sheet?: boolean }
export interface Ring {
  p: V3; /** Halbachsen quer (x) und vorn/hinten (z) im Ringsystem */ r: [number, number] | number;
  /** Halbachse nach hinten, falls abweichend */ back?: number; /** Superellipsen-Exponent, 2 = Ellipse, größer = kantiger */ n?: number;
  /** Radiusfaktor je Winkel (0 = +x, π/2 = +z) */ f?: (a: number) => number; /** Verlauf 0..1, Standard Ringfortschritt */ v?: number;
}

/** Zehntelmillimeter */
const r5 = (x: number) => Math.round(x * 1e4) + 65536;
const fract = (x: number) => x - Math.floor(x);
const h3 = (x: number, y: number, z: number) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
const mixHash = (h: number) => { h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Tusche der eingeschnittenen Linien: Violettschwarz, ungeschönt */
export const SEAM: Paint = { c: '#1d1630', noise: 0, ao: false, raw: true };
/** Farbtexte nur einmal umrechnen */
const colors = new Map<string | number, THREE.Color>();
const HSL = { h: 0, s: 0, l: 0 };
/** Bedeutungsfarbe (Klasse, Partner): kräftiger als die übrige Kolorierung */
export function tintColor(c: string): THREE.Color { const v = new THREE.Color(c); v.getHSL(HSL, THREE.SRGBColorSpace); return v.setHSL(HSL.h, Math.min(0.46, HSL.s * 0.8), 0.32 + 0.46 * HSL.l, THREE.SRGBColorSpace); }
/** Kolorierung wie Aquarell über Tusche: heller und entsättigt, Reihenfolge der Tonwerte bleibt. Fast Schwarzes bleibt schwarz. */
export function washColor(c: string | number, raw = false): THREE.Color {
  const k = raw ? c + '!' : c; let v = colors.get(k); if (v) return v; v = new THREE.Color(c); if (!raw) { v.getHSL(HSL, THREE.SRGBColorSpace); if (HSL.l > 0.075) v.setHSL(HSL.h, HSL.s * (HSL.s > 0.5 ? 0.58 : 0.72), 0.25 + 0.66 * HSL.l, THREE.SRGBColorSpace); } colors.set(k, v); return v;
}
/** weiches 3D-Rauschen 0..1 */
export function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz); const gx = 1 - fx, gy = 1 - fy, gz = 1 - fz;
  const x0 = Math.imul(ix, 374761393), x1 = Math.imul(ix + 1, 374761393), y0 = Math.imul(iy, 668265263), y1 = Math.imul(iy + 1, 668265263), z0 = Math.imul(iz, 1274126177), z1 = Math.imul(iz + 1, 1274126177);
  return mixHash(x0 ^ y0 ^ z0) * gx * gy * gz + mixHash(x1 ^ y0 ^ z0) * fx * gy * gz + mixHash(x0 ^ y1 ^ z0) * gx * fy * gz + mixHash(x1 ^ y1 ^ z0) * fx * fy * gz + mixHash(x0 ^ y0 ^ z1) * gx * gy * fz + mixHash(x1 ^ y0 ^ z1) * fx * gy * fz + mixHash(x0 ^ y1 ^ z1) * gx * fy * fz + mixHash(x1 ^ y1 ^ z1) * fx * fy * fz;
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => hypot3(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Punkt auf einer Catmull-Rom-Kurve */
export function curve(pts: V3[], t: number): V3 {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), k = f - i;
  const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(n, i + 2)]!;
  return [0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * k + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * k * k + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * k * k * k)) as V3;
}

/** Bogenlängen einer Fläche in u- und v-Richtung */
function span(fn: (u: number, v: number) => V3): [number, number] { let a = 0, b = 0; for (let i = 0; i < 8; i++) { a += len(sub(fn((i + 1) / 8, 0.5), fn(i / 8, 0.5))); b += len(sub(fn(0.5, (i + 1) / 8), fn(0.5, i / 8))); } return [a || 0.01, b || 0.01]; }
/** +1, wenn du × dv in der Flächenmitte von `from` weg zeigt. */
function facing(fn: (u: number, v: number) => V3, from: V3): 1 | -1 { const p = fn(0.5, 0.5), n = cross(sub(fn(0.55, 0.5), fn(0.45, 0.5)), sub(fn(0.5, 0.55), fn(0.5, 0.45))), d = sub(p, from); return n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0 ? 1 : -1; }

/** gemeinsame Teilangaben an loft weiterreichen */
const pass = (o: PartOpt) => ({ skin: o.skin, noOcc: !!o.noOcc, ...(o.hatch !== undefined ? { hatch: o.hatch } : {}), ...(o.line !== undefined ? { line: o.line } : {}) });
export type LoftOpt = PartOpt & { /** Innenseite dazu (offene Gefäße, Glocken) oder nur sie (`only`: Boden im Topf, versenkter Deckel). Die Ringe umzudrehen wendet nichts, ihr Bezugssystem dreht sich mit. */ inner?: boolean | 'only'; seg?: number; caps?: boolean | 'start' | 'end'; flat?: boolean; twist?: number; shade?: (a: number, v: number) => number };
export type PlateOpt = PartOpt & { nu?: number; nv?: number; trim?: number; trimPaint?: Paint; thick?: number; raise?: number; closedU?: boolean; side?: 1 | -1; /** Punkt im Inneren, bestimmt die Außenseite automatisch */ from?: V3; ridge?: (u: number, v: number) => number; /** Innenseite, auf Wunsch in eigener Farbe (Holz hinter dem Schildblech) */ inner?: boolean | Paint; innerShade?: (u: number, v: number) => number; /** Nieten je Längsrand auf dem Kantenband (nur Nahstufe) */ studs?: number; studPaint?: Paint };
export type ClothOpt = PartOpt & { nu: number; nv: number; hem?: Paint; /** Saumbreite als Anteil der Länge */ hemW?: number; hemRows?: number; edgeW?: number; edge?: Paint; wear?: number; shade?: (u: number, v: number) => number; /** Helle der Innenseite, sonst 0,42 */ inner?: number; /** ohne Wirkung, siehe `BACK` */ thick?: number; side?: 1 | -1; from?: V3 };
export type HornOpt = PartOpt & { seg?: number; steps?: number; flat?: number; taper?: number; ribs?: number; tip?: number };
export type BladeOpt = PartOpt & { fuller?: Paint };
export type BallOpt = PartOpt & { seg?: number; rows?: number };
export type TubeOpt = PartOpt & { seg?: number; steps?: number; caps?: boolean; flat?: number };
export type CrackOpt = PartOpt & { side?: 1 | -1; from?: V3; lift?: number; /** gleichmäßig breites Band mit stumpfen Enden (Stickerei, Reif) statt eines auslaufenden Risses */ even?: boolean; /** auch von hinten zu sehen (Netz, Band ohne Untergrund) */ both?: boolean };
/** Von `mold` gesetzter Punkt: Lage im Bauplan, dazu abwechselnd Knochennummer im Skelett und Anteil; an gewölbten Flächen die Richtung nach außen und ob er dicht auf der Haut liegt */
export interface Placed { p: V3; hold: number[]; out?: V3; low?: boolean }
interface Part { v0: number; v1: number; f0: number; f1: number; crease: number; occ: boolean; line: boolean; sheet: boolean; /** Teile mit gleicher Gruppe teilen sich eine Hülle */ group: number }
/** Knochen einer Gewichtsliste samt Segment Anfang → Ende */
interface Limb { id: number; ax: number; ay: number; az: number; dx: number; dy: number; dz: number; dd: number }
/** Aufeinanderfolgende Punkte gleicher Farbe und Bindung; beides wird erst beim Backen je Punkt ausgerechnet. */
interface Run { v0: number; paint: Paint; skin: Skin; swap: boolean; /** nur bei Knochennamen und Listen */ limbs: Limb[] }
export interface FinishOpt { ao?: number; aoReach?: number; ground?: number; /** letzte Nacharbeit am fertigen Netz */ then?: (g: THREE.BufferGeometry) => void }

const grown = <T extends Float64Array | Float32Array | Int32Array>(a: T, n: number): T => { const b = new (a.constructor as new (n: number) => T)(n); b.set(a as never); return b; };
const byte = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255);
/** Ergebnis eines aufgeschobenen Zeichenaufrufs: nichts oder ein Schrittablauf */
type Draw = Steps | void;
/** offene Netze: `finish` liefert ein leeres Netz, gefüllt wird es von `bakeSteps` */
const open = new WeakMap<THREE.BufferGeometry, () => Steps>();
/** Füllt ein von `finish` geliefertes Netz in kleinen Schritten; bereits gefüllte bleiben unberührt. */
export function* bakeSteps(g: THREE.BufferGeometry): Steps { const job = open.get(g); if (!job) return; open.delete(g); yield* job(); }

const mirror = new Map<string, string>();
/** Knochenname der Gegenseite: …L wird …R, auch bei den Beinen der Vierbeiner (`frontLU`, `backLF`) */
function mirrored(n: string): string { let r = mirror.get(n); if (r === undefined) mirror.set(n, (r = n.replace(/L(\d*|[UMF])$/, 'R$1'))); return r; }

/** Der Körper kommt aus einer Datei: Der Bauplan zeichnet dann nur noch, was in `keep` steht (Waffe, angelegte Ausrüstung). */
let bodyless: { brought: ReadonlySet<'R' | 'L'>; body: MeshData | null } | null = null;
/** `brought`: Hände, deren Waffe die Datei selbst mitbringt; `body`: der Körper, an den sich Getragenes anlegt */
export function withoutBody<T>(brought: ReadonlySet<'R' | 'L'>, body: MeshData | null, build: () => T): T { const was = bodyless; bodyless = { brought, body }; try { return build(); } finally { bodyless = was; } }

/** Abstand der Innenseite eines Tuchs (m): fast null, denn je Seite zeichnet das Spiel nur eine der beiden Lagen. Mit Abstand stießen sie in engen Falten durcheinander, und von der Kante her blickte man dazwischen; `thick` der Baupläne bleibt darum ohne Wirkung. */
const BACK = 1e-4;

export class Sculpt {
  /** nur Behaltenes zeichnen, und wie tief wir gerade in `keep` stecken */ private only = bodyless; private kept = 0;
  /** Was `fn` zeichnet, erscheint auch an Figuren, deren Körper aus einer Datei kommt. */
  keep(fn: () => void) { this.kept++; try { fn(); } finally { this.kept--; } }
  /** Nur an Figuren, deren Körper aus einer Datei kommt: schließt Lücken, die dort an bewegten Gelenken klaffen. */
  plug(fn: () => void) { if (this.only) this.keep(fn); }
  private hold(hand: 'R' | 'L', fn: (skin: string) => void) { const draw = () => fn('wpn' + hand); if (this.only?.brought.has(hand)) draw(); else this.keep(draw); }
  /** Körper aus der Datei, falls die Figur einen hat */ get worn(): MeshData | null { return this.only?.body ?? null; }
  private get dropped() { return this.only && !this.kept && !this.slot; }
  private cap = 2048; private count = 0; private pos = new Float64Array(this.cap * 3); private hat = new Float32Array(this.cap * 3); private shade = new Float64Array(this.cap); private uv = new Float64Array(this.cap * 2); private runs: Run[] = []; private run: Run | null = null;
  private fcap = 8192; private fcount = 0; private faces = new Int32Array(this.fcap);
  /** Teile in gezeichneter Reihenfolge, je Aufruf eine Liste; aufgeschobene Aufrufe tragen ihre später ein */ private slots: Part[][] = []; private slot: Part[] | null = null; private made = 0; private plan: (() => Draw)[] = [];
  private m = new THREE.Matrix4(); private stack: THREE.Matrix4[] = []; private flip = false; private group = 0; private groups = 0; private swap = false; private tmp = new THREE.Vector3();
  /** detail: 1 = volle Unterteilung, 0.5 = halb (Schwärme, niedrige Qualität) */
  constructor(readonly rig: Rig, readonly detail = 1) {}

  /** Nahstufe (Menü, große Bildhöhe): Nur hier lohnt, was auf Spielgröße unter einem Bildpunkt liegt */
  get close() { return this.detail > 0.85; }
  /** Zeichnet nur in der Nahstufe: Nieten, Schnallen, Nähte, Lider, Fingerglieder. In der Spielfassung kosten sie weder Bauzeit noch Dreiecke. */
  fine(fn: () => void) { if (this.close) fn(); }
  seg(n: number, min = 3) { return Math.max(min, Math.round(n * this.detail)); }

  /** Zeichnet innerhalb einer Transformation. */
  at(p: V3, rot: V3 | THREE.Quaternion, scale: number | V3, fn: () => void) {
    const q = Array.isArray(rot) ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ')) : rot, s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(s[0], s[1], s[2]))); fn(); this.m = this.stack.pop()!;
  }
  /** Führt fn für links (wie geschrieben) und gespiegelt für rechts aus; Knochennamen …L werden zu …R. */
  both(fn: (side: 1 | -1) => void) { fn(1); this.right(() => fn(-1)); }
  right(fn: () => void) {
    this.stack.push(this.m.clone()); this.m.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1)); this.flip = !this.flip; this.swap = !this.swap;
    fn(); this.m = this.stack.pop()!; this.flip = !this.flip; this.swap = !this.swap;
  }
  /** Zwei Hälften links und rechts der Ebene x = cx (z. B. Paarhufe), Knochen bleiben gleich. */
  both2(fn: () => void, cx = 0) { fn(); this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeTranslation(cx, 0, 0)).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-cx, 0, 0)); this.flip = !this.flip; fn(); this.m = this.stack.pop()!; this.flip = !this.flip; }
  private boneId(n: string, swap: boolean) { return this.rig.id(swap ? mirrored(n) : n); }
  private limb(n: string, segment: boolean): Limb {
    const r = this.rig, id = this.boneId(n, this.swap), ax = r.pos[id * 3]!, ay = r.pos[id * 3 + 1]!, az = r.pos[id * 3 + 2]!; if (!segment) return { id, ax, ay, az, dx: 0, dy: 0, dz: 0, dd: 1 };
    const t = r.tail(id), dx = t[0] - ax, dy = t[1] - ay, dz = t[2] - az; return { id, ax, ay, az, dx, dy, dz, dd: dx * dx + dy * dy + dz * dz || 1 };
  }
  /** Neuer Abschnitt; die Knochen stehen fest, sobald gezeichnet wird, und werden nur einmal nachgeschlagen */
  private startRun(v0: number, paint: Paint, skin: Skin) {
    const last = this.run, same = last && last.skin === skin && last.swap === this.swap, limbs = same ? last.limbs : typeof skin === 'string' ? [this.limb(skin, false)] : typeof skin === 'function' ? [] : skin.map((n) => this.limb(n, true));
    this.runs.push((this.run = { v0, paint, skin, swap: this.swap, limbs }));
  }

  /**
   * Zeichnet `fn` erst beim Backen, mit der jetzigen Transformation und an der jetzigen Stelle der Reihenfolge. So kostet der Aufruf eines Modells fast nichts und das Zeichnen verteilt sich auf viele Schritte.
   * `fn` darf nur von Werten abhängen, die sich bis dahin nicht mehr ändern; Umfangreiches darf ein Schrittablauf sein. Alle Zeichenbefehle (loft, plate, cloth …) schieben sich selbst auf; eigene begin/vert/end-Folgen gehören in ein `later`.
   */
  later(fn: () => Draw) {
    mark(); if (this.dropped) return;
    if (this.slot) { const r = fn(); if (r) finishSteps(r); return; } const slot: Part[] = [], m = this.m.clone(), { flip, swap } = this; this.slots.push(slot);
    this.plan.push(() => { this.slot = slot; this.m = m; this.flip = flip; this.swap = swap; return fn(); });
  }
  /**
   * Zeichnet `draw` in seinem eigenen Rahmen und setzt danach jeden Punkt einzeln an die Figur. `fit` sieht alle gezeichneten Punkte und liefert die Zuordnung: Lage im Bauplan und Knochen samt Anteilen.
   * Kanten, die mehr als `sag` unter eine Wölbung schnitten, werden geteilt (0 = nie); Flächen, die auf der Haut aufliegen und nach innen zeigen, entfallen.
   */
  mold(draw: () => void, fit: (points: readonly V3[]) => (p: V3) => Placed, sag = 0, /** Vermessen des Körpers, falls noch nötig */ ready?: () => Steps) {
    this.later(() => this.molded(draw, fit, sag, ready));
  }
  private *molded(draw: () => void, fit: (points: readonly V3[]) => (p: V3) => Placed, sag: number, ready?: () => Steps): Steps {
    if (ready) yield* ready(); const was = this.m, v0 = this.count, p0 = this.slot!.length; this.m = new THREE.Matrix4(); draw(); this.m = was; yield; yield* this.settle(v0, p0, fit, sag);
  }
  private *settle(v0: number, p0: number, fit: (points: readonly V3[]) => (p: V3) => Placed, sag: number): Steps {
    const own: V3[] = []; for (let v = v0; v < this.count; v++) own.push([this.pos[v * 3]!, this.pos[v * 3 + 1]!, this.pos[v * 3 + 2]!]);
    const place = fit(own), at: Placed[] = [], paints: { paint: Paint; skin: Skin }[] = [], set = (v: number, p: V3, q: Placed) => { own[v - v0] = p; at[v - v0] = q; this.bound.set(v, q.hold); this.pos.set(q.p, v * 3); };
    for (let r = this.runs.length - 1, end = this.count; r >= 0 && end > v0; r--) { const run = this.runs[r]!; for (let v = Math.max(v0, run.v0); v < end; v++) paints[v - v0] = run; end = run.v0; }
    // Nähte und harte Kanten tragen viele Punkte am selben Ort
    const known = new Map<number, Placed>(); for (let v = v0, n = this.count; v < n; v++) { const p = own[v - v0]!, k = (r5(p[0]) * 131072 + r5(p[1])) * 131072 + r5(p[2]); let q = known.get(k); if (!q) known.set(k, (q = place(p))); set(v, p, q); if (v % 200 === 199) yield; } yield;
    if (!sag) return;
    const parts = this.slot!.slice(p0), faces = this.faces.slice(parts[0]?.f0 ?? 0, this.fcount), base = parts[0]?.f0 ?? 0, mids = new Map<number, number>(); this.fcount = base;
    const mid = (a: number, b: number): number => { // −1 = Kante bleibt
      const lo = Math.min(a, b), hi = Math.max(a, b), key = lo * 0x200000 + hi; let m = mids.get(key); if (m !== undefined) return m; m = -1;
      const P = own[lo - v0]!, Q = own[hi - v0]!, A = at[lo - v0]!.p, B = at[hi - v0]!.p, long = sub(A, B);
      if (long[0] * long[0] + long[1] * long[1] + long[2] * long[2] > 0.03 ** 2) {
        const p = mix3(P, Q, 0.5), want = place(p), d = sub(want.p, mix3(A, B, 0.5)), o = want.out;
        if (o ? d[0] * o[0] + d[1] * o[1] + d[2] * o[2] > sag : len(d) > sag) {
          const { hat, uv, shade } = this, h: V3 = [(hat[lo * 3]! + hat[hi * 3]!) / 2, (hat[lo * 3 + 1]! + hat[hi * 3 + 1]!) / 2, hat[lo * 3 + 2]!], { paint, skin } = paints[lo - v0]!, u = (uv[lo * 2]! + uv[hi * 2]!) / 2, v = (uv[lo * 2 + 1]! + uv[hi * 2 + 1]!) / 2, tone = (shade[lo]! + shade[hi]!) / 2;
          m = this.vert(p, paint, skin, u, v, tone); this.hat.set(h, m * 3); paints[m - v0] = { paint, skin }; set(m, p, want);
        }
      }
      mids.set(key, m); return m;
    };
    /** liegt auf der Haut und zeigt zu ihr hin: sieht niemand */
    const hidden = (a: number, b: number, c: number): boolean => { const A = at[a - v0]!, B = at[b - v0]!, C = at[c - v0]!, o = A.out; if (!o || !A.low || !B.low || !C.low) return false; const n = cross(sub(B.p, A.p), sub(C.p, A.p)), l = len(n); return n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < -0.35 * l; };
    const put = (a: number, b: number, c: number, deep: number) => { // Umlaufsinn steht schon fest: am Wenden von `tri` vorbei
      const x = deep ? mid(a, b) : -1, y = deep ? mid(b, c) : -1, z = deep ? mid(c, a) : -1, n = +(x >= 0) + +(y >= 0) + +(z >= 0), d = deep - 1;
      if (!n) { const i = this.fcount; if (i + 3 > this.fcap) this.faces = grown(this.faces, (this.fcap *= 2)); this.faces[i] = a; this.faces[i + 1] = b; this.faces[i + 2] = c; this.fcount = i + 3; }
      else if (n === 3) { put(a, x, z, d); put(x, b, y, d); put(z, y, c, d); put(x, y, z, d); }
      else if (n === 1) { if (x >= 0) { put(a, x, c, d); put(x, b, c, d); } else if (y >= 0) { put(a, b, y, d); put(a, y, c, d); } else { put(a, b, z, d); put(z, b, c, d); } }
      else if (x < 0) { put(z, y, c, d); put(a, b, y, d); put(a, y, z, d); } else if (y < 0) { put(a, x, z, d); put(x, b, c, d); put(x, c, z, d); } else { put(x, b, y, d); put(a, x, y, d); put(a, y, c, d); }
    };
    for (const part of parts) { const from = part.f0 - base, to = part.f1 - base; part.f0 = this.fcount; for (let i = from; i < to; i += 3) { if (i % 300 === 297) yield; if (!hidden(faces[i]!, faces[i + 1]!, faces[i + 2]!)) put(faces[i]!, faces[i + 1]!, faces[i + 2]!, 2); } part.f1 = this.fcount; part.v1 = this.count; }
  }
  /** Punkte aus `mold`: ihre Knochen und Anteile stehen fest */ private bound = new Map<number, Placed['hold']>();
  begin(o: PartOpt): Part { return { v0: this.count, v1: 0, f0: this.fcount, f1: 0, crease: Math.cos(((o.crease ?? 40) * Math.PI) / 180), occ: !o.noOcc, line: o.line !== false, sheet: !!o.sheet, group: this.group || -++this.made }; }
  end(p: Part) { if (this.dropped) return; p.v1 = this.count; p.f1 = this.fcount; if (p.v1 > p.v0) { if (this.slot) this.slot.push(p); else this.slots.push([p]); } }

  /** Einzelner Vertex in lokalen Koordinaten; liefert den Index. */
  vert(p: V3, paint: Paint, skin: Skin, u = 0, v = 0, shade = 1, h?: V3): number {
    const i = this.count++, w = this.tmp.set(p[0], p[1], p[2]).applyMatrix4(this.m), r = this.run; if (i >= this.cap) { const n = (this.cap *= 2); this.pos = grown(this.pos, n * 3); this.hat = grown(this.hat, n * 3); this.shade = grown(this.shade, n); this.uv = grown(this.uv, n * 2); }
    if (!r || r.paint !== paint || r.skin !== skin || r.swap !== this.swap) this.startRun(i, paint, skin);
    const { pos, hat, uv } = this, a = i * 3, st = paint.hair ? HAIR : paint.pelt ? PELT : paint.face ? COAT : paint.stipple ? STIPPLE : 0; pos[a] = w.x; pos[a + 1] = w.y; pos[a + 2] = w.z; this.shade[i] = shade; uv[i * 2] = u; uv[i * 2 + 1] = v;
    if (h) { hat[a] = h[0]; hat[a + 1] = h[1]; hat[a + 2] = h[2] + st; } else { hat[a] = w.x * 0.8 + w.z * 0.6; hat[a + 1] = w.y * 1.0 + w.z * 0.15 + w.x * 0.1; hat[a + 2] = 1.4 + st; }
    return i;
  }
  tri(a: number, b: number, c: number) { const i = this.fcount; if (i + 3 > this.fcap) this.faces = grown(this.faces, (this.fcap *= 2)); const F = this.faces; F[i] = a; F[i + 1] = this.flip ? c : b; F[i + 2] = this.flip ? b : c; this.fcount = i + 3; }
  quad(a: number, b: number, c: number, d: number) { this.tri(a, b, c); this.tri(a, c, d); }

  /** Körper aus Querschnittsringen entlang einer Achse. Ringe werden senkrecht zum Verlauf ausgerichtet (`flat`: waagerecht). */
  loft(rings: Ring[], paint: Paint, o: LoftOpt) { this.later(() => this.loftNow(rings, paint, o)); }
  private loftNow(rings: Ring[], paint: Paint, o: LoftOpt) {
    const part = this.begin(o), only = o.inner === 'only', n = this.seg(o.seg ?? 10, 4), rows: number[][] = [], flat2: [V3, number, number][][] = [];
    const hAng = o.hatch ?? 1.36; let rm = 0; for (const r of rings) rm += (typeof r.r === 'number' ? r.r : (r.r[0] + r.r[1]) / 2) / rings.length;
    let total = 0; const L = rings.map((r, i) => (i ? (total += len(sub(r.p, rings[i - 1]!.p))) : 0));
    // mitgeführtes Bezugssystem
    let ref: V3 = [1, 0, 0];
    rings.forEach((r, i) => {
      const t = o.flat ? ([0, rings[rings.length - 1]!.p[1] >= rings[0]!.p[1] ? 1 : -1, 0] as V3) : norm(sub(rings[Math.min(rings.length - 1, i + 1)]!.p, rings[Math.max(0, i - 1)]!.p));
      if (!i && Math.abs(t[0]) > 0.9) ref = [0, 1, 0];
      const zt = norm(cross(ref, t)), x = norm(cross(t, zt)), z = zt; ref = x;
      const [rx, rz] = typeof r.r === 'number' ? [r.r, r.r] : r.r, e = 2 / (r.n ?? 2), row: number[] = [], f2: [V3, number, number][] = [], v = r.v ?? (total ? L[i]! / total : 0), tw = (o.twist ?? 0) * v;
      for (let k = 0; k <= n; k++) { // Naht doppelt, damit die Schraffur sauber umläuft
        const a = (k === n ? 0 : k / n) * Math.PI * 2 + tw, ca = Math.cos(a), sa = Math.sin(a), f = r.f ? r.f(a - tw) : 1;
        const px = Math.sign(ca) * Math.abs(ca) ** e * rx * f, pz = Math.sign(sa) * Math.abs(sa) ** e * (sa < 0 && r.back !== undefined ? r.back : rz) * f;
        const q: V3 = [r.p[0] + x[0] * px + z[0] * pz, r.p[1] + x[1] * px + z[1] * pz, r.p[2] + x[2] * px + z[2] * pz]; f2.push([q, px, pz]);
        row.push(this.vert(q, paint, o.skin, k / n, v, o.shade ? o.shade(a - tw, v) : 1, [(k / n) * Math.PI * 2 * rm, L[i]!, hAng]));
      }
      rows.push(row); flat2.push(f2);
    });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) { const a = rows[i]!, b = rows[i + 1]!, k1 = k + 1; if (only) this.quad(a[k]!, a[k1]!, b[k1]!, b[k]!); else this.quad(a[k]!, b[k]!, b[k1]!, a[k1]!); }
    const cap = (f2: [V3, number, number][], r: Ring, end: boolean) => { const w = end ? 1 : 0, row = f2.map(([q, x, z]) => this.vert(q, paint, o.skin, 0, w, 1, [x, z, 0.8])), c = this.vert(r.p, paint, o.skin, 0, w, 1, [0, 0, 0.8]); for (let k = 0; k < n; k++) { if (end !== only) this.tri(row[k]!, c, row[k + 1]!); else this.tri(row[k + 1]!, c, row[k]!); } };
    if (o.caps === true || o.caps === 'start') cap(flat2[0]!, rings[0]!, false); if (o.caps === true || o.caps === 'end') cap(flat2[flat2.length - 1]!, rings[rings.length - 1]!, true);
    this.end(part);
    if (!o.inner || only) return;
    const inn = this.begin({ ...o, noOcc: true, line: false }), id = flat2.map((f2, i) => f2.map(([q], k) => this.vert(q, paint, o.skin, k / n, rings[i]!.v ?? (total ? L[i]! / total : 0), 0.35, [(k / n) * Math.PI * 2 * rm, L[i]!, hAng])));
    for (let i = 0; i + 1 < id.length; i++) for (let k = 0; k < n; k++) this.quad(id[i]![k]!, id[i]![k + 1]!, id[i + 1]![k + 1]!, id[i + 1]![k]!);
    // Boden des Gefäßes von innen
    if (o.caps === 'start' || o.caps === 'end') { const end = o.caps === 'end', at = end ? rings.length - 1 : 0, row = id[at]!, c = this.vert(rings[at]!.p, paint, o.skin, 0, end ? 1 : 0, 0.35, [0, 0, 0.8]); for (let k = 0; k < n; k++) { if (end) this.tri(row[k + 1]!, c, row[k]!); else this.tri(row[k]!, c, row[k + 1]!); } }
    this.end(inn);
  }

  /**
   * Gewölbte Rüstplatte über einer Flächenfunktion (u, v in 0..1 → Punkt). Mit hellem Kantenband, Stärke und Fase.
   * `side` legt fest, in welche Richtung die Fläche nach außen zeigt.
   */
  plate(fn: (u: number, v: number) => V3, paint: Paint, o: PlateOpt) {
    this.later(() => this.plateNow(fn, paint, o)); if (!o.studs || !this.close) return;
    const t = (o.trim ?? 0.09) * 0.5, n = o.studs, pts: [number, number][] = []; for (let i = 0; i < n; i++) { const u = n > 1 ? t + 0.02 + ((0.96 - 2 * t) * i) / (n - 1) : 0.5; pts.push([u, t], [u, 1 - t]); }
    this.rivets(fn, pts, 0.0062, o.studPaint ?? o.trimPaint ?? paint, { skin: o.skin, ...(o.side ? { side: o.side } : {}), ...(o.from ? { from: o.from } : {}), lift: (o.thick ?? 0.018) + (o.raise ?? 0.007) });
  }
  private *plateNow(fn: (u: number, v: number) => V3, paint: Paint, o: PlateOpt): Steps {
    const side = o.side ?? (o.from ? facing(fn, o.from) : 1), nu = this.seg(o.nu ?? 5, 2), nv = this.seg(o.nv ?? 4, 2), trim = o.trim ?? 0.09, tp = o.trimPaint ?? paint, th = (o.thick ?? 0.018), raise = o.raise ?? 0.007;
    const nrm = (u: number, v: number): V3 => {
      const e = 0.02, u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
      let du = sub(fn(u1, v), fn(u0, v)), dv = sub(fn(u, v1), fn(u, v0)); if (len(du) < 1e-5) du = sub(fn(u1, 0.5), fn(u0, 0.5)); if (len(dv) < 1e-5) dv = sub(fn(0.5, v1), fn(0.5, v0));
      const c = norm(cross(du, dv)); return side > 0 ? c : [-c[0], -c[1], -c[2]];
    };
    // Flächenpunkt, Normale und Grat je Stelle nur einmal berechnen: Feld, Kantenband und Innenseite teilen sich die Stellen
    const spots = new Map<number, { u: number; v: number; p: V3; n: V3; r: number }>();
    const spotAt = (u: number, v: number) => { const k = u * 4099 + v; let q = spots.get(k); if (!q || q.u !== u || q.v !== v) spots.set(k, (q = { u, v, p: fn(u, v), n: nrm(u, v), r: o.ridge ? o.ridge(u, v) : 0 })); return q; };
    const at = (u: number, v: number, h: number): V3 => { const { p, n, r: grat } = spotAt(u, v), r = h + grat; return [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r]; };
    const [SU, SV] = span(fn), hAng = o.hatch ?? 0.7, hc = (u: number, v: number): V3 => [u * SU, v * SV, hAng];
    // Rasterlinien: Kantenband, dann Innenfläche
    const lines = (n: number, t: number, closed: boolean) => { const l: number[] = closed ? [] : [0, t]; for (let i = closed ? 0 : 1; closed ? i <= n : i < n; i++) l.push(closed ? i / n : t + ((1 - 2 * t) * i) / n); if (!closed) l.push(1 - t, 1); return l; };
    const us = lines(nu, trim, !!o.closedU), vs = lines(nv, trim, false), P = us.length, Q = vs.length;
    const face = (i0: number, i1: number, j0: number, j1: number, pa: Paint, h: number) => { // zusammenhängendes Feld mit eigenen Vertices → harte Farbkante
      const id: number[][] = []; for (let j = j0; j <= j1; j++) { const row: number[] = []; for (let i = i0; i <= i1; i++) row.push(this.vert(at(us[i]!, vs[j]!, h), pa, o.skin, us[i]!, vs[j]!, 1, hc(us[i]!, vs[j]!))); id.push(row); }
      for (let j = 0; j < id.length - 1; j++) for (let i = 0; i < id[j]!.length - 1; i++) { const a = id[j]![i]!, b = id[j]![i + 1]!, c = id[j + 1]![i + 1]!, d = id[j + 1]![i]!; if (side > 0) this.quad(a, b, c, d); else this.quad(a, d, c, b); }
      return id;
    };
    this.group = ++this.groups;
    const part = this.begin(o), a0 = o.closedU ? 0 : 1, a1 = o.closedU ? P - 1 : P - 2;
    face(a0, a1, 1, Q - 2, paint, th); this.end(part); yield;
    const band = this.begin({ ...o, crease: 35 }), hi = th + raise;
    const strip = (pts: [number, number, number, number][]) => { // je Eintrag: äußerer und innerer Rand in (u,v)
      let prev: number[] | null = null;
      for (const [uo, vo, ui, vi] of pts) { const a = this.vert(at(uo, vo, 0), tp, o.skin, uo, vo, 0.6, hc(uo, vo)), b = this.vert(at(uo, vo, hi), tp, o.skin, uo, vo, 1.25, hc(uo, vo)), c = this.vert(at(ui, vi, hi), tp, o.skin, ui, vi, 1.2, hc(ui, vi)), d = this.vert(at(ui, vi, th), tp, o.skin, ui, vi, 0.4, hc(ui, vi)), cur = [a, b, c, d]; if (prev) for (let k = 0; k < 3; k++) { if (side > 0) this.quad(prev[k]!, cur[k]!, cur[k + 1]!, prev[k + 1]!); else this.quad(prev[k]!, prev[k + 1]!, cur[k + 1]!, cur[k]!); } prev = cur; }
    };
    const t = trim, iu = us.slice(a0, a1 + 1), iv = vs.slice(1, Q - 1), cl = !!o.closedU, x0 = cl ? 0 : t, x1 = cl ? 1 : 1 - t, map = (u: number) => (cl ? u : (u - x0) / (x1 - x0));
    strip(iu.map((u) => [map(u), 0, u, t])); strip([...iu].reverse().map((u) => [map(u), 1, u, 1 - t]));
    if (!cl) { const mv = (v: number) => (v - t) / (1 - 2 * t); strip([...iv].reverse().map((v) => [0, mv(v), t, v])); strip(iv.map((v) => [1, mv(v), 1 - t, v])); }
    this.end(band); if (o.inner) yield;
    if (o.inner) { const inn = this.begin({ ...o, noOcc: true }), own = o.inner === true ? paint : o.inner; /* dieselben Randpunkte wie das Band: So bleibt die Kante auch ausgedünnt geschlossen */ const id: number[][] = []; for (const q of iv) { const v = (q - t) / (1 - 2 * t); id.push(iu.map((w) => { const u = map(w); return this.vert(at(u, v, 0), own, o.skin, u, v, o.innerShade ? o.innerShade(u, v) : own === paint ? 0.35 : 0.9, hc(u, v)); })); } for (let j = 0; j < id.length - 1; j++) for (let i = 0; i < iu.length - 1; i++) { const a = id[j]![i]!, b = id[j]![i + 1]!, c = id[j + 1]![i + 1]!, d = id[j + 1]![i]!; if (side > 0) this.quad(a, d, c, b); else this.quad(a, b, c, d); } this.end(inn); }
    this.group = 0;
  }

  /** Beidseitiges Tuch über einer Flächenfunktion; `hem` färbt die unteren Reihen, `wear` schneidet Zacken in den Saum. */
  cloth(fn: (u: number, v: number) => V3, paint: Paint, o: ClothOpt) { this.later(() => this.clothNow(fn, paint, o)); }
  private *clothNow(fn: (u: number, v: number) => V3, paint: Paint, o: ClothOpt): Steps {
    const part = this.begin({ ...o, sheet: true, crease: o.crease ?? 60 }), nu = this.seg(o.nu, 3), nv = this.seg(o.nv, 3), sd = o.side ?? (o.from ? facing(fn, o.from) : 1), hw = o.hem ? (o.hemW ?? 0.055) * (o.hemRows ?? 1) : 0, ew = o.edge ? (o.edgeW ?? 0.06) : 0;
    const [SU, SV] = span(fn), hAng = o.hatch ?? 0.1;
    const cut = (i: number, u: number) => (o.wear ? o.wear * (0.15 + 0.85 * h3(Math.round(u * nu) * 1.7, 3.1, 9.2)) * (i % 2 ? 1 : 0.25) : 0);
    // Saum und Borte sind eigene Felder mit harter Farbkante
    const us: number[] = ew ? [0, ew] : [0], vs: number[] = [0]; for (let i = 1; i < nu; i++) us.push(ew + ((1 - 2 * ew) * i) / nu); if (ew) us.push(1 - ew); us.push(1); for (let j = 1; j < nv; j++) vs.push(((1 - hw) * j) / nv); if (hw) vs.push(1 - hw); vs.push(1);
    const P = us.length, Q = vs.length, spots: V3[] = []; // Flächenpunkte je Rasterstelle, für beide Seiten
    const surf = function* (this: Sculpt, back: number): Steps {
      const seen = new Int32Array(P * Q * 3).fill(-1), get = (i: number, j: number, pa: Paint, tag: number) => { const k = (j * P + i) * 3 + tag; let id = seen[k]!; if (id >= 0) return id; const u = us[i]!, v = vs[j]! * (1 - cut(i, u)); let p = (spots[j * P + i] ??= fn(u, v)); if (back) { const e = 0.03, a = sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), b = sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))), n = norm(cross(a, b)); p = [p[0] - n[0] * back * sd, p[1] - n[1] * back * sd, p[2] - n[2] * back * sd]; } id = this.vert(p, pa, o.skin, u, v, (o.shade ? o.shade(u, v) : 1) * (back ? (o.inner ?? 0.42) : 1), [u * SU, v * SV, hAng]); seen[k] = id; return id; };
      for (let j = 0; j < Q - 1; j++) { if (j % 4 === 3) yield; for (let i = 0; i < P - 1; i++) { const h = hw && j === Q - 2, g = ew && (i === 0 || i === P - 2), pa = h ? o.hem! : g ? o.edge! : paint, t = h ? 1 : g ? 2 : 0, a = get(i, j, pa, t), b = get(i + 1, j, pa, t), c = get(i + 1, j + 1, pa, t), d = get(i, j + 1, pa, t); if (sd > 0 !== back > 0) this.quad(a, b, c, d); else this.quad(a, d, c, b); } }
    }.bind(this);
    yield* surf(0); this.end(part); yield; const p2 = this.begin({ ...o, sheet: true, crease: 60, noOcc: true }); yield* surf(BACK); this.end(p2);
  }

  /** Gebogenes, spitz zulaufendes Horn / Stachel / Kralle / Haarsträhne entlang einer Kurve. */
  horn(pts: V3[], r0: number, paint: Paint, o: HornOpt) { this.later(() => this.hornNow(pts, r0, paint, o)); }
  private hornNow(pts: V3[], r0: number, paint: Paint, o: HornOpt) {
    const st = this.seg(o.steps ?? pts.length * 2, 2), rings: Ring[] = [];
    for (let i = 0; i <= st; i++) { const t = i / st, r = r0 * (Math.max(o.tip ?? 0, 1 - t ** (o.taper ?? 1.2)) * (1 + (o.ribs ? (i % 2 ? -o.ribs : o.ribs) : 0)) + 0.012); rings.push({ p: curve(pts, t), r: [r, r * (o.flat ?? 1)] }); }
    this.loft(rings, paint, { ...pass(o), crease: o.crease ?? 50, seg: o.seg ?? 5, caps: 'end' });
  }

  /** Klinge entlang +Y mit Rautenquerschnitt: je Station halbe Breite und Stärke; helle Schneiden, dunkler Kern. */
  blade(st: { y: number; w: number; x?: number; t?: number }[], paint: Paint, edge: Paint, o: BladeOpt) { this.later(() => this.bladeNow(st, paint, edge, o)); }
  private bladeNow(st: { y: number; w: number; x?: number; t?: number }[], paint: Paint, edge: Paint, o: BladeOpt) {
    this.group = ++this.groups;
    const mk = (pa: Paint, k0: number, k1: number, hh: (t: number) => [number, number], sh: number) => { for (const zs of [1, -1]) for (const xs of [1, -1]) { const part = this.begin({ ...o, crease: 25 }); let prev: number[] | null = null; for (const [i, s] of st.entries()) { const t = s.t ?? 0.014, [z0, z1] = hh(t), x = s.x ?? 0, v = i / (st.length - 1); const a = this.vert([x + xs * s.w * k0, s.y, zs * z0], pa, o.skin, 0, v, sh, [k0 * s.w, s.y, 0.9]), b = this.vert([x + xs * s.w * k1, s.y, zs * z1], pa, o.skin, 1, v, sh * (zs * xs > 0 ? 1.15 : 0.8), [k1 * s.w, s.y, 0.9]); if (prev) { if (xs * zs > 0) this.quad(prev[0]!, prev[1]!, b, a); else this.quad(prev[1]!, prev[0]!, a, b); } prev = [a, b]; } this.end(part); } };
    if (o.fuller) { mk(o.fuller, 0, 0.26, (t) => [t * 0.55, t * 0.9], 1); mk(paint, 0.26, 0.68, (t) => [t * 0.9, t * 0.7], 1); } else mk(paint, 0, 0.68, (t) => [t, t * 0.7], 1);
    mk(edge, 0.68, 1, (t) => [t * 0.7, 0], 1.1); /* beide Hälften teilen sich die Schneide, sonst klafft sie im ausgedünnten Netz */ this.group = 0;
  }

  /** Facettierter Kristall / Edelstein entlang +Y, um den Ursprung zentriert. */
  gem(p: V3, r: number, h: number, paint: Paint, o: PartOpt & { seg?: number; rot?: V3; waist?: number }) {
    this.at(p, o.rot ?? [0, 0, 0], 1, () => { const w = o.waist ?? 0.1; this.loft([{ p: [0, -h, 0], r: r * 0.04 }, { p: [0, -h * w, 0], r: r }, { p: [0, h * w * 1.6, 0], r: r * 0.92 }, { p: [0, h, 0], r: r * 0.04 }], paint, { ...o, seg: o.seg ?? 6, crease: 8 }); });
  }
  ball(p: V3, r: number | V3, paint: Paint, o: BallOpt) { this.later(() => this.ballNow(p, r, paint, o)); }
  private ballNow(p: V3, r: number | V3, paint: Paint, o: BallOpt) {
    const [x, y, z] = typeof r === 'number' ? [r, r, r] : r, n = this.seg(o.rows ?? 5, 3), rings: Ring[] = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI, c = Math.max(0.02, Math.cos(a)); rings.push({ p: [p[0], p[1] + Math.sin(a) * y, p[2]], r: [x * c, z * c] }); }
    this.loft(rings, paint, { ...o, flat: true, seg: o.seg ?? 8 });
  }
  /** Schlauch entlang einer Kurve mit Radiusfunktion. */
  tube(pts: V3[], r: number | ((t: number) => number), paint: Paint, o: TubeOpt) { this.later(() => this.tubeNow(pts, r, paint, o)); }
  private tubeNow(pts: V3[], r: number | ((t: number) => number), paint: Paint, o: TubeOpt) {
    const st = this.seg(o.steps ?? pts.length * 2, 2), rings: Ring[] = []; for (let i = 0; i <= st; i++) { const t = i / st, q = typeof r === 'number' ? r : r(t); rings.push({ p: curve(pts, t), r: [q, q * (o.flat ?? 1)] }); } this.loft(rings, paint, { ...pass(o), crease: o.crease ?? 40, seg: o.seg ?? 6, caps: o.caps ?? true });
  }
  /** Leuchtender Riss: schmales Band knapp über einer Flächenfunktion entlang von (u,v)-Punkten. */
  crack(fn: (u: number, v: number) => V3, pts: [number, number][], width: number, paint: Paint, o: CrackOpt) { this.later(() => this.crackNow(fn, pts, width, paint, o)); }
  private crackNow(fn: (u: number, v: number) => V3, pts: [number, number][], width: number, paint: Paint, o: CrackOpt) {
    const part = this.begin({ ...o, noOcc: true, line: false }), sd = o.side ?? (o.from ? facing(fn, o.from) : 1); let prev: number[] | null = null;
    pts.forEach(([u, v], i) => {
      const e = 0.02, p = fn(u, v), n = norm(cross(sub(fn(u + e, v), fn(u - e, v)), sub(fn(u, v + e), fn(u, v - e)))), q = pts[Math.min(pts.length - 1, i + 1)]!, l = pts[Math.max(0, i - 1)]!, d = norm(sub(fn(q[0], q[1]), fn(l[0], l[1]))), s = norm(cross(n, d));
      const w = width * (o.even ? 1 : i === 0 || i === pts.length - 1 ? 0.1 : 0.6 + 0.6 * h3(i, 2, u * 9)), k = (o.lift ?? 0.022) * sd, mk = (f: number): V3 => [p[0] + n[0] * k + s[0] * w * f, p[1] + n[1] * k + s[1] * w * f, p[2] + n[2] * k + s[2] * w * f];
      const a = this.vert(mk(-1), paint, o.skin, u, v), b = this.vert(mk(1), paint, o.skin, u, v); if (prev) { if (sd > 0) this.quad(prev[0]!, a, b, prev[1]!); else this.quad(prev[1]!, b, a, prev[0]!); } prev = [a, b];
    }); if (o.both) this.turned(part.f0); this.end(part);
  }

  /** Aufnäher auf einer Flächenfunktion: Umriss um eine Mitte, in Ringe und kurze Stücke geteilt; jeder Punkt liegt auf dem Stoff. So folgt er den Falten, statt in ihnen zu verschwinden. */
  patch(fn: (u: number, v: number) => V3, mid: [number, number], outline: [number, number][], paint: Paint, o: CrackOpt) {
    this.later(() => {
      const part = this.begin({ crease: 100, ...o, noOcc: true, line: false }), sd = o.side ?? (o.from ? facing(fn, o.from) : 1), e = 0.14, k = (o.lift ?? 0.014) * sd; // weite Spanne: Richtung der Bahn, nicht der einzelnen Falte
      const put = ([u, v]: [number, number]) => { const p = fn(u, v), n = norm(cross(sub(fn(u + e, v), fn(u - e, v)), sub(fn(u, v + e), fn(u, v - e)))); return this.vert([p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k], paint, o.skin, u, v); };
      // Fächer um `mid`; zu lange Kanten werden geteilt und die neuen Punkte liegen wieder auf dem Tuch. So folgt auch eine lange, schmale Zacke jeder Falte, statt sie als Sehne zu durchschneiden
      type P = [number, number]; const step = this.close ? 0.085 : 0.095, ids = new Map<string, number>(), name = (p: P) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`, at = (p: P) => { const n = name(p); let i = ids.get(n); if (i === undefined) ids.set(n, (i = put(p))); return i; };
      const half = (p: P, q: P): P => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], long = (p: P, q: P) => Math.max(Math.abs(q[0] - p[0]) / step, Math.abs(q[1] - p[1]) / (step * 2)) > 1;
      const lay = (p: P, q: P, r: P): void => {
        const pq = long(p, q), qr = long(q, r), rp = long(r, p); if (!pq && !qr && !rp) { if (sd > 0) this.tri(at(p), at(q), at(r)); else this.tri(at(r), at(q), at(p)); return; }
        if (pq && qr && rp) { const a = half(p, q), b = half(q, r), c = half(r, p); lay(p, a, c); lay(a, q, b); lay(c, b, r); lay(a, b, c); return; }
        if (!pq) return lay(q, r, p); // eine geteilte Kante nach vorn drehen
        if (rp && !qr) return lay(r, p, q); // die ungeteilte ans Ende
        const a = half(p, q); if (!qr) { lay(p, a, r); lay(a, q, r); return; } const b = half(q, r); lay(a, q, b); lay(p, a, b); lay(p, b, r);
      };
      // Zacken werden zuerst an ihrem Fuß abgetrennt: Sonst liefen lauter schmale Splitter von der Mitte bis in die Spitze, und das gröbere Netz der Spielansicht zerknitterte sie
      const n = outline.length, twice = (p: P, q: P, r: P) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), foot = (i: number): boolean => { const a = outline[(i + n - 1) % n]!, p = outline[i]!, b = outline[(i + 1) % n]!, whole = Math.abs(twice(mid, a, b)); return Math.sign(twice(a, p, b)) === Math.sign(twice(mid, a, b)) && Math.abs(twice(a, p, b)) > whole * 0.15 && whole > 0; };
      const spikes = outline.map((_, i) => n > 4 && foot(i) && !foot((i + n - 1) % n) && !foot((i + 1) % n)), core = outline.filter((_, i) => !spikes[i]);
      outline.forEach((p, i) => { if (spikes[i]) lay(outline[(i + n - 1) % n]!, p, outline[(i + 1) % n]!); }); core.forEach((p, i) => lay(mid, p, core[(i + 1) % core.length]!));
      this.turned(part.f0); // ein Aufnäher spannt sich über die Falten: Von der Kante her sieht man dort seine Unterseite
      this.end(part);
    });
  }

  /** Alle Dreiecke ab `from` noch einmal, von hinten gesehen */
  private turned(from: number) { const F = this.faces.slice(from, this.fcount); for (let f = 0; f < F.length; f += 3) { const [a, b, c] = [F[f]!, F[f + 1]!, F[f + 2]!]; if (this.flip) this.tri(a, b, c); else this.tri(a, c, b); } }
  /** Nieten auf einer Flächenfunktion: flache Kuppen, eine Seite dunkel, ohne eigene Umrisshülle. Nur in der Nahstufe. */
  rivets(fn: (u: number, v: number) => V3, pts: [number, number][], r: number, paint: Paint, o: CrackOpt) { if (this.close) this.later(() => this.rivetsNow(fn, pts, r, paint, o)); }
  private rivetsNow(fn: (u: number, v: number) => V3, pts: [number, number][], r: number, paint: Paint, o: CrackOpt) {
    const part = this.begin({ ...o, noOcc: true, line: false, crease: 70 }), sd = o.side ?? (o.from ? facing(fn, o.from) : 1), e = 0.02, n = 4;
    for (const [u, v] of pts) {
      const p = fn(u, v), a = norm(sub(fn(u + e, v), fn(u - e, v))), c = norm(cross(a, sub(fn(u, v + e), fn(u, v - e)))), b = cross(c, a), l = o.lift ?? 0.016, at = (k: number, w: number, h: number): V3 => { const x = Math.cos((k / n) * 2 * Math.PI) * w, y = Math.sin((k / n) * 2 * Math.PI) * w, z = (l + h) * sd; return [p[0] + a[0] * x + b[0] * y + c[0] * z, p[1] + a[1] * x + b[1] * y + c[1] * z, p[2] + a[2] * x + b[2] * y + c[2] * z]; };
      const foot: number[] = [], top = this.vert(at(0, 0, r * 0.8), paint, o.skin, u, v, 1.35); for (let k = 0; k < n; k++) foot.push(this.vert(at(k, r * 1.1, 0), paint, o.skin, u, v, k < 2 ? 0.9 : 0.2)); // eine Seite im Schatten
      for (let k = 0; k < n; k++) { const m = (k + 1) % n; if (sd > 0) this.tri(foot[k]!, foot[m]!, top); else this.tri(foot[k]!, top, foot[m]!); }
    } this.end(part);
  }
  /** Eingeschnittene Tuschelinie auf einer Fläche: Plattenstoß, Naht, Kerbe. Nur in der Nahstufe. */
  seam(fn: (u: number, v: number) => V3, pts: [number, number][], width: number, o: CrackOpt & { paint?: Paint }) { // Zwischenpunkte, damit die Linie auf der Wölbung liegt
    if (!this.close) return; const n = Math.max(3, pts.length * 2 - 1), l: [number, number][] = []; for (let i = 0; i < n; i++) { const f = Math.min(pts.length - 1.0001, (i / (n - 1)) * (pts.length - 1)), k = Math.floor(f), a = pts[k]!, b = pts[k + 1]!; l.push([a[0] + (b[0] - a[0]) * (f - k), a[1] + (b[1] - a[1]) * (f - k)]); }
    this.crack(fn, l, width, o.paint ?? SEAM, { lift: 0.017, ...o }); }

  /** Waffenrahmen einer Hand: +Y = Klingenrichtung, +X = Schneide, Ursprung in der Faust. */
  weapon(hand: 'R' | 'L', fn: (skin: string) => void) {
    const p = this.rig.at('wpn' + hand); this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeTranslation(p[0], p[1], p[2])).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0))); this.hold(hand, fn); this.m = this.stack.pop()!;
  }
  /** Rahmen eines gehaltenen Gegenstands (Schild, Buch): +Z = Vorderseite, +Y = oben. */
  held(hand: 'R' | 'L', fn: (skin: string) => void) { this.at(this.rig.at('wpn' + hand), [0, 0, 0], 1, () => this.hold(hand, fn)); }

  get triangles() { return this.fcount / 3; }

  /** Schließt das Zeichnen ab. Das gelieferte Netz ist noch leer: Normalen mit Knickwinkel, Hülle, Farben, Gewichte und Verschattung füllt `bakeSteps`. */
  finish(o: FinishOpt = {}): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); this.due++; open.set(g, () => this.bake(g, o)); return g; }
  /** bestellte, noch ungefüllte Netze */ private due = 0;
  /**
   * Alle Netze stehen: Arbeitsfelder, Zeichenplan und die gelesene Datei loslassen. Bewegungen eines Modells (`life`, `extra`) sehen den Baukasten über ihren gemeinsamen Rahmen und hielten sonst alles davon fest,
   * solange das Modell im Vorrat liegt (0,3 bis 1 MB je Figur).
   */
  private clear(): void {
    this.pos = this.shade = this.uv = this.ws = new Float64Array(0); this.hat = new Float32Array(0); this.faces = this.ids = new Int32Array(0); this.cap = this.fcap = 0;
    this.runs = []; this.run = null; this.slots = []; this.slot = null; this.plan = []; this.bound.clear(); this.only = null;
  }

  private *bake(g: THREE.BufferGeometry, o: FinishOpt): Steps {
    for (const draw of this.plan) { const r = draw(); if (r) yield* r; yield; } const { pos: P } = this, parts = this.slots.flat(), F = this.faces.subarray(0, this.fcount), nv = this.count, b = new Baker(P, F, nv); yield; b.normals(); yield; let work = 0;
    for (let p = 0; p < parts.length; p++) { const part = parts[p]!; b.smooth(part, p + 1); if ((work += part.f1 - part.f0) > 600) { work = 0; yield; } }
    const body = b.ni; b.beginHull(); for (const part of parts) if (part.line) { b.hull(part); if ((work += part.f1 - part.f0) > 2400) { work = 0; yield; } } b.endHull(); yield;
    // Farben, Material und Gewichte der gezeichneten Punkte, danach auf die Netzpunkte verteilt
    const look: Look = { col: new Float32Array(nv * 3), mat: new Uint8Array(nv * 4), bi: new Uint8Array(nv * 4), bw: new Float32Array(nv * 4), ao: new Uint8Array(nv) }, { runs } = this; yield;
    for (let r = 0, v = 0; r < runs.length; r++) for (const end = runs[r + 1]?.v0 ?? nv; v < end; ) { const to = Math.min(end, v + 100); this.dress(runs[r]!, v, to, look); if ((work += to - v) >= 100) { work = 0; yield; } v = to; }
    const n = b.nb + b.nh, src = b.src.subarray(0, n), pos = new Float32Array(n * 3), aoOn = new Uint8Array(n), normal = b.nrm.slice(0, n * 3); yield; const color = pickPoints(look.col, 3, src, n), hat = pickPoints(this.hat, 3, src, n); yield;
    const mat = pickPoints(look.mat, 4, src, n), si = pickPoints(look.bi, 4, src, n), sw = pickPoints(look.bw, 4, src, n); yield;
    for (let i = 0; i < n; i++) { const v = src[i]!; pos[i * 3] = P[v * 3]!; pos[i * 3 + 1] = P[v * 3 + 1]!; pos[i * 3 + 2] = P[v * 3 + 2]!; if (i < b.nb) aoOn[i] = look.ao[v]!; else hat[i * 3 + 2] = b.airy[i - b.nb] ? AIRY : HULL; } yield;
    // Verschattung wirkt auf das Licht (Schraffur), nicht auf die Farbe
    const amt = o.ao ?? 1, ao = new Float32Array(n).fill(1), occ = new Int32Array(F.length); let no = 0; for (const p of parts) if (p.occ) { occ.set(F.subarray(p.f0, p.f1), no); no += p.f1 - p.f0; } yield;
    if (amt > 0) yield* occlusionSteps(P, occ.subarray(0, no), pos, normal, aoOn, o.aoReach ?? 0.4, o.ground ?? 1, ao);
    for (let i = 0; i < b.nb; i++) mat[i * 4 + 1] = byte(((1 - amt * (1 - ao[i]!)) * this.shade[src[i]!]!) / 1.4);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('hatchDir', new THREE.BufferAttribute(hat, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const index = b.out.subarray(0, b.ni); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1)); g.userData.body = body; o.then?.(g);
    if (!--this.due) this.clear();
  }

  /** Farbe, Material und Gewichte der Punkte from..to eines Abschnitts. */
  private dress(r: Run, from: number, to: number, out: Look) {
    const { paint, skin, limbs } = r, { pos, uv } = this, { col, mat, bi, bw } = out, raw = paint.raw || !!paint.glow, a = washColor(paint.c, raw), b = paint.c2 !== undefined ? washColor(paint.c2, raw) : null, n = paint.noise ?? 0.16;
    const metal = byte(paint.metal ?? 0), glow = byte(paint.glow ?? 0), tint = byte(paint.tint ?? 0), ao = paint.ao === false || paint.glow ? 0 : 1, id = this.ids, w = this.ws;
    for (let i = from; i < to; i++) {
      const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!, u = uv[i * 2]!, v = uv[i * 2 + 1]!, k = 1 + n * (noise3(x * 7 + 7, y * 7, z * 7) - 0.5) * 0.8; let R = a.r, G = a.g, B = a.b;
      if (b) { const t = Math.min(1, Math.max(0, v)) * 0.85; R += (b.r - R) * t; G += (b.g - G) * t; B += (b.b - B) * t; }
      col[i * 3] = R * k; col[i * 3 + 1] = G * k; col[i * 3 + 2] = B * k; mat[i * 4] = metal; mat[i * 4 + 2] = glow; mat[i * 4 + 3] = tint; out.ao[i] = ao; let m = 0;
      const own = this.bound.get(i); if (own) out.ao[i] = 0; // wie der Körper darunter: Der Umhang verschattet beide nicht
      if (typeof skin === 'string' && !own) { bi[i * 4] = limbs[0]!.id; bw[i * 4] = 1; continue; }
      if (own) for (let e = 0; e < own.length; e += 2) m = insert(id, w, m, own[e]!, own[e + 1]!);
      else if (typeof skin === 'function') { const l = skin(x, y, z, u, v); for (let e = 0; e < l.length; e += 2) { const q = l[e]!; m = insert(id, w, m, typeof q === 'string' ? this.boneId(q, r.swap) : q, l[e + 1] as number); } }
      else for (let e = 0; e < limbs.length; e++) { // Abstand zu den Knochensegmenten → weicher Übergang am Gelenk
        const L = limbs[e]!, t = Math.min(1, Math.max(0, ((x - L.ax) * L.dx + (y - L.ay) * L.dy + (z - L.az) * L.dz) / L.dd)), d = hypot3(x - L.ax - L.dx * t, y - L.ay - L.dy * t, z - L.az - L.dz * t) + 0.004; m = insert(id, w, m, L.id, 1 / d ** 7);
      }
      if (m > 4) { let c = 4; while (c > 1 && w[c - 1]! <= w[c]! * 1.02) c--; m = c; } // Gleichstand (Mittelnaht) nie halb abschneiden
      let s = 0, sum = 0; for (let e = 0; e < m; e++) s += w[e]!; const top = w[0]! / s; for (let e = 0; e < m; e++) { const q = w[e]! / s; w[e] = q > 0.02 * top ? q : 0; sum += w[e]!; }
      for (let e = 0; e < m; e++) { bi[i * 4 + e] = w[e] ? id[e]! : 0; bw[i * 4 + e] = w[e]! / sum; }
    }
  }
  /** Zwischenspeicher der Gewichte eines Punkts */
  private ids = new Int32Array(64); private ws = new Float64Array(64);
}
/** Aussehen je gezeichnetem Punkt */
interface Look { col: Float32Array; mat: Uint8Array; bi: Uint8Array; bw: Float32Array; ao: Uint8Array }
/** Gewicht absteigend einsortieren (Gleichstand behält die Reihenfolge); liefert die neue Länge. Nichtpositive entfallen. */
function insert(id: Int32Array, w: Float64Array, n: number, bone: number, x: number): number {
  if (!(x > 0)) return n; let i = n; while (i > 0 && w[i - 1]! < x) { w[i] = w[i - 1]!; id[i] = id[i - 1]!; i--; } w[i] = x; id[i] = bone; return n + 1;
}
/** Ganzzahlschlüssel eines Orts im Raster 1/k Meter */
const spotKey = (P: Float64Array, v: number, k: number) => ((Math.round(P[v * 3]! * k) + 32768) * 65536 + Math.round(P[v * 3 + 1]! * k) + 32768) * 65536 + Math.round(P[v * 3 + 2]! * k) + 32768;

/** Baut aus gezeichneten Punkten und Dreiecken die Netzpunkte: Körper mit Knickwinkel, danach die Hülle für den Tuscherand. */
class Baker {
  /** Flächennormalen und ihre Längen */ private fn: Float32Array; private fl: Float64Array;
  /** Netzpunkt → gezeichneter Punkt, seine Normale, fertiger Index */ readonly src: Int32Array; readonly nrm: Float32Array; readonly out: Int32Array; /** Eckenzahl im Index */ ni = 0; /** Netzpunkte des Körpers und der Hülle */ nb = 0; nh = 0;
  /** je Punkt: zuletzt gesehen in Teil/Gruppe, Nummer seines Orts, erster Netzpunkt (danach `next`) */ private mark: Int32Array; private spot: Int32Array; private head: Int32Array; private next: Int32Array; private code: Int32Array;
  /** Flächen je Ort */ private start: Int32Array; private list: Int32Array; private table: KeyTable; private hn!: Float64Array; private group = 0; private first = 0; private tag = 0;
  constructor(private P: Float64Array, private F: Int32Array, private nv: number) {
    const nc = F.length; this.fn = new Float32Array(nc); this.fl = new Float64Array(nc / 3); this.out = new Int32Array(nc * 2); this.src = new Int32Array(nc + nv); this.nrm = new Float32Array((nc + nv) * 3); this.table = borrowTable(nv);
    this.mark = new Int32Array(nv); this.spot = new Int32Array(nv); this.head = new Int32Array(nv); this.next = new Int32Array(nc); this.code = new Int32Array(nc); this.start = new Int32Array(nv + 1); this.list = new Int32Array(nc);
  }
  normals() {
    const { P, F, fn, fl } = this;
    for (let i = 0; i < F.length; i += 3) { const a = F[i]! * 3, b = F[i + 1]! * 3, c = F[i + 2]! * 3, x = P[a]!, y = P[a + 1]!, z = P[a + 2]!, ux = P[b]! - x, uy = P[b + 1]! - y, uz = P[b + 2]! - z, vx = P[c]! - x, vy = P[c + 1]! - y, vz = P[c + 2]! - z; fn[i] = uy * vz - uz * vy; fn[i + 1] = uz * vx - ux * vz; fn[i + 2] = ux * vy - uy * vx; fl[i / 3] = hypot3(fn[i]!, fn[i + 1]!, fn[i + 2]!); }
  }
  /** Körper eines Teils: Punkte am selben Ort verschweißen; Flächen unterhalb des Knickwinkels teilen sich die Normale. */
  smooth({ f0, f1, crease }: Part, tag: number) {
    const { P, F, fn, fl, src, nrm, out, mark, spot, head, next, code, start, list, table } = this; let { ni, nb } = this; table.clear();
    for (let i = f0; i < f1; i++) { const v = F[i]!; if (mark[v] !== tag) { mark[v] = tag; const known = table.size, q = (spot[v] = table.id(spotKey(P, v, 2e3))); if (q === known) start[q] = 0; head[v] = -1; } start[spot[v]!]!++; }
    const spots = table.size; let sum = 0; for (let q = 0; q < spots; q++) start[q] = sum += start[q]!; start[spots] = sum;
    for (let i = f1 - 1; i >= f0; i--) list[--start[spot[F[i]!]!]!] = (i / 3) | 0; // von hinten gefüllt: Die Flächen behalten ihre Reihenfolge, start[q] zeigt danach auf den Anfang
    for (let i = f0; i < f1; i++) {
      const f = (i / 3) | 0, al = fl[f]!; if (al < 1e-10) continue; // entartet
      const v = F[i]!, q = spot[v]!, end = start[q + 1]!, ax = fn[f * 3]!, ay = fn[f * 3 + 1]!, az = fn[f * 3 + 2]!; let x = 0, y = 0, z = 0;
      for (let j = start[q]!; j < end; j++) { const e = list[j]!, bl = fl[e]!; if (bl < 1e-10) continue; const bx = fn[e * 3]!, by = fn[e * 3 + 1]!, bz = fn[e * 3 + 2]!; if ((ax * bx + ay * by + az * bz) / (al * bl) >= crease) { x += bx; y += by; z += bz; } }
      const l = hypot3(x, y, z) || 1; x /= l; y /= l; z /= l; const k = ((Math.round(x * 60) + 64) * 128 + Math.round(y * 60) + 64) * 128 + Math.round(z * 60) + 64; let id = head[v]!; while (id >= 0 && code[id] !== k) id = next[id]!;
      if (id < 0) { id = nb++; src[id] = v; nrm[id * 3] = x; nrm[id * 3 + 1] = y; nrm[id * 3 + 2] = z; code[id] = k; next[id] = head[v]!; head[v] = id; } out[ni++] = id;
    }
    this.ni = ni; this.nb = nb;
  }
  /** je Hüllpunkt: gehört zu einer Tuchlage */ airy!: Uint8Array;
  beginHull() { this.airy = new Uint8Array(this.nv * 2); this.mark.fill(0); this.hn = new Float64Array(this.nv * 3); }
  /** Netzpunkt der Hülle zu Punkt v; Teile einer Gruppe teilen sich die Orte */
  private shell(v: number, sheet: boolean): number { const { mark, spot, tag } = this; if (mark[v] === tag) return spot[v]!; mark[v] = tag; const q = this.first + this.table.id(spotKey(this.P, v, 400)); if (q === this.nh) { this.airy[this.nh] = sheet ? 1 : 0; this.src[this.nb + this.nh++] = v; } return (spot[v] = q); }
  /** Hülle eines Teils: verschweißte Punkte mit geglätteter Normale, Dreiecke umgedreht */
  hull(part: Part) {
    const { F, fn, fl, out, hn, nb } = this; let ni = this.ni; if (part.group !== this.group) { this.table.clear(); this.first = this.nh; this.tag++; this.group = part.group; }
    for (let i = part.f0; i < part.f1; i += 3) {
      if (fl[i / 3]! < 1e-10) continue; const x = fn[i]!, y = fn[i + 1]!, z = fn[i + 2]!, a = this.shell(F[i]!, part.sheet), b = this.shell(F[i + 1]!, part.sheet), c = this.shell(F[i + 2]!, part.sheet);
      hn[a * 3]! += x; hn[a * 3 + 1]! += y; hn[a * 3 + 2]! += z; hn[b * 3]! += x; hn[b * 3 + 1]! += y; hn[b * 3 + 2]! += z; hn[c * 3]! += x; hn[c * 3 + 1]! += y; hn[c * 3 + 2]! += z; out[ni] = nb + a; out[ni + 1] = nb + c; out[ni + 2] = nb + b; ni += 3;
    } this.ni = ni;
  }
  endHull() { returnTable(this.table); const { hn, nrm, nb } = this; for (let q = 0; q < this.nh; q++) { const a = q * 3, b = (nb + q) * 3, l = hypot3(hn[a]!, hn[a + 1]!, hn[a + 2]!) || 1; nrm[b] = hn[a]! / l; nrm[b + 1] = hn[a + 1]! / l; nrm[b + 2] = hn[a + 2]! / l; } }
}
/** Netz sofort fertigstellen */
export const bakeNow = (g: THREE.BufferGeometry) => finishSteps(bakeSteps(g));
