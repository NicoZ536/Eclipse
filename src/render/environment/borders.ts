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
import { sealEdges } from './borders/seal';
import { Cover } from './cover';
import { propY } from './field';
import { finishSteps, type Steps } from '../figures/core/tables';
import type { Placed } from './types';

export const createBorders = (env: EnvCtx): EnvModule => finishSteps(borderSteps(env));
/** Kleidet jede Füllung am Rand der begehbaren Fläche ein. Reine Platzierung (Stapel zeichnet propField), deterministisch aus map.seed. */
export function* borderSteps(env: EnvCtx): Steps<EnvModule> {
  // Mitschrift dessen, was wirklich im Weg steht, damit am Ende keine gesperrte Kante leer bleibt
  const cover = new Cover(env.map, env.field, env.theme, 5), seen: Placed[] = env.map.props.map((p) => ({ ...p, y: propY(env.field, p) })), c: EnvCtx = { ...env, place(p) { env.place(p); seen.push(p); } };
  const b = new BorderKit(c), used = new Set<number>(); for (let i = 0; i < c.field.sd.length; i++) if (c.map.solid[i] && c.field.sd[i]! < 12) used.add(c.field.near[i]!);
  if (used.has(SOLID.forest)) { buildForest(b); yield; } const lines = contours(c, 0.08); yield;
  if (used.has(SOLID.cliff)) { buildCliffs(b, lines); yield; } if (used.has(SOLID.wall)) { buildWalls(b, lines); yield; } if (used.has(SOLID.ruin)) { buildRuins(b, lines); yield; }
  if (used.has(SOLID.water)) { buildWaterEdge(b, lines); yield; } if (used.has(SOLID.lava)) { buildLavaEdge(b, lines); yield; } if (used.has(SOLID.void)) { buildAbyss(b, lines); yield; }
  // Erst jetzt braucht jemand die Mitschrift: Ihre Modelle entstehen einzeln, das ist der größte Brocken
  for (const q of seen) { cover.add(q); yield; } sealEdges(b, lines, cover); return { dispose() {} };
}
