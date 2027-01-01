/** Der Held fällt im selben Schritt wie der letzte Gegner: Der Sieg zählt, niemand verliert einen gewonnenen Kampf. */
import { describe, expect, it } from 'vitest';
import { run, setupFor, world } from './helpers';
import { knockDown } from '../src/sim/combat/downed';
import type { World } from '../src/sim/World';
import type { Actor } from '../src/contracts/sim';

const put = (p: Actor, x: number, z: number) => { p.x = p.px = x; p.z = p.pz = z; };
/** Steht in der Arena, der Boss ist erschienen */
function atBoss(more = 0) {
  const { w, p } = world({ seed: 5, empty: true }), a = w.map.arena!; w.mem.spawned = Object.fromEntries(w.map.rooms.filter((r) => r.type !== 'boss').map((r) => [r.id, true]));
  for (let i = 0; i < more; i++) w.addPlayer(setupFor('shade')); for (const o of w.players) { o.hp = o.stats.maxHp = 1e8; put(o, a.x + 4, a.z); }
  run(w, 2); const boss = w.actor(w.state.run.bossId)!; expect(boss.boss).toBeTruthy(); return { w, p, boss };
}
/** Schlägt den Boss durch alle Phasen; im Schritt, in dem er fällt, liegen auch alle Helden */
function together(w: World, boss: Actor) {
  for (let k = 0; k < 40 && !boss.dead; k++) { w.clearStatus(boss, 'invulnerable'); w.damage(null, boss, { amount: 1e12, flat: true, element: 'arcane', secondary: true }); if (!boss.dead) run(w, 0.5); }
  expect(boss.dead).toBe(true); for (const p of w.players) knockDown(w, p);
}

describe('Letzter Schlag', () => {
  it.each([0, 1])('fallen alle im selben Schritt wie der Boss, zählt der Sieg (%i Mitspieler)', (more) => {
    const { w, p, boss } = atBoss(more); together(w, boss); w.step(); expect(w.state.run.phase).toBe('active'); expect(w.state.run.bossDown).toBe(true); expect(p.downed).toBe(false);
  });
  it('fallen alle vor dem Boss, ist der Lauf verloren', () => { const { w } = atBoss(1); for (const p of w.players) knockDown(w, p); w.step(); expect(w.state.run.phase).toBe('failed'); });
  it('auf dem Heimweg trifft niemanden mehr etwas', () => {
    const { w, p } = world({ seed: 5, empty: true }); run(w, 1); w.clearStatus(p, 'invulnerable'); const foe = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 30 }); foe.mem.alert = true; w.endRun(true); p.hp = 5; run(w, 3);
    expect(p.downed).toBe(false); expect(p.hp).toBeGreaterThanOrEqual(5); expect(w.lootOf(p.id).downs).toBe(0);
  });
});
