import type { PropKind } from '../../../../contracts/ids';
import { SOLID, type MapCanvas, sdCircle } from '../canvas';
import type { Plan } from '../plan';

/** Streut nicht kollidierenden Bewuchs in Gruppen; `where` prüft Boden und Lage. */
export function scatter(c: MapCanvas, step: number, chance: number, size: number, salt: number, kinds: PropKind[], where: (ground: number, x: number, z: number) => boolean, scale: [number, number] = [0.8, 1.25]) {
  for (let z = 3; z < c.h - 3; z += step) for (let x = 3; x < c.w - 3; x += step) {
    const px = x + c.rng.range(0, step), pz = z + c.rng.range(0, step); if (!c.open(px, pz)) continue;
    if (c.noise(px, pz, size, salt) < 1 - chance || c.lane[c.idx(px, pz)] === 2 || !where(c.ground[c.idx(px, pz)]!, px, pz)) continue;
    c.prop(c.rng.pick(kinds), px, pz, { scale: c.rng.range(scale[0], scale[1]), collide: 0 });
  }
}
/** Hindernisse direkt am Rand der begehbaren Fläche: macht Ränder körperlich. */
export function edge(c: MapCanvas, step: number, chance: number, kinds: PropKind[], o: { fill?: number[]; scale?: [number, number]; salt?: number } = {}) {
  for (let z = 4; z < c.h - 4; z += step) for (let x = 4; x < c.w - 4; x += step) {
    const px = x + c.rng.range(0, step), pz = z + c.rng.range(0, step), i = c.idx(px, pz); if (c.solid[i] || c.lane[i]) continue;
    let near = 0; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) { const j = c.idx(px + dx, pz + dz); if (c.solid[j] && (!o.fill || o.fill.includes(c.fill[j]!))) near++; }
    if (!near || !c.rng.chance(chance)) continue;
    c.prop(c.rng.pick(kinds), px, pz, { scale: c.rng.range(...(o.scale ?? [0.8, 1.2])) });
  }
}
/** Große Flächen gleicher Füllung im Umland (Klippenzüge, Seen, Ruinenfelder). */
export function landmass(c: MapCanvas, fill: number, size: number, threshold: number, salt: number) {
  for (let i = 0; i < c.fill.length; i++) if (c.solid[i] && c.noise(i % c.w, (i / c.w) | 0, size, salt) > threshold) c.fill[i] = fill;
}
/** Hält die Füllung rund um Räume einheitlich, damit Ränder nicht flimmern. */
export function collar(c: MapCanvas, p: Plan, pick: (r: Plan['rooms'][number]) => number | null, extra = 4) {
  for (const r of p.rooms) { const f = pick(r); if (f !== null) c.tint(sdCircle(r.x, r.z, r.r + extra), r, r.r + extra + 2, f, 1.5); }
}
export { SOLID };
