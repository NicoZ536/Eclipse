/**
 * Der Leuchtturm der Wüste: Stufensockel, gemauerter Schaft mit Kachelbändern, Außentreppe, Galerie, Laternenhaus aus Messing und Rippenkuppel. Front +z zur Arena.
 * Er ist gedrungen gebaut: Die Kamera blickt steil von oben, ein schlanker Turm zeigte nur seinen Schaft. Die Linse dreht sich als eigenes Teil (`i_tower_lens`, siehe environment/beam.ts).
 */
import { flutter, rise } from '../core/move';
import type { Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { ashlar, brass, brassLantern, heap, LIFT, linen, patina, sunEye, TEAL, teal, tileBlue } from './desertKit';
import { lift } from './frost';
import { def, type Kit } from './kit';
import { stroke } from './magicKit';

const TAU = Math.PI * 2, pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
/** Höhe der Galerie und der Linsenmitte, Radius des Laternenhauses */ export const DECK = 6.1, LENS_Y = 7.5, ROOM = 1.75;
/** ebene Fläche ohne Dicke */ const flat = (q: [number, number][]) => { const p = new Part(); const [a, b, c, d] = q.map(([x, y]) => p.vert(x, y, 0)); return p.quad(a!, b!, c!, d!).autoUV(); };
/** Halbmesser des Schafts in Höhe y */ const shaftR = (y: number) => 2.95 - Math.max(0, y - 0.9) * 0.155;

def('lighthouse', 1, (k: Kit) => { tower(k); lift(k, LIFT); }, true);
function tower(k: Kit) {
  const st = ashlar(k, { c: '#d6bf96', lo: '#7a625a', topAmt: 0.35 }), dark = ashlar(k, { c: '#b99c74', lo: '#6a5450', topAmt: 0.6 }), m = brass(k, { lo: '#7a5628' }), gap: Paint = { c: '#3a2f42', lo: '#3a2f42', vary: 0, edge: 0, noAo: true };
  // Sockel: drei achteckige Stufen, Schaft in Lagen mit Kachelbändern
  for (let i = 0; i < 3; i++) k.add(lathe([[4.3 - i * 0.48, i * 0.32 - 0.3], [4.26 - i * 0.48, i * 0.32 + 0.32], [3.7 - i * 0.48, i * 0.32 + 0.32]], 16, 0, false).rough(0.03, 1.4, i), i % 2 ? st : dark);
  for (let i = 0; i < 9; i++) { const y = 0.9 + i * 0.58, a = shaftR(y), b = shaftR(y + 0.58); k.add(lathe([[a + 0.02, y], [b + 0.02, y + 0.53], [b - 0.035, y + 0.58]], 20, 0, false).rotY(i % 2 ? 0.157 : 0), { ...(i % 2 ? st : dark), c: i % 2 ? '#e4c88c' : '#cfa868', topAmt: 0 }); }
  const course = new Part(); for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const y = 0.98 + i * 0.58, a = ((j + (i % 2) * 0.5) / 9) * TAU + 0.12, r = shaftR(y + 0.25) + 0.05; course.add(flat([[-0.022, 0], [0.022, 0], [0.022, 0.44], [-0.022, 0.44]]).move(0, y, r).rotY(a)); } k.add(course, { ...gap, c: '#8a7260', lo: '#8a7260' }); // Stoßfugen
  for (const [y, n] of [[2.02, 26], [4.94, 22]] as const) { const r = shaftR(y) + 0.05; k.add(lathe([[r, y - 0.05], [r + 0.06, y], [r + 0.05, y + 0.46], [r - 0.01, y + 0.52]], n, 0, false), { ...tileBlue, noAo: true }); for (let i = 0; i < n; i++) k.add(flat([[0, -0.17], [0.15, 0], [0, 0.17], [-0.15, 0]]).move(0, y + 0.23, r + 0.085).rotY((i / n) * TAU), i % 2 ? m : { ...tileBlue, c: '#e9dcb8', lo: '#c4b086', vivid: false }); }
  // Tor mit Stufen und Lampen, Sonnenauge darüber
  k.block(1.9, 0.3, 1.3, 0, 0.62, 3.1, st, { bevel: 0.05 }); k.block(2.5, 0.28, 1.5, 0, 0.32, 3.4, dark, { bevel: 0.05 }); k.block(3.1, 0.3, 1.7, 0, 0.0, 3.75, st, { bevel: 0.05 }); k.add(plate([[-0.78, 0], [0.78, 0], [0.78, 1.35], [0.5, 1.95], [0, 2.3], [-0.5, 1.95], [-0.78, 1.35]], 0.55, 0.06).move(0, 0.86, 2.75), st); k.add(plate([[-0.5, 0], [0.5, 0], [0.5, 1.2], [0.3, 1.62], [0, 1.85], [-0.3, 1.62], [-0.5, 1.2]], 0.04, 0).move(0, 0.9, 3.05), k.wood({ c: '#7c5a3c', lo: '#3a2820' })); for (const y of [0.35, 0.95, 1.4]) k.add(box(y > 1.2 ? 0.86 : 0.98, 0.09, 0.05, 0).move(0, 0.9 + y, 3.08), m); k.add(ico(0.06, 0).move(0.32, 1.7, 3.12), m);
  for (const s of [-1, 1]) { brassLantern(k, s * 1.12, 1.45, 3.05, 0.9); k.add(tube([[s * 1.12, 1.45, 3.05], [s * 1.12, 1.3, 2.95], [s * 1.05, 1.15, 2.7]], [0.05], 4), m); } k.add(sunEye(new Part(), 0, 3.86, 0.52, 0, 0.09).map((x, y) => { const r = shaftR(y) + 0.06, a = x / r; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), k.glow('#58e0cc', 0.7, { move: rise(0.4) }));
  // Außentreppe: zieht links vom Tor hoch und dreht sich einmal um den Schaft bis zur Galerie
  const N = 34, A0 = -0.62, A1 = A0 - TAU * 0.93, stair = new Part(), post = new Part(), rail: V3[] = []; for (let i = 0; i < N; i++) { const t = i / (N - 1), a = A0 + (A1 - A0) * t, y = 0.95 + t * (DECK - 1.0), r = shaftR(y) + 0.4; stair.add(box(0.98, 0.2, 0.5, 0).rotY(Math.PI / 2).move(0, y - 0.16, r).rotY(a)); if (i % 3 === 0) { stair.add(box(0.24, 0.62, 0.62, 0).move(0, y - 0.74, r - 0.18).rotY(a)); post.add(tube([pol(a, r + 0.44, y), pol(a, r + 0.44, y + 0.62)], [0.028], 4)); } if (i % 2 === 0 || i === N - 1) rail.push(pol(a, r + 0.44, y + 0.64)); } k.add(stair, st); k.add(post, m); k.add(tube(rail, [0.045], 4), m);
  // schmale Fenster folgen der Treppe
  for (const [a, y] of [[0.9, 2.95], [-1.7, 3.5], [2.6, 4.0]] as const) { const r = shaftR(y + 0.3); k.add(flat([[-0.24, -0.08], [0.24, -0.08], [0.16, 0.9], [-0.16, 0.9]]).move(0, y, r + 0.075).rotY(a), { ...gap, c: '#6a5450', lo: '#6a5450' }); k.add(flat([[-0.13, 0.04], [0.13, 0.04], [0.06, 0.74], [-0.06, 0.74]]).move(0, y, r + 0.095).rotY(a), k.glow(k.t.warm, 0.8)); }
  // Galerie auf Kragsteinen, Messinggeländer
  k.add(lathe([[shaftR(DECK - 0.6), DECK - 0.62], [2.35, DECK - 0.36], [2.9, DECK - 0.12], [2.98, DECK], [2.98, DECK + 0.12], [1.6, DECK + 0.14]], 20, 0, false), st); for (let i = 0; i < 14; i++) k.add(box(0.22, 0.56, 0.62, 0).map((x, y, z) => [x, y, z > 0 && y < 0.1 ? z - 0.46 : z]).move(0, DECK - 0.64, 2.42).rotY((i / 14) * TAU), dark);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k.add(tube([pol(a, 2.84, DECK + 0.1), pol(a, 2.84, DECK + 0.72)], [0.034], 4), m); if (i % 4 === 2) k.add(ico(0.1, 0).move(...pol(a, 2.84, DECK + 0.78)), m); } for (const [y, r] of [[0.7, 0.045], [0.4, 0.026]] as const) { const p: V3[] = []; for (let i = 0; i <= 16; i++) p.push(pol((i / 16) * TAU, 2.84, DECK + y)); k.add(tube(p, [r], 3), m); }
  // Laternenhaus: Steinring, acht Säulen, Sprossen, unten türkises Glas
  k.add(lathe([[ROOM + 0.12, DECK + 0.1], [ROOM + 0.14, DECK + 0.5], [ROOM + 0.02, DECK + 0.58], [ROOM - 0.25, DECK + 0.58]], 16, 0, false), { ...tileBlue, c: TEAL }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; k.add(tube([pol(a, ROOM, DECK + 0.5), pol(a, ROOM, DECK + 2.5)], [0.075, 0.065], 5), m); const b = a + TAU / 8; for (const y of [0.98, 2.16]) k.add(tube([pol(a, ROOM, DECK + y), pol(b, ROOM, DECK + y)], [0.032], 3), m); k.add(flat([[-0.12, -0.36], [0.12, -0.36], [0.5, 0], [-0.5, 0]]).move(0, DECK + 2.5, ROOM * 0.95).rotY(a + TAU / 16), m); }
  // Kuppel mit Rippen, darauf Kugel und Strahlensonne
  const D = DECK + 2.45; k.add(lathe([[ROOM + 0.42, D], [ROOM + 0.46, D + 0.1], [ROOM + 0.3, D + 0.2], [ROOM + 0.12, D + 0.48], [ROOM - 0.35, D + 0.98], [0.75, D + 1.36], [0.3, D + 1.52], [0.24, D + 1.72], [0.001, D + 1.74]], 16, 0.035), patina(k, { c: '#7da096', lo: '#4c7470', vary: 0.12, vivid: false })); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.add(tube([pol(a, ROOM + 0.36, D + 0.17), pol(a, ROOM + 0.15, D + 0.5), pol(a, ROOM - 0.31, D + 1.01), pol(a, 0.74, D + 1.4), pol(a, 0.26, D + 1.58)], [0.055, 0.05, 0.045, 0.04, 0.03], 4), m); }
  k.add(lathe([[0.3, D + 1.68], [0.12, D + 1.8], [0.24, D + 1.98], [0.1, D + 2.16], [0.05, D + 2.5], [0.001, D + 2.55]], 9), m); const sun = new Part(); for (let i = 0; i < 12; i++) sun.add(flat([[-0.07, 0.24], [0.07, 0.24], [0.01, i % 2 ? 0.46 : 0.66], [-0.01, i % 2 ? 0.46 : 0.66]]).rotZ((i / 12) * TAU)); sun.add(lathe([[0.27, -0.03], [0.27, 0.03], [0.001, 0.05]], 14).rotX(1.571)); k.add(sun.move(0, D + 2.85, 0), m);
  // Leinenbahnen von der Galerie, jede mit türkisem Zeichen
  for (const [a, w, h] of [[0.42, 0.78, 3.1], [-0.44, 0.78, 2.7], [1.5, 0.95, 3.4], [-1.42, 0.9, 2.3]] as const) banner(k, a, w, h);
  heap(k, 2.6, 2.9, 1.9, 0.9, 1.2, 3, { sides: 11 }); heap(k, -3.4, 1.9, 1.6, 1.15, 1.6, 5, { sides: 11 }); heap(k, 3.6, -0.6, 1.6, 1.3, 2.1, 7, { sides: 11 }); heap(k, -1.5, -3.5, 2.8, 1.2, 1.5, 9, { sides: 11 });
}
/** Bahn, die vor dem Schaft hängt: oben am Geländer befestigt, unten spitz */
function banner(k: Kit, a: number, w: number, h: number) {
  const R = 3.02, y0 = DECK + 0.02, ny = 6, move = flutter(y0, h, a, a * 0.3, 0.12), body = new Part(), at = (u: number, q: number, o: number): V3 => { const y = y0 - q * h * (1 - 0.1 * Math.abs(u) * (q > 0.95 ? 2 : 0)), b = a + (u * w * 0.5) / R; return pol(b, R - 0.05 + o + 0.05 * Math.sin(u * 5 + q * 7), y); };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= 4; i++) { const u = i / 2 - 1; body.vert(...at(u, Math.min(1, j / ny) - (j === ny ? Math.abs(u) * 0.1 : 0), 0)); } for (let j = 0; j < ny; j++) for (let i = 0; i < 4; i++) { const b = j * 5 + i; body.quad(b, b + 5, b + 6, b + 1); } k.add(body.autoUV(), linen(k, { move, lo: '#b5a688' }));
  const edge = new Part(); for (const s of [-1, 1]) for (let j = 0; j < ny; j++) { const q = j / ny, e = (j + 1) / ny - (j === ny - 1 ? 0.1 : 0), P = (u: number, t: number) => edge.vert(...at(u * s, t, 0.02)); edge.quad(P(0.72, q), P(0.72, e), P(0.94, e), P(0.94, q)); } k.add(edge.autoUV(), teal(k, { move })); const mark = new Part(); for (let i = 0; i < 8; i++) { const b = (i / 8) * TAU, d = (i + 1) / 8 * TAU; stroke(mark, Math.sin(b) * 0.17, Math.cos(b) * 0.17, Math.sin(d) * 0.17, Math.cos(d) * 0.17, 0.05, 0); stroke(mark, Math.sin(b) * 0.23, Math.cos(b) * 0.23, Math.sin(b) * 0.32, Math.cos(b) * 0.32, 0.045, 0); } k.add(mark.map((x, y) => at((x / w) * 2, 0.36 + y / h, 0.03)), brass(k, { move, noAo: true }));
  k.add(tube([pol(a - (w * 0.62) / R, R, y0 + 0.02), pol(a, R + 0.03, y0 + 0.03), pol(a + (w * 0.62) / R, R, y0 + 0.02)], [0.05], 5), brass(k));
}
/** Drehende Linse: zwei gestufte Glasringe mit heller Mitte, hinten eine polierte Schale. Licht geht nach +z, Achse im Ursprung */
export function towerLens(k: Kit) {
  const m = brass(k), glass = (g: number, c = '#fff0c4'): Paint => ({ c, lo: '#ffd27a', vivid: true, glow: g, noAo: true, vary: 0.04, edge: 0.4 }), face = (p: Part) => p.rotX(Math.PI / 2);
  k.add(ico(0.36, 1), k.glow('#fff6dc', 1)); for (const [r, d, z, g] of [[0.34, 0.1, 0.92, 1], [0.6, 0.12, 0.84, 0.86], [0.84, 0.12, 0.72, 0.74], [1.04, 0.12, 0.56, 0.64]] as const) { k.add(face(lathe([[r - 0.18, d], [r, d * 0.4], [r + 0.02, 0], [r - 0.16, 0.02]], 18, 0, false)).move(0, 0, z), glass(g)); k.add(face(lathe([[r + 0.015, -0.02], [r + 0.045, 0.02], [r + 0.015, 0.05]], 18, 0, false)).move(0, 0, z), m); } k.add(face(lathe([[0.17, 0.06], [0.1, 0.13], [0.001, 0.15]], 14)).move(0, 0, 0.93), k.glow('#ffffff', 1));
  k.add(face(lathe([[1.1, 0], [0.92, -0.42], [0.55, -0.66], [0.001, -0.74]].reverse() as [number, number][], 16, 0.02, false)), brass(k, { gloss: 0.9, glow: 0.3, c: '#e6bd68' })); for (const s of [-1, 1]) { k.add(tube([[s * 1.12, 0, 0], [s * 1.1, 0.02, 0.5], [s * 0.72, 0, 0.86]], [0.045], 5), m); k.add(tube([[s * 0.4, -1.0, 0], [s * 1.0, -0.62, 0], [s * 1.14, 0, 0], [s * 1.0, 0.62, 0], [s * 0.4, 1.0, 0]], [0.05, 0.055, 0.06, 0.055, 0.05], 5), m); } k.add(lathe([[0.5, -1.25], [0.52, -1.1], [0.3, -1.0], [0.18, -0.9]], 12), m); k.add(lathe([[0.42, 0.98], [0.3, 1.08], [0.001, 1.14]], 10), m);
}
