import { describe, expect, it } from 'vitest';
import { CLASS_IDS } from '../src/contracts/ids';
import { Classes } from '../src/sim/registry';
import { dps, duo } from './combat.bot';

const show = (s: string) => { if (process.env.BALANCE) process.stdout.write(`BAL ${s}\n`); };
describe('Balance', () => {
  for (const c of CLASS_IDS) it(`Schadensleistung ${c}`, () => {
    for (const wp of Classes.get(c).weapons) {
      const s = { cls: c, weapon: wp.type }, weaponOnly = dps(s, 1, 20, { abilities: false, ult: false }), one = dps(s, 1, 45), four = dps(s, 4, 30);
      show(`${wp.type.padEnd(13)} Waffe ${weaponOnly.toFixed(2)} ohneUlt ${dps(s, 1, 45, { ult: false }).toFixed(2)} eins ${one.toFixed(2)} vier ${four.toFixed(2)}`);
      expect(one).toBeGreaterThan(0);
    }
  }, 60000);
  for (const [i, a] of CLASS_IDS.entries()) it(`Synergien mit ${a}`, () => {
    for (const b of CLASS_IDS.slice(i)) {
      let on = 0, off = 0; const count: Record<string, number> = {};
      for (const seed of [7, 11, 23, 31]) { const x = duo({ cls: a }, { cls: b }, true, 25, seed); on += x.damage; off += duo({ cls: a }, { cls: b }, false, 25, seed).damage; for (const k in x.count) count[k] = (count[k] ?? 0) + x.count[k]!; }
      show(`${a}+${b}: ${((on / off - 1) * 100).toFixed(1)} % ${JSON.stringify(count)}`);
    }
  }, 60000);
});
