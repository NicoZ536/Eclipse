/** Balancebericht, ausgegeben mit `BALANCE=1 npx vitest run tests/combat.balance.test.ts`. */
import { CLASS_IDS } from '../src/contracts/ids';
import { Classes } from '../src/sim/registry';
import { dps, duo } from './combat.bot';
export function report() {
  const out: string[] = [];
  for (const c of CLASS_IDS) for (const wp of Classes.get(c).weapons) out.push(`${wp.type.padEnd(13)} nur Waffe ${dps({ cls: c, weapon: wp.type }, 1, 40, { abilities: false, ult: false }).toFixed(2)} | ohne Ult ${dps({ cls: c, weapon: wp.type }, 1, 60, { ult: false }).toFixed(2)} | 1 Ziel ${dps({ cls: c, weapon: wp.type }, 1).toFixed(2)} | 4 Ziele ${dps({ cls: c, weapon: wp.type }, 4).toFixed(2)}`);
  for (const [i, a] of CLASS_IDS.entries()) for (const b of CLASS_IDS.slice(i)) { const on = duo({ cls: a }, { cls: b }, true), off = duo({ cls: a }, { cls: b }, false); out.push(`${a}+${b}: Synergien ${((on.damage / off.damage - 1) * 100).toFixed(1)} % ${JSON.stringify(on.count)}`); }
  return out.join('\n');
}
