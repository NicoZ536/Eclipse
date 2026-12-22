import { Abilities, Enemies, reg } from '../../sim/registry';
import { bossDef, heavy } from './kit';
reg(Abilities, heavy('eh_strike', 'Hieb', 4, 1, 2, { hits: [{ at: 0, shape: { k: 'cone', r: 5, arc: 2 }, damage: 1.3, heavy: true }] }));
reg(Enemies, bossDef('eclipse_heart', 'Das Herz der Eclipse', 'Was zurückblieb', '', '', { hp: 9800, abilities: ['eh_strike'] }));
