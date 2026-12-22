import { Abilities, Enemies, reg } from '../../sim/registry';
import { bossDef, heavy } from './kit';
reg(Abilities, heavy('at_strike', 'Hieb', 4, 1, 2, { hits: [{ at: 0, shape: { k: 'cone', r: 5, arc: 2 }, damage: 1.3, heavy: true }] }));
reg(Enemies, bossDef('ash_tyrant', 'Karhaz, der Aschefürst', 'König über nichts', '', '', { hp: 8200, abilities: ['at_strike'] }));
