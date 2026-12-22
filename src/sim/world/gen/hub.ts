import type { LevelMap, MapRoom, MapSpec, PropPlacement } from '../../../contracts/sim';
import { GROUND, SOLID, BUILDING_IDS } from '../../../contracts/ids';
import type { PropKind } from '../../../contracts/ids';
import { Rng } from '../../../core/rng';

/** Platzhalter-Generator (Raumkette bzw. Lichtung). Das Paket „Welt“ ersetzt ihn; Signatur und Determinismus bleiben. */
export function generateHub(spec: MapSpec): LevelMap {
  const rng = new Rng(spec.seed), hub = spec.regionId === 'hub', w = hub ? 64 : 150, h = hub ? 64 : 70;
  const m: LevelMap = { regionId: spec.regionId, seed: spec.seed, w, h, solid: new Uint8Array(w * h).fill(1), fill: new Uint8Array(w * h).fill(SOLID.forest), ground: new Uint8Array(w * h).fill(GROUND.grass), rooms: [], props: [], lights: [], spawn: { x: 32, z: 40, facing: Math.PI }, interactables: [], gates: [], arena: null };
  const carve = (x: number, z: number, r: number, g: number) => { for (let cz = Math.floor(z - r); cz <= z + r; cz++) for (let cx = Math.floor(x - r); cx <= x + r; cx++) if (cx > 1 && cz > 1 && cx < w - 2 && cz < h - 2 && Math.hypot(cx + 0.5 - x, cz + 0.5 - z) <= r) { const i = cz * w + cx; m.solid[i] = 0; m.fill[i] = 0; m.ground[i] = g; } };
  const prop = (kind: PropKind, x: number, z: number, collide = 0, scale = 1, variant = 0) => { const p: PropPlacement = { kind, x, z, rot: rng.range(0, 6.28), scale, variant, collide }; m.props.push(p); return p; };
  if (hub) {
    carve(32, 32, 24, GROUND.grass); carve(32, 32, 8, GROUND.stone); m.rooms.push({ id: 0, type: 'hub', x: 32, z: 32, r: 24, name: 'Die Letzte Glut', links: [], depth: 0, tags: [] });
    prop('campfire', 32, 32, 0.8); m.lights.push({ x: 32, z: 32, y: 1.4, color: '#ff9a4a', intensity: 30, range: 16, flicker: 0.3 });
    const kinds = { smithy: 'b_smithy', archive: 'b_archive', sanctuary: 'b_sanctuary', market: 'b_market', training: 'b_training', portal: 'b_portal' } as const, names = { smithy: 'Schmiede', archive: 'Archiv', sanctuary: 'Heiligtum', market: 'Händlerplatz', training: 'Trainingsplatz', portal: 'Expeditionsportal' };
    BUILDING_IDS.forEach((b, i) => { const a = (i / 6) * Math.PI * 2 + 0.5, x = 32 + Math.sin(a) * 17, z = 32 + Math.cos(a) * 17; const p = prop(kinds[b], x, z, 3, 1, spec.buildings[b]); p.rot = a + Math.PI; m.interactables.push({ kind: 'building', x, z, rot: p.rot, radius: 3, state: 0, prompt: `${names[b]} betreten`, hold: 0, roomId: 0, data: { building: b, level: spec.buildings[b] } }); });
    return m;
  }
  return m;
}
