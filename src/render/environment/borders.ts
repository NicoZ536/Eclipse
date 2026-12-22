import type { EnvCtx, EnvModule } from './types';
import { SOLID } from '../../contracts/ids';
import { BorderKit, contours } from './borders/common';
import { buildForest } from './borders/forest';
import { buildCliffs } from './borders/cliff';
import { buildWalls } from './borders/walls';
import { buildRuins } from './borders/ruins';
import { buildWaterEdge } from './borders/water';
import { buildLavaEdge } from './borders/lava';
import { buildAbyss } from './borders/abyss';

/** Kleidet jede Füllung am Rand der begehbaren Fläche ein. Reine Platzierung (Stapel zeichnet propField), deterministisch aus map.seed. */
export function createBorders(c: EnvCtx): EnvModule {
  const b = new BorderKit(c), used = new Set<number>(); for (let i = 0; i < c.field.sd.length; i++) if (c.map.solid[i] && c.field.sd[i]! < 12) used.add(c.field.near[i]!);
  if (used.has(SOLID.forest)) buildForest(b); if (used.size === 1 && used.has(SOLID.forest)) return { dispose() {} };
  const lines = contours(c, 0.08);
  if (used.has(SOLID.cliff)) buildCliffs(b, lines); if (used.has(SOLID.wall)) buildWalls(b, lines); if (used.has(SOLID.ruin)) buildRuins(b, lines);
  if (used.has(SOLID.water)) buildWaterEdge(b, lines); if (used.has(SOLID.lava)) buildLavaEdge(b, lines); if (used.has(SOLID.void)) buildAbyss(b, lines);
  return { dispose() {} };
}
