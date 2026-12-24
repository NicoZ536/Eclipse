import { close, slab, thingSpot } from '../src/sim/world/gen/outline';
import './packs.all';
import { appendFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import * as THREE from 'three';
import { SOLID, type PropKind, type RegionId } from '../src/contracts/ids';
import type { LevelMap, PropPlacement } from '../src/contracts/sim';
import { COLLIDERS } from '../src/data/colliders';
import { buildField, propY } from '../src/render/environment/field';
import { createBorders } from '../src/render/environment/borders';
import { Cover, SOFT } from '../src/render/environment/cover';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { propGeometry } from '../src/render/props';
import { footprint } from '../src/render/props/footprint';
import { qualityFor } from '../src/render/quality';
import { allBodies, bodiesOf, bodyDist } from '../src/sim/colliders';
import { resolveCircle } from '../src/sim/movement';
import { table } from '../tools/colliders';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';

/** Halbmesser des Helden */
const HERO = 0.45, OPEN = new Set<number>([SOLID.void, SOLID.water, SOLID.lava]), BUILDINGS = ['smithy', 'archive', 'sanctuary', 'market', 'training', 'portal'];
const level = (regionId: RegionId, seed: number): LevelMap => generateLevel({ regionId, seed, difficulty: 'wanderer', buildings: Object.fromEntries(BUILDINGS.map((b, i) => [b, regionId === 'hub' ? (seed + i) % 4 : 2])) as never });

/** Zeichnet die Karte wie im Spiel und misst an jeder erreichbaren Berührstelle den Abstand vom Heldenrand zum nächsten sichtbaren Hindernis. */
function survey(map: LevelMap) {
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
const beyond = (l: { at: string; gap: number }[], max: number) => l.filter((e) => e.gap > max).sort((a, b) => b.gap - a.gap).map((e) => `${e.at} ${e.gap.toFixed(2)} m`), share = (l: { gap: number }[], max: number) => l.filter((e) => e.gap > max).length / Math.max(1, l.length);

describe('Hindernisse sind sichtbar', () => {
  it.each([['hub', [2, 3]], ['woods', [3, 9, 7001, 8001, 8006, 8016]], ['valtheris', [12, 16]], ['sanctum', [4, 16, 7001]], ['ashlands', [9, 14, 7001, 7002]], ['citadel', [2, 12]]] as [RegionId, number[]][])('%s: wo man anstößt, steht auch etwas', (region, seeds) => {
    for (const seed of seeds) { const r = survey(level(region, seed));
      if (process.env.SURVEY) for (const k of ['props', 'edges', 'drops'] as const) appendFileSync(process.env.SURVEY, `${region} ${seed} ${k} ${r[k].length} ${[0.15, 0.3, 0.45, 0.6, 1].map((m) => (share(r[k], m) * 100).toFixed(2) + '%').join(' ')} ${beyond(r[k], 0.3).slice(0, 7).join(' | ')}\n`);
      expect(r.props.length).toBeGreaterThan(500); expect(r.edges.length + r.drops.length).toBeGreaterThan(100);
      expect(beyond(r.props, 0.5)).toEqual([]); expect(share(r.props, 0.2)).toBeLessThan(0.01);
      expect(beyond(r.edges, 0.35)).toEqual([]); expect(share(r.edges, 0.2)).toBeLessThan(0.06);
      // Ufer und Abbruchkanten sind weich: Der Rand der Absenkung darf etwas wandern
      expect(beyond(r.drops, 0.7)).toEqual([]); expect(share(r.drops, 0.35)).toBeLessThan(0.05); expect(share(r.drops, 0.5)).toBeLessThan(0.01);
    }
  }, 240000);
  it.each([[0, 0], [1, 1], [2, 3], [3, 5], [0, 5], [3, 0]])('Zuflucht, Ausbau %i nach Kapitel %i: Der gemeinsame Körper passt zum eigenen Bild', (l, life) => {
    const r = survey(generateLevel({ regionId: 'hub', seed: 7, difficulty: 'wanderer', life, ...(life === 5 ? { dawn: true as const } : {}), buildings: Object.fromEntries(BUILDINGS.map((b) => [b, l])) as never })); expect(beyond(r.props, 0.6)).toEqual([]); expect(share(r.props, 0.3)).toBeLessThan(0.02);
  }, 60000);
  it('Bewuchs und Flaches sperrt nirgends', () => {
    const bad = new Set<string>(); let arches = 0;
    for (const region of ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const) for (let seed = 8001; seed < (region === 'woods' ? 8013 : 8004); seed++) { const map = level(region, seed), sd = buildField(map);
      for (const p of map.props) { if (!bodiesOf(p).length) { if (p.kind.startsWith('arch') && sd.sdAt(p.x, p.z) < 1) bad.add(`${p.kind} ohne Pfeiler`); continue; } if (p.kind.startsWith('arch')) arches++;
        const top = propGeometry(p.kind, p.variant, THEMES[region]).boundingBox!.max.y * p.scale; if (SOFT.has(p.kind) || !(top > 0.28)) bad.add(`${p.kind} ${top.toFixed(2)} m`); } }
    expect([...bad]).toEqual([]); expect(arches).toBeGreaterThan(20);
  }, 240000);
});

describe('Kollisionsformen', () => {
  it.runIf(process.env.COLLIDERS)('erzeugt die Tabelle neu', () => { writeFileSync('src/data/colliders.ts', table()); }, 1800000);
  const forms = Object.entries(COLLIDERS).flatMap(([kind, list]) => list!.map((f, variant) => ({ name: `${kind} ${variant}`, kind: kind as PropKind, variant, f })));
  const prop = (kind: PropKind, variant: number, o: Partial<PropPlacement> = {}): PropPlacement => ({ kind, variant, x: 0, z: 0, rot: 0, scale: 1, collide: 1, ...o });
  it('decken sich mit den gezeichneten Modellen', () => {
    for (const { name, kind, variant, f } of forms) {
      if (!f.length) continue; const g = propGeometry(kind, variant, THEMES.woods), top = g.boundingBox!.max.y, bodies = bodiesOf(prop(kind, variant)), pts = footprint(g, Math.min(0.15, top * 0.4), 1.8, 0.06).pts; let gap = 0;
      for (const b of bodies) for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, t = (i % 4) / 3, x = b.x + b.dx * t + Math.sin(a) * (b.r + HERO), z = b.z + b.dz * t + Math.cos(a) * (b.r + HERO); if (bodies.some((o) => bodyDist(o, x, z) < HERO - 0.001)) continue; let d = 99; for (let j = 0; j < pts.length; j += 2) d = Math.min(d, Math.hypot(pts[j]! - x, pts[j + 1]! - z)); gap = Math.max(gap, d - HERO); }
      const tall = footprint(g, Math.min(0.45, top * 0.6), 1.7, 0.1).pts; let bare = 0; for (let j = 0; j < tall.length; j += 2) if (bodies.every((b) => bodyDist(b, tall[j]!, tall[j + 1]!) > 0.3)) bare++;
      if (process.env.SURVEY) appendFileSync(process.env.SURVEY, `form ${name} n=${f.length} luft=${gap.toFixed(2)} frei=${(bare * 0.01).toFixed(2)}m² von ${(tall.length / 200).toFixed(2)}\n`);
      // Unter den Rippen läuft man hindurch: Ihre Bögen beginnen erst auf Brusthöhe
      expect(gap, name).toBeLessThan(0.3); if (kind !== 'giant_ribs') expect(bare * 0.01, name).toBeLessThan(0.35);
    }
  }, 60000);
  it('lassen Durchgänge offen und halten an Türmen, Wänden und Zäunen auf', () => {
    const free = (p: PropPlacement, x: number, z: number) => bodiesOf(p).every((b) => bodyDist(b, x, z) > HERO); const gate = prop('gatehouse', 0);
    for (let z = -4; z <= 4; z += 0.2) expect(free(gate, 0, z)).toBe(true); for (const x of [-3.35, 3.35]) expect(free(gate, x, 0)).toBe(false);
    for (const x of [-1.4, 0, 1.4]) { expect(free(prop('fence', 0), x, 0)).toBe(false); expect(free(prop('fence', 0, { rot: Math.PI / 2 }), x, 0)).toBe(Math.abs(x) > 1); }
    expect(bodiesOf(prop('fence', 0, { collide: 0 }))).toEqual([]); expect(bodiesOf(prop('bones', 0))).toEqual([]);
  });
  it('halten an Pfeilern und Palisade auf, die Durchfahrt darunter bleibt frei', () => {
    const free = (p: PropPlacement, x: number, z: number, r = HERO) => bodiesOf(p).every((b) => bodyDist(b, x, z) > r);
    for (const kind of ['arch', 'arch_broken'] as const) for (const v of [0, 1]) { const p = prop(kind, v); for (let z = -3; z <= 3; z += 0.1) expect(free(p, 0, z, 0.69), `${kind} ${v} bei ${z.toFixed(1)}`).toBe(true); for (const x of [-1.76, 1.76]) expect(free(p, x, 0)).toBe(false); }
    for (let v = 0; v < 4; v++) { const p = prop('b_training', v); expect(free(p, 0, 3.2)).toBe(true); /* Stufe 0: Hier liegt ein gestürzter Balken */ if (v) expect(free(p, 0, 1.6)).toBe(true); let open = 0; for (let a = 2.2; a < 4.1; a += 0.05) if (free(p, Math.sin(a) * 2.78, Math.cos(a) * 2.39 - 0.05)) open++; expect(open, `Palisade Stufe ${v}`).toBe(0); }
  });
  it('schieben gleichmäßig an einer Kapsel entlang, auch gedreht und skaliert', () => {
    const p = prop('bookshelf', 0, { x: 20, z: 20, rot: 0.7, scale: 1.3 }), map = { w: 40, h: 40, solid: new Uint8Array(1600), fill: new Uint8Array(1600), props: [p] } as unknown as LevelMap, [b] = bodiesOf(p);
    for (let a = 0; a < 6.28; a += 0.1) { const r = resolveCircle(map, [], 20 + Math.sin(a) * 0.5, 20 + Math.cos(a) * 0.5, HERO); expect(bodyDist(b!, r.x, r.z)).toBeGreaterThan(HERO - 1e-6); }
    const far = resolveCircle(map, [], 22, 22, HERO); expect(far).toEqual({ x: 22, z: 22, hit: false });
  });
});
