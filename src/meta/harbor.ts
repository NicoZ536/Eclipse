/** Einkauf im Hafen: Boot ausbauen, Mahlzeit bestellen. Beides steht als Flag in der Geschichte des Spielstands. */
import type { MetaAction, ProfileSave } from '../contracts/meta';
import { BOAT_STEPS, MEALS, boatFlag, boatLevel, harborOpen, mealFlag, mealOf, mealPrice, type Meal } from '../data/harbor';
import { SEA } from '../data/stages';
import { done, fail, pay, type Cost } from './common';

const has = (p: ProfileSave) => (f: string) => !!p.story.flags[f];
export interface HarborView { level: number; /** Preis des nächsten Ausbaus; null = fertig */ cost: Cost | null; meal: Meal | null; mealCost: Cost }
export const harborView = (p: ProfileSave): HarborView => { const level = boatLevel(has(p)); return { level, cost: SEA.boat[level] ?? null, meal: mealOf(has(p)) ?? null, mealCost: mealPrice() }; };
export const upgradeBoat = (): MetaAction => (p) => {
  if (!harborOpen(has(p))) return fail('Der Hafen ist noch leer.'); const { level, cost } = harborView(p); if (!cost) return fail('Euer Boot ist fertig ausgebaut.');
  const no = pay(p, cost); if (no) return no; p.story.flags[boatFlag(level + 1)] = 1; return done(`Eingebaut: ${BOAT_STEPS[level]!.name}`);
};
export const orderMeal = (id: string): MetaAction => (p) => {
  const m = MEALS.find((x) => x.id === id); if (!harborOpen(has(p)) || !m) return fail('Der Hafen ist noch leer.'); if (mealOf(has(p))?.id === id) return fail(`${m.name} steht schon für euch bereit.`);
  const no = pay(p, mealPrice()); if (no) return no; clearMeal(p); p.story.flags[mealFlag(id)] = 1; return done(`${m.name} ist bestellt. Guten Appetit!`);
};
/** Nach der Expedition ist aufgegessen. */
export function clearMeal(p: Pick<ProfileSave, 'story'>) { for (const m of MEALS) delete p.story.flags[mealFlag(m.id)]; }
