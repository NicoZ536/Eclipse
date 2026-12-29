/** Räume der fünf Schritte des letzten Kapitels und des Wegs zu Albrecht: alle von Hand gesetzt. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/morninglandPlans.ts. */
import type { ValeLook } from './morningland_kit';
import { LOOMS, TRAIL, WITNESS } from './morningland_orte1';
import { ALBRECHT, BELL, LANTERN } from './morningland_orte2';

export const STORY: Record<string, ValeLook> = { morning_trail: TRAIL, morning_looms: LOOMS, morning_witness: WITNESS, morning_bell: BELL, morning_lantern: LANTERN, morning_albrecht: ALBRECHT };
