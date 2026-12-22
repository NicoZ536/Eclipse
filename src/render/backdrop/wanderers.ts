import * as THREE from 'three';
import { noise2 } from '../core/noise';
import type { Theme } from '../environment/theme';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';

/** Stoffbahn um den Körper: Winkel 0 = Rücken (+Z). prof = [Höhe, Radius x, Radius z]; Wind drückt den Saum nach +X. */
function mantle(prof: V3[], half: number, cols: number, o: { folds: number; fold: number; wind: number; lift: number; ragged: number; seed: number; sub?: number }): Part {
  const p = new Part(), sub = o.sub ?? 3, rows = (prof.length - 1) * sub;
  for (let j = 0; j <= rows; j++) { const f = j / sub, k = Math.min(prof.length - 2, Math.floor(f)), q = f - k, s = q * q * (3 - 2 * q), A = prof[k]!, B = prof[k + 1]!, y0 = A[0] + (B[0] - A[0]) * q, rx = A[1] + (B[1] - A[1]) * s, rz = A[2] + (B[2] - A[2]) * s, t = j / rows;
    for (let i = 0; i <= cols; i++) { const th = (i / cols - 0.5) * 2 * half, wave = Math.sin(th * o.folds + o.seed + t * 1.3 + Math.sin(th * 2.3 + o.seed) * 0.9), m = 1 + o.fold * t * wave, lee = 0.5 + 0.5 * Math.sin(th), pull = o.wind * t ** 2.1 * (0.06 + 1.15 * lee ** 1.7);
      p.vert(Math.sin(th) * rx * m + pull + Math.sin(t * 5 + th * 3) * 0.035 * t * t, y0 + o.lift * t ** 2.4 * lee ** 2 - (j === rows ? noise2(i * 0.9, o.seed) * o.ragged : 0) + Math.sin(th * 5 + t * 3 + o.seed) * 0.03 * t * lee, Math.cos(th) * rz * m + Math.sin(t * 6 - th * 2.2) * 0.07 * t * t * (0.4 + lee)); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; if (j === rows - 1 && noise2(i * 1.7, o.seed + 4) < o.ragged * 1.6) continue; p.quad(a, b, b + 1, a + 1); } return p.autoUV();
}
/** Kapuze, Spitze nach hinten gekippt */
const hood = (w: number, h: number, tip: number) => lathe([[w * 1.55, -0.1], [w * 1.12, 0], [w * 1.02, h * 0.3], [w * 1.04, h * 0.55], [w * 0.8, h * 0.8], [w * 0.36, h * 0.97], [0.012, h * 1.04]], 12, 0.07).map((x, y, z) => [x, y - Math.max(0, z) * 0.05, z * 1.12 + tip * Math.max(0, y / h) ** 2]);

export interface Wanderers { group: THREE.Group; /** Spitze des Stabs */ tip: THREE.Vector3; dispose(): void }
/** Zwei verhüllte Gestalten von hinten (Blick nach -Z): Wächter mit gesenktem Schwert, Seelenruferin mit Stab. */
export function createWanderers(t: Theme, mat: THREE.Material): Wanderers {
  const cloth = (c: string, o: Partial<Paint> = {}): Paint => ({ c, lo: '#0d0b18', vary: 0.05, edge: 0.5, surf: SURF.cloth, smooth: true, vivid: true, noAo: false, ...o }), dark: Paint = { c: '#2a3350', lo: '#070914', surf: SURF.cloth, vary: 0.08, vivid: true }, steel: Paint = { c: '#aab4c8', lo: '#2a2e3c', vary: 0.12, edge: 0.9, surf: SURF.metal }, gold: Paint = { c: '#c9a05a', lo: '#4a3216', edge: 0.8, surf: SURF.metal, vivid: true }, wood: Paint = { c: t.wood, lo: t.woodLo, surf: SURF.wood };
  const legs = (g: Geo, sp: number) => { for (const s of [-1, 1]) { g.add(tube([[s * sp, 0.95, 0], [s * sp * 1.15, 0.5, 0.05 * s], [s * sp * 1.25, 0.12, 0.07 * s]], [0.13, 0.11, 0.1], 7), dark); g.add(box(0.17, 0.2, 0.34, 0.05).move(s * sp * 1.27, -0.02, 0.07 * s - 0.05), dark); } };
  // --- Wächter
  const a = new Geo(3); legs(a, 0.13); a.add(lathe([[0.2, 0.85], [0.23, 1.1], [0.27, 1.35], [0.2, 1.5], [0.08, 1.56]], 10), dark);
  a.add(lathe([[0.33, 0.42], [0.3, 0.62], [0.24, 0.9], [0.22, 1.05]], 14, 0.12, false), dark); a.add(mantle([[1.56, 0.1, 0.1], [1.47, 0.29, 0.2], [1.2, 0.31, 0.24], [0.75, 0.37, 0.31], [0.24, 0.47, 0.4]], 2.3, 30, { folds: 7, fold: 0.34, wind: 0.72, lift: 0.34, ragged: 0.12, seed: 1 }), cloth('#33406e', { y0: 0.2, y1: 1.5 }));
  a.add(mantle([[1.6, 0.11, 0.11], [1.5, 0.33, 0.25], [1.24, 0.40, 0.31]], 2.5, 22, { folds: 5, fold: 0.1, wind: 0.07, lift: 0.02, ragged: 0.1, seed: 6, sub: 2 }), cloth('#4b5f9c', { y0: 1.1, y1: 1.6 }));
  a.add(hood(0.135, 0.33, 0.1).move(0, 1.56, -0.02), cloth('#33406e', { y0: 1.45, y1: 1.9 }));
  for (const s of [-1, 1]) { a.add(ico(1, 1).scale(0.17, 0.12, 0.17).map((x, y, z) => [x, Math.max(-0.04, y), z]).rotZ(-s * 0.35).move(s * 0.33, 1.47, 0), steel); a.add(ico(1, 1).scale(0.14, 0.07, 0.15).rotZ(-s * 0.5).move(s * 0.375, 1.39, 0), steel); }
  // Schwertarm nach links außen, Klinge gesenkt zur Schlucht
  a.add(tube([[-0.33, 1.4, 0], [-0.47, 1.14, 0.04], [-0.55, 0.92, -0.08]], [0.085, 0.07, 0.055], 7), dark); a.add(tube([[-0.45, 1.16, 0.035], [-0.545, 0.94, -0.07]], [0.085, 0.07], 7), steel);
  const sw = new Geo(4); sw.add(plate([[-0.052, 0], [0.052, 0], [0.047, 0.85], [0, 1.08], [-0.047, 0.85]], 0.03, 0.022), { ...steel, c: '#cfe0ff', lo: '#cfe0ff', surf: 0, edge: 0.4, glow: 0.34 }); sw.add(box(0.012, 0.74, 0.04, 0).move(0, 0.03, 0), { c: '#38456a', surf: 0 }); sw.add(box(0.34, 0.05, 0.06, 0.015).move(0, -0.05, 0), gold); sw.add(tube([[0, -0.05, 0], [0, -0.28, 0]], [0.022], 6), wood); sw.add(ico(0.042, 1).move(0, -0.31, 0), gold);
  { const M = new THREE.Matrix4().compose(new THREE.Vector3(-0.6, 0.86, -0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.25, Math.PI - 0.62)), new THREE.Vector3(1, 1, 1)), v = new THREE.Vector3(); for (let i = 0; i < sw.pos.length; i += 3) { v.fromArray(sw.pos, i).applyMatrix4(M).toArray(sw.pos, i); v.fromArray(sw.nor, i).transformDirection(M).toArray(sw.nor, i); } a.merge(sw); }
  // --- Seelenruferin
  const b = new Geo(9); legs(b, 0.1); b.add(lathe([[0.17, 0.85], [0.19, 1.05], [0.22, 1.28], [0.15, 1.42], [0.06, 1.47]], 10), dark);
  b.add(lathe([[0.36, 0.05], [0.31, 0.35], [0.21, 0.8], [0.18, 1.0]], 14, 0.12, false), dark); b.add(mantle([[1.45, 0.08, 0.09], [1.36, 0.23, 0.17], [1.1, 0.25, 0.2], [0.65, 0.34, 0.3], [0.1, 0.5, 0.42]], 2.4, 30, { folds: 7.5, fold: 0.32, wind: 1.0, lift: 0.42, ragged: 0.14, seed: 3 }), cloth('#453a68', { y0: 0.1, y1: 1.4 }));
  b.add(mantle([[1.49, 0.09, 0.1], [1.4, 0.26, 0.2], [1.12, 0.33, 0.27]], 2.5, 20, { folds: 6, fold: 0.12, wind: 0.1, lift: 0.03, ragged: 0.14, seed: 8, sub: 2 }), cloth('#665890', { y0: 1.0, y1: 1.5 }));
  b.add(hood(0.12, 0.31, 0.13).move(0, 1.45, -0.02), cloth('#453a68', { y0: 1.35, y1: 1.8 }));
  // Schärpe im Wind
  { const p = new Part(), n = 14; for (let i = 0; i <= n; i++) { const q = i / n, x = 0.08 + q * 1.15, y = 1.4 + Math.sin(q * 6.5) * 0.09 - q * 0.08 + q * q * 0.12, z = 0.14 + Math.sin(q * 5) * 0.12, w = 0.055 + 0.03 * Math.sin(q * 9) - (i === n ? 0.05 : 0); p.vert(x, y + w, z); p.vert(x, y - w, z + 0.04); if (i) { const k = i * 2; p.quad(k - 2, k - 1, k + 1, k); } } b.add(p.autoUV(), cloth('#a8344a', { lo: '#40101c', edge: 0.3 })); }
  b.add(tube([[0.26, 1.3, 0], [0.4, 1.1, 0.02], [0.52, 1.2, -0.12]], [0.075, 0.065, 0.045], 7), cloth('#453a68'));
  const sx = 0.55, tip = new THREE.Vector3(sx + 0.03, 2.2, -0.14); b.add(tube([[sx - 0.03, 0, -0.1], [sx, 0.7, -0.12], [sx - 0.015, 1.4, -0.13], [sx + 0.03, 1.94, -0.14]], [0.022, 0.028, 0.026, 0.03], 6, 0.2, 3), wood);
  { const c: V3[] = [], rr: number[] = []; for (let i = 0; i <= 14; i++) { const q = i / 14, an = -Math.PI / 2 + (q - 0.5) * 5.0 + 0.35; c.push([tip.x + Math.cos(an) * 0.19, tip.y - 0.03 + Math.sin(an) * 0.19, tip.z]); rr.push(0.006 + 0.034 * Math.sin(q * Math.PI)); } b.add(tube(c, rr, 6), gold); }
  b.add(ico(1, 0).scale(0.055, 0.11, 0.055).move(tip.x, tip.y, tip.z), { c: '#7fd0ff', glow: 1, edge: 0 });
  const group = new THREE.Group(), geos: THREE.BufferGeometry[] = [];
  for (const [g, x, z, ry] of [[a, -0.62, 0, -0.1], [b, 0.5, 0.18, 0.06]] as const) {
    const geo = g.build(), pos = geo.attributes.position!, m = geo.attributes.aMat!, fl = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) if (Math.round(m.getZ(i) * 255) === 200) { const y = pos.getY(i), x2 = pos.getX(i); fl[i] = Math.max(0, Math.min(1, (1.42 - y) / 1.1)) ** 1.6 * (0.35 + Math.max(0, x2)) + Math.max(0, x2 - 0.3) * 0.5 * (y > 1.2 ? 1 : 0.4); }
    geo.setAttribute('aFlow', new THREE.BufferAttribute(fl, 1)); geos.push(geo); const me = new THREE.Mesh(geo, mat); me.position.set(x, 0, z); me.rotation.y = ry; me.castShadow = me.receiveShadow = true; group.add(me);
    if (g === b) tip.applyEuler(me.rotation).add(me.position);
  }
  return { group, tip, dispose() { for (const g of geos) g.dispose(); } };
}
/** Umhangwehen: Zusatz für worldMaterial, wirkt über das Attribut aFlow. */
export const FLOW = { vhead: 'attribute float aFlow;', vertex: 'if(aFlow>0.){ float fs=position.x*3.4-position.y*2.6; wP.x+=aFlow*(.10*sin(uTime*2.1-fs)+.05*sin(uTime*4.7-fs*1.9)); wP.y+=aFlow*.07*sin(uTime*2.7-fs*1.3); wP.z+=aFlow*(.15*sin(uTime*2.4-fs*1.2+1.)+.05*sin(uTime*5.3-fs*2.)); }', key: 'flow' };
