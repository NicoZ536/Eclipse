/** Regionale Gegner und Trainingspuppe. Aufbau je Region in eigenen Dateien enemies_b_*.ts. */
import type { Builder } from './index';
import { ruinArcher } from './enemies_b_archer';
import { ashShaman, emberFiend } from './enemies_b_ash';
import { eclipseAcolyte } from './enemies_b_eclipse';
import { drowned, tidePriest } from './enemies_b_tide';
import { thornBeast, trainingDummy } from './enemies_b_woods';

export const ENEMIES_B: Record<string, Builder> = {
  thorn_beast: (_look, detail) => thornBeast(detail),
  ruin_archer: (_look, detail) => ruinArcher(detail),
  drowned: (_look, detail) => drowned(detail),
  tide_priest: (_look, detail) => tidePriest(detail),
  ember_fiend: (_look, detail) => emberFiend(detail),
  ash_shaman: (_look, detail) => ashShaman(detail),
  eclipse_acolyte: (_look, detail) => eclipseAcolyte(detail),
  training_dummy: (_look, detail) => trainingDummy(detail),
};
