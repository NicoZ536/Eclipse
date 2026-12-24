/**
 * Eine einzelne Insel als eigenes Gebiet für die Aufträge an Land. Räume und Szenen sind dieselben wie auf der Seekarte, aber größer angelegt und
 * mit eigenem Grundriss. Gebaut wird sie wie jedes andere Gebiet (../../generator); rundherum liegt Wasser.
 */
import type { IsleId } from '../../../../contracts/ids';
import { dist } from '../../../../core/math';
import { SOLID, sdCircle, sdEllipse } from '../canvas';
import type { Layout } from '../layouts';
import { lowFront } from '../regions/shared';
import type { RegionGen } from '../regions/types';
import { ISLE } from './isles';
import * as S from './scenes';
import { mod } from './scenes';

export type LandId = Exclude<IsleId, 'watch'>;
/** Zwei Grundrisse je Insel. `S` ist der Anleger, die drei `key` sind die Ziele der Aufträge. */
export const LANDS: Record<LandId, [Layout, Layout]> = {
  holm: [
    { name: 'Heringsholm, Nordseite', w: 176, h: 164, end: 'K', nodes: { S: ['start', 136, 134, 10], A: ['fight', 101, 128, 12], B: ['side', 143, 99, 8.5], C: ['key', 66, 124, 13], D: ['side', 38, 99, 8.5], E: ['fight', 101, 90, 12], F: ['key', 63, 76, 13], G: ['side', 131, 63, 8.5], H: ['fight', 99, 48, 12], I: ['camp', 36, 57, 8.5], K: ['key', 62, 33, 13] }, links: 'S-A A-C A-E S~B B~E E-F C~D D~F E~G G~H H-K F~I I~K' },
    { name: 'Heringsholm, Schilfbucht', w: 184, h: 152, end: 'K', nodes: { S: ['start', 38, 118, 10], A: ['fight', 68, 92, 12], B: ['side', 35, 78, 8.5], C: ['key', 43, 44, 13], D: ['side', 78, 128, 8.5], E: ['fight', 107, 114, 12], F: ['key', 143, 108, 13], G: ['fight', 82, 52, 12], H: ['camp', 112, 76, 8.5], I: ['side', 154, 68, 8.5], K: ['key', 125, 36, 13] }, links: 'S-A S~B B~C A-G G-C A-E S~D D~E E-F E~H H~G G-K F~I I~K' },
  ],
  reef: [
    { name: 'Glockenriff, Klippenring', w: 174, h: 168, end: 'K', nodes: { S: ['start', 132, 134, 10], A: ['fight', 95, 134, 12], B: ['side', 143, 100, 8.5], C: ['key', 56, 130, 13], D: ['side', 77, 99, 8.5], E: ['fight', 38, 91, 12], F: ['key', 43, 50, 13], G: ['fight', 82, 36, 12], H: ['side', 87, 68, 8.5], I: ['camp', 113, 28, 8.5], K: ['key', 128, 64, 13] }, links: 'S-A S~B B~K A-C A~D C-E D~E E-F F-G G~H H~D G~I I~K H-K' },
    { name: 'Glockenriff, Vogelfelsen', w: 206, h: 146, end: 'K', nodes: { S: ['start', 32, 72, 10], A: ['fight', 68, 51, 12], B: ['side', 46, 106, 8.5], C: ['fight', 83, 102, 12], D: ['key', 104, 37, 13], E: ['key', 121, 110, 13], F: ['camp', 107, 74, 8.5], G: ['fight', 143, 66, 12], H: ['side', 140, 32, 8.5], I: ['side', 161, 105, 8.5], K: ['key', 180, 64, 13] }, links: 'S-A S~B B~C A-C A-D C-E D~F F~E D-G D~H H~G G-K E~I I~K' },
  ],
  wrecks: [
    { name: 'Wrackstrand, Kielreihe', w: 198, h: 152, end: 'K', nodes: { S: ['start', 164, 108, 10], A: ['fight', 127, 112, 12], B: ['side', 157, 72, 8.5], C: ['key', 119, 68, 13], D: ['side', 95, 126, 8.5], E: ['fight', 69, 98, 12], F: ['camp', 77, 66, 8.5], G: ['key', 33, 113, 13], H: ['fight', 41, 70, 12], K: ['key', 80, 35, 13] }, links: 'S-A S~B B~C A-C A~D D-E E-G E~F F~C G-H H-K C~K' },
    { name: 'Wrackstrand, Ankerbucht', w: 168, h: 176, end: 'K', nodes: { S: ['start', 84, 148, 10], A: ['fight', 52, 124, 12], B: ['fight', 118, 124, 12], C: ['key', 38, 85, 13], D: ['side', 84, 114, 8.5], E: ['key', 134, 84, 13], F: ['camp', 85, 80, 8.5], G: ['fight', 56, 46, 12], H: ['side', 122, 46, 8.5], I: ['side', 27, 48, 8.5], K: ['key', 92, 32, 13] }, links: 'S-A S-B S~D D~F A-C B-E C~F F~E C-G G-K E~H H~K C~I I~G' },
  ],
};

/** Bauanleitung einer Insel in der Form der übrigen Gebiete */
function gen(id: LandId): RegionGen {
  const isle = ISLE[id], camp = mod('Feuerstelle am Strand', [S.survivorCamp, S.cargo], { floor: 4, rim: ['driftwood', 'rock', null], n: 11 });
  return {
    glow: ['#ffb45a', '#7fe0c8'], route: 'organic', base: SOLID.water, ground: isle.ground, gate: 'veil',
    fights: isle.fights.slice(0, 4), keys: [isle.key!, ...isle.fights.slice(4)], start: isle.start, camp, boss: ISLE.watch.boss!, secret: camp, sides: { shrine: isle.sides.shrine!, treasure: isle.sides.treasure!, event: isle.sides.event ?? isle.sides.treasure!, merchant: isle.sides.merchant ?? isle.sides.treasure!, puzzle: isle.sides.puzzle ?? isle.sides.shrine! },
    // Land liegt nur zwischen den Räumen; nach außen bleibt überall Wasser
    land(c, p) {
      const mid = p.rooms.reduce((m, r) => ({ x: m.x + r.x / p.rooms.length, z: m.z + r.z / p.rooms.length }), { x: 0, z: 0 });
      for (const r of p.rooms) if (r.slot !== 'start') { const q = { x: r.x + (mid.x - r.x) * 0.5, z: r.z + (mid.z - r.z) * 0.5 }, R = Math.min(26, dist(r.x, r.z, mid.x, mid.z) * 0.34 + 4); c.tint(sdCircle(q.x, q.z, R), q, R + 3, isle.core, isle.rough); }
    },
    room(c, r) { c.carve(sdEllipse(r.x, r.z, r.r * 1.05, r.r * c.rng.range(0.93, 1), c.rng.range(0, 3)), r, r.r + 4, isle.ground, 1.1, r.id + 1); },
    link(c, l) { c.carvePath(l.pts, l.width / 2 + 0.3, isle.ground, 0.8); c.paintPath(l.trail, l.kind === 'main' ? 1.7 : 1.1, isle.path, 0.6); },
    wayside(s, _l, i, side, half) { if (i % 3 === 1) s.put('lantern', side * (half + 0.6), 0); else if (i % 3 === 2) s.put(s.rng.pick(['rock', 'driftwood', 'reeds']), side * (half + 0.4), 0, s.rng.range(0, 6), { scale: 0.8, inSolid: true }); },
    finish(c) { lowFront(c); },
  };
}
const gens = new Map<LandId, RegionGen>();
export const landGen = (id: LandId): RegionGen => { let g = gens.get(id); if (!g) gens.set(id, (g = gen(id))); return g; };
