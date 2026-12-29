/** Dieselbe Figur ohne ein Teil: Das Netz teilt sich alle Punkte mit dem Vorbild, nur die Flächen des Teils fehlen. */
import * as THREE from 'three';
import type { FigureModel } from '../../figures/model';

export interface Vert { /** Ruhelage */ x: number; y: number; z: number; /** Farbe */ r: number; g: number; b: number; /** Gewicht an einem Knochen oder dessen Kindern */ on(bone: number): boolean }
/** `drop`: gehört dieser Punkt zum Teil? Eine Fläche fällt weg, wenn alle ihre Ecken dazugehören. */
export function without(m: FigureModel, drop: (v: Vert) => boolean): FigureModel {
  const g = m.geometry, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), K = g.getAttribute('color'), par = m.rig.parent, out = new Uint8Array(P.count); let i = 0;
  const v: Vert = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, on: (bone) => { let k = 0, best = -1; for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c); if (w > k) { k = w; best = J.getComponent(i, c); } } for (let b = best; b >= 0; b = par[b]!) if (b === bone) return true; return false; } };
  for (; i < P.count; i++) { v.x = P.getX(i); v.y = P.getY(i); v.z = P.getZ(i); v.r = K.getX(i); v.g = K.getY(i); v.b = K.getZ(i); out[i] = drop(v) ? 1 : 0; }
  return carve(m, out);
}
/** Maße eines zusammenhängenden Stücks in Ruhelage: kleinste und größte Höhe, größter Wert von `far` */
export interface Piece { low: number; high: number; far: number }
/** Nimmt ganze Stücke weg, die nirgends angewachsen sind (Krone, Kette, Schnalle). `far` misst einen Punkt, etwa seinen Abstand von einer Achse. */
export function withoutPieces(m: FigureModel, far: (x: number, y: number, z: number) => number, drop: (p: Piece) => boolean): FigureModel {
  const g = m.geometry, P = g.getAttribute('position'), I = g.index!.array, up = Int32Array.from({ length: P.count }, (_, i) => i), at = new Map<string, number>(), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i; }, join = (a: number, b: number) => { up[root(a)] = root(b); };
  for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`, o = at.get(k); if (o === undefined) at.set(k, i); else join(i, o); } for (let f = 0; f < I.length; f += 3) { join(I[f]!, I[f + 1]!); join(I[f + 1]!, I[f + 2]!); }
  const all = new Map<number, Piece>(); for (let i = 0; i < P.count; i++) { const r = root(i), y = P.getY(i), d = far(P.getX(i), y, P.getZ(i)); let p = all.get(r); if (!p) all.set(r, (p = { low: y, high: y, far: d })); p.low = Math.min(p.low, y); p.high = Math.max(p.high, y); p.far = Math.max(p.far, d); }
  const gone = new Set([...all].filter(([, p]) => drop(p)).map(([r]) => r)); return carve(m, Uint8Array.from({ length: P.count }, (_, i) => (gone.has(root(i)) ? 1 : 0)));
}
function carve(m: FigureModel, out: Uint8Array): FigureModel {
  const g = m.geometry, P = g.getAttribute('position');
  const src = g.index!.array, body = (g.userData.body as number | undefined) ?? src.length, keep: number[] = []; let cut = 0;
  for (let f = 0; f < src.length; f += 3) { if (f === body) cut = keep.length; const a = src[f]!, b = src[f + 1]!, c = src[f + 2]!; if (!(out[a] && out[b] && out[c])) keep.push(a, b, c); } if (body >= src.length) cut = keep.length;
  const n = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) n.setAttribute(name, a); n.setIndex(new THREE.BufferAttribute(P.count > 65535 ? new Uint32Array(keep) : new Uint16Array(keep), 1)); n.userData = { ...g.userData, body: cut };
  return { ...m, geometry: n, far: undefined, solid: undefined, close: undefined, limits: undefined, finer: undefined };
}
