import './packs.all';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { DOOR_IDS } from '../src/contracts/ids';
import { DOORS } from '../src/data/doors';
import { generateLevel } from '../src/sim/world/generator';
import { buildField } from '../src/render/environment/field';
import { THEMES } from '../src/render/environment/theme';
import { bakeLightMap } from '../src/render/core/lights';
import '../src/render/environment/borders/hallModels';
import { SURF } from '../src/render/geo/Geo';
import { propGeometry } from '../src/render/props';
import { detailLod, shadowProxy } from '../src/render/geo/simplify';
import { PropDefs } from '../src/render/props/kit';
import { spec } from './helpers';

const src = readFileSync('src/contracts/ids.ts', 'utf8'), block = src.slice(src.indexOf('export type PropKind')), kinds = [...block.slice(0, block.indexOf(';')).matchAll(/'([a-z_0-9]+)'/g)].map((m) => m[1]!);
const BIG = new Set(['tree_giant', 'statue_giant', 'gatehouse', 'tower_ruin', 'house_ruin', 'giant_ribs', 'forge_ruin', 'lighthouse', 'buried_colossus', 'stilt_hut', 'bell_tower', 'chimney', 'glass_kiln', /* steht einmal je Karte, am Saal des Ratsherrn */ 'cellar_door', /* Bauwerke, 5 bis 14 m groß, einmal je Karte */ 'toll_gate', 'dome_ribs', 'tower_door', 'ship_hull', 'great_nail']);

describe('Gelände', () => {
  it('ist auf begehbaren Zellen flach und in Füllungen geformt', () => {
    const m = generateLevel(spec('woods', 3)), f = buildField(m);
    for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) if (!m.solid[z * m.w + x] && f.sdAt(x + 0.5, z + 0.5) < -1) expect(Math.abs(f.heightAt(x + 0.5, z + 0.5))).toBeLessThan(0.12);
    expect(f.sdAt(m.spawn.x, m.spawn.z)).toBeLessThan(0);
  });
  it('legt Lichter an der richtigen Stelle in die Lichtkarte', () => {
    const m = generateLevel(spec('hub', 7)), t = bakeLightMap(m, [{ x: 20, z: 30, y: 1, color: '#ffffff', intensity: 10, range: 6, flicker: 0 }]), d = t.image.data as Uint16Array, w = t.image.width as number, at = (x: number, z: number) => d[(Math.floor(z * 2) * w + Math.floor(x * 2)) * 4]!;
    expect(at(20, 30)).toBeGreaterThan(at(23, 30)); expect(at(30, 30)).toBe(0);
  });
});
describe('Modelle', () => {
  it('gibt es für jede Requisite des Vertrags', () => { expect(kinds.length).toBe(205); expect(kinds.filter((k) => !(k in PropDefs))).toEqual([]); });
  it('haben sparsame Schattenmodelle, die den Umriss bewahren', () => {
    let full = 0, low = 0; for (const k of ['tree_pine', 'pillar', 'statue', 'cart', 'barrel', 'arch']) { const g = propGeometry(k, 0, THEMES.woods), s = shadowProxy(g), a = g.boundingBox!, b = s.boundingBox!; full += g.index!.count; low += s.index!.count; for (const c of ['x', 'y', 'z'] as const) expect(Math.abs(a.max[c] - b.max[c])).toBeLessThan(0.3); }
    expect(low / full).toBeLessThan(0.45);
  });
  it('verlieren auf Mittel nur Unsichtbares: weniger Dreiecke, gleicher Umriss', () => {
    let full = 0, low = 0; for (const k of kinds) { const g = propGeometry(k, 0, THEMES.woods), s = detailLod(g, 0.09), a = g.boundingBox!, b = s.boundingBox!; full += g.index!.count; low += s.index!.count; for (const c of ['x', 'y', 'z'] as const) expect(Math.abs(a.max[c] - b.max[c])).toBeLessThan(0.12); }
    expect(low / full).toBeLessThan(0.75);
  });
  it('sind gültig und halten das Dreiecksbudget', () => {
    const bad: string[] = [];
    for (const k of kinds) for (let v = 0; v < PropDefs[k as keyof typeof PropDefs].n; v++) {
      const g = propGeometry(k, v, THEMES[k.startsWith('b_') ? 'hub' : 'woods']), t = g.index!.count / 3, max = k.startsWith('b_') ? 9500 : BIG.has(k) ? 6500 : 2800, p = g.attributes.position!.array;
      if (t < 20 || t > max) bad.push(`${k}/${v}: ${t}`); for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i]!)) { bad.push(`${k}/${v}: NaN`); break; }
    } expect(bad).toEqual([]);
  });
  it('hinter den Wänden der Innenräume bleibt es auf jeder Stufe schwarz', () => {
    const bad: string[] = [];
    for (const id of DOOR_IDS) for (let v = 0; v < 7; v++) for (const cell of [0, 0.09, 0.11]) {
      const g = detailLod(propGeometry(`hall_${id}`, v, THEMES[DOORS[id].region]), cell), p = g.attributes.position!, m = g.attributes.aMat!.array, ix = g.index!.array; let far = 0;
      for (let i = 0; i < ix.length; i += 3) { const t = [ix[i]!, ix[i + 1]!, ix[i + 2]!]; if (t.every((q) => p.getZ(q) > -5)) continue; far++; if (t.some((q) => m[q * 4 + 2] !== SURF.air * 40)) bad.push(`${id}/${v} bei ${cell}`); }
      expect(far).toBeGreaterThan(5);
    } expect(bad).toEqual([]);
  });
});
