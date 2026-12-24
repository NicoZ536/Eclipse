/** Der Eclipse-Strahl hält mit den Kapiteln kurz vor dem Schuss still: Wer auf Zauberabstand zur Seite läuft, entkommt ihm. */
import { afterEach, describe, expect, it } from 'vitest';
import { input, world } from './helpers';
import { angleTo } from '../src/core/math';
import { usePace } from '../src/data/pace';
import { tryCast } from '../src/sim/combat/actions';
import { Abilities } from '../src/sim/registry';

afterEach(() => usePace());
describe('Eclipse-Strahl', () => {
  it('Sperre nur mit den Kapiteln, und kürzer als das Ausholen', () => { const d = Abilities.get('ea_beam'); usePace(false); expect(d.lock!()).toBe(0); usePace(true); expect(d.lock!()).toBeGreaterThan(0.1); expect(d.lock!()).toBeLessThan(d.windup / 3); });
  /** Läuft quer zum Strahl, sobald er ausholt; `true` = getroffen */
  const strafe = (chapters: boolean, gap: number) => {
    usePace(chapters); const { w, p } = world({ cls: 'arcanist', empty: true }), s = w.map.spawn; p.x = p.px = s.x; p.z = p.pz = s.z - gap / 2; const a = w.spawnEnemy('eclipse_acolyte', s.x, s.z + gap / 2, { level: 1 }); a.facing = angleTo(a.x, a.z, p.x, p.z); expect(tryCast(w, a, 'ea_beam', p.x, p.z, p.id)).toBe(true); const full = p.hp; let hit = false;
    for (let i = 0; i < 90 && !hit; i++) { const side = angleTo(a.x, a.z, p.x, p.z) + Math.PI / 2; input(w, p.id, { mx: Math.sin(side), mz: Math.cos(side) }); w.step(); hit = p.hp < full * 0.99; } return hit;
  };
  it('ohne Sperre läuft ihm auf acht Metern niemand davon, mit Sperre schon', () => { expect(strafe(false, 8)).toBe(true); expect(strafe(true, 8)).toBe(false); });
});
