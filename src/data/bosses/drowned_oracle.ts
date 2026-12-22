import { Abilities, Enemies, reg } from '../../sim/registry';
import { bossDef, heavy } from './kit';
reg(Abilities, heavy('do_strike', 'Hieb', 4, 1, 2, { hits: [{ at: 0, shape: { k: 'cone', r: 5, arc: 2 }, damage: 1.3, heavy: true }] }));
reg(Enemies, bossDef('drowned_oracle', 'Das Ertrunkene Orakel', 'Sie sah alles, nur nicht das Ende', '', '', { hp: 7600, abilities: ['do_strike'] }));
