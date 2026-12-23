/** Zuordnung ID → Modellbau. Modelle entstehen bei Bedarf und werden je Variante geteilt. */
import type { FigureLook } from '../../../contracts/sim';
import type { FigureModel } from '../model';
import { ARCANIST } from './arcanist';
import { BOSSES_A, mirrorImage } from './bosses_a';
import { BOSSES_B } from './bosses_b';
import { BOSSES_C } from './bosses_c';
import { COMPANIONS } from './companions';
import { ENEMIES_A } from './enemies_a';
import { ENEMIES_B } from './enemies_b';
import { ENEMIES_C } from './enemies_c';
import { ENEMIES_D } from './enemies_d';
import { guardian } from './guardian';
import { GUEST_MODELS } from './guests';
import { MIDBOSSES } from './midbosses';
import { NPCS } from './npcs';
import { SHADE } from './shade';
import { SOULCALLER } from './soulcaller';
import { SUMMONS } from './summons';
import { WARDENS_A } from './wardens_a';
import { WARDENS_B } from './wardens_b';

/** look: Waffe, Stufen (nur Helden und Begleiter ausgewertet); detail: 1 = volle Unterteilung */
export type Builder = (look: FigureLook, detail: number) => FigureModel;
/** Figuren, deren Aussehen von Waffe und Stufen abhängt (eigener Zwischenspeicherschlüssel). */
export const HERO_MODELS: Record<string, Builder> = { guardian, ...SHADE, ...ARCANIST, ...SOULCALLER, ...COMPANIONS };
export const MODELS: Record<string, Builder> = { ...ENEMIES_A, ...ENEMIES_B, ...ENEMIES_C, ...ENEMIES_D, ...BOSSES_A, ...BOSSES_B, ...BOSSES_C, ...WARDENS_A, ...WARDENS_B, ...MIDBOSSES, ...NPCS, ...GUEST_MODELS, ...SUMMONS, mirror_image: mirrorImage };
