/** Baupläne in Teilen: jeder Auftrag an jedem Schauplatz, siehe render.plans.test.ts */
import { it } from 'vitest';
import { questCases } from './overlap.maps';
import { check } from './plans.kit';

for (const i of [0, 1, 2, 3]) it(`Aufträge ${i + 1}/4`, () => check(questCases(7).filter((_, n) => n % 4 === i)), 240_000);
