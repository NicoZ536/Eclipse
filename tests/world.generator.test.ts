import { bars } from '../src/sim/world/shared';
import { describe, expect, it } from 'vitest';
import './helpers';
import { bestMs, blockedRoads, budget, spec, world } from './helpers';
import { navOf } from '../src/sim/ai/nav';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { bareLevel, generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';

/** 223: Gelände schnürte im Wald den Geheimgang ein */
const SEEDS = [...Array.from({ length: 24 }, (_, i) => i * 7919 + 3), 223];
/** Erreichbare Fläche für Helden; `closed` = Tore, die geschlossen bleiben */
const reach = (m: LevelMap, closed: LevelMap['gates'] = [], r = 0.55, from: { x: number; z: number } = m.spawn) => {
  const mask = walkMask(m, r, closed), seen = flood(mask, m.w, from.x, from.z);
  if (from === m.spawn) for (const l of m.sea?.landings ?? []) flood(mask, m.w, l.x, l.z).forEach((v, i) => { if (v) (seen as Uint8Array)[i] = v; }); // Inseln erreicht man mit dem Boot
  return seen;
};

/** Die Kette ist ein Ring ohne Boss und Siegel; was dort stattdessen gilt, prüft world.climb.test.ts */ const RINGED = 'skychain';
describe.each(EXPEDITION_REGIONS)('Karte %s', (region) => {
  const maps = SEEDS.map((s) => bareLevel(spec(region, s)));
  it('ist deterministisch', () => { const pack = (m: LevelMap) => JSON.stringify({ ...m, solid: [...m.solid].join(''), ground: [...m.ground].join(''), fill: [...m.fill].join('') }); expect(pack(bareLevel(spec(region, 77)))).toBe(pack(bareLevel(spec(region, 77)))); });
  if (region !== RINGED) // Das Nebelmeer hat vier Inseln mit je eigenem Kampf statt einer Straße: tests/world.sea.test.ts
  it.skipIf(region === 'mistsea')('hat 12 bis 18 Räume mit Start, zwei Siegeln, Rast und Boss', () => { for (const m of maps) { const n = (t: string) => m.rooms.filter((r) => r.type === t).length; expect(m.rooms.length).toBeGreaterThanOrEqual(12); expect(m.rooms.length).toBeLessThanOrEqual(18); expect([n('start'), n('elite'), n('boss'), n('camp')]).toEqual([1, 2, 1, 1]); expect(n('combat')).toBeGreaterThanOrEqual(4); expect(m.arena).not.toBeNull(); expect(Math.max(m.w, m.h)).toBeLessThanOrEqual(220); } });
  it('macht jeden Raum und jedes Objekt erreichbar', () => { for (const m of maps) { const seen = reach(m); for (const r of m.rooms) expect(reached(seen, m.w, r.x, r.z, 6), `${region} ${m.seed} Raum ${r.name}`).toBe(true); for (const i of m.interactables) if (i.kind !== 'flotsam') /* treibt auf See, das Boot sammelt es ein */ expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${region} ${m.seed} ${i.kind}`).toBe(true); } });
  it('hält jeden Weg zwischen verbundenen Räumen begehbar', () => { for (const m of maps) expect(blockedRoads(m), `${region} ${m.seed}`).toEqual([]); });
  it('stellt höchstens drei Riesengerippe je Raum', () => { for (const m of maps) for (const r of m.rooms) expect(m.props.filter((q) => q.kind === 'giant_ribs' && Math.hypot(q.x - r.x, q.z - r.z) < r.r + 6).length, `${region} ${m.seed} ${r.name}`).toBeLessThanOrEqual(3); });
  it('bietet vier Helden am Start Platz', () => { for (const m of maps) { const mask = walkMask(m, 0.5); const free = mask.map((v) => 1 - v), back = Math.cos(m.spawn.facing) > 0 ? -1.4 : 1.4; for (const [x, z] of [[0, 0], [1.4, 0], [0, back], [1.4, back]] as const) expect(reached(free, m.w, m.spawn.x + x, m.spawn.z + z, 0.5), `${region} ${m.seed}`).toBe(true); } });
  it('erreicht Siegel, Rast und Rätsel ohne verschlossene Tore zu öffnen', () => { for (const m of maps) { const seen = reach(m, m.gates.filter((g) => g.closed)); for (const r of m.rooms) if (r.type !== 'boss' && r.type !== 'secret') expect(reached(seen, m.w, r.x, r.z, 6), `${region} ${m.seed} ${r.name}`).toBe(true); for (const i of m.interactables) if (i.kind === 'rune_plate' || i.kind === 'secret_wall' || i.kind === 'sealed_gate') expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3)).toBe(true); } });
  if (region !== RINGED) it('schließt Boss, Siegelräume und Geheimräume wirklich ab', () => { for (const m of maps) { const boss = m.rooms.find((r) => r.type === 'boss')!, closed = m.gates.filter((g) => g.closed), out = reach(m, closed, 0.3); expect(boss.tags).toContain('lock'); expect(reached(out, m.w, boss.x, boss.z, 3), `${region} ${m.seed} Boss offen`).toBe(false); for (const r of m.rooms.filter((q) => q.type === 'secret')) expect(reached(out, m.w, r.x, r.z, 2), `${region} ${m.seed} Geheimraum offen`).toBe(false);
    for (const r of m.rooms.filter((q) => q.tags.includes('key') || q.tags.includes('lock'))) { expect(r.tags).not.toContain('leaky'); const g = m.gates.filter((q) => bars(q, r.id) || (q.closed && q.look === 'hidden')); expect(g.length).toBeGreaterThan(0); const seen = reach(m, g, 0.3, r); for (const o of m.rooms) if (o.id !== r.id) expect(reached(seen, m.w, o.x, o.z, 1.5), `${region} ${m.seed} ${r.name} -> ${o.name}`).toBe(false); } } });
  it('belohnt jede Sackgasse', () => { for (const m of maps) for (const r of m.rooms) if (r.links.length === 1 && !['start', 'boss'].includes(r.type)) expect(m.interactables.some((i) => i.roomId === r.id && i.kind !== 'breakable'), `${region} ${m.seed} ${r.name}`).toBe(true); });
  if (region !== RINGED) it('hält den Startplatz frei und hat Namen, Licht und Inhalt', () => { for (const m of maps) { const seen = walkMask(m, 0.5); for (let a = 0; a < 6.28; a += 0.4) for (const d of [1.5, 3, 5]) expect(seen[Math.floor((m.spawn.z + Math.cos(a) * d) * 2) * m.w * 2 + Math.floor((m.spawn.x + Math.sin(a) * d) * 2)], `${region} ${m.seed}`).toBe(0); expect(m.rooms.every((r) => r.name.length > 3)).toBe(true); expect(m.lights.length).toBeGreaterThan(30); expect(m.props.length).toBeGreaterThan(250); expect(m.props.length).toBeLessThan(1800); expect(m.interactables.filter((i) => i.kind === 'lore').length).toBeGreaterThan(3); } });
  it('entsteht in unter 220 ms', () => { expect(bestMs(6, (i) => bareLevel(spec(region, 900 + i)))).toBeLessThan(budget(220)); });
});

/** Riesenrippen lagen quer über der Straße; die Räume waren nur rund um die ganze Karte erreichbar (Durchspielprüfung 34) */
it.each([276246, 244570])('Aschelande %i: Die Straße ist frei, das Gerippe weicht', (seed) => { expect(blockedRoads(generateLevel(spec('ashlands', seed)))).toEqual([]); });

describe('Karten und Wegfindung der KI', () => {
  it.each(EXPEDITION_REGIONS)('%s: Gegner finden zwischen verbundenen Räumen einen Weg', (region) => {
    for (const seed of SEEDS.slice(0, 8)) { const { w } = world({ region, seed, empty: true }), n = navOf(w); for (const g of w.state.gates) if (g.look !== 'hidden') g.closed = false; for (const r of w.map.rooms) for (const l of r.links) { const o = w.map.rooms.find((q) => q.id === l)!; if (l < r.id || r.type === 'secret' || o.type === 'secret') continue; w.state.tick++; const a = w.freeSpot(r.x, r.z, 0.5), b = w.freeSpot(o.x, o.z, 0.5), d = Math.hypot(a.x - b.x, a.z - b.z), len = navOf(w).pathLength(a.x, a.z, b.x, b.z, 0.45); expect(len, `${region} ${seed} ${r.name} -> ${o.name}`).toBeLessThan(d * 1.7 + 12); } void n; }
  });
});
