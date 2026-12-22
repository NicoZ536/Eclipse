/** Körperliche Teile der Zonen: Eisspitzen, Felszacken, steckende Pfeile, Fangeisen. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, lathe, plate, rock, tube, type V3 } from '../geo/Part';

export const ZONE_SOLID = { spikeA: 0, spikeB: 1, spikeC: 2, rockA: 3, rockB: 4, arrow: 5, jaw: 6, shadeSpike: 7 } as const;
/** Kristallprisma mit schräger Spitze, wächst in +y */
export const prism = (r: number, h: number, sides: number, lean: number, ax: number, tip = 0.24) => lathe([[r * 0.72, -0.12], [r, h * 0.12], [r * 0.86, h * (1 - tip)], [0.004, h]], sides, 0, false).map((x, y, z) => { const t = Math.max(0, y) * lean; return [x + Math.sin(ax) * t + (y > h * 0.7 ? r * 0.35 : 0), y, z + Math.cos(ax) * t]; });
const ICE: Paint = { c: '#d3f1ff', lo: '#7fb6dc', vivid: true, vary: 0.22, edge: 0.9, y0: -0.1, y1: 0.8, gloss: 0.8, glow: 0.3 }, SHADE: Paint = { c: '#7a4ab8', lo: '#150a26', vivid: true, vary: 0.2, edge: 0.9, gloss: 0.5, glow: 0.25 };
function spike(seed: number, k: Paint, tall: number, parts: number, glow: string): THREE.BufferGeometry {
  const g = new Geo(seed); g.add(prism(0.15, tall, 6, 0.14, seed, 0.5), k);
  for (let i = 0; i < parts; i++) { const a = seed * 1.7 + (i / parts) * 6.283, h = tall * (0.42 + ((i * 37 + seed * 11) % 10) * 0.03); g.add(prism(0.085 + (i % 2) * 0.025, h, 5, 0.55, a, 0.5).move(Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17), k); }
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
export function zoneGeometries(): THREE.BufferGeometry[] {
  const stone: Paint = { c: '#8d8896', lo: '#26242e', vary: 0.2, edge: 0.7, surf: SURF.stone }, iron: Paint = { c: '#9aa3b2', lo: '#1d1f26', vary: 0.12, edge: 0.9, surf: SURF.metal, gloss: 0.6 };
  const shard = (s: number) => { const g = new Geo(s); g.add(rock(0.3, 0.62, 0.2, s, 1, 6).rotX(0.35).move(0, 0.12, 0), stone); g.add(rock(0.2, 0.3, 0.17, s + 3, 1, 5).move(0.24, 0.02, 0.1), stone); return g.build(); };
  // Fangeisen: zwei Bügel mit Zähnen, Platte und Feder
  const jaw = new Geo(9); for (const s of [1, -1]) { const arc: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; arc.push([Math.cos(a) * 0.62, 0.05 + Math.sin(a) * 0.34, s * (0.08 + Math.sin(a) * 0.34)]); } jaw.add(tube(arc, [0.045], 6), iron); for (let i = 1; i < 10; i++) { const p = arc[i]!; jaw.add(lathe([[0.045, 0], [0.002, 0.22]], 4, 0, false).rotX(-s * 0.7).move(p[0], p[1], p[2]), iron); } }
  jaw.add(lathe([[0.3, 0], [0.3, 0.05], [0.12, 0.08]], 10), iron); jaw.add(box(1.5, 0.05, 0.12, 0.02), iron);
  return [spike(1, ICE, 1.45, 4, '#dff6ff'), spike(2, ICE, 1, 3, '#dff6ff'), spike(5, ICE, 0.68, 3, '#dff6ff'), shard(2), shard(8), arrowGeo(1.05, 0.026, iron, { c: '#8a6a48', lo: '#3a2818', surf: SURF.wood }, { c: '#e6dcc6', lo: '#6a6052' }).build(false), jaw.build(), spike(3, SHADE, 0.95, 4, '#c46bff')];
}
