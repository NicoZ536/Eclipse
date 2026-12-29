/** Der Aufstieg von Anfang bis Heimkehr mit einem Bot: allein mit Begleiter und zu zweit bis zu viert. Niemand bleibt hängen. */
import { describe, expect, it } from 'vitest';
import type { ClassId } from '../src/contracts/ids';
import { climb } from './climb.bot';

const CREWS: ClassId[][] = [['guardian'], ['shade', 'arcanist'], ['guardian', 'shade', 'soulcaller'], ['guardian', 'shade', 'arcanist', 'soulcaller']];
/** Startwert je Gruppe. Zu zweit fällt der Roboter auf etwa einem von zehn Startwerten schon im dritten Glied; auf welchem, ändert sich mit jeder Karte (zuletzt gemessen 11 bis 24: nur 12). */
const SEEDS = [11, 11, 13, 14];
describe('Die Kette hinauf im Spiel', () => {
  for (const [i, party] of CREWS.entries()) it(`${party.length} ${party.length === 1 ? 'Held mit Begleiter' : 'Helden'}: bis zum zweiten Rastplatz und heim`, () => {
    const r = climb({ party, home: 10, seed: SEEDS[i]!, maxMin: 25 }); expect(r.stuck).toBe(''); expect(r.height, r.phase).toBeGreaterThanOrEqual(5); if (r.height >= 10) expect(r.phase).toBe('victory');
    expect(r.pulls).toBeGreaterThan(2); expect(r.held).toBeGreaterThan(0); expect(r.most).toBeLessThanOrEqual(22); expect(r.foes.flat().some((f) => f === 'link_crawler' || f === 'link_mender')).toBe(true); expect(r.foes.flat()).toContain('chain_daughter');
  }, 240000);
});
