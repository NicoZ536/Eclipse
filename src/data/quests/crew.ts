/**
 * Trupps aller Auftragsarten: zusammengestellt wie überall, nur heilt sich kein ohnehin zäher Gegner durch Treffer. Allein und mit wenig Schaden nähme
 * dieser Kampf sonst kein Ende. Gruppen treffen in Aufträgen auf kleinere Trupps (`aid` in sim/party.ts).
 */
import type { World } from '../../sim/World';
import { Enemies, Regions } from '../../sim/registry';
import { compose, healOrb, waveBudget, type Spawn } from '../../sim/world/api';

/** Heilung zwischen zwei Wellen, nur für Gruppen: Allein heilt der Begleiter. */
export const breather = (w: World, at: { x: number; z: number }) => { if (w.players.length > 1) healOrb(w, at.x, at.z, 0.25); };
/** Höchstens ein Heiler und ein Beschwörer je Welle: Mehrere halten sich gegenseitig am Leben, und bei den zäheren Gegnern der Aufträge käme man allein nicht dagegen an. Wer zu viel ist, wird durch den häufigsten Gegner des Gebiets ersetzt. */
const kindOf = (id: Spawn['id']): 'heal' | 'call' | null => (Enemies.get(id).role === 'support' ? 'heal' : id === 'mist_witch' /* ruft Schattlinge */ ? 'call' : null);
function thin(w: World, l: Spawn[]): Spawn[] {
  const plain = Regions.get(w.state.spec.regionId).enemies.reduce((a, b) => (b.w > a.w ? b : a)).id, seen = new Set<string>();
  return l.map((s) => { const kind = kindOf(s.id); if (!kind) return s; if (!seen.has(kind)) { seen.add(kind); return s; } return { ...s, id: plain }; });
}
export const crew = (w: World, depth: number, k: number, elites = 0): Spawn[] => thin(w, compose(w, waveBudget(w, depth, k), depth, elites)).map((s) => (s.elite?.includes('vampiric') && ['bruiser', 'tank'].includes(Enemies.get(s.id).role) ? { ...s, elite: [...new Set(s.elite.map((e) => (e === 'vampiric' ? ('frenzied' as const) : e)))] } : s));
