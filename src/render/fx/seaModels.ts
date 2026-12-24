/** Körper der Seekämpfe für den Zonenstapel: Anker, Mast, Kanonenkugel. Reihenfolge wie in ZONE_SOLID. */
import * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, plate, tube, type V3 } from '../geo/Part';
const IRON: Paint = { c: '#8d959a', lo: '#262b31', vary: 0.14, edge: 0.9, surf: SURF.metal, gloss: 0.5 }, WOOD: Paint = { c: '#b99a6c', lo: '#4e3a28', vary: 0.2, edge: 0.6, surf: SURF.wood }, HEMP: Paint = { c: '#d8c594', lo: '#7a6844', vary: 0.1, edge: 0.3 };
const build = (seed: number, f: (g: Geo) => void) => { const g = new Geo(seed); f(g); return g.build(); };
export const seaSolids = (): THREE.BufferGeometry[] => [
  /* seaAnchor: Arme unten, Spitze steckt bei y = 0 im Boden */ build(70, (g) => {
    g.add(tube([[0, 0.05, 0], [0, 1.95, 0]], [0.12, 0.09], 7), IRON); g.add(tube(Array.from({ length: 10 }, (_, i) => { const a = -1.15 + (i / 9) * 2.3; return [Math.sin(a) * 0.85, 0.86 - Math.cos(a) * 0.85, 0] as V3; }), [0.06, 0.09, 0.11, 0.12, 0.12, 0.12, 0.12, 0.11, 0.09, 0.06], 6), IRON); for (const s of [-1, 1]) g.add(plate([[-0.2, -0.05], [0.2, -0.05], [0, 0.44]], 0.09, 0.03).rotZ(s * 0.5).move(s * 0.77, 0.42, 0), IRON);
    g.add(tube([[0, 1.6, -0.62], [0, 1.6, 0.62]], [0.08, 0.1, 0.08], 6), WOOD); g.add(tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 6.283; return [Math.sin(a) * 0.17, 2.1 + Math.cos(a) * 0.17, 0] as V3; }), [0.045], 5), IRON); }),
  /* seaMast: steht, 12 m hoch, kippt um den Fuß nach +z */ build(71, (g) => { g.add(tube([[0, 0, 0], [0, 6, 0.05], [0, 12, 0]], [0.36, 0.3, 0.2], 9, 0.04, 3), WOOD); for (const y of [1.4, 1.6, 5.2, 5.4, 9]) g.add(lathe([[0.39 - y * 0.012, 0], [0.39 - y * 0.012, 0.12]], 9, 0, false).move(0, y, 0), HEMP); g.add(tube([[-2.1, 8.2, 0.1], [2.1, 8.4, 0.1]], [0.13], 6), WOOD); g.add(box(0.9, 0.3, 0.9, 0.06), WOOD); }),
  /* seaBall */ build(72, (g) => { g.add(ico(0.42, 1), { c: '#4a4a56', lo: '#17161c', vary: 0.1, edge: 0.9, surf: SURF.metal, gloss: 0.6 }); }),
];
