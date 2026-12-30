/** Womit eine Figur im Editor dasteht, wenn niemand etwas anderes gewählt hat */
import type { FigureLook } from '../../../contracts/sim';
import { Classes, Companions } from '../../../sim/registry';

const BARE = { weapon: 'none', armorTier: 1, weaponTier: 1, tint: '#5a3fa0' } as FigureLook;
export function CARRY_LOOK(id: string): FigureLook | null { const c = Classes.find(id); if (c) return { ...BARE, weapon: c.weapons[0]!.type, armorTier: 2, weaponTier: 2, tint: c.color } as FigureLook; return Companions.find(id)?.look ?? (id ? null : BARE); }
