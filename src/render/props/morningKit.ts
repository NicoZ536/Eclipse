/** Stoffe und Bausteine aus dem Land im Morgen, geteilt von Requisiten, Rändern und benutzbaren Dingen. */
import { SURF, type Paint } from '../geo/Geo';
import { lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { soften } from './frost';
import type { Kit } from './kit';
import { relight } from './stonework';

const TAU = Math.PI * 2;
export const LINEN = '#eee4cf', LINEN_LO = '#a79fb0', STRAW = '#d9b566', STRAW_LO = '#80683f', APPLE = '#e2b04a';
/** schweres, helles Leinen mit taubenblauer Schattenseite */
export const linen = (o: Partial<Paint> = {}): Paint => ({ c: LINEN, lo: LINEN_LO, vary: 0.05, edge: 0.25, surf: SURF.cloth, smooth: true, noAo: true, glow: 0.2, ...o });
export const straw = (o: Partial<Paint> = {}): Paint => ({ c: STRAW, lo: STRAW_LO, vary: 0.22, edge: 0.4, surf: SURF.wood, vivid: true, ...o });
/** Schmiedeeisen, hell genug für die Stichlinien */
export const wrought = (k: Kit, o: Partial<Paint> = {}): Paint => k.metal({ c: '#6c6a76', lo: '#2e2b3a', edge: 0.8, ...o });
export const gilt = (k: Kit, o: Partial<Paint> = {}): Paint => k.metal({ c: '#d8ac54', lo: '#6a4c22', vivid: true, edge: 0.9, ...o });
/** Seitenflächen lesbar machen: Hier ist es Morgen, die Schraffur im Schatten bleibt dünn */
export const finish = (k: Kit, side: number, g = 0.1) => { relight(k, side); soften(k, g); };
/** Tuchfläche aus einem Raster; `at` liefert zu (u, v) in 0..1 den Punkt */
export function weave(nx: number, ny: number, at: (u: number, v: number) => V3): Part {
  const p = new Part(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.vert(...at(i / nx, j / ny));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; p.quad(a, a + nx + 1, a + nx + 2, a + 1); } return p.autoUV();
}
/** Weidenkorb; gibt den Rand zurück */
export function basket(k: Kit, x: number, z: number, r: number, h: number, y = 0) { const W = k.wood({ c: '#b08a58', lo: '#5e4630' }); k.add(lathe([[r * 0.74, 0], [r * 0.95, h * 0.55], [r, h], [r * 0.88, h], [r * 0.8, h * 0.6]], 11, 0.09, false).move(x, y, z), W); k.add(tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * TAU; return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r] as V3; }), [0.032], 5), W); return y + h; }
/** geschmiedete Sonne in der x/y-Ebene: Scheibe mit Gesichtslinien und abwechselnd geraden und gewellten Strahlen */
export function ironSun(k: Kit, x: number, y: number, r: number, z = 0) {
  const G = gilt(k), p = new Part(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, l = r * (i % 2 ? 1.55 : 1.95), w = r * 0.16; p.add(plate([[-w, r * 0.96], [w, r * 0.96], [i % 2 ? 0 : w * 0.7, l]], 0.045, 0).rotZ(-a)); } k.add(p.move(x, y, z), G);
  k.add(lathe([[r, -0.05], [r * 1.02, 0], [r * 0.86, 0.05], [r * 0.5, 0.085], [0.001, 0.1]], 16, 0, false).rotX(1.571).move(x, y, z), G); k.add(lathe([[r, -0.05], [r * 1.02, 0], [r * 0.86, 0.05], [0.001, 0.09]], 16, 0, false).rotX(-1.571).move(x, y, z), G);
  const ring: V3[] = []; for (let i = 0; i <= 16; i++) ring.push([x + Math.sin((i / 16) * TAU) * r * 0.78, y + Math.cos((i / 16) * TAU) * r * 0.78, z + 0.075]); k.add(tube(ring, [r * 0.05], 4), wrought(k, { c: '#7a5a34', lo: '#4a3420' }));
}
