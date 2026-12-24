/** Zuordnung ID → Modellbau. Modelle entstehen bei Bedarf und werden je Variante geteilt. */
import type { FigureLook } from '../../../contracts/sim';
import type { FigureModel } from '../model';
import { ARCANIST } from './arcanist';
import { COMPANIONS } from './companions';
import { lost } from './enemies_a_lost';
import { trainingDummy } from './enemies_b_dummy';
import { guardian } from './guardian';
import { mule } from './mule';
import { NPCS } from './npcs';
import { SHADE } from './shade';
import { SOULCALLER } from './soulcaller';
import { SUMMONS } from './summons';
import { beatCore } from './beat_core';
import { wardFire } from './ward_fire';

/** look: Waffe, Stufen (nur Helden und Begleiter ausgewertet); detail: 1 = volle Unterteilung */
export type Builder = (look: FigureLook, detail: number) => FigureModel;
/** Figuren, deren Aussehen von Waffe und Stufen abhängt (eigener Zwischenspeicherschlüssel). */
export const HERO_MODELS: Record<string, Builder> = { guardian, ...SHADE, ...ARCANIST, ...SOULCALLER, ...COMPANIONS };
/** Was Titel und Zuflucht brauchen. Alle übrigen Figuren kommen als Pakete dazu (packs.ts). */
export const MODELS: Record<string, Builder> = { lost: (_l, detail) => lost(detail), training_dummy: (_l, detail) => trainingDummy(detail), ...NPCS, npc_mule: (_l, detail) => mule(detail), ...SUMMONS, beat_core: (_l, detail) => beatCore(detail), ward_fire: (_l, detail) => wardFire(detail), ward_site: (_l, detail) => wardFire(detail, false) };
