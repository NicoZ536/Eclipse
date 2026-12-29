/**
 * Eigene Schläge je Waffenart der Helden, nach Fähigkeit (`<waffe>_l1` … `_h`), je Klasse in eigener Datei:
 * Wächter und Schattenläufer in arms_guardian.ts und arms_shade.ts, Arkanistin und Seelenrufer in casts_arcanist.ts und casts_soulcaller.ts.
 * Die Zeiten kommen aus der Simulation; kurze Ausholbewegungen bleiben darum klein, damit nichts schnalzt.
 */
import { GUARDIAN } from './arms_guardian';
import { SHADE } from './arms_shade';
import { ARCANIST_ARMS } from './casts_arcanist';
import { SOULCALLER_ARMS } from './casts_soulcaller';
import type { MoveSet } from './clips';

export const ARMS: Record<'guardian' | 'shade' | 'arcanist' | 'soulcaller', MoveSet> = { guardian: GUARDIAN, shade: SHADE, arcanist: ARCANIST_ARMS, soulcaller: SOULCALLER_ARMS };
