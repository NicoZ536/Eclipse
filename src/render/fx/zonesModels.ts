/** Körperliche Teile der Zonen: Eisspitzen, Felszacken, steckende Pfeile, Fangeisen. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, lathe, plate, rock, tube, type V3 } from '../geo/Part';
import { dropSlivers } from '../geo/simplify';
import { frostSolids, icicleShade, spireShade } from './frostModels';
import { doorSolids } from './doorModels';
import { seaSolids } from './seaModels';
import { huntSolids } from './huntModels';
import { lightSolids } from './lightModels';
import { morningFoeSolids } from './morningFoeModels';
import { morningSolids } from './morningModels';
import { underSolids } from './underModels';

export const ZONE_SOLID = { spikeA: 0, spikeB: 1, spikeC: 2, rockA: 3, rockB: 4, arrow: 5, jaw: 6, shadeSpike: 7, thorn: 8, slab: 9, /** Frostkrone, siehe frostModels.ts */ icicle: 10, floe: 11, spire: 12, burrow: 13, heap: 14, clod: 15, sledge: 16, lantern: 17, /** Orte hinter vereisten Türen, siehe doorModels.ts */ millfloor: 18, wheel: 19, trap: 20, jawhalf: 21, plank: 22, weight: 23, hammer: 24, forgeLink: 25, chainbit: 26, coal: 27, link: 28, hotLink: 29, raven: 30, /** Jagd, siehe huntModels.ts */ stake: 31, rail: 32, barrel: 33, cracker: 34, gabion: 35, gabionhurt: 36, pennant: 37, flap: 38, cobble: 39, sole: 40, mallet: 41, peg: 42, cuff: 43, ring: 44, caltrop: 45, mirror: 46, quarrel: 47, fuse: 48, pip: 49, /** Wüste, siehe lightModels.ts */ disc: 50, jug: 51, block: 52, tile: 53, glass: 54, beamlink: 55, /** Nebelmeer, siehe seaModels.ts */ seaAnchor: 56, seaMast: 57, seaBall: 58, /** Fundstücke aus dem Land im Morgen, siehe morningModels.ts */ apple: 59, spool: 60, /** Gegner im Land im Morgen, siehe morningFoeModels.ts */ sail: 61, spread: 62, pall: 63, drape: 64, billow: 65, curtain: 66, candle: 67, waxclump: 68, waxdrop: 69, waxcrown: 70, hoop: 71, chime: 72, sheaf: 73, litter: 74, roll: 75, carpet: 76, hump: 77, thread: 78, slack: 79, bobbin: 80, keys: 81, /** Unterstadt, siehe underModels.ts */ runnerA: 82, runnerB: 83, padlock: 84, gavel: 85, chunk: 86 } as const;
/** Kristallprisma mit schräger Spitze, wächst in +y */
export const prism = (r: number, h: number, sides: number, lean: number, ax: number, tip = 0.24) => lathe([[r * 0.72, -0.12], [r, h * 0.12], [r * 0.86, h * (1 - tip)], [0.004, h]], sides, 0, false).map((x, y, z) => { const t = Math.max(0, y) * lean; return [x + Math.sin(ax) * t + (y > h * 0.7 ? r * 0.35 : 0), y, z + Math.cos(ax) * t]; });
/** Schattenkörper dazu: derselbe Umriss ab dem Boden, die Spitze ist ein einziger Punkt */
export const prismShade = (r: number, h: number, sides: number, lean: number, ax: number, tip = 0.24) => lathe([[r * 0.94, 0], [r * 0.86, h * (1 - tip)]], sides).map((x, y, z) => { const top = Math.abs(x) + Math.abs(z) < 1e-6, Y = top ? h : y, t = Y * lean; return [x + Math.sin(ax) * t + (top ? r * 0.35 : 0), Y, z + Math.cos(ax) * t]; });
const ICE: Paint = { c: '#d3f1ff', lo: '#7fb6dc', vivid: true, vary: 0.22, edge: 0.9, y0: -0.1, y1: 0.8, gloss: 0.8, glow: 0.3 }, SHADE: Paint = { c: '#7a4ab8', lo: '#150a26', vivid: true, vary: 0.2, edge: 0.9, gloss: 0.5, glow: 0.25 };
function spike(seed: number, k: Paint, tall: number, parts: number, glow: string, shade = false): THREE.BufferGeometry {
  const g = new Geo(seed), form = shade ? prismShade : prism; g.add(form(0.15, tall, 6, 0.14, seed, 0.5), k);
  for (let i = 0; i < parts; i++) { const a = seed * 1.7 + (i / parts) * 6.283, h = tall * (0.42 + ((i * 37 + seed * 11) % 10) * 0.03); g.add(form(0.085 + (i % 2) * 0.025, h, 5, 0.55, a, 0.5).move(Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17), k); }
  for (const x of [1, -1]) g.add(tube([[x * 0.13, tall * 0.08, 0.05], [x * 0.03 + 0.02, tall * 0.93, 0.05 + tall * 0.1]], [0.014, 0.008], 3), { c: glow, glow: 1 }); return g.build();
}
/** Pfeil entlang +z, Spitze bei z = 0; auch Geschossmodell */
export function arrowGeo(len: number, thick: number, head: Paint, shaft: Paint, fletch: Paint): Geo {
  const g = new Geo(3), hd: [number, number][] = [[0, 0], [thick * 3.4, -thick * 7.5], [thick * 1.1, -thick * 6], [thick * 1.1, -thick * 8.4], [-thick * 1.1, -thick * 8.4], [-thick * 1.1, -thick * 6], [-thick * 3.4, -thick * 7.5]];
  g.add(plate(hd.slice().reverse() as [number, number][], thick * 1.1, thick * 0.3).rotX(Math.PI / 2), head); g.add(plate(hd.slice().reverse() as [number, number][], thick * 1.1, thick * 0.3).rotX(Math.PI / 2).rotZ(Math.PI / 2), head);
  g.add(tube([[0, 0, -thick * 7], [0, 0, -len]], [thick, thick * 0.8], 6), shaft);
  for (let i = 0; i < 3; i++) g.add(plate([[0, -len * 0.98], [thick * 5, -len * 1.06], [thick * 5, -len * 0.9], [0, -len * 0.76]], 0.012, 0.002).rotX(Math.PI / 2).rotZ(i * 2.094), fletch);
  return g;
}
const BARK: Paint = { c: '#7a5a3a', lo: '#2a1a14', vary: 0.25, edge: 0.8, surf: SURF.wood, y0: 0, y1: 1.2 }, TIP: Paint = { c: '#eadbb4', lo: '#a88a5a', vary: 0.1, edge: 0.9, vivid: true };
/** Kettenglied entlang z, 1 m lang */
const linkGeo = (k: Paint, seed: number) => { const p: V3[] = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; p.push([Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2 + Math.sign(Math.cos(a)) * 0.24]); } const g = new Geo(seed); g.add(tube(p, p.map(() => 0.085), 6), k); return g.build(); };
/** Rabe im Sturzflug entlang z, Schwingen halb angelegt */
function ravenGeo() {
  const g = new Geo(21), k: Paint = { c: '#34324a', lo: '#0b0a12', vary: 0.2, edge: 0.9, gloss: 0.4 }, bill: Paint = { c: '#a89a7c', lo: '#3a3226', edge: 0.8 };
  g.add(tube([[0, 0, -0.42], [0, 0.03, -0.15], [0, 0.02, 0.16], [0, 0, 0.34]], [0.05, 0.14, 0.12, 0.05], 7), k); g.add(lathe([[0.085, -0.06], [0.1, 0.03], [0.05, 0.12]], 7).rotX(Math.PI / 2).move(0, 0.03, 0.34), k); g.add(lathe([[0.04, 0], [0.002, 0.18]], 4, 0, false).rotX(Math.PI / 2).move(0, 0.02, 0.44), bill);
  for (const s of [1, -1]) { const w: [number, number][] = [[0.04, 0.16], [0.42, 0.2], [0.86, -0.1], [0.74, -0.2], [0.66, -0.36], [0.5, -0.3], [0.42, -0.44], [0.26, -0.3], [0.06, -0.24]]; const q = w.map(([x, y]) => [x * s, y] as [number, number]); g.add(plate(s > 0 ? q.reverse() : q, 0.03, 0.006).rotX(Math.PI / 2).rotZ(s * 0.35), k); }
  g.add(plate([[-0.05, 0], [0.05, 0], [0.13, 0.34], [0, 0.38], [-0.13, 0.34]], 0.025, 0.005).rotX(-Math.PI / 2).move(0, 0, -0.36), k);
  for (const s of [1, -1]) g.add(lathe([[0.018, 0], [0.018, 0.02]], 5).rotZ(-s * 1.2).move(s * 0.075, 0.07, 0.4), { c: '#c46bff', glow: 1 }); return g.build();
}
/** Schlanke Schattenkörper für alles, was in Mengen aus dem Boden schießt. Wer hier fehlt, wirft den Schatten seines vollen Modells. */
export const zoneShades = (): Map<number, THREE.BufferGeometry> => new Map([[ZONE_SOLID.spikeA, spike(1, ICE, 1.45, 4, '', true)], [ZONE_SOLID.spikeB, spike(2, ICE, 1, 3, '', true)], [ZONE_SOLID.spikeC, spike(5, ICE, 0.68, 3, '', true)], [ZONE_SOLID.shadeSpike, spike(3, SHADE, 0.95, 4, '', true)], [ZONE_SOLID.spire, spireShade()], [ZONE_SOLID.icicle, icicleShade()]]);
/** Leichter Einzeldorn für lange Dornenspuren: ein Horn aus rund 40 Dreiecken */
export function briarGeometry(): THREE.BufferGeometry { const g = new Geo(12); g.add(tube([[0, -0.12, -0.1], [0, 0.6, -0.08], [0, 1.08, 0.16]], [0.2, 0.13, 0.06], 4), BARK); g.add(tube([[0, 1.08, 0.16], [0, 1.45, 0.54]], [0.06, 0.004], 4), TIP); return g.build(); }
export function zoneGeometries(): THREE.BufferGeometry[] {
  const stone: Paint = { c: '#8d8896', lo: '#26242e', vary: 0.2, edge: 0.7, surf: SURF.stone }, iron: Paint = { c: '#9aa3b2', lo: '#1d1f26', vary: 0.12, edge: 0.9, surf: SURF.metal, gloss: 0.6 };
  const shard = (s: number) => { const g = new Geo(s); g.add(rock(0.3, 0.62, 0.2, s, 1, 6).rotX(0.35).move(0, 0.12, 0), stone); g.add(rock(0.2, 0.3, 0.17, s + 3, 1, 5).move(0.24, 0.02, 0.1), stone); return g.build(); };
  // Wurzeldorn: krumm nach vorn (+z), zwei Nebendornen, fahle Spitzen · Platte: kippt um die Kante bei z = 0 auf
  const bark = BARK, tip = TIP, thorn = new Geo(12);
  const horn = (p: V3[], r: number, sides: number) => { const n = p.length - 1; thorn.add(tube(p.slice(0, n), p.slice(0, n).map((_, i) => r * (1 - (i / n) * 0.8)), sides), bark); thorn.add(tube(p.slice(n - 1), [r * (1 - ((n - 1) / n) * 0.8), 0.004], sides), tip); };
  horn([[0, -0.12, -0.1], [0.02, 0.3, -0.12], [0, 0.72, -0.02], [-0.02, 1.08, 0.18], [0, 1.42, 0.52]], 0.17, 7); horn([[0.08, 0.12, -0.06], [0.26, 0.4, -0.04], [0.36, 0.68, 0.14]], 0.09, 5); horn([[-0.08, 0.2, -0.06], [-0.24, 0.52, 0.02], [-0.3, 0.82, 0.24]], 0.08, 5);
  const slabC: Paint = { c: '#a79f9c', lo: '#1f1b26', vary: 0.25, edge: 1, surf: SURF.stone }, slab = new Geo(14); slab.add(plate([[-0.52, 0.02], [0.46, 0], [0.58, 0.5], [0.3, 0.96], [-0.2, 1.04], [-0.6, 0.6]], 0.24, 0.06).rotX(Math.PI / 2).move(0, 0.04, 0), slabC); slab.add(rock(0.24, 0.24, 0.2, 6, 1, 5).move(0.3, -0.08, 0.3), slabC);
  // Fangeisen: zwei Bügel mit Zähnen, Platte und Feder
  const jaw = new Geo(9); for (const s of [1, -1]) { const arc: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; arc.push([Math.cos(a) * 0.62, 0.05 + Math.sin(a) * 0.34, s * (0.08 + Math.sin(a) * 0.34)]); } jaw.add(tube(arc, [0.045], 6), iron); for (let i = 1; i < 10; i++) { const p = arc[i]!; jaw.add(lathe([[0.045, 0], [0.002, 0.22]], 4, 0, false).rotX(-s * 0.7).move(p[0], p[1], p[2]), iron); } }
  jaw.add(lathe([[0.3, 0], [0.3, 0.05], [0.12, 0.08]], 10), iron); jaw.add(box(1.5, 0.05, 0.12, 0.02), iron);
  return ([spike(1, ICE, 1.45, 4, '#dff6ff'), spike(2, ICE, 1, 3, '#dff6ff'), spike(5, ICE, 0.68, 3, '#dff6ff'), shard(2), shard(8), arrowGeo(1.05, 0.026, iron, { c: '#8a6a48', lo: '#3a2818', surf: SURF.wood }, { c: '#e6dcc6', lo: '#6a6052' }).build(false), jaw.build(), spike(3, SHADE, 0.95, 4, '#c46bff'), thorn.build(), slab.build(), ...frostSolids(), ...doorSolids(), linkGeo({ c: '#8b90a0', lo: '#1b1c24', vary: 0.15, edge: 1, surf: SURF.metal, gloss: 0.6 }, 15), linkGeo({ c: '#ff9a3c', lo: '#a8280c', vary: 0.2, edge: 1, glow: 0.75 }, 16), ravenGeo(), ...huntSolids(), ...lightSolids(), ...seaSolids(), ...morningSolids(), ...morningFoeSolids(), ...underSolids()]).map((g) => dropSlivers(g));
}
