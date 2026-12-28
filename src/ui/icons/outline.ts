/** Flächen eines Stücks, dessen Form aus einer Modelldatei kommt. Die Umrisse liegen nach Art getrennt und kommen erst, wenn ein Zeichen daraus gebraucht wird. */
import { Late } from '../../core/late';
import { findBase } from '../../data/items';
import { OUTLINE_KINDS, outlineKind, unstepped, type OutlineKind, type Outlines } from '../../data/items/looks/outlines';
import type { P2 } from '../../data/items/looks/solids';
import { IMPORTED } from '../../render/imported/table';
import type { Shape } from './trace';

const late = (name: string, load: () => Promise<{ default: unknown }>) => new Late(`Umrisse: ${name}`, async () => (await load()).default as Outlines);
export const gearShapes: Record<OutlineKind, Late<Outlines>> = {
  weapons: late('Waffen', () => import('../../data/items/looks/outlines/weapons.json')), offhands: late('Nebenhand', () => import('../../data/items/looks/outlines/offhands.json')),
  armor: late('Rüstung', () => import('../../data/items/looks/outlines/armor.json')), jewels: late('Schmuck', () => import('../../data/items/looks/outlines/jewels.json')),
};
/** Alle Arten; für Werkzeuge und Tests */
export const allShapes = () => Promise.all(OUTLINE_KINDS.map((k) => gearShapes[k].whole()));

/** Umrisse, aus denen das Zeichen entsteht; `null` = es kommt aus dem Bauplan */
function shapesFor(id: string): Late<Outlines> | null { const slot = id in IMPORTED.items ? findBase(id)?.slot : undefined; return slot ? gearShapes[outlineKind(slot)] : null; }
/** Steht fest, wie das Stück gezeichnet wird? Bis dahin vertritt der Bauplan das Modell. */
export function settled(id: string): boolean { const shapes = shapesFor(id); return !shapes || !!shapes.now; }

/** Holt die Arten dieser Stücke voraus, damit das Gepäck beim ersten Öffnen nicht wartet */
export function fetchShapes(ids: Iterable<string>): void { for (const shapes of new Set([...ids].map(shapesFor))) shapes?.fetch(); }

/** Wartende Zeichen je Art */
const waiting = new Map<Late<Outlines>, { draw: Map<string, () => void>; /** schon aus dem Bauplan gezeichnet */ planned: Set<string> }>();
const POLL = 60, POLL_LATE = 1000;
function look(shapes: Late<Outlines>) {
  const list = waiting.get(shapes)!; shapes.fetch();
  if (shapes.now) { waiting.delete(shapes); for (const draw of list.draw.values()) draw(); return; }
  if (shapes.failed) for (const [id, draw] of list.draw) if (!list.planned.has(id)) { list.planned.add(id); draw(); }
  setTimeout(look, shapes.failed ? POLL_LATE : POLL, shapes);
}
/** Zeichnet, sobald die Umrisse da sind, meist also sofort. Bleiben sie aus, erscheint erst der Bauplan und später von selbst das Richtige. */
export function whenSettled(id: string, draw: () => void): void {
  const shapes = shapesFor(id); if (!shapes || shapes.now) return draw();
  const list = waiting.get(shapes); if (list) { list.draw.set(id, draw); return; }
  waiting.set(shapes, { draw: new Map([[id, draw]]), planned: new Set() }); look(shapes);
}

const points = (steps: readonly number[]): P2[] => { const flat = unstepped(steps); return Array.from({ length: flat.length / 2 }, (_, i): P2 => [flat[i * 2]! / 1000, flat[i * 2 + 1]! / 1000]); };
export function outlined(id: string, part: '' | '#side' = ''): Shape[] | undefined {
  const list = shapesFor(id)?.now?.[IMPORTED.items[id + part] ?? ''];
  return list?.map((o) => ({ pts: points(o.pts), m: o.m, z: o.z / 1000, ...(o.c ? { c: o.c } : {}), ...(o.hole ? { hole: points(o.hole) } : {}), ...(o.more ? { more: o.more.map(points) } : {}), ...(o.halves ? { halves: [points(o.halves[0]), points(o.halves[1])] as [P2[], P2[]] } : {}) }));
}
