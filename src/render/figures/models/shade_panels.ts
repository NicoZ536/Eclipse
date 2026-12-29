/** Freie Tuchbahnen auf Schwungketten (Stützlinien nebeneinander, dazwischen gespanntes Tuch mit Falten) und Runenschrift auf Flächen. Für Schattenläufer und Arkanist. */
import * as THREE from 'three';
import type { BoneState } from '../anim/biped';
import { C, type Pose } from '../anim/pose';
import type { ChainDef, Rig, V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { chainSkin } from '../parts/gear';

type Fn = (u: number, v: number) => V3;
export interface Panel { names: string[]; cols: V3[][]; /** Außenrichtung */ out: V3 }
type ChainOpt = Partial<Pick<ChainDef, 'stiff' | 'gravity' | 'drag' | 'pad' | 'collide' | 'radial' | 'hair' | 'lid' | 'lift'>>;

/** Legt je Stützlinie eine Kette an (gleichmäßig unterteilt). Vor dem Zeichnen aufrufen. */
export function panelChains(rig: Rig, name: string, parent: string, cols: V3[][], segs: number, o: ChainOpt & { out: V3; onto?: string }): Panel {
  const names: string[] = [], { out, ...opt } = o;
  cols.forEach((c, i) => {
    const pts: V3[] = []; for (let k = 0; k <= segs; k++) pts.push(curve(c, k / segs));
    const n = name + String.fromCharCode(97 + i); rig.chain(n, parent, pts, { stiff: 0.06, gravity: 7, drag: 3, pad: 0.04, radial: out, ...opt, ...(i ? { side: names[i - 1]! } : {}) }); names.push(n);
  });
  return { names, cols, out };
}
const root = new THREE.Quaternion(), yaw = new THREE.Quaternion(), euler = new THREE.Euler();
/**
 * Hält einen Hilfsknochen aufrecht: Beugung und Neigung des Elternknochens entfallen, nur die Drehung um die Hochachse bleibt; mit `world` wird auch
 * die Gesamtdrehung (Rolle, Sturz) vorab aufgehoben. Daran hängende Bahnen fallen damit stets nach unten, statt mit dem Rumpf starr in die Luft zu zeigen.
 * In `extra` je Bild aufrufen.
 */
export function keepUpright(S: BoneState, P: Pose, bone: number, world = true) {
  const q = S.q[bone]!; q.set(0, q.y, 0, Math.abs(q.y) + Math.abs(q.w) < 1e-3 ? 1 : q.w).normalize(); if (!world) return;
  root.setFromEuler(euler.set(P[C.root + 1]!, P[C.root]!, P[C.root + 2]!, 'YXZ')); yaw.set(0, root.y, 0, Math.abs(root.y) + Math.abs(root.w) < 1e-3 ? 1 : root.w).normalize(); q.premultiply(yaw).premultiply(root.invert());
}
export interface PanelOpt { hem?: Paint; hemW?: number; edge?: Paint; edgeW?: number; wear?: number; /** Faltentiefe in Metern */ folds?: number; foldN?: number; nu?: number; nv?: number; /** Saum läuft spitz zu: Kürzung je u */ cut?: (u: number) => number; hatch?: number; /** halbe Breite bei nur einer Stützlinie, je v */ w?: (v: number) => number; /** Ränder weichen bei einer Stützlinie so weit zurück (m, je v) und verschwinden unter der Nachbarbahn */ bow?: (v: number) => number; side?: V3; phase?: number }
/** Zeichnet das Tuch über den Stützlinien und liefert die Flächenfunktion (für Runen und Risse). */
export function panel(s: Sculpt, p: Panel, paint: Paint, o: PanelOpt = {}) {
  const fo = o.folds ?? 0.012, fn = o.foldN ?? 3, ph = o.phase ?? 0, sd = o.side ?? [1, 0, 0], one = p.cols.length === 1;
  const wave = (u: number, v: number) => (Math.sin(u * Math.PI * 2 * fn + ph + v * 0.9) * 0.62 + Math.sin(u * Math.PI * 2 * fn * 1.7 + 1.9 + ph - v * 1.3) * 0.38) * (0.25 + 0.75 * v);
  const f = (u: number, v0: number): V3 => {
    const v = v0 * (o.cut ? 1 - o.cut(u) : 1), w = wave(u, v) * fo; let q: V3;
    if (one) { const c = curve(p.cols[0]!, v), x = (u * 2 - 1) * (o.w ? o.w(v) : 0.08); q = [c[0] + sd[0] * x, c[1] + sd[1] * x, c[2] + sd[2] * x]; } else q = curve(p.cols.map((c) => curve(c, v)), u);
    if (one && o.bow) { const b = -o.bow(v) * (u * 2 - 1) ** 2; q = [q[0] + p.out[0] * b, q[1] + p.out[1] * b, q[2] + p.out[2] * b]; }
    return [q[0] + p.out[0] * w, q[1] + p.out[1] * w, q[2] + p.out[2] * w];
  };
  const m = f(0.5, 0.5), from: V3 = [m[0] - p.out[0], m[1] - p.out[1], m[2] - p.out[2]], skin = chainSkin(s.rig, p.names);
  s.cloth(f, paint, { skin, nu: o.nu ?? 8, nv: o.nv ?? 9, from, wear: o.wear ?? 0, thick: 0.012, crease: 70, hatch: o.hatch ?? 0.1, shade: (u, v) => 1.02 + wave(u, v) * 0.62 - v * 0.08, ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.05 } : {}), ...(o.edge ? { edge: o.edge, edgeW: o.edgeW ?? 0.07 } : {}) });
  return { f, skin, from };
}

/** Eigene Runenzeichen als Strichzüge im Feld −1..1 */
const GLYPHS: [number, number][][][] = [
  [[[0, -1], [0, 0], [0, 1]], [[-0.8, -0.5], [0, 0], [0.8, -0.5]], [[-0.7, 0.7], [0, 0.35], [0.7, 0.7]]],
  [[[-0.7, -1], [-0.7, 0], [-0.7, 1]], [[-0.7, -0.6], [0.7, 0], [-0.7, 0.6]]],
  [[[0, -1], [0.8, 0], [0, 1]], [[0, -1], [-0.8, 0], [0, 1]], [[-0.3, 0], [0, 0], [0.3, 0]]],
  [[[-0.8, -0.8], [0, 0], [0.8, 0.8]], [[0.8, -0.8], [0.2, -0.2], [0, 0]], [[-0.8, 0.9], [-0.2, 0.9], [0.4, 0.9]]],
  [[[0, -1], [0, 0], [0, 1]], [[-0.8, -0.2], [0, -0.9], [0.8, -0.2]], [[-0.5, 0.5], [0, 0.5], [0.5, 0.5]]],
];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Schreibt eine Rune in gleichmäßigen Federstrichen auf eine Fläche: Mitte (cu, cv), halbe Größe in u und v; `from` liegt im Körperinneren. */
export function rune(s: Sculpt, f: Fn, i: number, cu: number, cv: number, du: number, dv: number, p: Paint, o: { skin: Skin; from: V3; w?: number; lift?: number }) {
  const w = (o.w ?? 0.007) * 0.6, h = o.lift ?? 0.007, part = s.begin({ skin: o.skin, noOcc: true, line: false });
  for (const st of GLYPHS[i % GLYPHS.length]!) { let prev: number[] | null = null; st.forEach((q, k) => {
    const at = (r: [number, number]): V3 => f(cu + r[0] * du, cv + r[1] * dv), c = at(q), u = cu + q[0] * du, v = cv + q[1] * dv; let n = unit(cross(sub(f(u + 0.01, v), f(u - 0.01, v)), sub(f(u, v + 0.01), f(u, v - 0.01)))); const m = sub(c, o.from); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = [-n[0], -n[1], -n[2]];
    const d = unit(sub(at(st[Math.min(st.length - 1, k + 1)]!), at(st[Math.max(0, k - 1)]!))), sd = unit(cross(n, d)), e = k ? w : w * 1.5, mk = (g: number): V3 => [c[0] + n[0] * h + sd[0] * e * g, c[1] + n[1] * h + sd[1] * e * g, c[2] + n[2] * h + sd[2] * e * g], a = s.vert(mk(-1), p, o.skin), b = s.vert(mk(1), p, o.skin, 1); if (prev) s.quad(prev[0]!, a, b, prev[1]!); prev = [a, b]; }); }
  s.end(part);
}
