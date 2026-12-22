/** Nichts wirkt durch Wände: Geschossexplosionen, Fähigkeiten rund um den Helden, überspringende Effekte. */
import { describe, expect, it } from 'vitest';
import type { World } from '../src/sim/World';
import type { Actor } from '../src/contracts/sim';
import { SOLID } from '../src/contracts/ids';
import { arena, buddy, cast, dealt, foe, has } from './combat.kit';

/** Mauer (1 m dick, 12 m lang) quer zur X-Achse; `gap` = Abstand der Vorderkante zum Spieler. */
function wall(w: World, p: Actor, gap: number) {
  const x = Math.floor(p.x + gap),
    z0 = Math.floor(p.z);
  for (let z = z0 - 6; z <= z0 + 6; z++) {
    w.map.solid[z * w.map.w + x] = 1;
    w.map.fill[z * w.map.w + x] = SOLID.wall;
  }
  return x;
}
/** Gegner knapp hinter der Mauer. */
function behind(w: World, p: Actor, x: number) {
  const e = foe(w, p, 0);
  e.x = e.px = x + 1.6;
  e.maxPoise = e.poise = 400;
  w.grid.rebuild(w.state.actors);
  return e;
}

describe('Wände', () => {
  it('Explosionen von Kristallgeschossen bleiben auf ihrer Seite', () => {
    const { w, p } = arena('arcanist', { weapon: 'crystal' }),
      e = behind(w, p, wall(w, p, 4));
    const front = foe(w, p, 3, 1.2);
    for (const id of ['crystal_l1', 'crystal_l3']) cast(w, p, id, { x: p.x + 3, z: p.z }, 1.2);
    expect(dealt(e)).toBe(0);
    expect(dealt(front)).toBeGreaterThan(0);
  });
  it('Seelentausch trifft nur diesseits der Mauer', () => {
    const { w, p } = arena('soulcaller'),
      e = behind(w, p, wall(w, p, 2)),
      front = foe(w, p, 0.5, -2);
    buddy(w);
    cast(w, p, 'soul_exchange', p, 1);
    expect(dealt(e)).toBe(0);
    expect(dealt(front)).toBeGreaterThan(0);
  });
  it('Herausforderung verspottet nur, wer den Ruf hören kann', () => {
    const { w, p } = arena('guardian'),
      e = behind(w, p, wall(w, p, 2)),
      front = foe(w, p, 0.5, -2);
    cast(w, p, 'challenge', p, 0.6);
    expect(has(e, 'taunt')).toBe(false);
    expect(has(front, 'taunt')).toBe(true);
    expect(p.shield / p.stats.maxHp).toBeLessThan(0.07); // Schild nur für den einen Verspotteten
  });
  it('Blitzketten springen nicht durch Mauern', () => {
    const { w, p } = arena('arcanist'),
      x = wall(w, p, 4),
      e = behind(w, p, x),
      front = foe(w, p, 3),
      side = foe(w, p, 1.5, 2);
    w.status(front, 'shock', 5, { src: p, stacks: 3 });
    w.damage(p, front, { amount: 1, element: 'lightning' });
    expect(dealt(side)).toBeGreaterThan(0);
    expect(dealt(e)).toBe(0);
  });
});
