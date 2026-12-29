/** Nachprüfung der Karten zweite Hälfte: Räume schließen, Spuren laufen um alles herum, nichts versinkt am Abgrund oder steht quer am Ufer, kein See hängt offen über der Tiefe. */
import { describe, expect, it } from 'vitest';
import './helpers';
import { GROUND, SOLID, type RegionId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { buildField } from '../src/render/environment/field';
import { loose } from '../src/sim/world/gen/mingle';
import { SIZE, propSpot, thingSpot, type Spot } from '../src/sim/world/gen/outline';
import { generateLevel } from '../src/sim/world/generator';
import { probe } from './karten.kit';
import { thingsOf } from './overlap.kit';
import { hubCases, questCases, regionCases } from './overlap.maps';

const MINE: RegionId[] = ['ashlands', 'frostcrown', 'citadel', 'lightsands', 'morningland', 'skychain'];
/** Jeder dritte Auftrag des Bereichs und je Gebiet zwei freie Karten */
const cases = [...questCases(23).filter((c) => MINE.includes(c.spec.regionId)).filter((_, i) => i % 3 === 0), ...regionCases([2, 123], MINE)];
let built: { name: string; m: LevelMap }[] | undefined; const maps = () => (built ??= cases.map((c) => ({ name: `${c.name}#${c.spec.seed}`, m: generateLevel(c.spec) })));
const cell = (m: LevelMap, x: number, z: number) => Math.floor(z) * m.w + Math.floor(x), abyss = (m: LevelMap, x: number, z: number) => { const i = cell(m, x, z); return !!m.solid[i] && m.fill[i] === SOLID.void; };
const inside = (s: Spot, x: number, z: number) => { const c = Math.cos(s.rot) / (s.scale * SIZE), n = Math.sin(s.rot) / (s.scale * SIZE), dx = x - s.x, dz = z - s.z, u = Math.floor(dx * c - dz * n) - s.shape.x0, v = Math.floor(dx * n + dz * c) - s.shape.z0; return u >= 0 && v >= 0 && u < s.shape.w && v < s.shape.h && (s.shape.grid[v * s.shape.w + u]! & 6) > 0; };

describe('Karten, Nachlese', () => {
  it('Frostkrone: Jeder Kampfraum schließt ab, auch wo sich der Weg davor gabelt', () => {
    for (const c of regionCases([11, 12, 15], ['frostcrown'])) for (const r of generateLevel(c.spec).rooms) expect(r.tags, `${c.name} ${r.name}`).not.toContain('leaky');
  }, 60000);
  it('Fußspuren führen um Zelte, Bäume, Kisten und Truhen herum', () => {
    const bad: string[] = []; let steps = 0;
    for (const { name, m } of maps()) {
      const spots = [...m.props.flatMap((p) => (p.hidden || loose(p.kind) || /^(rail_track|plinth|fur_rug|straw_mat|jetty|hammer_pad|chain_link|bridge_rail)$/.test(p.kind) ? [] : propSpot(p) ?? [])), ...m.interactables.flatMap((i) => (['breakable', 'chest', 'lore', 'resource'].includes(i.kind) ? thingSpot(i) ?? [] : []))];
      for (const i of m.interactables) { const q = i.data.pts as number[] | undefined; if (i.kind !== 'beat' || !q) continue; for (let k = 0; k + 3 < q.length; k += 2) for (const u of [0.25, 0.5, 0.75]) { const x = q[k]! + (q[k + 2]! - q[k]!) * u, z = q[k + 1]! + (q[k + 3]! - q[k + 1]!) * u, on = spots.find((s) => inside(s, x, z)); steps++; if (on) bad.push(`${name}: ${on.kind} ${x.toFixed(1)},${z.toFixed(1)}`); } }
    }
    /* Durch enge Gräberreihen bleibt ein einzelner Tritt am Rand */ expect(steps).toBeGreaterThan(500); expect(bad.length / steps, bad.join('\n')).toBeLessThan(0.004);
  }, 120000);
  it('Fußspuren kreisen nicht um ein Hindernis', () => {
    const bad: string[] = []; let trails = 0;
    for (const { name, m } of maps()) for (const i of m.interactables) { const q = i.data.pts as number[] | undefined; if (i.kind !== 'beat' || !q) continue; trails++;
      for (let a = 0; a + 3 < q.length; a += 2) { let way = 0; for (let b = a + 2; b + 1 < q.length && way < 20; b += 2) { way += Math.hypot(q[b]! - q[b - 2]!, q[b + 1]! - q[b - 1]!); if (way > 10 && Math.hypot(q[b]! - q[a]!, q[b + 1]! - q[a + 1]!) < way * 0.25) { bad.push(`${name}: ${q[a]},${q[a + 1]}`); a = q.length; break; } } } }
    expect(trails).toBeGreaterThan(20); expect(bad).toEqual([]);
  }, 120000);
  it('Lagergut, Krüge und Fundstücke stehen auf festem Grund, nicht auf der Kante', () => {
    const bad: string[] = []; let seen = 0;
    for (const { name, m } of maps()) {
      for (const i of m.interactables) if (['breakable', 'resource', 'lore'].includes(i.kind)) { seen++; if ([[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([a, b]) => abyss(m, i.x + a!, i.z + b!))) bad.push(`${name}: ${i.kind} ${i.x.toFixed(1)},${i.z.toFixed(1)}`); }
      for (const p of m.props) if (!p.hidden && p.collide > 0 && /^(crate|barrel|urn|sacks|cart|table|weapon_rack|brazier)$/.test(p.kind) && m.solid[cell(m, p.x, p.z)]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (abyss(m, p.x + a!, p.z + b!)) { bad.push(`${name}: ${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)}`); break; }
    }
    expect(seen).toBeGreaterThan(300); expect(bad).toEqual([]);
  }, 120000);
  it('Brunnen, Möbel und Feuer stehen auch hier nie quer auf dem Ufer', () => {
    const bad: string[] = [];
    for (const { name, m } of maps()) for (const p of m.props) {
      if (p.hidden || m.solid[cell(m, p.x, p.z)] || !/^(well|flower_bed|bath_tub|bunk|haystack|loom|bookshelf|table|tent|campfire|weapon_rack|pelt_rack)$/.test(p.kind)) continue; const s = propSpot(p)!, c = Math.cos(s.rot) * s.scale, n = Math.sin(s.rot) * s.scale;
      if (s.shape.xs.some((X, k) => { const Z = s.shape.zs[k]!, i = cell(m, s.x + X * c + Z * n, s.z + Z * c - X * n); return !!(s.shape.bits[k]! & 1) && !m.solid[i] && m.ground[i] === GROUND.shallow; })) bad.push(`${name}: ${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
    }
    expect(bad).toEqual([]);
  }, 120000);
  it('einzelne Fundstellen bleiben frei: Windstein am Fallgitter, Runenplatte am Obsidian, Siegel hinter dem Obelisken, Rohstoff hinter dem Pfosten, Nest hinter der Laterne', () => {
    const bad = (seeds: number[], r: RegionId, check: string) => regionCases(seeds, [r]).flatMap((c) => probe(c, [check]).map((f) => `${c.name}: ${f.text}`));
    expect(bad([2626, 11790, 17423], 'lightsands', 'steckt')).toEqual([]); expect(bad([404], 'ashlands', 'steckt')).toEqual([]); expect(bad([9], 'lightsands', 'verdeckt')).toEqual([]);
    /* Nest der Falter hinter einer Doppellaterne */ expect(probe(questCases(41).find((c) => c.name.startsWith('morning_beacon'))!, ['verdeckt']).map((f) => f.text)).toEqual([]);
    /* Rohstoff hinter dem Pfosten des Fallgitters */ expect(probe(questCases(23).find((c) => c.name.startsWith('hunt_shield'))!, ['verdeckt']).map((f) => f.text)).toEqual([]);
  }, 120000);
  it('Zuflucht: Hausrat und Leute stehen an Land, Trümmer treiben nicht durch die Boote', () => {
    for (const c of hubCases()) {
      const m = generateLevel(c.spec), { things, field } = thingsOf(m), deep = (x: number, z: number) => field.heightAt(x, z) < -0.18;
      for (const p of m.props) if (!p.hidden && /^(flower_bed|candles|urn|table|long_table|feast|garden_bench|brazier|lantern|campfire)$/.test(p.kind)) expect(deep(p.x, p.z), `${c.name} ${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(false);
      for (const f of m.folk ?? []) expect(deep(f.x, f.z), `${c.name} ${f.model}`).toBe(false);
      for (const b of things.filter((t) => t.kind === 'boat')) for (const t of things) if (t.kind === 'bs_sunken') expect(Math.hypot(t.x - b.x, t.z - b.z), c.name).toBeGreaterThan(2.2);
    }
  }, 120000);
  it('kein See grenzt gezeichnet an den Abgrund', () => {
    const m = generateLevel(questCases(23).find((c) => c.name.startsWith('cit_poison'))!.spec), f = buildField(m); let lake = 0;
    for (let i = m.w; i < m.solid.length - m.w; i++) if (m.solid[i] && f.near[i] === SOLID.water) { lake++; for (const d of [1, -1, m.w, -m.w]) expect(m.solid[i + d] && f.near[i + d] === SOLID.void, `${i % m.w},${Math.floor(i / m.w)}`).toBeFalsy(); }
    expect(lake).toBeGreaterThan(100);
  }, 60000);
});
