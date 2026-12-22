/** Geometrie-Baukasten: Loft-Körper, Schalenplatten mit Kantenband, Tuch, Klingen, Hörner. Farben, Material und Gewichte liegen je Vertex. */
import * as THREE from 'three';
import type { Rig, V3 } from './rig';
import { bakeOcclusion } from './occlusion';

import { HULL, STIPPLE } from './material';

/** Oberflächenwerte: Metall (harte Glanzbänder), Rauheit (ohne Wirkung im Stich), Leuchten, Anteil der Spielerfarbe. */
export interface Mat { metal?: number; rough?: number; glow?: number; tint?: number }
export interface Paint extends Mat {
  /** Grundfarbe */ c: string | number; /** zweite Farbe am Ende des Verlaufs (v = 1) */ c2?: string | number;
  /** Fleckigkeit 0..1 */ noise?: number; /** Verschattung backen (Standard ja) */ ao?: boolean; /** Farbton unverändert übernehmen statt für den Stich aufzuhellen */ raw?: boolean; /** Schatten punktiert statt schraffiert (Haut, Fell, Stein, Moos) */ stipple?: boolean;
}
export type Skin = string | string[] | ((x: number, y: number, z: number, u: number, v: number) => (string | number)[]);
export interface PartOpt { skin: Skin; /** Knickwinkel in Grad, darunter wird geglättet */ crease?: number; /** wirft keine gebackene Verschattung */ noOcc?: boolean; /** Linienwinkel der Schraffur in Flächenkoordinaten: 0 = Linien längs (Stofffall), π/2 = quer (um den Körper) */ hatch?: number; /** Tuscherand (Standard ja) */ line?: boolean }
export interface Ring {
  p: V3; /** Halbachsen quer (x) und vorn/hinten (z) im Ringsystem */ r: [number, number] | number;
  /** Halbachse nach hinten, falls abweichend */ back?: number; /** Superellipsen-Exponent, 2 = Ellipse, größer = kantiger */ n?: number;
  /** Radiusfaktor je Winkel (0 = +x, π/2 = +z) */ f?: (a: number) => number; /** Verlauf 0..1, Standard Ringfortschritt */ v?: number;
}

const col = new THREE.Color();
const fract = (x: number) => x - Math.floor(x);
const h3 = (x: number, y: number, z: number) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
const hi = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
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
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz); let s = 0;
  for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = i >> 2; s += hi(ix + a, iy + b, iz + c) * (a ? fx : 1 - fx) * (b ? fy : 1 - fy) * (c ? fz : 1 - fz); }
  return s;
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Punkt auf einer Catmull-Rom-Kurve */
export function curve(pts: V3[], t: number): V3 {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), k = f - i;
  const a = pts[Math.max(0, i - 1)]!, b = pts[i]!, c = pts[i + 1]!, d = pts[Math.min(n, i + 2)]!;
  return [0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * k + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * k * k + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * k * k * k)) as V3;
}

/** Bogenlängen einer Fläche in u- und v-Richtung */
function span(fn: (u: number, v: number) => V3): [number, number] { let a = 0, b = 0; for (let i = 0; i < 8; i++) { a += Math.hypot(...sub(fn((i + 1) / 8, 0.5), fn(i / 8, 0.5))); b += Math.hypot(...sub(fn(0.5, (i + 1) / 8), fn(0.5, i / 8))); } return [a || 0.01, b || 0.01]; }
/** +1, wenn du × dv in der Flächenmitte von `from` weg zeigt. */
function facing(fn: (u: number, v: number) => V3, from: V3): 1 | -1 { const p = fn(0.5, 0.5), n = cross(sub(fn(0.55, 0.5), fn(0.45, 0.5)), sub(fn(0.5, 0.55), fn(0.5, 0.45))), d = sub(p, from); return n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0 ? 1 : -1; }

/** gemeinsame Teilangaben an loft weiterreichen */
const pass = (o: PartOpt) => ({ skin: o.skin, noOcc: !!o.noOcc, ...(o.hatch !== undefined ? { hatch: o.hatch } : {}), ...(o.line !== undefined ? { line: o.line } : {}) });
interface Part { v0: number; v1: number; f0: number; f1: number; crease: number; occ: boolean; line: boolean; /** Teile mit gleicher Gruppe teilen sich eine Hülle */ group: number }

export class Sculpt {
  private pos: number[] = []; private col: number[] = []; private mat: number[] = []; private bi: number[] = []; private bw: number[] = []; private ao: number[] = []; private shade: number[] = []; private hat: number[] = [];
  private faces: number[] = []; private parts: Part[] = [];
  private m = new THREE.Matrix4(); private stack: THREE.Matrix4[] = []; private flip = false; private group = 0; private groups = 0; private swap = false; private tmp = new THREE.Vector3();
  /** detail: 1 = volle Unterteilung, 0.5 = halb (Schwärme, niedrige Qualität) */
  constructor(readonly rig: Rig, readonly detail = 1) {}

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
  private boneId(n: string) { return this.rig.id(this.swap ? n.replace(/L(\d*)$/, 'R$1') : n); }

  private weights(skin: Skin, x: number, y: number, z: number, u: number, v: number): void {
    let list: [number, number][] = [];
    if (typeof skin === 'string') list = [[this.boneId(skin), 1]];
    else if (typeof skin === 'function') { const l = skin(x, y, z, u, v); for (let i = 0; i < l.length; i += 2) list.push([typeof l[i] === 'string' ? this.boneId(l[i] as string) : (l[i] as number), l[i + 1] as number]); }
    else for (const n of skin) { // Abstand zu den Knochensegmenten → weicher Übergang am Gelenk
      const i = this.boneId(n), a = i * 3, r = this.rig, t = r.tail(i), ax = r.pos[a]!, ay = r.pos[a + 1]!, az = r.pos[a + 2]!, dx = t[0] - ax, dy = t[1] - ay, dz = t[2] - az;
      const k = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
      const d = Math.hypot(x - ax - dx * k, y - ay - dy * k, z - az - dz * k) + 0.004; list.push([i, 1 / d ** 7]);
    }
    list = list.filter((e) => e[1] > 0).sort((a, b) => b[1] - a[1]); if (list.length > 4) { let n = 4; while (n > 1 && list[n - 1]![1] <= list[n]![1] * 1.02) n--; list = list.slice(0, n); } // Gleichstand (Mittelnaht) nie halb abschneiden
    let s = 0; for (const e of list) s += e[1]; const top = list[0]![1] / s;
    for (let i = 0; i < 4; i++) { const e = list[i]; const w = e ? e[1] / s : 0; this.bi.push(e && w > 0.02 * top ? e[0] : 0); this.bw.push(e && w > 0.02 * top ? w : 0); }
    const o = this.bw.length - 4; const sum = this.bw[o]! + this.bw[o + 1]! + this.bw[o + 2]! + this.bw[o + 3]!; for (let i = 0; i < 4; i++) this.bw[o + i]! /= sum;
  }

  begin(o: PartOpt): Part { return { v0: this.pos.length / 3, v1: 0, f0: this.faces.length, f1: 0, crease: Math.cos(((o.crease ?? 40) * Math.PI) / 180), occ: !o.noOcc, line: o.line !== false, group: this.group || -this.parts.length - 1 }; }
  end(p: Part) { p.v1 = this.pos.length / 3; p.f1 = this.faces.length; if (p.v1 > p.v0) this.parts.push(p); }

  /** Einzelner Vertex in lokalen Koordinaten; liefert den Index. */
  vert(p: V3, paint: Paint, skin: Skin, u = 0, v = 0, shade = 1, h?: V3): number {
    const w = this.tmp.set(p[0], p[1], p[2]).applyMatrix4(this.m), n = paint.noise ?? 0.16;
    const raw = paint.raw || !!paint.glow; col.copy(washColor(paint.c, raw)); if (paint.c2 !== undefined) col.lerp(washColor(paint.c2, raw), Math.min(1, Math.max(0, v)) * 0.85);
    const k = 1 + n * (noise3(w.x * 7 + 7, w.y * 7, w.z * 7) - 0.5) * 0.8;
    this.pos.push(w.x, w.y, w.z); this.col.push(col.r * k, col.g * k, col.b * k); this.shade.push(shade); const st = paint.stipple ? STIPPLE : 0; if (h) this.hat.push(h[0], h[1], h[2] + st); else this.hat.push(w.x * 0.8 + w.z * 0.6, w.y * 1.0 + w.z * 0.15 + w.x * 0.1, 1.4 + st);
    this.mat.push(paint.metal ?? 0, 0, paint.glow ?? 0, paint.tint ?? 0); this.ao.push(paint.ao === false || paint.glow ? 0 : 1);
    this.weights(skin, w.x, w.y, w.z, u, v); return this.pos.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { if (this.flip) this.faces.push(a, c, b); else this.faces.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number) { this.tri(a, b, c); this.tri(a, c, d); }

  /** Körper aus Querschnittsringen entlang einer Achse. Ringe werden senkrecht zum Verlauf ausgerichtet (`flat`: waagerecht). */
  loft(rings: Ring[], paint: Paint, o: PartOpt & { seg?: number; caps?: boolean | 'start' | 'end'; flat?: boolean; twist?: number; shade?: (a: number, v: number) => number }) {
    const part = this.begin(o), n = this.seg(o.seg ?? 10, 4), rows: number[][] = [], flat2: [V3, number, number][][] = [];
    const hAng = o.hatch ?? 1.36; let rm = 0; for (const r of rings) rm += (typeof r.r === 'number' ? r.r : (r.r[0] + r.r[1]) / 2) / rings.length;
    let len = 0; const L = rings.map((r, i) => (i ? (len += Math.hypot(...sub(r.p, rings[i - 1]!.p))) : 0));
    // mitgeführtes Bezugssystem
    let ref: V3 = [1, 0, 0];
    rings.forEach((r, i) => {
      const t = o.flat ? ([0, rings[rings.length - 1]!.p[1] >= rings[0]!.p[1] ? 1 : -1, 0] as V3) : norm(sub(rings[Math.min(rings.length - 1, i + 1)]!.p, rings[Math.max(0, i - 1)]!.p));
      if (!i && Math.abs(t[0]) > 0.9) ref = [0, 1, 0];
      const zt = norm(cross(ref, t)), x = norm(cross(t, zt)), z = zt; ref = x;
      const [rx, rz] = typeof r.r === 'number' ? [r.r, r.r] : r.r, e = 2 / (r.n ?? 2), row: number[] = [], f2: [V3, number, number][] = [], v = r.v ?? (len ? L[i]! / len : 0), tw = (o.twist ?? 0) * v;
      for (let k = 0; k <= n; k++) { // Naht doppelt, damit die Schraffur sauber umläuft
        const a = (k === n ? 0 : k / n) * Math.PI * 2 + tw, ca = Math.cos(a), sa = Math.sin(a), f = r.f ? r.f(a - tw) : 1;
        const px = Math.sign(ca) * Math.abs(ca) ** e * rx * f, pz = Math.sign(sa) * Math.abs(sa) ** e * (sa < 0 && r.back !== undefined ? r.back : rz) * f;
        const q: V3 = [r.p[0] + x[0] * px + z[0] * pz, r.p[1] + x[1] * px + z[1] * pz, r.p[2] + x[2] * px + z[2] * pz]; f2.push([q, px, pz]);
        row.push(this.vert(q, paint, o.skin, k / n, v, o.shade ? o.shade(a - tw, v) : 1, [(k / n) * Math.PI * 2 * rm, L[i]!, hAng]));
      }
      rows.push(row); flat2.push(f2);
    });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) { const a = rows[i]!, b = rows[i + 1]!, k1 = k + 1; this.quad(a[k]!, b[k]!, b[k1]!, a[k1]!); }
    const cap = (f2: [V3, number, number][], r: Ring, end: boolean) => { const w = end ? 1 : 0, row = f2.map(([q, x, z]) => this.vert(q, paint, o.skin, 0, w, 1, [x, z, 0.8])), c = this.vert(r.p, paint, o.skin, 0, w, 1, [0, 0, 0.8]); for (let k = 0; k < n; k++) { if (end) this.tri(row[k]!, c, row[k + 1]!); else this.tri(row[k + 1]!, c, row[k]!); } };
    if (o.caps === true || o.caps === 'start') cap(flat2[0]!, rings[0]!, false); if (o.caps === true || o.caps === 'end') cap(flat2[flat2.length - 1]!, rings[rings.length - 1]!, true);
    this.end(part);
  }

  /**
   * Gewölbte Rüstplatte über einer Flächenfunktion (u, v in 0..1 → Punkt). Mit hellem Kantenband, Stärke und Fase.
   * `side` legt fest, in welche Richtung die Fläche nach außen zeigt.
   */
  plate(fn: (u: number, v: number) => V3, paint: Paint, o: PartOpt & { nu?: number; nv?: number; trim?: number; trimPaint?: Paint; thick?: number; raise?: number; closedU?: boolean; side?: 1 | -1; /** Punkt im Inneren, bestimmt die Außenseite automatisch */ from?: V3; ridge?: (u: number, v: number) => number; inner?: boolean }) {
    const side = o.side ?? (o.from ? facing(fn, o.from) : 1), nu = this.seg(o.nu ?? 5, 2), nv = this.seg(o.nv ?? 4, 2), trim = o.trim ?? 0.09, tp = o.trimPaint ?? paint, th = (o.thick ?? 0.018), raise = o.raise ?? 0.007;
    const nrm = (u: number, v: number): V3 => {
      const e = 0.02, u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
      let du = sub(fn(u1, v), fn(u0, v)), dv = sub(fn(u, v1), fn(u, v0)); if (Math.hypot(...du) < 1e-5) du = sub(fn(u1, 0.5), fn(u0, 0.5)); if (Math.hypot(...dv) < 1e-5) dv = sub(fn(0.5, v1), fn(0.5, v0));
      const c = norm(cross(du, dv)); return side > 0 ? c : [-c[0], -c[1], -c[2]];
    };
    const at = (u: number, v: number, h: number): V3 => { const p = fn(u, v), n = nrm(u, v), r = h + (o.ridge ? o.ridge(u, v) : 0); return [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r]; };
    const [SU, SV] = span(fn), hAng = o.hatch ?? 1.42, hc = (u: number, v: number): V3 => [u * SU, v * SV, hAng];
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
    face(a0, a1, 1, Q - 2, paint, th); this.end(part);
    const band = this.begin({ ...o, crease: 35 }), hi = th + raise;
    const strip = (pts: [number, number, number, number][]) => { // je Eintrag: äußerer und innerer Rand in (u,v)
      let prev: number[] | null = null;
      for (const [uo, vo, ui, vi] of pts) { const a = this.vert(at(uo, vo, 0), tp, o.skin, uo, vo, 0.6, hc(uo, vo)), b = this.vert(at(uo, vo, hi), tp, o.skin, uo, vo, 1.25, hc(uo, vo)), c = this.vert(at(ui, vi, hi), tp, o.skin, ui, vi, 1.2, hc(ui, vi)), d = this.vert(at(ui, vi, th - 0.002), tp, o.skin, ui, vi, 0.4, hc(ui, vi)), cur = [a, b, c, d]; if (prev) for (let k = 0; k < 3; k++) { if (side > 0) this.quad(prev[k]!, cur[k]!, cur[k + 1]!, prev[k + 1]!); else this.quad(prev[k]!, prev[k + 1]!, cur[k + 1]!, cur[k]!); } prev = cur; }
    };
    const t = trim, iu = us.slice(a0, a1 + 1), iv = vs.slice(1, Q - 1), cl = !!o.closedU, x0 = cl ? 0 : t, x1 = cl ? 1 : 1 - t, map = (u: number) => (cl ? u : (u - x0) / (x1 - x0));
    strip(iu.map((u) => [map(u), 0, u, t])); strip([...iu].reverse().map((u) => [map(u), 1, u, 1 - t]));
    if (!cl) { const mv = (v: number) => (v - t) / (1 - 2 * t); strip([...iv].reverse().map((v) => [0, mv(v), t, v])); strip(iv.map((v) => [1, mv(v), 1 - t, v])); }
    this.end(band);
    if (o.inner) { const inn = this.begin({ ...o, noOcc: true }); const id: number[][] = []; for (const v of vs) id.push(us.map((u) => this.vert(at(u, v, -0.001), paint, o.skin, u, v, 0.35, hc(u, v)))); for (let j = 0; j < Q - 1; j++) for (let i = 0; i < P - 1; i++) { const a = id[j]![i]!, b = id[j]![i + 1]!, c = id[j + 1]![i + 1]!, d = id[j + 1]![i]!; if (side > 0) this.quad(a, d, c, b); else this.quad(a, b, c, d); } this.end(inn); }
    this.group = 0;
  }

  /** Beidseitiges Tuch über einer Flächenfunktion; `hem` färbt die unteren Reihen, `wear` schneidet Zacken in den Saum. */
  cloth(fn: (u: number, v: number) => V3, paint: Paint, o: PartOpt & { nu: number; nv: number; hem?: Paint; /** Saumbreite als Anteil der Länge */ hemW?: number; hemRows?: number; edgeW?: number; edge?: Paint; wear?: number; shade?: (u: number, v: number) => number; thick?: number; side?: 1 | -1; from?: V3 }) {
    const part = this.begin({ ...o, crease: o.crease ?? 60 }), nu = this.seg(o.nu, 3), nv = this.seg(o.nv, 3), sd = o.side ?? (o.from ? facing(fn, o.from) : 1), hw = o.hem ? (o.hemW ?? 0.055) * (o.hemRows ?? 1) : 0, ew = o.edge ? (o.edgeW ?? 0.06) : 0;
    const [SU, SV] = span(fn), hAng = o.hatch ?? 0.1;
    const cut = (i: number, u: number) => (o.wear ? o.wear * (0.15 + 0.85 * h3(Math.round(u * nu) * 1.7, 3.1, 9.2)) * (i % 2 ? 1 : 0.25) : 0);
    // Saum und Borte sind eigene Felder mit harter Farbkante
    const us: number[] = ew ? [0, ew] : [0], vs: number[] = [0]; for (let i = 1; i < nu; i++) us.push(ew + ((1 - 2 * ew) * i) / nu); if (ew) us.push(1 - ew); us.push(1); for (let j = 1; j < nv; j++) vs.push(((1 - hw) * j) / nv); if (hw) vs.push(1 - hw); vs.push(1);
    const surf = (back: number) => {
      const seen = new Map<string, number>(), P = us.length, Q = vs.length, get = (i: number, j: number, pa: Paint, tag: number) => { const k = `${i},${j},${tag}`; let id = seen.get(k); if (id !== undefined) return id; const u = us[i]!, v = vs[j]! * (1 - cut(i, u)); let p = fn(u, v); if (back) { const e = 0.03, a = sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), b = sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e))), n = norm(cross(a, b)); p = [p[0] - n[0] * back * sd, p[1] - n[1] * back * sd, p[2] - n[2] * back * sd]; } id = this.vert(p, pa, o.skin, u, v, (o.shade ? o.shade(u, v) : 1) * (back ? 0.42 : 1), [u * SU, v * SV, hAng]); seen.set(k, id); return id; };
      for (let j = 0; j < Q - 1; j++) for (let i = 0; i < P - 1; i++) { const h = hw && j === Q - 2, g = ew && (i === 0 || i === P - 2), pa = h ? o.hem! : g ? o.edge! : paint, t = h ? 1 : g ? 2 : 0, a = get(i, j, pa, t), b = get(i + 1, j, pa, t), c = get(i + 1, j + 1, pa, t), d = get(i, j + 1, pa, t); if (sd > 0 !== back > 0) this.quad(a, b, c, d); else this.quad(a, d, c, b); } };
    surf(0); this.end(part); const p2 = this.begin({ ...o, crease: 60, noOcc: true }); surf(o.thick ?? 0.012); this.end(p2);
  }

  /** Gebogenes, spitz zulaufendes Horn / Stachel / Kralle / Haarsträhne entlang einer Kurve. */
  horn(pts: V3[], r0: number, paint: Paint, o: PartOpt & { seg?: number; steps?: number; flat?: number; taper?: number; ribs?: number; tip?: number }) {
    const st = this.seg(o.steps ?? pts.length * 2, 2), rings: Ring[] = [];
    for (let i = 0; i <= st; i++) { const t = i / st, r = r0 * (Math.max(o.tip ?? 0, 1 - t ** (o.taper ?? 1.2)) * (1 + (o.ribs ? (i % 2 ? -o.ribs : o.ribs) : 0)) + 0.012); rings.push({ p: curve(pts, t), r: [r, r * (o.flat ?? 1)] }); }
    this.loft(rings, paint, { ...pass(o), crease: o.crease ?? 50, seg: o.seg ?? 5, caps: 'end' });
  }

  /** Klinge entlang +Y mit Rautenquerschnitt: je Station halbe Breite und Stärke; helle Schneiden, dunkler Kern. */
  blade(st: { y: number; w: number; x?: number; t?: number }[], paint: Paint, edge: Paint, o: PartOpt & { fuller?: Paint }) {
    this.group = ++this.groups;
    const mk = (pa: Paint, k0: number, k1: number, hh: (t: number) => [number, number], sh: number) => { for (const zs of [1, -1]) for (const xs of [1, -1]) { const part = this.begin({ ...o, crease: 25 }); let prev: number[] | null = null; for (const [i, s] of st.entries()) { const t = s.t ?? 0.014, [z0, z1] = hh(t), x = s.x ?? 0, v = i / (st.length - 1); const a = this.vert([x + xs * s.w * k0, s.y, zs * z0], pa, o.skin, 0, v, sh, [k0 * s.w, s.y, 0.9]), b = this.vert([x + xs * s.w * k1, s.y, zs * z1], pa, o.skin, 1, v, sh * (zs * xs > 0 ? 1.15 : 0.8), [k1 * s.w, s.y, 0.9]); if (prev) { if (xs * zs > 0) this.quad(prev[0]!, prev[1]!, b, a); else this.quad(prev[1]!, prev[0]!, a, b); } prev = [a, b]; } this.end(part); } };
    if (o.fuller) { mk(o.fuller, 0, 0.26, (t) => [t * 0.55, t * 0.9], 1); mk(paint, 0.26, 0.68, (t) => [t * 0.95, t * 0.72], 1); } else mk(paint, 0, 0.68, (t) => [t, t * 0.7], 1);
    mk(edge, 0.68, 1, (t) => [t * 0.7, 0.001], 1.1); this.group = 0;
  }

  /** Facettierter Kristall / Edelstein entlang +Y, um den Ursprung zentriert. */
  gem(p: V3, r: number, h: number, paint: Paint, o: PartOpt & { seg?: number; rot?: V3; waist?: number }) {
    this.at(p, o.rot ?? [0, 0, 0], 1, () => { const w = o.waist ?? 0.1; this.loft([{ p: [0, -h, 0], r: r * 0.04 }, { p: [0, -h * w, 0], r: r }, { p: [0, h * w * 1.6, 0], r: r * 0.92 }, { p: [0, h, 0], r: r * 0.04 }], paint, { ...o, seg: o.seg ?? 6, crease: 8 }); });
  }
  ball(p: V3, r: number | V3, paint: Paint, o: PartOpt & { seg?: number; rows?: number }) {
    const [x, y, z] = typeof r === 'number' ? [r, r, r] : r, n = this.seg(o.rows ?? 5, 3), rings: Ring[] = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI, c = Math.max(0.02, Math.cos(a)); rings.push({ p: [p[0], p[1] + Math.sin(a) * y, p[2]], r: [x * c, z * c] }); }
    this.loft(rings, paint, { ...o, flat: true, seg: o.seg ?? 8 });
  }
  /** Schlauch entlang einer Kurve mit Radiusfunktion. */
  tube(pts: V3[], r: number | ((t: number) => number), paint: Paint, o: PartOpt & { seg?: number; steps?: number; caps?: boolean; flat?: number }) {
    const st = this.seg(o.steps ?? pts.length * 2, 2), rings: Ring[] = []; for (let i = 0; i <= st; i++) { const t = i / st, q = typeof r === 'number' ? r : r(t); rings.push({ p: curve(pts, t), r: [q, q * (o.flat ?? 1)] }); } this.loft(rings, paint, { ...pass(o), crease: o.crease ?? 40, seg: o.seg ?? 6, caps: o.caps ?? true });
  }
  /** Leuchtender Riss: schmales Band knapp über einer Flächenfunktion entlang von (u,v)-Punkten. */
  crack(fn: (u: number, v: number) => V3, pts: [number, number][], width: number, paint: Paint, o: PartOpt & { side?: 1 | -1; from?: V3; lift?: number }) {
    const part = this.begin({ ...o, noOcc: true, line: false }), sd = o.side ?? (o.from ? facing(fn, o.from) : 1); let prev: number[] | null = null;
    pts.forEach(([u, v], i) => {
      const e = 0.02, p = fn(u, v), n = norm(cross(sub(fn(u + e, v), fn(u - e, v)), sub(fn(u, v + e), fn(u, v - e)))), q = pts[Math.min(pts.length - 1, i + 1)]!, l = pts[Math.max(0, i - 1)]!, d = norm(sub(fn(q[0], q[1]), fn(l[0], l[1]))), s = norm(cross(n, d));
      const w = width * (i === 0 || i === pts.length - 1 ? 0.1 : 0.6 + 0.6 * h3(i, 2, u * 9)), k = (o.lift ?? 0.022) * sd, mk = (f: number): V3 => [p[0] + n[0] * k + s[0] * w * f, p[1] + n[1] * k + s[1] * w * f, p[2] + n[2] * k + s[2] * w * f];
      const a = this.vert(mk(-1), paint, o.skin, u, v), b = this.vert(mk(1), paint, o.skin, u, v); if (prev) { if (sd > 0) this.quad(prev[0]!, a, b, prev[1]!); else this.quad(prev[1]!, b, a, prev[0]!); } prev = [a, b];
    }); this.end(part);
  }

  /** Waffenrahmen einer Hand: +Y = Klingenrichtung, +X = Schneide, Ursprung in der Faust. */
  weapon(hand: 'R' | 'L', fn: (skin: string) => void) {
    const p = this.rig.at('wpn' + hand); this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeTranslation(p[0], p[1], p[2])).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0))); fn('wpn' + hand); this.m = this.stack.pop()!;
  }
  /** Rahmen eines gehaltenen Gegenstands (Schild, Buch): +Z = Vorderseite, +Y = oben. */
  held(hand: 'R' | 'L', fn: (skin: string) => void) { this.at(this.rig.at('wpn' + hand), [0, 0, 0], 1, () => fn('wpn' + hand)); }

  get triangles() { return this.faces.length / 3; }

  /** Normalen mit Knickwinkel, gebackene Verschattung, Puffer. */
  finish(o: { ao?: number; aoReach?: number; ground?: number } = {}): THREE.BufferGeometry {
    const P = this.pos, F = this.faces, nf = F.length / 3, fn = new Float32Array(nf * 3), nv = P.length / 3;
    for (let f = 0; f < nf; f++) { const a = F[f * 3]! * 3, b = F[f * 3 + 1]! * 3, c = F[f * 3 + 2]! * 3, ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!; fn[f * 3] = uy * vz - uz * vy; fn[f * 3 + 1] = uz * vx - ux * vz; fn[f * 3 + 2] = ux * vy - uy * vx; }
    const outI: number[] = [], src: number[] = [], nrm: number[] = [];
    for (const part of this.parts) {
      const weld = new Map<number, number[]>(), key = (v: number) => ((Math.round(P[v * 3]! * 2e3) + 32768) * 65536 + Math.round(P[v * 3 + 1]! * 2e3) + 32768) * 65536 + Math.round(P[v * 3 + 2]! * 2e3) + 32768, keys: number[] = [];
      for (let i = part.f0; i < part.f1; i++) { const k = key(F[i]!); keys.push(k); let l = weld.get(k); if (!l) weld.set(k, (l = [])); l.push((i / 3) | 0); }
      const seen = new Map<number, number>();
      for (let i = part.f0; i < part.f1; i++) {
        const f = (i / 3) | 0, ax = fn[f * 3]!, ay = fn[f * 3 + 1]!, az = fn[f * 3 + 2]!, al = Math.hypot(ax, ay, az); if (al < 1e-10) continue; // entartet
        let x = 0, y = 0, z = 0; for (const g of weld.get(keys[i - part.f0]!)!) { const bx = fn[g * 3]!, by = fn[g * 3 + 1]!, bz = fn[g * 3 + 2]!, bl = Math.hypot(bx, by, bz); if (bl < 1e-10) continue; if ((ax * bx + ay * by + az * bz) / (al * bl) >= part.crease) { x += bx; y += by; z += bz; } }
        const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const k = ((F[i]! * 128 + Math.round(x * 60) + 64) * 128 + Math.round(y * 60) + 64) * 128 + Math.round(z * 60) + 64; let id = seen.get(k);
        if (id === undefined) { id = src.length; src.push(F[i]!); nrm.push(x, y, z); seen.set(k, id); } outI.push(id);
      }
    }
    // Hülle für den Tuscherand: je Teil verschweißte Punkte mit geglätteter Normale, Dreiecke umgedreht
    const body = outI.length, nb = src.length, hullSrc: number[] = [];
    let ids = new Map<number, number>(), keys = new Map<number, number>(), group = 0;
    for (const part of this.parts) { if (!part.line) continue; if (part.group !== group) { ids = new Map(); keys = new Map(); group = part.group; }
      const at = (vi: number) => { let id = ids.get(vi); if (id !== undefined) return id; const k = ((Math.round(P[vi * 3]! * 400) + 32768) * 65536 + Math.round(P[vi * 3 + 1]! * 400) + 32768) * 65536 + Math.round(P[vi * 3 + 2]! * 400) + 32768; id = keys.get(k); if (id === undefined) { id = hullSrc.length; hullSrc.push(vi); nrm.push(0, 0, 0); keys.set(k, id); } ids.set(vi, id); return id; };
      for (let i = part.f0; i < part.f1; i += 3) { const f = i / 3, x = fn[f * 3]!, y = fn[f * 3 + 1]!, z = fn[f * 3 + 2]!; if (Math.hypot(x, y, z) < 1e-10) continue; const c = [at(F[i]!), at(F[i + 1]!), at(F[i + 2]!)]; for (const q of c) { const b = (nb + q) * 3; nrm[b]! += x; nrm[b + 1]! += y; nrm[b + 2]! += z; } outI.push(nb + c[0]!, nb + c[2]!, nb + c[1]!); } }
    for (let q = nb; q < nb + hullSrc.length; q++) { const b = q * 3, l = Math.hypot(nrm[b]!, nrm[b + 1]!, nrm[b + 2]!) || 1; nrm[b]! /= l; nrm[b + 1]! /= l; nrm[b + 2]! /= l; } src.push(...hullSrc);
    const n = src.length, pos = new Float32Array(n * 3), color = new Float32Array(n * 3), mat = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), aoOn = new Float32Array(n), hat = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const s = src[i]!, hull = i >= nb; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[s * 3 + k]!; color[i * 3 + k] = this.col[s * 3 + k]!; hat[i * 3 + k] = this.hat[s * 3 + k]!; } for (let k = 0; k < 4; k++) { mat[i * 4 + k] = Math.round(Math.min(1, Math.max(0, this.mat[s * 4 + k]!)) * 255); si[i * 4 + k] = this.bi[s * 4 + k]!; sw[i * 4 + k] = this.bw[s * 4 + k]!; } if (hull) hat[i * 3 + 2] = HULL; aoOn[i] = hull ? 0 : this.ao[s]!; }
    const normal = new Float32Array(nrm), occ: number[] = []; for (const p of this.parts) if (p.occ) for (let i = p.f0; i < p.f1; i++) occ.push(F[i]!);
    const amt = o.ao ?? 1, ao = amt > 0 ? bakeOcclusion(P, occ, pos, normal, aoOn, o.aoReach ?? 0.4, o.ground ?? 1) : null; // Verschattung wirkt auf das Licht (Schraffur), nicht auf die Farbe
    for (let i = 0; i < nb; i++) { const k = (ao ? 1 - amt * (1 - ao[i]!) : 1) * this.shade[src[i]!]!; mat[i * 4 + 1] = Math.round(Math.min(1, Math.max(0, k / 1.4)) * 255); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('hatchDir', new THREE.BufferAttribute(hat, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(outI), 1) : new THREE.BufferAttribute(new Uint16Array(outI), 1)); void nv; g.userData.body = body; return g;
  }
}
