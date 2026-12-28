/** Helden am echten Modell: jede Klasse mit jeder erlaubten Waffenart in jedem Clip und jeder Fähigkeit. Was gemessen wird, steht in figures.griff.kit.ts. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CLASS_IDS, CLASS_WEAPONS } from '../src/contracts/ids';
import { MOVES, abilitiesOf, faults } from './figures.griff.kit';

describe('Helden halten ihre Waffe richtig', () => {
  for (const id of CLASS_IDS) for (const weapon of CLASS_WEAPONS[id]) it(`${id} mit ${weapon}`, () => {
    const skills = abilitiesOf(id, weapon); expect(skills.length).toBeGreaterThan(20);
    expect(faults({ id, look: { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0' } }, [...MOVES, ...skills])).toEqual([]);
  }, 60_000);
});
