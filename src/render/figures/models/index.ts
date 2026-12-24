/** Zuordnung ID → Modellbau. Modelle entstehen bei Bedarf und werden je Variante geteilt. */
import type { FigureLook } from '../../../contracts/sim';
import type { FigureModel } from '../model';
import { ARCANIST } from './arcanist';
import { BOSSES_A, mirrorImage } from './bosses_a';
import { BOSSES_B } from './bosses_b';
import { BOSSES_C } from './bosses_c';
import { BOSSES_D } from './bosses_d';
import { BOSSES_SEA } from './bosses_sea';
import { BOSSES_MORNING } from './bosses_morning';
import { BOSSES_E } from './bosses_e';
import { CAPTAINS_A } from './captains_a';
import { CAPTAINS_B } from './captains_b';
import { COMPANIONS } from './companions';
import { ENEMIES_A } from './enemies_a';
import { ENEMIES_B } from './enemies_b';
import { ENEMIES_C } from './enemies_c';
import { ENEMIES_D } from './enemies_d';
import { ENEMIES_E } from './enemies_e';
import { ENEMIES_SEA } from './enemies_sea';
import { ENEMIES_MORNING } from './enemies_morning';
import { ENEMIES_U } from './enemies_u';
import { guardian } from './guardian';
import { GUEST_MODELS } from './guests';
import { LIVES } from './life_all';
import { lively } from './life_kit';
import { MIDBOSSES } from './midbosses';
import { SHEPHERD } from './npc_shepherd';
import { NPCS } from './npcs';
import { SHADE } from './shade';
import { SOLDIERS } from './soldiers';
import { CHAIN_MODELS } from './chain';
import { SOULCALLER } from './soulcaller';
import { SUMMONS } from './summons';
import { WARDENS_A } from './wardens_a';
import { WARDENS_B } from './wardens_b';
import { wardFire } from './ward_fire';

/** look: Waffe, Stufen (nur Helden und Begleiter ausgewertet); detail: 1 = volle Unterteilung */
export type Builder = (look: FigureLook, detail: number) => FigureModel;
/** Figuren, deren Aussehen von Waffe und Stufen abhängt (eigener Zwischenspeicherschlüssel). */
export const HERO_MODELS: Record<string, Builder> = { guardian, ...SHADE, ...ARCANIST, ...SOULCALLER, ...COMPANIONS };
export const MODELS: Record<string, Builder> = lively({ ...ENEMIES_A, ...ENEMIES_B, ...ENEMIES_C, ...ENEMIES_D, ...ENEMIES_E, ...ENEMIES_SEA, ...ENEMIES_MORNING, ...ENEMIES_U, ...SOLDIERS, ...CHAIN_MODELS, ...BOSSES_A, ...BOSSES_B, ...BOSSES_C, ...BOSSES_D, ...BOSSES_SEA, ...BOSSES_MORNING, ...BOSSES_E, ...WARDENS_A, ...WARDENS_B, ...MIDBOSSES, ...CAPTAINS_A, ...CAPTAINS_B, ...NPCS, ...GUEST_MODELS, ...SHEPHERD, ...SUMMONS, mirror_image: mirrorImage, ward_fire: (_l, detail) => wardFire(detail), ward_site: (_l, detail) => wardFire(detail, false) }, ...LIVES);
