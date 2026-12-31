import type { EnvCtx, EnvModule } from './types';
import { SOLID } from '../../contracts/ids';
import { BorderKit, contours } from './borders/common';
import { buildForest } from './borders/forest';
import { buildCliffs } from './borders/cliff';
import { buildWalls } from './borders/walls';
import { buildRuins } from './borders/ruins';
import { buildWaterEdge } from './borders/water';
import { buildQuays, buildSills } from './borders/quay';
import { buildLavaEdge } from './borders/lava';
import { buildAbyss } from './borders/abyss';
import { buildHall, hallOf, hallTop } from './borders/hall';
import { sealEdges } from './borders/seal';
import { Cover } from './cover';
import { propY } from './field';
import { finishSteps, type Steps } from '../figures/core/tables';
import type { Placed } from './types';

export const createBorders = (env: EnvCtx): EnvModule => finishSteps(borderSteps(env));
/** Kleidet jede Füllung am Rand der begehbaren Fläche ein. Reine Platzierung (Stapel zeichnet propField), deterministisch aus map.seed. */
/** `sketch`: Überschlag für den Helfer, welche Modelle der Rand will. Er misst nicht, ob etwas passt, und bessert keine Lücken nach: So braucht er kein einziges Netz. */
export function* borderSteps(env: EnvCtx, sketch = false): Steps<EnvModule> {
  // Mitschrift dessen, was wirklich im Weg steht, damit am Ende keine gesperrte Kante leer bleibt
  const hall = hallOf(env), roof = hall ? hallTop(hall) : Infinity; let wild = true; // Landschaft (Ufersteine, Schilf …) hat hinter den Wänden eines Innenraums nichts zu suchen
  const cover = new Cover(env.map, env.field, env.theme, 5), seen: Placed[] = env.map.props.map((p) => ({ ...p, y: propY(env.field, p) })), c: EnvCtx = { ...env, place(p) { if (wild && p.z > roof) return; env.place(p); seen.push(p); } };
  const b = new BorderKit(c, hall, sketch), used = new Set<number>(); for (let i = 0; i < c.field.sd.length; i++) if (c.map.solid[i] && c.field.sd[i]! < 12) used.add(c.field.near[i]!);
  if (used.has(SOLID.forest)) { yield* buildForest(b); yield; } const all = contours(c, 0.08), inHall = (l: (typeof all)[number]) => l.pts[0]![1] > roof, lines = all.filter((l) => !inHall(l)); if (hall) { wild = false; buildHall(b, all.filter(inHall), hall); wild = true; } yield;
  if (used.has(SOLID.cliff)) { buildCliffs(b, lines); yield; } if (used.has(SOLID.wall)) { buildWalls(b, lines); yield; } if (used.has(SOLID.ruin)) { buildRuins(b, lines); yield; }
  if (used.has(SOLID.water)) { buildWaterEdge(b, lines, buildQuays(b, lines)); yield; } buildSills(b); if (used.has(SOLID.lava)) { buildLavaEdge(b, lines); yield; } if (used.has(SOLID.void)) { buildAbyss(b, lines); yield; }
  if (sketch) return { dispose() {} };
  // Was nur der Rand aufstellt, fragte eben zum ersten Mal nach seiner Datei. Ob sie bis hierher ankam, entschied sonst das Tempo des Aufbaus, und mit ihr, welche Lücken gleich gefüllt werden.
  if (env.files) yield* env.files(seen);
  // Erst jetzt braucht jemand die Mitschrift: Ihre Modelle entstehen einzeln, das ist der größte Brocken
  wild = false; for (const q of seen) { cover.add(q); yield; } sealEdges(b, all, cover); return { dispose() {} };
}
