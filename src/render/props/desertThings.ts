/** Windstein und Hohlspiegel der Wüste: Beide gibt es als Requisite und als benutzbares Ding. */
import { flutter } from '../core/move';
import { SURF, type Paint } from '../geo/Geo';
import { ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { ashlar, brass, CUT, heap, linen, patina, sandy, sunEye, teal, tileBlue } from './desertKit';
import type { Kit } from './kit';
import { stroke } from './magicKit';

const TAU = Math.PI * 2, pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
/** Umriss [Radius, Höhe]; harte und weiche Bänke wechseln */
const WIND: [number, number][] = [[1.16, -0.2], [1.17, 0.22], [1.02, 0.42], [1.0, 0.72], [0.8, 0.98], [0.77, 1.28], [0.9, 1.5], [0.86, 1.68], [1.08, 1.98], [1.12, 2.38], [1.02, 2.5], [1.04, 2.86], [0.8, 3.2], [0.4, 3.38], [0.001, 3.42]];
/** state 0 heil, 1 angeschlagen, 2 gebrochen */
export function windStone(k: Kit, v: number, state: 0 | 1 | 2) {
  const s = v * 7 + 3, lean = [0.05, -0.07, 0.03, 0.08][v % 4]!, st = sandy(k.rock({ c: '#c3a47a', lo: '#5f4c4c', vary: 0.13, edge: 0.7 }), 0.75), n = 13, sx = 1 + (v % 2) * 0.04, sz = [0.92, 1, 0.86, 0.95][v % 4]!, top = state === 2 ? 0.72 : 9;
  const form = (x: number, y: number, z: number): V3 => { const a = Math.atan2(x, z), q = 0.9 + noise3(Math.sin(a) * 1.4 + s, y * 0.8, Math.cos(a) * 1.4, s) * 0.2, h = y > top ? top + (noise3(x * 3, s, z * 3, 5) - 0.5) * 0.7 + (x * 0.25) : y; return [x * q * sx + lean * Math.max(0, h) ** 1.5 * 0.5, h, z * q * sz]; };
  k.add(lathe(WIND, n).map(form), st);
  // Bänderung: dunkle, weiche Lagen zwischen den harten
  if (state < 2) for (const [y, r] of [[0.58, 1.03], [1.6, 0.9], [2.44, 1.09]] as const) k.add(lathe([[r + 0.012, y - 0.035], [r + 0.02, y], [r + 0.012, y + 0.035]], n, 0, false).map(form), { ...CUT, c: '#8a6b56', lo: '#8a6b56' });
  if (state < 2) {
    // Sonnenauge auf zwei Seiten, türkis ausgelegt
    for (const a of [0.785, 0.785 + Math.PI]) { const e = sunEye(new Part(), 0, 2.16, 0.46, 0, 0.06); k.add(e.map((x, y) => { const b = a + x * 0.92, w = form(Math.sin(b) * 1.135, y, Math.cos(b) * 1.135); return [w[0] + Math.sin(b) * 0.012, y, w[2] + Math.cos(b) * 0.012]; }), { ...tileBlue, c: '#4fb8ac', lo: '#4fb8ac', vary: 0.05, noAo: true }); }
    // Leinenband mit wehendem Ende
    const band = (y: number, h: number, q: Paint) => k.add(lathe([[0.83, y], [0.86, y + h * 0.5], [0.83, y + h]], n, 0, false).map(form), q); band(1.02, 0.13, linen(k)); band(1.17, 0.1, teal(k)); const at = form(Math.sin(1.35) * 0.86, 1.1, Math.cos(1.35) * 0.86);
    for (const [d, l, q] of [[0, 0.92, linen(k)], [0.13, 0.66, teal(k)]] as const) { const p = new Part(); for (let j = 0; j <= 4; j++) for (const w of [-0.07, 0.07]) p.vert(at[0] + d + w, at[1] - j * 0.25 * l, at[2] + 0.06 + 0.05 * Math.sin(j * 1.3)); for (let j = 0; j < 4; j++) p.quad(j * 2, j * 2 + 2, j * 2 + 3, j * 2 + 1); k.add(p.autoUV(), { ...q, move: flutter(at[1], l, 0.8, v * 0.3 + d, 0.1) }); }
  }
  if (state === 1) { // Risse und ausgebrochene Kanten: der nächste Schlag oder übernächste bricht ihn
    const c = new Part(), arm = (b: number, y: number, dir: number, len: number, w: number) => { let a = b, h = y; for (let i = 0; i < 5; i++) { const na = a + (dir * 0.1 + k.rnd(-0.12, 0.12)), nh = h - (len / 5) * k.rnd(0.7, 1.3); const L = c.v.length; stroke(c, a, h, na, nh, w * (1 - i * 0.15), 0); void L; a = na; h = nh; } };
    for (const b of [0.5, 1.15, 0.8, 3.7, 4.3]) arm(b, k.rnd(2.5, 3), k.rnd(-1, 1), k.rnd(1.2, 2), 0.075); const R = (y: number) => { for (let i = 1; i < WIND.length; i++) if (y <= WIND[i]![1]) { const [a, b] = WIND[i - 1]!, [e, d] = WIND[i]!; return a + ((e - a) * (y - b)) / (d - b); } return 0.4; };
    k.add(c.map((a, y) => { const r = R(y) + 0.03, w = form(Math.sin(a) * r, y, Math.cos(a) * r); return [w[0], y, w[2]]; }), { c: '#2c2230', lo: '#2c2230', vary: 0, edge: 0, noAo: true }); for (let i = 0; i < 6; i++) k.add(ico(k.rnd(0.12, 0.24), 0).rough(0.05, 4, i).move(...pol(0.3 + i * 0.75, 1.25 + (i % 2) * 0.15, 0.06)), st);
  }
  if (state === 2) { // Stumpf, der Kopf liegt in drei Stücken im Lee
    for (const [x, z, r, h, y] of [[1.15, 0.5, 0.62, 0.5, 0.16], [-0.85, 0.95, 0.46, 0.4, 0.1], [0.35, 1.35, 0.38, 0.3, 0.08], [-1.2, -0.3, 0.32, 0.26, 0.06]] as const) k.add(ico(1, 1).rough(0.16, 2.2, r * 40).scale(r, h, r * 0.85).rotY(x * 3).move(x, y, z), st); k.debris(9, 1.5, st, 0.1, 0.24); k.add(ico(1, 1).rough(0.12, 2.6, 6).map((x, y, z) => [x * 0.92, Math.max(-0.4, y) * 0.16 + 0.74 + x * 0.2, z * 0.8]), sandy(k.rock({ c: '#d6bb90', lo: '#a88c6c' }), 0.4)); // helle Bruchfläche k.add(lathe([[0.83, 0], [0.86, 0.06], [0.83, 0.12]], 10, 0, false).scale(0.55, 1, 0.55).rotX(1.3).move(0.7, 0.2, 1.05), linen(k));
  }
  heap(k, 0.3, 0.45, 1.42, state === 2 ? 0.42 : 0.52, 1.12, v + 4, { sides: 13, lee: 0.2 }); heap(k, -0.75, -0.2, 0.75, 0.3, 0.8, v + 9, { sides: 10 });
}

export interface MirrorOpts { /** poliert statt blind */ bright?: boolean; crack?: boolean }
/** gewölbte Scheibe samt Rand, Mitte im Ursprung, Vorderseite +z */
export function mirrorDisc(k: Kit, r: number, o: MirrorOpts = {}) {
  const at = (p: Part) => p.rotX(Math.PI / 2), m = o.bright ? brass(k) : patina(k); k.add(at(lathe([[r * 0.94, 0.02], [r * 1.02, -0.03], [r * 1.1, 0.03], [r * 1.02, 0.1], [r * 0.95, 0.07]], 22, 0, false)), m);
  const glass: Paint = o.bright ? { c: '#fff1c9', lo: '#ffd98a', vivid: true, glow: 0.42, noAo: true, vary: 0.04, edge: 0.2, gloss: 0.9, surf: SURF.metal, smooth: true } : { c: '#a7b3a4', lo: '#8fa39a', vary: 0.1, noAo: true, glow: 0.2, edge: 0.2, surf: SURF.metal, gloss: 0.12, smooth: true }; k.add(at(lathe([[r * 0.96, 0.05], [r * 0.6, 0.005], [r * 0.25, -0.02], [0.001, -0.025]], 22, 0, false)), glass);
  k.add(at(lathe([[r * 0.3, -0.12], [r * 0.7, -0.08], [r * 0.97, -0.02]].reverse() as [number, number][], 14, 0, true)).scale(1, 1, 1), patina(k)); // Rücken
  const l = new Part(); if (o.bright) { for (let i = 0; i < 4; i++) stroke(l, -r * (0.55 - i * 0.12), -r * (0.1 - i * 0.16), -r * (0.1 - i * 0.14), r * (0.45 - i * 0.05), 0.022 + (i % 2) * 0.02, 0.045); k.add(l, { c: '#ffffff', glow: 0.56, noAo: true, vary: 0 }); }
  else { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * (0.25 + (i % 4) * 0.17); stroke(l, Math.sin(a) * q, Math.cos(a) * q, Math.sin(a + 0.5) * q, Math.cos(a + 0.5) * q, 0.035, 0.05); } k.add(l, { ...CUT, c: '#5f7a72', lo: '#5f7a72' }); }
  if (o.crack) { const c = new Part(); let x = -r * 0.1, y = r * 0.95; for (let i = 0; i < 6; i++) { const X = x + k.rnd(-0.1, 0.18), Y = y - r * 0.3; stroke(c, x, y, X, Y, 0.028, 0.06); if (i % 2) stroke(c, X, Y, X + k.rnd(0.15, 0.4), Y - k.rnd(-0.1, 0.25), 0.018, 0.06); x = X; y = Y; } k.add(c, { c: '#2a2433', lo: '#2a2433', vary: 0, edge: 0, noAo: true }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, big = i % 2 === 0; k.add(plate([[-0.07, 0], [0.07, 0], [0, big ? 0.24 : 0.14]], 0.05, 0.012).move(0, r * 1.06, 0.03).rotZ(-a), m); } // Strahlenkranz
}
/** Standfuß mit gebogenem Bügel; die Achse liegt in Höhe h */
export function mirrorStand(k: Kit, r: number, h: number, bright: boolean) {
  const m = bright ? brass(k) : patina(k), S = r * 1.22, y: V3[] = []; k.add(lathe([[0.62, -0.05], [0.62, 0.14], [0.5, 0.2], [0.44, 0.3]], 8), ashlar(k)); k.add(lathe([[0.3, 0.28], [0.2, 0.36], [0.1, 0.5], [0.12, h - S - 0.12], [0.18, h - S]], 9, 0, true), m); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 - Math.PI / 2 + (i / 10) * Math.PI; y.push([Math.cos(a) * S, h + Math.sin(a) * S, 0]); } k.add(tube(y, [0.05, 0.06, 0.07, 0.07, 0.075, 0.08, 0.075, 0.07, 0.07, 0.06, 0.05], 5), m); for (const s of [-1, 1]) k.add(ico(0.1, 0).move(s * S, h, 0), m); for (let i = 0; i < 4; i++) k.add(tube([pol(i * 1.571 + 0.785, 0.16, 0.42), pol(i * 1.571 + 0.785, 0.42, 0.36), pol(i * 1.571 + 0.785, 0.56, 0.2)], [0.05, 0.045, 0.03], 4), m);
}
/** Teile, die nach dem Bau als Ganzes gekippt, gedreht oder verschoben werden */
export function posed(k: Kit, fn: () => void, o: { rx?: number; ry?: number; x?: number; y?: number; z?: number }) {
  const g = k.g, b = g.pos.length; fn(); const cx = Math.cos(o.rx ?? 0), sx = Math.sin(o.rx ?? 0), cy = Math.cos(o.ry ?? 0), sy = Math.sin(o.ry ?? 0); for (const A of [g.pos, g.nor]) for (let i = b; i < A.length; i += 3) { const x = A[i]!, y = A[i + 1]! * cx - A[i + 2]! * sx, z = A[i + 1]! * sx + A[i + 2]! * cx, P = A === g.pos; A[i] = x * cy + z * sy + (P ? o.x ?? 0 : 0); A[i + 1] = y + (P ? o.y ?? 0 : 0); A[i + 2] = z * cy - x * sy + (P ? o.z ?? 0 : 0); }
}
