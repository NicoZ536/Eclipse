/**
 * Trupps aller Auftragsarten: zusammengestellt wie überall, nur heilt sich kein ohnehin zäher Gegner durch Treffer. Allein und mit wenig Schaden nähme
 * dieser Kampf sonst kein Ende. Gruppen treffen in Aufträgen auf kleinere Trupps (`aid` in sim/party.ts).
 */
import type { World } from '../../sim/World';
import { Enemies } from '../../sim/registry';
import { tended } from '../../sim/party';
import { compose, healOrb, waveBudget, type Spawn } from '../../sim/world/api';

/** Heilung zwischen zwei Wellen. Allein mit der Heilerin besorgt sie das; die übrigen Begleiter heilen niemanden, und ohne diese Hilfe fielen Held und Begleiter, sobald die Tränke leer waren. */
export const breather = (w: World, at: { x: number; z: number }) => { if (w.players.length > 1 || !tended(w)) healOrb(w, at.x, at.z, 0.25); };
export const crew = (w: World, depth: number, k: number, elites = 0): Spawn[] => compose(w, waveBudget(w, depth, k), depth, elites).map((s) => (s.elite?.includes('vampiric') && ['bruiser', 'tank'].includes(Enemies.get(s.id).role) ? { ...s, elite: [...new Set(s.elite.map((e) => (e === 'vampiric' ? ('frenzied' as const) : e)))] } : s));
