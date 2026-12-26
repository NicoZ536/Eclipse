/** Flächen eines Stücks, dessen Form aus einer Modelldatei kommt. Die Umrisse kommen erst mit der ersten Karte nach, der Titel braucht keine. */
import { Late } from '../../core/late';
import type { P2 } from '../../data/items/looks/solids';
import { IMPORTED } from '../../render/imported/table';
import type { Shape } from './trace';

export const gearShapes = new Late('Umrisse der Ausrüstung', () => import('../../data/items/looks/outlines'));
/** Steht fest, wie das Stück gezeichnet wird? Bis dahin vertritt der Bauplan das Modell. */
export const settled = (id: string): boolean => !!gearShapes.now || !(id in IMPORTED.items);

const points = (flat: readonly number[]): P2[] => Array.from({ length: flat.length / 2 }, (_, i): P2 => [flat[i * 2]! / 1000, flat[i * 2 + 1]! / 1000]);
export function outlined(id: string, part: '' | '#side' = ''): Shape[] | undefined {
  const list = gearShapes.now?.OUTLINES[IMPORTED.items[id + part] ?? ''];
  return list?.map((o) => ({ pts: points(o.pts), m: o.m, z: o.z / 1000, ...(o.c ? { c: o.c } : {}), ...(o.hole ? { hole: points(o.hole) } : {}), ...(o.halves ? { halves: [points(o.halves[0]), points(o.halves[1])] as [P2[], P2[]] } : {}) }));
}
