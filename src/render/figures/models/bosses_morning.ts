/** Bosse im Land im Morgen: Mechthild, die Weberin, und Albrecht, der Haushofmeister. */
import type { Builder } from './index';
import { houseSteward } from './bosses_morning_steward';
import { clothWeaver } from './bosses_morning_weaver';
export const BOSSES_MORNING: Record<string, Builder> = { cloth_weaver: (_l, d) => clothWeaver(d), house_steward: (_l, d) => houseSteward(d), npc_albrecht: (_l, d) => houseSteward(d, true) };
