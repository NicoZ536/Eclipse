/** Kartenbau der Wüste am Leuchtturm: Turm, Windsteine, Kurbeln, Arena, Räume der Ereignisse und Erreichbarkeit über viele Startwerte. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { DIFFICULTY_IDS } from '../src/contracts/ids';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { angleDiff } from '../src/core/math';
import { bodiesOf, bodyDist } from '../src/sim/colliders';
import { World } from '../src/sim/World';
import { MIRROR_STEP, isShaded } from '../src/sim/world/beam';
import { allEvents } from '../src/sim/world/events/registry';
import { BACK, GROUND, SOLID } from '../src/sim/world/gen/canvas';
import { LAYOUTS } from '../src/sim/world/gen/layouts';
import { lightsands } from '../src/sim/world/gen/regions/lightsands';
import { shadeUse } from '../src/sim/world/gen/regions/lightsands_scenes';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { bareLevel, generateLevel } from '../src/sim/world/generator';
import { bestMs, blockedRoads, budget } from './helpers';

const spec = (seed: number, difficulty: MapSpec['difficulty'] = 'wanderer'): MapSpec => ({ regionId: 'lightsands', seed, difficulty, buildings: { smithy: 1, archive: 1, sanctuary: 1, market: 1, training: 1, portal: 1 } });
const maps = Array.from({ length: 96 }, (_, i) => generateLevel(spec(i < 48 ? i + 1 : i * 7919 + 3, DIFFICULTY_IDS[i % DIFFICULTY_IDS.length])));
type P = { x: number; z: number };
const gap = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);
const each = (fn: (m: LevelMap, name: string) => void) => { for (const m of maps) fn(m, `Startwert ${m.seed}`); };
const pack = (m: LevelMap) => JSON.stringify({ ...m, solid: [...m.solid].join(''), ground: [...m.ground].join(''), fill: [...m.fill].join('') });
const fights = (m: LevelMap) => m.rooms.filter((r) => r.type === 'combat' || r.type === 'elite');
const stonesIn = (m: LevelMap, r: P & { r: number }) => m.props.filter((p) => p.kind === 'wind_stone' && gap(p, r) < r.r + 1.5);
const open = (m: LevelMap) => (x: number, z: number) => !m.solid[Math.floor(z) * m.w + Math.floor(x)];

describe('Wüste: Bausteine und Grundrisse', () => {
  const sides = Object.values(lightsands.sides).flat(), all = [...lightsands.fights, ...lightsands.keys, ...sides, lightsands.start, lightsands.camp, lightsands.secret, lightsands.boss, lightsands.mini!];
  it('bietet mindestens 42 handgebaute Räume mit eigenen Namen', () => { expect(all.length).toBeGreaterThanOrEqual(42); expect(new Set(all.map((r) => r.name)).size).toBe(all.length); expect(lightsands.mini!.boss).toBe('chain_marshal'); });
  it('hat zwei Grundrisse, die beide vorkommen und den Turm hinten halten; einen dritten kennen nur die Aufträge', () => {
    expect(LAYOUTS.lightsands.filter((l) => !l.quest).length).toBe(2); expect(LAYOUTS.lightsands.filter((l) => l.quest).map((l) => l.name)).toEqual(['Die trockene Küste']); expect(LAYOUTS.lightsands.every((l) => l.fixed)).toBe(true);
    const far = maps.map((m) => { const s = m.rooms.find((r) => r.type === 'start')!; return gap(s, m.arena!); }); expect(far.filter((d) => d > 170).length).toBeGreaterThan(20); expect(far.filter((d) => d < 160).length).toBeGreaterThan(20);
  });
  it('gibt jedem Ereignis der Wüste seinen eigenen Raum und zeigt ihn sonst nie', () => {
    const homes = sides.filter((m) => m.home).map((m) => m.home!).sort(); expect(homes).toEqual(['light_caravan', 'light_chain', 'light_gorge', 'light_lampers', 'light_mirrors', 'light_moths', 'light_pier', 'light_statue', 'light_stores', 'light_study', 'light_well']);
    const seen = new Set<string>(); each((m, n) => { for (const r of m.rooms) { const id = r.tags.find((t) => t.startsWith('event:'))?.slice(6), home = sides.find((o) => o.home && o.home === id); if (home) { seen.add(id!); expect(r.name, n).toBe(home.name); } else expect(sides.some((o) => o.home && o.name === r.name), `${n} ${r.name}`).toBe(false); } });
    for (const e of allEvents()) if (e.id.startsWith('light_')) expect(seen, e.id).toContain(e.id);
  });
  it('ist deterministisch', () => { for (const s of [1, 5, 77]) expect(pack(generateLevel(spec(s)))).toBe(pack(generateLevel(spec(s)))); });
  it('zeigt über alle Startwerte jeden Kampf- und Siegelraum', () => { const names = new Set(maps.flatMap((m) => m.rooms.map((r) => r.name))); for (const f of [...lightsands.fights, ...lightsands.keys]) expect(names, f.name).toContain(f.name); });
});

describe('Wüste: Wege', () => {
  it('macht jeden Raum und jedes Objekt erreichbar', () => each((m, n) => {
    const seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), shut = flood(walkMask(m, 0.55, m.gates.filter((g) => g.closed)), m.w, m.spawn.x, m.spawn.z);
    for (const r of m.rooms) { expect(reached(seen, m.w, r.x, r.z, 6), `${n} ${r.name}`).toBe(true); if (r.type !== 'boss' && r.type !== 'secret') expect(reached(shut, m.w, r.x, r.z, 6), `${n} zu: ${r.name}`).toBe(true); }
    for (const i of m.interactables) { expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${n} ${i.kind}`).toBe(true); if (['rune_plate', 'secret_wall', 'sealed_gate'].includes(i.kind) || (i.kind === 'crank' && !i.data.event)) expect(reached(shut, m.w, i.x, i.z, i.radius + 1.3), `${n} zu: ${i.kind}`).toBe(true); }
  }));
  it('hält jede Straße frei', () => each((m, n) => { expect(blockedRoads(m), n).toEqual([]); }), 120000);
  it('schließt Bossarena und Siegelräume dicht ab', () => each((m, n) => { for (const r of m.rooms) if (r.type === 'boss' || r.type === 'elite') { expect(r.tags, `${n} ${r.name}`).not.toContain('leaky'); expect(r.tags, `${n} ${r.name}`).toContain('lock'); } }));
  it('hat Truhen, Geheimgang, Händler, Lager, Sonnenglas und Fundstücke', () => each((m, n) => {
    const of = (t: string) => m.rooms.filter((r) => r.type === t).length, things = (k: string) => m.interactables.filter((i) => i.kind === k); expect([of('start'), of('camp'), of('secret'), of('boss'), of('elite')], n).toEqual([1, 1, 1, 1, 2]); expect(of('merchant'), n).toBe(1); expect(of('event'), n).toBeGreaterThan(0);
    expect(things('chest').length, n).toBeGreaterThanOrEqual(2); expect(things('secret_wall').length, n).toBe(1); expect(things('lore').length, n).toBeGreaterThan(3); expect(things('resource').length, n).toBeGreaterThan(5); expect(things('resource').every((i) => i.data.resource === 'sunglass'), n).toBe(true);
  }));
  it('legt nur Böden der Wüste aus und bleibt im Rahmen der Requisiten', () => each((m, n) => {
    const cold = new Set<number>([GROUND.grass, GROUND.moss, GROUND.snow, GROUND.ice, GROUND.shallow]); let sand = 0, slab = 0, all = 0; for (let i = 0; i < m.solid.length; i++) if (!m.solid[i]) { all++; if (m.ground[i] === GROUND.sand) sand++; if (m.ground[i] === GROUND.slab) slab++; if (cold.has(m.ground[i]!)) throw new Error(`${n}: Boden ${m.ground[i]}`); }
    expect(sand / all, n).toBeGreaterThan(0.4); expect(slab / all, n).toBeGreaterThan(0.1); expect(m.props.length, n).toBeGreaterThan(600); expect(m.props.length, n).toBeLessThan(1200); expect(m.props.some((p) => ['snow_drift', 'fern', 'bush', 'reeds', 'roots'].includes(p.kind)), n).toBe(false);
  }));
  it('entsteht so schnell wie die anderen Gebiete', () => { expect(bestMs(6, (i) => bareLevel(spec(900 + i)))).toBeLessThan(budget(150)); });
});

describe('Wüste: Regel des Leuchtfeuers', () => {
  it('stellt den Turm hinter die Arena, sichtbar hinten im Bild', () => each((m, n) => {
    const t = m.tower!, b = m.arena!; expect(Math.abs(angleDiff(Math.atan2(t.x - b.x, t.z - b.z), BACK)), n).toBeLessThan(0.02); expect(gap(t, b), n).toBeCloseTo(b.r + 6, 1); expect(m.props.filter((p) => p.kind === 'lighthouse').map((p) => [p.x, p.z]), n).toEqual([[t.x, t.z]]);
    for (const r of m.rooms) expect(r.x + r.z, `${n} ${r.name}`).toBeGreaterThan(t.x + t.z + 10); // nichts liegt hinter ihm
    for (const [i, f] of m.fill.entries()) if (m.solid[i] && gap({ x: (i % m.w) + 0.5, z: ((i / m.w) | 0) + 0.5 }, t) < 6) expect([SOLID.ruin, SOLID.wall], n).toContain(f); // sein Fuß steht frei
  }));
  it('stellt in jeden Kampf- und Siegelraum eine Kurbel und 2 bis 4 Windsteine', () => each((m, n) => {
    for (const r of fights(m)) { const l = stonesIn(m, r); expect(l.length, `${n} ${r.name}`).toBeGreaterThanOrEqual(2); expect(l.length, `${n} ${r.name}`).toBeLessThanOrEqual(4); expect(m.interactables.filter((i) => i.kind === 'crank' && i.roomId === r.id).map((i) => [i.hold, i.prompt.length > 5]), `${n} ${r.name}`).toEqual([[1, true]]); }
    for (const r of m.rooms) if (['start', 'camp', 'boss', 'secret'].includes(r.type)) expect(m.interactables.some((i) => i.kind === 'crank' && i.roomId === r.id), `${n} ${r.name}`).toBe(false);
  }));
  it('wirft brauchbare Schatten: Hinter jedem Stein liegt vom Turm aus begehbarer Boden', () => each((m, n) => {
    for (const r of fights(m)) for (const s of stonesIn(m, r)) { expect(s.collide, `${n} ${r.name}`).toBeGreaterThanOrEqual(1.1); expect(shadeUse(open(m), m.tower!, s), `${n} ${r.name}`).toBeGreaterThanOrEqual(0.4); }
  }));
  it('lässt Steine nie auf einem Weg oder in der Raummitte stehen', () => each((m, n) => { for (const r of fights(m)) for (const s of stonesIn(m, r)) expect(gap(s, r), `${n} ${r.name}`).toBeGreaterThan(r.r * 0.4 + 1); }));
  it('stellt Kurbeln und Spiegel frei und sichtbar auf', () => each((m, n) => {
    const tall = new Set(['wind_stone', 'dune_tent', 'house_ruin', 'statue', 'pillar', 'tree_dead', 'buried_colossus', 'obelisk', 'cold_forge']); for (const i of m.interactables) if ((i.kind === 'crank' || i.kind === 'stand_mirror') && !m.rooms.find((r) => r.id === i.roomId)?.tags.some((t) => t.startsWith('event:'))) for (const p of m.props) {
      if (gap(i, p) > 9) continue; for (const b of bodiesOf(p)) expect(bodyDist(b, i.x, i.z), `${n} ${p.kind}`).toBeGreaterThan(0.95); if (!tall.has(p.kind) || p.collide <= 0) continue; const dx = p.x - i.x, dz = p.z - i.z, al = (dx + dz) * 0.7071; expect(al > 0 && al < 4 && Math.abs(dx - dz) * 0.7071 < p.collide + 0.5, `${n} ${p.kind} verdeckt ${i.kind}`).toBe(false);
    }
  }));
  it('gibt der Arena vier zerbrechliche Steine und drei Spiegel am Rand, die sich auf die Mitte drehen lassen', () => each((m, n) => {
    const b = m.rooms.find((r) => r.type === 'boss')!, of = (k: string) => m.interactables.filter((i) => i.kind === k && i.roomId === b.id), s = of('wind_stone'), g = of('stand_mirror'); expect([s.length, g.length], n).toEqual([4, 3]); expect(s.every((i) => (i.data.r as number) >= 1.1 && gap(i, b) < b.r * 0.6), n).toBe(true);
    for (const i of g) { expect(gap(i, b), n).toBeGreaterThan(b.r - 3); const steps = angleDiff(i.rot, Math.atan2(b.x - i.x, b.z - i.z)) / MIRROR_STEP; expect(Math.abs(steps - Math.round(steps)), n).toBeLessThan(1e-6); expect(Math.abs(steps), n).toBeGreaterThan(2); for (const o of g) if (o !== i) expect(gap(i, o), n).toBeGreaterThan(8); }
    const mask = walkMask(m, 0.45); let free = 0, all = 0; for (let z = -b.r; z <= b.r; z += 0.5) for (let x = -b.r; x <= b.r; x += 0.5) if (Math.hypot(x, z) <= b.r) { all++; if (!mask[Math.floor((b.z + z) * 2) * m.w * 2 + Math.floor((b.x + x) * 2)]) free++; } expect(free / all, n).toBeGreaterThanOrEqual(0.85);
  }));
  it('gibt Kasimir genau einen Raum mit Platz für einen großen Boss', () => each((m, n) => {
    const den = m.rooms.filter((r) => r.tags.includes('mini:chain_marshal')); expect(den.map((r) => [r.type, r.name]), n).toEqual([['elite', 'Kasimirs Feldlager']]);
    const r = den[0]!, mask = walkMask(m, 1.3); let free = 0, all = 0; for (let z = -8; z <= 8; z += 0.5) for (let x = -8; x <= 8; x += 0.5) if (Math.hypot(x, z) <= 8) { all++; if (!mask[Math.floor((r.z + z) * 2) * m.w * 2 + Math.floor((r.x + x) * 2)]) free++; } expect(free / all, n).toBeGreaterThan(0.85);
  }));
  it('Start und Lager liegen im Schatten, Kampfräume überwiegend im Licht', () => { for (const seed of [1, 2, 3, 4, 5, 6]) { const w = new World(spec(seed)); for (const r of w.map.rooms) { let dark = 0; for (let k = 0; k < 300; k++) { const d = r.r * Math.sqrt((k + 0.5) / 300) * 0.95; if (isShaded(w, r.x + Math.sin(k * 2.4) * d, r.z + Math.cos(k * 2.4) * d)) dark++; } dark /= 300; if (r.type === 'start' || r.type === 'camp') expect(dark, r.name).toBe(1); else if (r.type === 'combat' || r.type === 'elite') { expect(dark, `${seed} ${r.name}`).toBeLessThan(0.6); expect(dark, `${seed} ${r.name}`).toBeGreaterThan(0.05); } } } });
});
