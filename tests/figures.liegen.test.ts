/** Lange Stäbe nach dem Sturz: Wer fällt, dessen Stab liegt auf dem Boden, nicht darin. Gemessen wie im Spiel (Sturz 1,2 s) und danach im Liegen. */
import './packs.all';
import './modelle.dateien';
import { afterEach, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { Rng } from '../src/core/rng';
import { ITEM_BASES } from '../src/data/items';
import { inspect } from './figures.griff.kit';

const STAVES = ITEM_BASES.filter((b) => b.slot === 'weapon' && (b.weapon === 'staff' || b.weapon === 'soulstaff'));
afterEach(() => { vi.restoreAllMocks(); });

it('kennt die Stäbe', () => { expect(STAVES.length).toBeGreaterThan(30); });
it.each(STAVES.map((b) => [b.id, b] as const))('%s liegt nach dem Sturz auf dem Boden', (_id, b) => {
  const r = new Rng(7); vi.spyOn(Math, 'random').mockImplementation(() => r.next());
  const found = inspect({ id: b.weapon === 'staff' ? 'arcanist' : 'soulcaller', look: { weapon: b.weapon!, armorTier: 3, weaponTier: 3, tint: '#5a3fa0', gear: { weapon: b.id } } }, { name: 'death', clip: 'death', dead: true, dur: 1.2, watch: 2 });
  expect(found.waffe_im_bodenR?.value ?? 0).toBeLessThan(5); // cm; dünne Zacken dürfen ins Gras
});
