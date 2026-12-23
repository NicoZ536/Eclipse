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
import { buildHall, hallOf, hallTop } from './borders/hall';
import { sealEdges } from './borders/seal';
import { Cover } from './cover';
import { propY } from './field';

/** Kleidet jede Füllung am Rand der begehbaren Fläche ein. Reine Platzierung (Stapel zeichnet propField), deterministisch aus map.seed. */
export function createBorders(env: EnvCtx): EnvModule {
  // Mitschrift dessen, was wirklich im Weg steht, damit am Ende keine gesperrte Kante leer bleibt
  const hall = hallOf(env), roof = hall ? hallTop(hall) : Infinity; let wild = true; // Landschaft (Ufersteine, Schilf …) hat hinter den Wänden eines Innenraums nichts zu suchen
  const cover = new Cover(env.map, env.field, env.theme, 5), c: EnvCtx = { ...env, place(p) { if (wild && p.z > roof) return; env.place(p); cover.add(p); } }; for (const p of env.map.props) cover.add({ ...p, y: propY(env.field, p) });
  const b = new BorderKit(c, hall), used = new Set<number>(); for (let i = 0; i < c.field.sd.length; i++) if (c.map.solid[i] && c.field.sd[i]! < 12) used.add(c.field.near[i]!);
  if (used.has(SOLID.forest)) buildForest(b); const all = contours(c, 0.08), inHall = (l: (typeof all)[number]) => l.pts[0]![1] > roof, lines = all.filter((l) => !inHall(l)); if (hall) { wild = false; buildHall(b, all.filter(inHall), hall); wild = true; }
  if (used.has(SOLID.cliff)) buildCliffs(b, lines); if (used.has(SOLID.wall)) buildWalls(b, lines); if (used.has(SOLID.ruin)) buildRuins(b, lines);
  if (used.has(SOLID.water)) buildWaterEdge(b, lines); if (used.has(SOLID.lava)) buildLavaEdge(b, lines); if (used.has(SOLID.void)) buildAbyss(b, lines);
  wild = false; sealEdges(b, all, cover); return { dispose() {} };
}
