/** Hindernisse sind sichtbar: gemeinsame Messung für world.colliders und die Vollmessung karten.messen. */
import * as THREE from 'three';
import '../src/sim/content';
import { SOLID } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { createBorders } from '../src/render/environment/borders';
import { Cover } from '../src/render/environment/cover';
import { buildField, propY } from '../src/render/environment/field';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { qualityFor } from '../src/render/quality';
import { allBodies, bodyDist } from '../src/sim/colliders';
import { resolveCircle } from '../src/sim/movement';
import { close, slab, thingSpot } from '../src/sim/world/gen/outline';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';

/** Halbmesser des Helden */ export const HERO = 0.45;
const OPEN = new Set<number>([SOLID.void, SOLID.water, SOLID.lava]);

/** Zeichnet die Karte wie im Spiel und misst an jeder erreichbaren Berührstelle den Abstand vom Heldenrand zum nächsten sichtbaren Hindernis. */
export function survey(map: LevelMap) {
  const field = buildField(map), theme = THEMES[map.regionId], cover = new Cover(map, field, theme), { w, h, solid } = map;
  const ctx = { map, field, theme, q: qualityFor('low'), root: new THREE.Group(), place: (p: Placed) => cover.add(p), light() {} } as unknown as EnvCtx;
  for (const p of map.props) if (!p.hidden || map.regionId !== 'hub') cover.add({ ...p, y: propY(field, p) }); /* in der Zuflucht liegt unter anderen Bildern derselbe Körper: Dort zählt nur, was man sieht */ for (const f of map.folk ?? []) if (!f.path) cover.add({ kind: 'barrel', variant: 0, x: f.x, z: f.z, rot: 0, scale: 1, y: 0 }); createBorders(ctx);
  const seen = flood(walkMask(map, HERO), w, map.spawn.x, map.spawn.z), stands = (x: number, z: number) => { const p = resolveCircle(map, [], x, z, HERO - 0.03); return !p.hit && reached(seen, w, x, z, 0.6); };
  // Vereiste Türen sind samt ihrer Wehe breiter als ihr Bedienkreis: Wer davor steht, sieht sie
  const doors = map.interactables.filter((i) => i.kind === 'ice_door').map((i) => thingSpot(i)!), held = slab(HERO * 2 + 0.2, HERO * 2 + 0.2, true);
  const thing = (x: number, z: number) => map.interactables.some((i) => Math.hypot(i.x - x, i.z - z) < i.radius + 1) || doors.some((d) => close(d, { kind: 'held', x, z, rot: 0, scale: 1, shape: held }) > 0);
  const props: { at: string; gap: number }[] = [], edges: { at: string; gap: number }[] = [], drops: { at: string; gap: number }[] = [], at = (what: string, x: number, z: number) => `${what} ${map.regionId}/${map.seed} ${x.toFixed(1)},${z.toFixed(1)}`;
  for (const b of allBodies(map)) for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, t = i % 3 / 2, x = b.x + b.dx * t + Math.sin(a) * (b.r + HERO), z = b.z + b.dz * t + Math.cos(a) * (b.r + HERO); if (bodyDist(b, x, z) < HERO - 0.01 || !stands(x, z) || thing(x, z)) continue;
    props.push({ at: at(b.prop.kind + b.prop.variant, x, z), gap: cover.dist(x, z, 3) - HERO });
  }
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const i = z * w + x, j = i + dx + dz * w; if (solid[i] || !solid[j]) continue; const ex = x + 0.5 + dx * 0.5, ez = z + 0.5 + dz * 0.5, px = ex - dx * HERO, pz = ez - dz * HERO; if (!stands(px, pz) || thing(px, pz)) continue;
    // Wasser, Lava und Abgrund erkennt man am Gelände: Es muss dicht hinter der Kante abfallen
    if (OPEN.has(field.near[j]!)) { let s = 0; while (s < 3 && field.heightAt(ex + dx * s, ez + dz * s) > -0.14) s += 0.05; drops.push({ at: at(`Tiefe ${field.near[j]}`, ex, ez), gap: Math.min(s, Math.max(0, cover.dist(px, pz, 3) - HERO)) }); }
    else edges.push({ at: at(`Rand ${field.near[j]}`, ex, ez), gap: cover.dist(px, pz, 3) - HERO });
  }
  return { props, edges, drops };
}
