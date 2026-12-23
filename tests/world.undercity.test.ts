/** Unterstadt: Kartenbau über viele Startwerte und die Regel Stille. */
import { describe, expect, it } from 'vitest';
import '../src/data/events';
import { GROUND } from '../src/contracts/ids';
import type { Actor, LevelMap, MapSpec } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { undercity } from '../src/sim/world/gen/regions/undercity';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { CHIME, chimes, dinOf, isStill, ringChime } from '../src/sim/world/noise';
import { setupFor } from './helpers';

const spec = (seed: number): MapSpec => ({ regionId: 'undercity', seed, difficulty: 'wanderer', buildings: { smithy: 1, archive: 1, sanctuary: 1, market: 1, training: 1, portal: 1 } });
const maps = Array.from({ length: 60 }, (_, i) => generateLevel(spec(i < 30 ? i + 1 : i * 7919 + 3))), each = (fn: (m: LevelMap, name: string) => void) => { for (const m of maps) fn(m, `Startwert ${m.seed}`); };
const bells = (m: LevelMap) => m.interactables.filter((i) => i.kind === 'chime'), gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe('Karte der Unterstadt', () => {
  it('ist gleich bei gleichem Startwert, und alles Benutzbare ist erreichbar', () => {
    expect(JSON.stringify(generateLevel(spec(5)).props)).toBe(JSON.stringify(maps[4]!.props));
    each((m, name) => { const seen = flood(walkMask(m, 0.5), m.w, m.spawn.x, m.spawn.z); for (const i of m.interactables) if (i.kind !== 'secret_wall' && m.rooms.find((r) => r.id === i.roomId)?.type !== 'secret') expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${name} ${i.kind} ${i.x.toFixed(1)},${i.z.toFixed(1)}`).toBe(true); });
  });
  it('in jedem Kampfraum hängt eine Glocke, hinter Toren zwei, vor der Kellertür vier', () => {
    each((m, name) => { for (const r of m.rooms) { const n = bells(m).filter((i) => i.roomId === r.id).length; if (r.type === 'combat') expect(n, `${name} ${r.name}`).toBeGreaterThanOrEqual(1); if (r.type === 'elite') expect(n, `${name} ${r.name}`).toBeGreaterThanOrEqual(2); if (r.type === 'boss') expect(n, name).toBe(4); } });
  });
  it('Glocken stehen frei und nie dicht beieinander', () => { each((m, name) => { const l = bells(m); for (const [k, a] of l.entries()) for (const b of l.slice(k + 1)) expect(gap(a, b), `${name} ${a.x.toFixed(1)},${a.z.toFixed(1)}`).toBeGreaterThan(3.5); }); });
  it('durch jeden Kampfraum führt weicher Boden, und lauter Stein ist auch da', () => {
    each((m, name) => { for (const r of m.rooms.filter((q) => q.type === 'combat' || q.type === 'elite')) { let soft = 0, hard = 0; for (let z = Math.floor(r.z - r.r); z < r.z + r.r; z++) for (let x = Math.floor(r.x - r.r); x < r.x + r.r; x++) { const i = z * m.w + x; if (m.solid[i]) continue; const g = m.ground[i]!; if (g === GROUND.moss || g === GROUND.dirt) soft++; else hard++; } expect(soft, `${name} ${r.name}`).toBeGreaterThan(40); expect(hard, `${name} ${r.name}`).toBeGreaterThan(30); } });
  });
  it('alle Räume kommen vor', () => { const seen = new Set(maps.flatMap((m) => m.rooms.map((r) => r.name))); for (const l of [undercity.fights, undercity.keys, ...Object.values(undercity.sides)]) for (const r of l!) expect(seen.has(r.name), r.name).toBe(true); expect(seen.has('Wenzels Treppe')).toBe(true); });
});

/** Welt mit einem Helden und einem einzigen, ruhigen Kellerbewohner auf freier Fläche */
function scene(d: number, id: 'cellar_dweller' | 'wall_listener' = 'cellar_dweller') {
  const w = new World(spec(4)), p = w.addPlayer(setupFor()), r = w.map.rooms.find((q) => q.type === 'combat')!; w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); w.map.ground.fill(GROUND.stone);
  const at = w.freeSpot(r.x, r.z, 0.6); p.x = p.px = at.x; p.z = p.pz = at.z; let foe!: Actor;
  for (let a = 0; a < 6.28 && !foe; a += 0.2) { const x = at.x + Math.sin(a) * d, z = at.z + Math.cos(a) * d, q = w.freeSpot(x, z, 0.5); if (Math.hypot(q.x - x, q.z - z) < 0.4) foe = w.spawnEnemy(id, q.x, q.z, { level: 1, look: 'none', roomId: r.id }); }
  const step = (s: number, mx = 0, mz = 0, more: Partial<{ guard: boolean }> = {}) => { for (let t = 0; t < s * 60; t++) { const i = w.inputs.get(p.id)!; i.mx = mx; i.mz = mz; i.buttons = more.guard ? 4 : 0; w.step(); w.drain(); } }; return { w, p, foe, r, step };
}
describe('Stille', () => {
  it('gilt nur in der Unterstadt', () => { expect(isStill(scene(6).w)).toBe(true); expect(isStill(new World({ ...spec(4), regionId: 'woods' }))).toBe(false); });
  it('wer still steht, wird nicht bemerkt, auch aus drei Metern', () => { const s = scene(3.4); s.step(4); expect(s.foe.mem.alert).toBeFalsy(); expect(s.p.statuses.some((q) => q.id === 'loud')).toBe(false); });
  it('Schritte auf Stein hört man weit, auf Moos kaum', () => {
    const s = scene(30); s.step(0.4, 1, 0); expect(dinOf(s.w, s.p)).toBeGreaterThan(6); expect(s.p.statuses.find((q) => q.id === 'loud')?.stacks).toBe(2); s.w.map.ground.fill(GROUND.moss); s.step(0.7, -1, 0); expect(dinOf(s.w, s.p)).toBeLessThan(4); expect(s.p.statuses.find((q) => q.id === 'loud')?.stacks).toBe(1);
    s.w.map.ground.fill(GROUND.shallow); s.step(0.4, 1, 0); expect(s.p.statuses.find((q) => q.id === 'loud')?.stacks).toBe(3); s.step(1); expect(s.p.statuses.some((q) => q.id === 'loud')).toBe(false);
  });
  it('ein Geräusch lockt ihn her, erst ein zweites macht ihn wütend', () => {
    const s = scene(6); for (let k = 0; k < 8 && !s.foe.mem.hunch; k++) s.step(0.1, k % 2 ? 1 : -1, 0); expect(s.foe.mem.hunch).toBeTruthy(); expect(s.foe.mem.alert).toBeFalsy(); const from = gap(s.foe, s.p); s.step(1.6); expect(gap(s.foe, s.p)).toBeLessThan(from); for (let k = 0; k < 10; k++) s.step(0.15, k % 2 ? 1 : -1, 0); expect(s.foe.mem.alert).toBe(true);
  });
  it('im Kampf verliert er jeden, der zwei Sekunden still ist', () => {
    const s = scene(8); s.foe.mem.alert = true; s.foe.mem.ear = { [s.p.id]: s.w.state.time }; s.step(0.5); expect(s.foe.mem.target).toBe(s.p.id); s.foe.x = s.foe.px = s.p.x + 5; s.foe.z = s.foe.pz = s.p.z; s.foe.stats.moveSpeed = 0; s.step(2.8); expect(s.foe.mem.target).toBe(0);
  });
  it('eine Glocke zieht alle zu sich, bis man sie trifft', () => {
    const s = scene(7), b = chimes(s.w).find((i) => i.roomId === s.r.id)!; s.foe.mem.alert = true; s.foe.mem.ear = { [s.p.id]: s.w.state.time }; expect(ringChime(s.w, b)).toBe(true); expect(ringChime(s.w, b)).toBe(false); s.step(3.5); expect(gap(s.foe, b)).toBeLessThan(3.2); expect(s.w.state.run.bells).toBe(1);
    s.w.damage(s.p, s.foe, { amount: s.foe.stats.maxHp * 0.1, flat: true, element: 'physical' }); s.step(0.9); expect(s.foe.mem.lure).toBeUndefined(); s.step(CHIME.ring + CHIME.rest); expect(b.state).toBe(0); expect(b.prompt).toBe('Glocke läuten');
  });
});
