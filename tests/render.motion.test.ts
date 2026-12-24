import './packs.all';
import { describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { THEMES } from '../src/render/environment/theme';
import '../src/render/environment/borders';
import '../src/render/environment/objects/models';
import '../src/render/environment/objects/models2';
import { MOVE, type MoveKind } from '../src/render/core/move';
import { SURF } from '../src/render/geo/Geo';
import { propGeometry, propLod } from '../src/render/props';

const NAME = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k])) as Record<number, MoveKind>;
interface P { kind: MoveKind | ''; a: number; ph: number; x: number; y: number; z: number; sway: number }
/** Punkte so, wie das Zielgerät sie zeichnet (mittlere Stufe, 9-cm-Raster) */
function points(kind: string, v: number, region: keyof typeof THEMES, cell = 0.09): P[] {
  const g: THREE.BufferGeometry = propLod(propGeometry(kind, v, THEMES[region]), cell), p = g.attributes.position!, m = g.attributes.aMove!.array, w = g.attributes.aMat!.array, ix = [...new Set(Array.from(g.index!.array))];
  return ix.map((i) => ({ kind: NAME[m[i * 4]!] ?? '', a: (m[i * 4 + 1]! / 255) ** 2, ph: m[i * 4 + 2]! / 255, x: p.getX(i), y: p.getY(i), z: p.getZ(i), sway: w[i * 4 + 1]! / 255 }));
}
const has = (ps: P[]) => new Set(ps.filter((q) => q.a > 0.004 || q.kind === 'turn' || q.kind === 'whirl').map((q) => q.kind));

/** Was sich bewegen soll: Art, Varianten, Region, erwartete Bewegungen */
const LIVE: [string, string, keyof typeof THEMES, MoveKind[]][] = [
  ['campfire', '012', 'hub', ['flame', 'spark', 'smoke', 'shine']], ['torch', '012', 'hub', ['flame', 'spark']], ['brazier', '012', 'hub', ['flame', 'spark']], ['lantern', '02', 'hub', ['hang']], ['candles', '012', 'hub', ['flame']], ['skull_pile', '0', 'hub', ['flame']], ['table', '2', 'hub', ['flame']],
  ['banner', '012', 'valtheris', ['cloth']], ['banner_torn', '012', 'valtheris', ['cloth']], ['tent', '012', 'woods', ['canopy', 'cloth', 'hang']], ['gatehouse', '01', 'valtheris', ['cloth']], ['altar', '0', 'sanctum', ['cloth', 'flame', 'shine']],
  ['b_portal', '123', 'hub', ['whirl', 'shine']], ['b_portal', '3', 'hub', ['hover']], ['b_smithy', '123', 'hub', ['smoke', 'hover', 'shine']], ['b_smithy', '23', 'hub', ['flame', 'spark', 'hang']], ['b_sanctuary', '123', 'hub', ['flame', 'shine']], ['b_market', '123', 'hub', ['canopy', 'cloth', 'hang']], ['b_archive', '23', 'hub', ['turn', 'hover', 'cloth', 'hang']], ['b_training', '23', 'hub', ['cloth', 'flame']],
  ['lava_vent', '012', 'ashlands', ['shine', 'spark', 'smoke']], ['forge_ruin', '01', 'ashlands', ['flame', 'spark', 'smoke', 'hang', 'shine']], ['eclipse_shard', '012', 'citadel', ['hover', 'spore', 'shine']], ['rift', '012', 'citadel', ['flame', 'hover', 'spore', 'shine']],
  ['rune_stone', '012', 'woods', ['shine']], ['monolith', '012', 'citadel', ['shine']], ['monolith', '2', 'citadel', ['hover']], ['obelisk', '012', 'valtheris', ['shine']], ['crystal_blue', '012', 'sanctum', ['shine']], ['crystal_violet', '012', 'citadel', ['shine']], ['mushroom_glow', '012', 'woods', ['shine', 'spore']],
  ['chain_pillar', '012', 'citadel', ['hang']], ['cage', '1', 'citadel', ['hang']], ['vines', '01', 'woods', ['hang']], ['thorns', '012', 'woods', ['hang']], ['well', '01', 'valtheris', ['shine']], ['well', '0', 'valtheris', ['hang']], ['barrel', '1', 'hub', ['shine']],
  ['bs_lily', '0123', 'sanctum', ['hover']], ['be_chunk', '012', 'citadel', ['hover']], ['be_ruin', '0123', 'citadel', ['hover']], ['charred_tree', '012', 'ashlands', ['shine']], ['bl_stack', '012', 'ashlands', ['shine']], ['bl_seam', '012', 'ashlands', ['shine']],
  ['i_fire', '0', 'woods', ['spark', 'smoke']], ['i_blood', '0', 'citadel', ['shine', 'flame']], ['i_stall', '0', 'hub', ['canopy', 'cloth', 'hang']], ['i_chest', '05', 'woods', ['shine']], ['i_figure', '2', 'woods', ['cloth']],
  ['i_firebowl_wood', '0', 'frostcrown', ['shine']], ['i_firebowl_air', '0', 'frostcrown', ['spark', 'smoke']], ['ice_spire', '0123', 'frostcrown', ['shine']], ['frozen_fountain', '01', 'frostcrown', ['shine']], ['r_wintersilver_x', '0', 'frostcrown', ['shine', 'spore']],
  ['r_moonwood_x', '0', 'woods', ['shine', 'canopy', 'spore']], ['r_valtherite_x', '0', 'valtheris', ['shine']], ['r_tidepearl_x', '0', 'sanctum', ['shine']], ['r_emberglass', '0', 'ashlands', ['shine', 'spark']], ['r_emberglass_x', '0', 'ashlands', ['shine']], ['r_voidcore_x', '0', 'citadel', ['turn', 'shine']],
];
const PLANTS = ['tree_pine', 'tree_twisted', 'tree_giant', 'bush', 'fern', 'reeds'];
/** Totes Material bleibt still, sonst läse man es als Gegner oder Gefahr */
const STILL = ['rock', 'rock_large', 'crate', 'urn', 'bones', 'stump', 'log', 'gravestone', 'rubble', 'coffin', 'giant_ribs', 'weapon_rack', 'snow_drift', 'firewood', 'child_bed'];

describe('Bewegung der Welt', () => {
  it('jede lebendige Art bewegt sich auch auf der mittleren Stufe', () => {
    for (const [kind, vs, region, want] of LIVE) for (const v of vs) { const got = has(points(kind, +v, region)); for (const w of want) expect(got.has(w), `${kind}/${v}: ${w} fehlt, gefunden: ${[...got].join(' ')}`).toBe(true); }
    for (const kind of PLANTS) { const ps = points(kind, 0, 'woods'); expect(Math.max(...ps.map((q) => q.sway)), kind).toBeGreaterThan(0.008); }
  });
  it('totes Material steht still', () => { for (const kind of STILL) for (const q of points(kind, 0, 'valtheris')) if (q.kind) throw new Error(`${kind} bewegt sich: ${q.kind}`); });
  it('Stämme und Aufhängungen bleiben fest, das freie Ende bewegt sich am weitesten', () => {
    for (const kind of ['banner', 'banner_torn']) for (const v of [0, 1, 2]) { const c = points(kind, v, 'valtheris').filter((q) => q.kind === 'cloth'), hi = Math.max(...c.map((q) => q.y)), lo = Math.min(...c.map((q) => q.y)), top = c.filter((q) => q.y > hi - 0.12), low = c.filter((q) => q.y < lo + 0.3); expect(Math.max(...top.map((q) => q.a)), `${kind}/${v} oben`).toBeLessThan(0.012); expect(Math.min(...low.map((q) => q.a)), `${kind}/${v} unten`).toBeGreaterThan(0.06); }
    for (const [kind, v, r] of [['lantern', 0, 'hub'], ['chain_pillar', 2, 'citadel']] as const) { const c = points(kind, v, r).filter((q) => q.kind === 'hang'); expect(Math.min(...c.map((q) => q.a)), kind).toBeLessThan(0.012); expect(Math.max(...c.map((q) => q.a)), kind).toBeGreaterThan(0.04); }
    for (const [kind, v, r] of [['torch', 0, 'hub'], ['brazier', 0, 'hub'], ['campfire', 0, 'woods']] as const) { const c = points(kind, v, r).filter((q) => q.kind === 'flame'), lo = Math.min(...c.map((q) => q.y)), hi = c.reduce((a, b) => (b.y > a.y ? b : a)); for (const q of c) if (q.y < lo + 0.05) expect(q.a, `${kind} Fuß`).toBeLessThan(0.012); expect(hi.a, `${kind} Spitze`).toBeGreaterThan(0.05); }
    for (const kind of ['tree_pine', 'tree_twisted', 'tree_giant']) for (const q of points(kind, 0, 'woods')) if (q.y < 0.5) expect(q.sway, kind).toBeLessThan(0.02);
  });
  it('keine Risse: was auf der vereinfachten Stufe zusammenfällt, bewegt sich gleich', () => {
    for (const [kind, vs, region] of LIVE) { const seen = new Map<string, P>(); for (const q of points(kind, +vs[0]!, region)) { if (!['flame', 'cloth', 'canopy', 'hang', 'hover'].includes(q.kind)) continue; const k = `${q.kind}|${q.x},${q.y},${q.z}`, o = seen.get(k); if (!o) seen.set(k, q); else expect([q.a, q.ph], `${kind} ${k}`).toEqual([o.a, o.ph]); } }
  });
  it('Ausschläge bleiben klein, damit der gespeicherte Schatten passt, und Rauch zählt nicht zum Umriss', () => {
    for (const [kind, vs, region] of LIVE) for (const v of vs) for (const q of points(kind, +v, region)) if (['flame', 'cloth', 'canopy', 'hang', 'hover'].includes(q.kind)) expect(q.a, `${kind}/${v} ${q.kind}`).toBeLessThan(0.17);
    for (const cell of [0, 0.09]) { const g = propLod(propGeometry('campfire', 0, THEMES.woods), cell); g.computeBoundingSphere(); expect(g.boundingBox!.max.y).toBeLessThan(1.3); expect(Math.max(...points('campfire', 0, 'woods', cell).filter((q) => q.kind === 'smoke').map((q) => q.y))).toBeGreaterThan(2.5); }
  });
  it('Rauch, Funken und Sporen sind auf dem Telefon zu erkennen: ohne Tuschekontur und breit genug', () => {
    for (const [kind, vs, region, want] of LIVE) for (const v of vs) { if (!want.some((w) => w === 'smoke' || w === 'spark' || w === 'spore')) continue;
      const g = propLod(propGeometry(kind, +v, THEMES[region]), 0.09), m = g.attributes.aMove!.array, w = g.attributes.aMat!.array, uv = g.attributes.aUv!; let wide = 0, tall = 0;
      for (let i = 0; i < uv.count; i++) { const k = NAME[m[i * 4]!]; if (k !== 'smoke' && k !== 'spark' && k !== 'spore') continue; expect(w[i * 4 + 2], `${kind}/${v} ${k}: Kennung gegen die Kontur`).toBe(SURF.air * 40); if (k !== 'smoke') { wide = Math.max(wide, uv.getX(i) * 32); tall = Math.max(tall, uv.getY(i) * 32); } }
      if (want.some((x) => x === 'spark' || x === 'spore')) { expect(wide, kind).toBeGreaterThan(0.025); expect(tall, kind).toBeGreaterThan(0.06); } } // 140 Bildpunkte je Meter auf dem iPhone 15 Pro
  });
  it('Phasen streuen: gleiche Teile eines Dings laufen nicht im Gleichtakt', () => { for (const [kind, v, r, k] of [['brazier', 0, 'hub', 'flame'], ['rift', 0, 'citadel', 'hover'], ['b_archive', 3, 'hub', 'turn']] as const) expect(new Set(points(kind, v, r).filter((q) => q.kind === k).map((q) => q.ph)).size, kind).toBeGreaterThan(4); });
});
