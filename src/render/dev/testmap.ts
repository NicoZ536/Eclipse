import type { LevelMap, PropPlacement } from '../../contracts/sim';
import { GROUND, SOLID, type PropKind, type RegionId } from '../../contracts/ids';
import { PropDefs } from '../props/kit';

/** Kartenaufbau der Testszene: oben Bodenarten-Felder, Mitte Requisitenraster, unten Kammern mit je einer Randfüllung. */
export const PROP_ROW = 14;
export function testMap(regionId: RegionId): LevelMap & { index: Record<string, { x: number; z: number }> } {
  const kinds = Object.keys(PropDefs) as PropKind[], cols = 12, gap = 6.5, small = kinds.filter((k) => !k.startsWith('b_')), rows = Math.ceil(small.length / cols), w = Math.ceil(cols * gap) + 20, propH = Math.ceil(rows * gap), h = 26 + propH + 34 + 34, index: Record<string, { x: number; z: number }> = {};
  const m: LevelMap = { regionId, seed: 5, w, h, solid: new Uint8Array(w * h).fill(1), fill: new Uint8Array(w * h).fill(SOLID.forest), ground: new Uint8Array(w * h), rooms: [{ id: 0, type: 'start', x: 20, z: 20, r: 10, name: 'Test', links: [], depth: 0, tags: [] }], props: [], lights: [], spawn: { x: 16, z: 16, facing: 0 }, interactables: [], gates: [], arena: null };
  const cut = (x0: number, z0: number, x1: number, z1: number, g: number) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = z * w + x; m.solid[i] = 0; m.fill[i] = 0; m.ground[i] = g; } };
  Object.entries(GROUND).forEach(([n, g], i) => { const x = 6 + i * 7; cut(x, 6, x + 7, 18, g); index['g_' + n] = { x: x + 3.5, z: 12 }; });
  const z0 = 24; cut(6, 18, w - 6, z0 + propH + 2, regionId === 'valtheris' || regionId === 'citadel' ? GROUND.tile : GROUND.grass);
  small.forEach((kind, i) => { const x = 10 + (i % cols) * gap, z = z0 + 2 + Math.floor(i / cols) * gap; index[kind] = { x, z }; for (let v = 0; v < Math.min(2, PropDefs[kind].n); v++) m.props.push({ kind, x: x + (v ? 2.6 : 0), z: z + (v ? 1 : 0), rot: 0.6 + v, scale: v ? 0.85 : 1, variant: v, collide: 0 } as PropPlacement); });
  // Randkammern
  const zb = z0 + propH + 4; Object.entries(SOLID).filter(([, v]) => v).forEach(([n, f], i) => { const cx = 11 + i * 12, cz = zb + 12; for (let z = zb; z < zb + 25; z++) for (let x = cx - 6; x < cx + 6; x++) if (x >= 0 && x < w) m.fill[z * w + x] = f; for (let z = zb + 5; z < zb + 20; z++) for (let x = cx - 4; x < cx + 4; x++) if (Math.hypot((x + 0.5 - cx) / 3.6, (z + 0.5 - cz) / 6.5) < 1) { const q = z * w + x; m.solid[q] = 0; m.fill[q] = 0; m.ground[q] = [2, 0, 6, 0, 4, 5, 3][i]!; } index['s_' + n] = { x: cx, z: cz }; });
  const zh = zb + 26; cut(4, zh, w - 4, h - 4, GROUND.dirt); kinds.filter((k) => k.startsWith('b_')).forEach((kind, i) => { const x = 10 + i * 13; index[kind] = { x, z: zh + 8 }; for (let v = 0; v < 4; v++) m.props.push({ kind, x: x + (v % 2) * 6.5 - 3, z: zh + 5 + (v >> 1) * 13, rot: 0, scale: 1, variant: v, collide: 0 }); });
  return Object.assign(m, { index });
}
