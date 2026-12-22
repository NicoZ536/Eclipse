/** Zuordnung ID → Modellbau. Modelle entstehen bei Bedarf und werden je Variante geteilt. */
import type { FigureLook } from '../../../contracts/sim';
import type { FigureModel } from '../model';
import { guardian } from './guardian';

export type Builder = (look: FigureLook, detail: number) => FigureModel;
export const HERO_MODELS: Record<string, Builder> = { guardian };
export const MODELS: Record<string, Builder> = {};
