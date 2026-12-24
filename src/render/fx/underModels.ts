/** Körper der Unterstadt: Leute aus dem Keller im Lauf, Vorhängeschloss, Hammer des Saals. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, plate, rock, tube, type V3 } from '../geo/Part';

const RAG: Paint = { c: '#c4a67e', lo: '#7c6048', vary: 0.25, edge: 0.7, surf: SURF.cloth, glow: 0.28, vivid: true }, SKIN: Paint = { c: '#f4e6c8', lo: '#c0a888', vary: 0.1, edge: 0.6, glow: 0.4 }, BRASS: Paint = { c: '#e0b050', lo: '#9a7030', vary: 0.12, edge: 1, surf: SURF.metal, gloss: 0.7, vivid: true, glow: 0.2 }, IRON: Paint = { c: '#9a96a4', lo: '#33313c', vary: 0.12, edge: 0.9, surf: SURF.metal, gloss: 0.6 }, WOOD: Paint = { c: '#c08a58', lo: '#7c5434', glow: 0.18, vivid: true, vary: 0.2, edge: 0.7, surf: SURF.wood }, HOLE: Paint = { c: '#241812', lo: '#241812', noAo: true };
/** Läuft nach +z, vorgebeugt, Arme tastend voraus. seed wechselt Schritt und Kopfputz */
function runner(seed: number) {
  const g = new Geo(40 + seed), k = seed ? 1 : -1;
  g.add(lathe([[0.27, 0.42], [0.22, 0.8], [0.2, 1.1], [0.23, 1.32], [0.09, 1.46]], 7, 0.12, false).map((x, y, z) => [x, y, z * 0.8 + (y - 0.42) * 0.22]), RAG);
  g.add(ico(0.185, 1).scale(0.92, 1.1, 1).move(0, 1.62, 0.34), SKIN); g.add(lathe([[0.19, -0.03], [0.2, 0.01], [0.19, 0.07]], 8, 0, false).rotX(0.2).move(0, 1.62, 0.34), { ...RAG, c: '#dccfae' }); if (seed) g.add(plate([[-0.2, 0], [0.2, 0], [0.14, -0.4], [-0.14, -0.4]], 0.03, 0.01).rotX(0.5).move(0, 1.78, 0.18), { ...RAG, c: '#8c5a48' });
  for (const s of [-1, 1]) { const f = s * k; g.add(tube([[s * 0.2, 1.28, 0.2], [s * 0.27, 1.12, 0.44], [s * 0.18, 1.2 + f * 0.08, 0.78]], [0.065, 0.05, 0.035], 5), SKIN); g.add(tube([[s * 0.1, 0.6, 0.05], [s * 0.11, 0.42, 0.05 + f * 0.24], [s * 0.11, f > 0 ? 0.06 : 0.22, f * 0.42]], [0.085, 0.07, 0.055], 5), { ...RAG, c: '#8a7050' }); } return g.build();
}
/** Schloss, Bügel oben; Unterkante im Ursprung */
function padlock() {
  const g = new Geo(43); g.add(box(1.05, 0.9, 0.42, 0.09), BRASS); for (const y of [0.08, 0.72]) g.add(box(1.12, 0.1, 0.48, 0.03).move(0, y, 0), IRON); const bow: V3[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; bow.push([Math.cos(a) * 0.34, 0.98 + Math.sin(a) * 0.42, 0]); } g.add(tube([[0.34, 0.8, 0], ...bow, [-0.34, 0.8, 0]], [0.085], 6), IRON);
  for (const s of [-1, 1]) { g.add(ico(0.1, 0).scale(1, 1, 0.3).move(0, 0.52, s * 0.21), HOLE); g.add(plate([[-0.035, 0], [0.035, 0], [0.07, -0.22], [-0.07, -0.22]], 0.02, 0).move(0, 0.5, s * 0.215), HOLE); } return g.build();
}
/** Hammerkopf liegt im Ursprung, Stiel ragt nach hinten oben */
function gavel() {
  const g = new Geo(44); g.add(lathe([[0.001, 0], [0.62, 0], [0.7, 0.07], [0.7, 0.3], [0.58, 0.36], [0.56, 1.05], [0.7, 1.12], [0.7, 1.35], [0.62, 1.42], [0.001, 1.42]], 14), WOOD); for (const y of [0.18, 1.23]) g.add(lathe([[0.7, -0.07], [0.74, -0.05], [0.74, 0.05], [0.7, 0.07]], 14, 0, false).move(0, y, 0), BRASS);
  g.add(tube([[0, 0.7, -0.4], [0, 1.1, -1.5], [0, 1.6, -2.7]], [0.13, 0.12, 0.14], 7), WOOD); g.add(ico(0.2, 1).move(0, 1.63, -2.8), BRASS); return g.build();
}
/** Deckenbrocken mit Mörtelresten */
function chunk() { const g = new Geo(45); g.add(rock(0.95, 0.72, 0.8, 9, 2, 7), { c: '#c89a7c', lo: '#80604e', glow: 0.15, vary: 0.25, edge: 0.9, surf: SURF.stone }); g.add(box(0.5, 0.24, 0.3, 0.03).rotZ(0.4).move(0.32, 0.3, 0.2), { c: '#c49a7c', lo: '#5a4036', vary: 0.1, edge: 0.8, surf: SURF.stone }); return g.build(); }
export const underSolids = (): THREE.BufferGeometry[] => [runner(0), runner(1), padlock(), gavel(), chunk()];
/** Geschosse, Flug nach +z: Blechnapf, Verordnung mit Siegel */
export function underShots(): Geo[] {
  const bowl = new Geo(90), tin: Paint = { c: '#c4c2b8', lo: '#54524c', vary: 0.1, edge: 1, surf: SURF.metal, gloss: 0.7 }; bowl.add(lathe([[0.001, -0.1], [0.13, -0.1], [0.25, 0.07], [0.28, 0.1]], 11, 0, false), tin); bowl.add(lathe([[0.27, 0.1], [0.23, 0.07], [0.11, -0.07], [0.001, -0.07]], 11, 0, false), { ...tin, c: '#8c8a82' }); bowl.add(box(0.2, 0.03, 0.09, 0.01).move(0.34, 0.07, 0), tin);
  const d = new Geo(91), paper: Paint = { c: '#f0e2bc', lo: '#a8946a', vary: 0.08, edge: 0.6 }, ink: Paint = { c: '#4a3a34', lo: '#4a3a34', noAo: true }; d.add(plate([[-0.2, -0.36], [0.2, -0.36], [0.21, 0.1], [0.19, 0.4], [-0.2, 0.38], [-0.21, 0]], 0.025, 0.004).rotX(Math.PI / 2), paper); d.add(tube([[-0.24, 0.02, 0.4], [0.24, 0.02, 0.4]], [0.055], 7), paper); d.add(tube([[-0.23, 0.02, -0.37], [0.23, 0.02, -0.37]], [0.045], 7), paper);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) d.add(box(0.26 - (i % 2) * 0.06, 0.012, 0.028, 0).move(0, s * 0.018 - 0.006, 0.24 - i * 0.1), ink); for (const s of [-1, 1]) d.add(ico(0.075, 0).scale(1, 0.35, 1).move(0.08, s * 0.025, -0.24), { c: '#b8443a', lo: '#4c1a18', edge: 0.6 }); return [bowl, d];
}
