/** Leitplanken der Klassenbalance. Zahlen ausgeben: `BALANCE=1 npx vitest run tests/combat.balance.test.ts`. Einheit: Vielfache von stats.power je Sekunde. */
import { describe, expect, it } from 'vitest';
import { CLASS_IDS } from '../src/contracts/ids';
import type { ClassId, WeaponType } from '../src/contracts/ids';
import { Classes } from '../src/sim/registry';
import { WEAPON_RATE } from '../src/data/fightRates';
import { dps, duo } from './combat.bot';

const show = (s: string) => {
  if (process.env.BALANCE) process.stdout.write(`BAL ${s}\n`);
};
/** Zielwerte mit Startfähigkeiten: [ein Ziel, vier Ziele], Mittel über die drei Waffen. */
const TARGET: Record<ClassId, [number, number]> = { guardian: [4.6, 13], shade: [6.4, 10.7], arcanist: [5.3, 15], soulcaller: [5.2, 11.5] };
const near = (v: number, want: number, tol: number, what: string) => {
  expect(v, what).toBeGreaterThan(want * (1 - tol));
  expect(v, what).toBeLessThan(want * (1 + tol));
};

describe('Balance', () => {
  for (const c of CLASS_IDS)
    it(`Schadensleistung ${c}`, () => {
      let one = 0,
        four = 0;
      const list = Classes.get(c).weapons,
        got: [WeaponType, number, number][] = [];
      for (const wp of list) {
        const s = { cls: c, weapon: wp.type },
          a = dps(s, 1, 45),
          b = dps(s, 4, 30);
        got.push([wp.type, a, b]);
        one += a / list.length;
        four += b / list.length;
        show(
          `${wp.type.padEnd(13)} Waffe ${dps(s, 1, 20, { abilities: false, ult: false }).toFixed(2)} ohneUlt ${dps(s, 1, 45, { ult: false }).toFixed(2)} eins ${a.toFixed(2)} vier ${b.toFixed(2)}`,
        );
        near(a, TARGET[c][0], 0.2, wp.type);
        near(b, TARGET[c][1], 0.35, wp.type);
      }
      // Der Vergleich im Inventar rechnet mit diesen Verhältnissen: Er darf nicht von dem abweichen, was im Kampf ankommt.
      for (const [type, a, b] of got) near(0.6 * (a / one) + 0.4 * (b / four), WEAPON_RATE[type], 0.06, `Vergleichswert ${type}`);
      near(one, TARGET[c][0], 0.12, c);
      near(four, TARGET[c][1], 0.2, c);
    }, 60000);
  for (const [i, a] of CLASS_IDS.entries())
    it(`Synergien mit ${a}: spürbar, nicht dominant`, () => {
      for (const b of CLASS_IDS.slice(i)) {
        let on = 0,
          off = 0;
        const count: Record<string, number> = {};
        for (const seed of [7, 11, 23, 31]) {
          const x = duo({ cls: a }, { cls: b }, true, 40, seed);
          on += x.damage;
          off += duo({ cls: a }, { cls: b }, false, 40, seed).damage;
          for (const k in x.count) count[k] = (count[k] ?? 0) + x.count[k]!;
        }
        const gain = on / off - 1;
        show(`${a}+${b}: ${(gain * 100).toFixed(1)} % ${JSON.stringify(count)}`);
        expect(gain, `${a}+${b}`).toBeGreaterThan(0.05);
        expect(gain, `${a}+${b}`).toBeLessThan(0.3);
      }
    }, 60000);
});
