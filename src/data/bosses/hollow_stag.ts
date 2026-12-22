import { Abilities, Enemies, reg } from '../../sim/registry';
import { bossDef, heavy } from './kit';
reg(Abilities, heavy('hs_strike', 'Hieb', 4, 1, 2, { hits: [{ at: 0, shape: { k: 'cone', r: 5, arc: 2 }, damage: 1.3, heavy: true }] }));
reg(Enemies, bossDef('hollow_stag', 'Der Hohle Hirsch', 'Stimme der Verlorenen Wälder', '', '', { hp: 5200, abilities: ['hs_strike'] }));
