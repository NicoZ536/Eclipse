import { describe, it } from 'vitest';
import { CLASS_IDS } from '../src/contracts/ids';
import { Classes } from '../src/sim/registry';
import { dps } from './combat.bot';
describe('w', () => { for (const c of CLASS_IDS) it(c, () => { for (const wp of Classes.get(c).weapons) process.stdout.write(`DPS ${wp.type} ${dps({ cls: c, weapon: wp.type }, 1, 20, { abilities: false, ult: false }).toFixed(2)} ${dps({ cls: c, weapon: wp.type }, 4, 20, { abilities: false, ult: false }).toFixed(2)}\n`); }, 60000); });
