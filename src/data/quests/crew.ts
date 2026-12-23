/** Trupps der neuen Auftragsarten: wie überall zusammengestellt, nur heilt sich kein ohnehin zäher Gegner durch Treffer. Allein und mit wenig Schaden nähme dieser Kampf sonst kein Ende. */
import type { World } from '../../sim/World';
import { Enemies } from '../../sim/registry';
import { compose, waveBudget, type Spawn } from '../../sim/world/api';

export const crew = (w: World, depth: number, k: number, elites = 0): Spawn[] => compose(w, waveBudget(w, depth, k), depth, elites).map((s) => (s.elite?.includes('vampiric') && ['bruiser', 'tank'].includes(Enemies.get(s.id).role) ? { ...s, elite: [...new Set(s.elite.map((e) => (e === 'vampiric' ? ('frenzied' as const) : e)))] } : s));
