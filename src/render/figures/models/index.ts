/** Zuordnung ID → Modellbau. Modelle entstehen bei Bedarf und werden je Variante geteilt. */
import type { FigureLook } from '../../../contracts/sim';
import type { FigureModel } from '../model';
import { ARCANIST } from './arcanist';
import { BOSSES_A, mirrorImage } from './bosses_a';
import { BOSSES_B } from './bosses_b';
import { COMPANIONS } from './companions';
import { ENEMIES_A } from './enemies_a';
import { ENEMIES_B } from './enemies_b';
import { guardian } from './guardian';
import { MIDBOSSES } from './midbosses';
import { NPCS } from './npcs';
import { SHADE } from './shade';
import { SOULCALLER } from './soulcaller';
import { SUMMONS } from './summons';
import { wardFire } from './ward_fire';

/** look: Waffe, Stufen (nur Helden und Begleiter ausgewertet); detail: 1 = volle Unterteilung */
export type Builder = (look: FigureLook, detail: number) => FigureModel;
/** Figuren, deren Aussehen von Waffe und Stufen abhängt (eigener Zwischenspeicherschlüssel). */
export const HERO_MODELS: Record<string, Builder> = { guardian, ...SHADE, ...ARCANIST, ...SOULCALLER, ...COMPANIONS };
export const MODELS: Record<string, Builder> = { ...ENEMIES_A, ...ENEMIES_B, ...BOSSES_A, ...BOSSES_B, ...MIDBOSSES, ...NPCS, ...SUMMONS, mirror_image: mirrorImage, ward_fire: (_l, detail) => wardFire(detail), ward_site: (_l, detail) => wardFire(detail, false) };
