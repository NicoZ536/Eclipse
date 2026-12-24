/** Körper der Wüste: Messingspiegel, Ölkrug, Quader und Platte aus Sandstein, Glasscherbe, Glied aus Licht; dazu Geschosse und Wurfgut. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';

const TAU = Math.PI * 2, H = Math.PI / 2;
const brass: Paint = { c: '#e2b45c', lo: '#6a4418', surf: SURF.metal, edge: 1, vivid: true, vary: 0.1 }, iron: Paint = { c: '#a19da8', lo: '#33313a', surf: SURF.metal, edge: 1, vary: 0.12 }, steel: Paint = { ...iron, c: '#d3dae6', lo: '#4a5060', gloss: 0.7 };
const pane: Paint = { c: '#f4ecd2', lo: '#a8935e', vivid: true, vary: 0.14, edge: 1, gloss: 1, glow: 0.35 }, clay: Paint = { c: '#c9855a', lo: '#5e3424', vivid: true, vary: 0.14, edge: 0.7 }, linen: Paint = { c: '#eee3c8', lo: '#9a8a6a', surf: SURF.cloth, vary: 0.1, edge: 0.5 };
const sandstone: Paint = { c: '#d8bd90', lo: '#6a5048', surf: SURF.stone, vary: 0.2, edge: 1 }, glass: Paint = { c: '#ffe6a8', lo: '#a8742c', vivid: true, vary: 0.2, edge: 1, gloss: 1, glow: 0.5 }, light: Paint = { c: '#ffe9a6', glow: 1 }, warm: Paint = { c: '#f5a838', lo: '#a85c14', vivid: true, glow: 0.6, edge: 1 };
const build = (seed: number, f: (g: Geo) => void, ao = true) => { const g = new Geo(seed); f(g); return g.build(ao); };
/** runder Spiegel, Fläche nach +z, Mitte im Ursprung */
function mirror(g: Geo, r: number, y = 0) {
  const add = (p: Part, k: Paint) => g.add(p.rotX(H).move(0, y, 0), k); add(lathe([[r * 0.8, -0.05], [r, -0.035], [r * 1.04, 0], [r, 0.045], [r * 0.86, 0.05]], 16, 0, false), brass); add(lathe([[0.001, -0.045], [r * 0.82, -0.045]], 16, 0, false), { ...brass, c: '#a87c3a' }); add(lathe([[r * 0.88, 0.036], [r * 0.5, 0.05], [0.001, 0.056]], 16), pane);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.add(ico(r * 0.07, 0).move(Math.sin(a) * r * 0.95, y + Math.cos(a) * r * 0.95, 0.04), brass); } for (const [x, w] of [[-0.18, 0.05], [0.02, 0.025]] as const) g.add(plate([[x * r - w, -0.42 * r], [x * r + w, -0.42 * r], [x * r + w + 0.3 * r, 0.42 * r], [x * r - w + 0.3 * r, 0.42 * r]], 0.01, 0.002).move(0, y, 0.062), light); return g;
}
/** Halbmesser 1 Glied längs z; `open` lässt vorn das Maul offen */
const link = (h: number, w: number, r: number, open = 0, sides = 6, n = 14): Part => { const q: V3[] = [], s = h / 2 - w / 2, from = open, to = TAU - open; for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n, y = Math.cos(a); q.push([Math.sin(a) * (w / 2 - r), 0, y * (w / 2 - r) + (y > 0.02 ? s : y < -0.02 ? -s : 0)]); } return tube(q, open ? q.map((_, i) => r * (i === 0 || i === n ? 0.35 : 1)) : [r], sides); };
function jug(g: Geo) { g.add(lathe([[0.001, -0.42], [0.2, -0.4], [0.34, -0.14], [0.32, 0.1], [0.16, 0.28], [0.12, 0.36], [0.18, 0.42], [0.1, 0.42]], 12, 0, false), clay); g.add(lathe([[0.001, 0.39], [0.13, 0.39]], 10, 0, false), { c: '#1c1626', glow: 0.5 }); g.add(lathe([[0.335, -0.02], [0.36, 0.03], [0.33, 0.08]], 12, 0, false), linen); for (const s of [-1, 1]) g.add(tube([[s * 0.13, 0.36, 0], [s * 0.34, 0.34, 0], [s * 0.33, 0.1, 0]], [0.035], 5), clay); return g; }
/** Lichttropfen, Spitze nach hinten */
const blob = (g: Geo) => { g.add(lathe([[0.004, -0.62], [0.12, -0.3], [0.25, 0], [0.22, 0.17], [0.001, 0.28]], 10).rotX(H), warm); g.add(ico(0.15, 1).move(0.04, 0.1, 0.1), light); return g; };

/** angehängt an die Körper der Zonen, Reihenfolge wie in ZONE_SOLID */
export const lightSolids = (): THREE.BufferGeometry[] => [
  /* disc: steckt mit der Kante im Sand */ mirror(new Geo(110), 0.62, 0.5).build(),
  /* jug */ jug(new Geo(111)).build(),
  /* block: versandeter Quader, bricht senkrecht auf */ build(112, (g) => { g.add(box(0.62, 1.3, 0.56, 0.09).rough(0.035, 3, 2).move(0, -0.3, 0), sandstone); g.add(box(0.44, 0.09, 0.02, 0.01).move(0, 0.62, 0.285), { c: '#4a8a86', lo: '#1f4646', vary: 0.1 }); }),
  /* tile: Platte, kippt um die Kante bei z = 0 */ build(113, (g) => { g.add(plate([[-0.55, 0], [0.5, 0.02], [0.58, 0.62], [0.2, 1], [-0.42, 0.92]], 0.2, 0.06).rotX(H).move(0, 0.06, 0), sandstone); g.add(rock(0.2, 0.2, 0.18, 7, 1, 5).move(-0.25, -0.06, 0.4), sandstone); }),
  /* glass: große Scherbe des Gefäßes, steckt schräg, innen glimmt es */ build(114, (g) => { const s = (w: number, h: number) => plate([[0, h], [w * 0.7, h * 0.52], [w * 0.5, -0.2], [-w * 0.42, -0.2], [-w * 0.75, h * 0.4]], 0.09, 0.035); g.add(s(0.52, 1.35).rotX(0.16), glass); g.add(s(0.3, 0.72).rotZ(-0.5).move(0.3, 0, 0.1), glass); g.add(s(0.24, 0.5).rotZ(0.6).move(-0.3, 0, 0.06), glass); g.add(plate([[0, 0.98], [0.12, 0.5], [0, 0.1], [-0.12, 0.45]], 0.13, 0.03).rotX(0.16), light); }),
  /* beamlink: Glied aus Licht, 0,7 m längs z */ build(115, (g) => { g.add(link(0.74, 0.42, 0.075), warm); g.add(link(0.72, 0.4, 0.03).move(0, 0.055, 0), light); }, false),
];
/** halbfertiges Kettenglied als Greifer, Messingspiegel, Ölkrug, Lichttropfen. Flug nach +z */
export function lightShots(): Geo[] {
  const geo = (seed: number, f: (g: Geo) => void) => { const g = new Geo(seed); f(g); return g; };
  return [
    geo(120, (g) => { g.add(link(1.05, 0.72, 0.1, 0.62), iron); for (const s of [-1, 1]) g.add(lathe([[0.09, 0], [0.07, 0.1], [0.004, 0.34]], 5, 0, false).rotX(H).rotY(-s * 0.7).move(s * 0.22, 0, 0.4), steel); /* noch glühend, wo es geschmiedet wurde */ for (const s of [-1, 1]) g.add(lathe([[0.106, -0.07], [0.118, 0], [0.106, 0.07]], 7, 0, false).rotX(H).rotY(s * 0.25).move(s * 0.26, 0, 0.12), warm); g.add(link(0.42, 0.3, 0.055).rotZ(H).move(0, 0, -0.66), iron); }),
    mirror(new Geo(121), 0.46), jug(new Geo(122)), blob(new Geo(123)),
  ];
}
