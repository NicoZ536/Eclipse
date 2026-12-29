/** Linse des Leuchtturms: Sie dreht sich als eigenes Teil (environment/beam.ts) und steht im Film auf dem Turm. */
import type { Paint } from '../geo/Geo';
import { ico, lathe, Part, tube } from '../geo/Part';
import { brass } from './desertKit';
import type { Kit } from './kit';

/** Höhe der Linsenmitte über dem Boden */ export const LENS_Y = 7.5;
/** Drehende Linse: zwei gestufte Glasringe mit heller Mitte, hinten eine polierte Schale. Licht geht nach +z, Achse im Ursprung */
export function towerLens(k: Kit) {
  const m = brass(k), glass = (g: number, c = '#fff0c4'): Paint => ({ c, lo: '#ffd27a', vivid: true, glow: g, noAo: true, vary: 0.04, edge: 0.4 }), face = (p: Part) => p.rotX(Math.PI / 2);
  k.add(ico(0.36, 1), k.glow('#fff6dc', 1)); for (const [r, d, z, g] of [[0.34, 0.1, 0.92, 1], [0.6, 0.12, 0.84, 0.86], [0.84, 0.12, 0.72, 0.74], [1.04, 0.12, 0.56, 0.64]] as const) { k.add(face(lathe([[r - 0.18, d], [r, d * 0.4], [r + 0.02, 0], [r - 0.16, 0.02]], 18, 0, false)).move(0, 0, z), glass(g)); k.add(face(lathe([[r + 0.015, -0.02], [r + 0.045, 0.02], [r + 0.015, 0.05]], 18, 0, false)).move(0, 0, z), m); } k.add(face(lathe([[0.17, 0.06], [0.1, 0.13], [0.001, 0.15]], 14)).move(0, 0, 0.93), k.glow('#ffffff', 1));
  k.add(face(lathe([[1.1, 0], [0.92, -0.42], [0.55, -0.66], [0.001, -0.74]].reverse() as [number, number][], 16, 0.02, false)), brass(k, { gloss: 0.9, glow: 0.3, c: '#e6bd68' })); for (const s of [-1, 1]) { k.add(tube([[s * 1.12, 0, 0], [s * 1.1, 0.02, 0.5], [s * 0.72, 0, 0.86]], [0.045], 5), m); k.add(tube([[s * 0.4, -1.0, 0], [s * 1.0, -0.62, 0], [s * 1.14, 0, 0], [s * 1.0, 0.62, 0], [s * 0.4, 1.0, 0]], [0.05, 0.055, 0.06, 0.055, 0.05], 5), m); } k.add(lathe([[0.5, -1.25], [0.52, -1.1], [0.3, -1.0], [0.18, -0.9]], 12), m); k.add(lathe([[0.42, 0.98], [0.3, 1.08], [0.001, 1.14]], 10), m);
}
