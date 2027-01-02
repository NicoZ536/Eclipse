/**
 * Hände mit beweglichen Fingern für die Filme von Paket Z3. Im Spiel sind Hände starr geschlossen oder halb offen; hier wird die Hand des Modells gegen eine eigene getauscht,
 * die sich je Bild öffnet, beugt und spreizt. Sie steckt im Netz der Figur, darum gelten Schraffur, Tuschekante und Licht wie beim übrigen Körper.
 * Raum der Hand: Handgelenk im Ursprung, Finger nach −y, Daumenseite +z, Handfläche der Linken nach −x (die Rechte ist ihr Spiegelbild).
 */
import * as THREE from 'three';
import { ARM_OUT, type V3 } from '../../figures/core/rig';
import type { FigureModel } from '../../figures/model';
import type { FilmStage } from '../stage';
import { boneAt, filmOnly, reindex } from './trim';
import { wide } from '../../figures/core/slim';
import type { Side } from './touch';

export interface Hold {
  /** Beugung je Finger vom Zeige- zum kleinen Finger oder für alle: 0 gestreckt, 1 Faust */ curl: number | readonly [number, number, number, number];
  /** Verteilung auf Grund-, Mittel- und Endgelenk (Bogenmaß bei curl = 1) */ joints?: V3;
  /** Finger auseinander, 0..1 */ spread?: number;
  /** Daumen: 0 liegt an, 1 greift quer über die Finger; `out` stellt ihn ab */ thumb?: number; out?: number;
}
const FIST: V3 = [1.15, 1.6, 0.85];
export const mixHold = (a: Hold, b: Hold, k: number): Hold => { const m = (x: number, y: number) => x + (y - x) * k, c = (h: Hold, i: number) => (typeof h.curl === 'number' ? h.curl : h.curl[i]!), ja = a.joints ?? FIST, jb = b.joints ?? FIST; return { curl: [0, 1, 2, 3].map((i) => m(c(a, i), c(b, i))) as [number, number, number, number], joints: [m(ja[0], jb[0]), m(ja[1], jb[1]), m(ja[2], jb[2])], spread: m(a.spread ?? 0, b.spread ?? 0), thumb: m(a.thumb ?? 0, b.thumb ?? 0), out: m(a.out ?? 0, b.out ?? 0) }; };
export const OPEN: Hold = { curl: 0.1, spread: 0.5, thumb: 0, out: 0.6 }, EASY: Hold = { curl: [0.24, 0.3, 0.36, 0.42], spread: 0.15, thumb: 0.15, out: 0.2 }, GRIP: Hold = { curl: 0.94, thumb: 0.95 };

// ---------------------------------------------------------------- Form
/** Handteller: Höhe, Mitte x und z, halbe Dicke, halbe Breite */
const PALM: readonly (readonly [number, number, number, number, number])[] = [[0.026, 0, 0, 0.013, 0.017], [-0.002, 0.001, 0, 0.0215, 0.028], [-0.02, 0.004, 0.002, 0.022, 0.036], [-0.046, 0.007, 0.004, 0.02, 0.043], [-0.07, 0.008, 0.005, 0.017, 0.045], [-0.084, 0.006, 0.005, 0.011, 0.042]];
const ROUND = 12, SIDES = 8, RINGS = 12, THUMB = 10, LENGTH = [0.93, 1, 0.95, 0.78] as const, BONES = [0.043, 0.029, 0.023] as const;
const COUNT = PALM.length * ROUND + 2 + 4 * (RINGS * SIDES + 1) + THUMB * SIDES + 1;
const tubeFaces = (o: number, rings: number, sides: number, out: number[]) => { for (let j = 0; j + 1 < rings; j++) for (let i = 0; i < sides; i++) { const a = o + j * sides + i, b = o + j * sides + ((i + 1) % sides); out.push(a, a + sides, b, b, a + sides, b + sides); } const tip = o + rings * sides, l = o + (rings - 1) * sides; for (let i = 0; i < sides; i++) out.push(l + i, tip, l + ((i + 1) % sides)); };
/** Dreiecke der linken Hand; die rechte dreht sie um */
const FACES: number[] = (() => { const f: number[] = [], n = PALM.length; tubeFaces(0, n, ROUND, f); const top = n * ROUND + 1; for (let i = 0; i < ROUND; i++) f.push(i, (i + 1) % ROUND, top); let o = n * ROUND + 2; for (let k = 0; k < 4; k++) { tubeFaces(o, RINGS, SIDES, f); o += RINGS * SIDES + 1; } tubeFaces(o, THUMB, SIDES, f); return f; })();

const at = new THREE.Vector3(), along = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), na = new THREE.Vector3();
/** Schlauch um einen Linienzug; `side` gibt die Richtung quer zum Finger vor */
function sweep(pts: readonly V3[], rad: (t: number) => number, side: V3, rings: number, o: number, P: Float32Array, D: Float32Array) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); let i = o;
  for (let j = 0; j < rings; j++) { const t = j / (rings - 1); curve.getPoint(t, at); curve.getTangent(t, along); w.set(...side).addScaledVector(along, -along.dot(w.set(...side))).normalize(); u.crossVectors(along, w); const r = rad(t) * (t > 0.84 ? Math.sqrt(1 - ((t - 0.84) / 0.18) ** 2) : 1); for (let k = 0; k < SIDES; k++, i++) { const a = (k / SIDES) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; P[i * 3] = at.x + u.x * c + w.x * s; P[i * 3 + 1] = at.y + u.y * c + w.y * s; P[i * 3 + 2] = at.z + u.z * c + w.z * s; D[i * 3] = w.x; D[i * 3 + 1] = w.y; D[i * 3 + 2] = w.z; } }
  const r = rad(1) * 0.12; P[i * 3] = at.x + along.x * r; P[i * 3 + 1] = at.y + along.y * r; P[i * 3 + 2] = at.z + along.z * r; D[i * 3] = w.x; D[i * 3 + 1] = w.y; D[i * 3 + 2] = w.z; return i + 1;
}
/** Punkte der linken Hand in ihrer Größe 1 */
function shape(h: Hold, P: Float32Array, D: Float32Array) {
  let i = 0; for (const [y, x, z, a, b] of PALM) for (let k = 0; k < ROUND; k++, i++) { const t = (k / ROUND) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (-1 / 2.6); P.set([x - c * a * q, y, z + s * b * q], i * 3); D.set([0, 0, 1], i * 3); }
  P.set([0.005, -0.09, 0.005], i * 3); D.set([0, 0, 1], i++ * 3); P.set([0, 0.03, 0], i * 3); D.set([0, 0, 1], i++ * 3);
  const joints = h.joints ?? FIST, spread = h.spread ?? 0;
  for (let k = 0; k < 4; k++) {
    const c = typeof h.curl === 'number' ? h.curl : h.curl[k]!, z = 0.0385 - k * 0.0222, fan = (1.35 - k) * 0.13 * spread, pts: V3[] = [[0.008, -0.062, z * 0.96], [0.006, -0.08, z]]; let a = 0, [x, y, q] = pts[1]!;
    for (let n = 0; n < 3; n++) { a += joints[n]! * c; const l = BONES[n]! * LENGTH[k]!, f = fan * (1 - 0.7 * c); x -= Math.sin(a) * l; y -= Math.cos(a) * l * Math.cos(f); q += Math.sin(f) * l * Math.max(0, Math.cos(a)); pts.push([x, y, q]); }
    i = sweep(pts, (t) => (0.0122 - 0.0034 * t + 0.0009 * Math.cos(t * 6 * Math.PI)) * (k === 3 ? 0.87 : 1), [0, 0, 1], RINGS, i, P, D);
  }
  const g = h.thumb ?? 0, out = h.out ?? 0, m = (a: V3, b: V3, c: V3): V3 => [0, 1, 2].map((n) => a[n]! + (b[n]! - a[n]!) * g + (c[n]! - a[n]!) * out * (1 - g)) as V3;
  sweep([[0.004, -0.008, 0.02], m([-0.006, -0.032, 0.04], [-0.014, -0.034, 0.04], [-0.01, -0.028, 0.044]), m([-0.014, -0.06, 0.05], [-0.036, -0.056, 0.036], [-0.024, -0.05, 0.066]), m([-0.017, -0.086, 0.05], [-0.053, -0.076, 0.016], [-0.034, -0.07, 0.086])], (t) => 0.0168 - 0.0066 * t + 0.0012 * Math.cos(t * 4 * Math.PI), [0.5, 0, 0.85], THUMB, i, P, D);
}

/** Bewegliche Hände einer Figur. Größe: 1 passt zu einer Hand, wie `fist` sie im Spiel baut. */
export class Fingers {
  readonly model: FigureModel;
  private spots: Partial<Record<Side, { from: number; rim: number; wrist: V3 }>> = {}; private P = new Float32Array(COUNT * 3); private D = new Float32Array(COUNT * 3); private N = new Float32Array(COUNT * 3); private was: Partial<Record<Side, string>> = {};
  /** `keep`: bis zu dieser Höhe unter dem Handgelenk (m) bleibt das Modell stehen, darin steckt die neue Hand */
  constructor(st: FilmStage, m: FigureModel, sides: readonly Side[], private size = 1, private opts: { key?: string; keep?: number; /** eigene Größe und Farbe der Linken, z. B. eine Eisenhand */ sizeL?: number; colorL?: V3 } = {}) {
    const { close: _c, far: _f, solid: _s, finer: _n, limits: _l, ...rest } = m, src = wide(m.geometry), of = boneAt(m), n = src.getAttribute('position').count, pos = src.getAttribute('position'), col = src.getAttribute('color'), g = new THREE.BufferGeometry();
    const read = (name: string) => { const a = src.getAttribute(name), o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) o[i * a.itemSize + k] = a.getComponent(i, k); return o; };
    const dark = (i: number) => col.getX(i) + col.getY(i) + col.getZ(i) < 0.12, gone = new Uint8Array(n), tuckIn: [number, V3][] = [], grafts: { side: Side; id: number; skin: number; ink: number; color: V3 }[] = [];
    for (const side of sides) {
      const bone = side === 'R' ? 'handR' : 'handL', id = m.rig.id(bone), c = m.rig.at(bone), sg = side === 'L' ? 1 : -1, C = Math.cos(ARM_OUT), S = Math.sin(ARM_OUT), mean = [0, 0, 0]; let count = 0, ink = -1, skin = -1, best = Infinity; const mine: number[] = [];
      for (let i = 0; i < n; i++) { if (of(i) !== bone) continue; const x = pos.getX(i) - c[0], y = pos.getY(i) - c[1], down = -sg * S * x + C * y; if (down > -(opts.keep ?? 0.014)) continue; gone[i] = 1;
        // Wo der Arm noch an diesen Punkten hängt, läuft er in die neue Hand hinein statt ausgefranst zu enden
        const lx = (C * x + sg * S * y) * 0.45, lz = (pos.getZ(i) - c[2]) * 0.45, ly = -(opts.keep ?? 0.014) - 0.016; tuckIn.push([i, [c[0] + C * lx - sg * S * ly, c[1] + sg * S * lx + C * ly, c[2] + lz]]); if (dark(i)) { ink = i; continue; } mine.push(i); mean[0]! += col.getX(i); mean[1]! += col.getY(i); mean[2]! += col.getZ(i); count++; }
      const color = (side === 'L' ? opts.colorL : undefined) ?? (mean.map((q) => q / Math.max(1, count)) as V3); for (const i of mine) { const d = Math.abs(col.getX(i) - color[0]) + Math.abs(col.getY(i) - color[1]) + Math.abs(col.getZ(i) - color[2]); if (d < best) { best = d; skin = i; } }
      grafts.push({ side, id, skin: Math.max(0, skin), ink: Math.max(0, ink), color });
    }
    const all = n + grafts.length * COUNT * 2, faces: number[] = [], rims: number[] = [];
    for (const name of Object.keys(src.attributes)) {
      const from = read(name), z = src.getAttribute(name).itemSize, o = new Float32Array(all * z); o.set(from); if (name === 'position') for (const [i, q] of tuckIn) o.set(q, i * 3);
      grafts.forEach((h, j) => { const base = n + j * COUNT * 2; for (let i = 0; i < COUNT * 2; i++) { const like = i < COUNT ? h.skin : h.ink; for (let k = 0; k < z; k++) o[(base + i) * z + k] = name === 'skinIndex' ? (k ? 0 : h.id) : name === 'skinWeight' ? (k ? 0 : 1) : name === 'color' && i < COUNT ? h.color[k]! : from[like * z + k]!; } });
      g.setAttribute(name, name === 'skinIndex' ? new THREE.BufferAttribute(Uint16Array.from(o), z) : new THREE.BufferAttribute(o, z));
    }
    grafts.forEach((h, j) => { const from = n + j * COUNT * 2, rim = from + COUNT; this.spots[h.side] = { from, rim, wrist: [...m.rig.at(h.side === 'R' ? 'handR' : 'handL')] as V3 }; for (let i = 0; i < FACES.length; i += 3) { const [a, b, c] = h.side === 'L' ? [FACES[i]!, FACES[i + 1]!, FACES[i + 2]!] : [FACES[i]!, FACES[i + 2]!, FACES[i + 1]!]; faces.push(from + a, from + b, from + c); rims.push(rim + a, rim + c, rim + b); } });
    g.setIndex(src.index!.clone()); g.userData = { ...src.userData }; reindex(g, (a, b, c) => !!gone[a] && !!gone[b] && !!gone[c], faces, rims); if (src.boundingSphere) g.boundingSphere = src.boundingSphere.clone();
    for (const k of ['position', 'normal', 'hatchDir']) (g.getAttribute(k) as THREE.BufferAttribute | undefined)?.setUsage(THREE.DynamicDrawUsage);
    this.model = filmOnly(st, { ...rest, key: opts.key ?? m.key, geometry: g }); for (const s of sides) this.set(s, EASY);
  }
  /** Haltung der Finger; gleiche Haltung kostet nichts */
  set(side: Side, h: Hold) {
    const spot = this.spots[side]; if (!spot) return; const code = JSON.stringify([h.curl, h.joints, h.spread, h.thumb, h.out], (_, x: unknown) => (typeof x === 'number' ? Math.round(x * 500) : x)); if (this.was[side] === code) return; this.was[side] = code;
    const { P, D, N } = this, size = (side === 'L' ? this.opts.sizeL : undefined) ?? this.size, sg = side === 'L' ? 1 : -1, C = Math.cos(ARM_OUT), S = Math.sin(ARM_OUT), g = this.model.geometry, pos = g.getAttribute('position') as THREE.BufferAttribute, nor = g.getAttribute('normal') as THREE.BufferAttribute, dir = g.getAttribute('hatchDir') as THREE.BufferAttribute | undefined; shape(h, P, D);
    const turn = (a: Float32Array, i: number, k: number, o: V3) => { const x = a[i]! * k, y = a[i + 1]! * k; a[i] = o[0] + sg * (C * x - S * y); a[i + 1] = o[1] + S * x + C * y; a[i + 2] = o[2] + a[i + 2]! * k; };
    for (let i = 0; i < COUNT * 3; i += 3) { turn(P, i, size, spot.wrist); turn(D, i, 1, [0, 0, 0]); } N.fill(0);
    for (let i = 0; i < FACES.length; i += 3) { const a = FACES[i]! * 3, b = FACES[i + 1]! * 3, c = FACES[i + 2]! * 3; e1.set(P[b]! - P[a]!, P[b + 1]! - P[a + 1]!, P[b + 2]! - P[a + 2]!); e2.set(P[c]! - P[a]!, P[c + 1]! - P[a + 1]!, P[c + 2]! - P[a + 2]!); na.crossVectors(e1, e2).multiplyScalar(sg); for (const q of [a, b, c]) { N[q]! += na.x; N[q + 1]! += na.y; N[q + 2]! += na.z; } }
    for (let i = 0; i < COUNT; i++) { const q = i * 3, l = Math.hypot(N[q]!, N[q + 1]!, N[q + 2]!) || 1, x = N[q]! / l, y = N[q + 1]! / l, z = N[q + 2]! / l, r = 0.0026; pos.setXYZ(spot.from + i, P[q]!, P[q + 1]!, P[q + 2]!); pos.setXYZ(spot.rim + i, P[q]! + x * r, P[q + 1]! + y * r, P[q + 2]! + z * r); nor.setXYZ(spot.from + i, x, y, z); nor.setXYZ(spot.rim + i, x, y, z); dir?.setXYZ(spot.from + i, D[q]!, D[q + 1]!, D[q + 2]!); }
    for (const a of [pos, nor, dir]) if (a) { a.addUpdateRange(spot.from * a.itemSize, COUNT * 2 * a.itemSize); a.needsUpdate = true; }
  }
}
