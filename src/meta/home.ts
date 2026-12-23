/** Wie weit die Zuflucht aufgelebt ist: Zahl der Kapitel, deren Boss der Reihe nach besiegt ist (0–5). Was dann einzieht, steht in sim/world/gen/hub_life. */
import { EXPEDITION_REGIONS } from '../contracts/ids';
import type { WorldSave } from '../contracts/meta';
import type { MapSpec } from '../contracts/sim';
import { Regions } from '../sim/registry';

export function homeLife(p: Pick<WorldSave, 'story'>): number {
  let n = 0; for (const r of EXPEDITION_REGIONS) { const b = Regions.find(r)?.boss; if (!b || p.story.bosses[b] === undefined) break; n++; } return n;
}
/** Dieselbe Zuflucht mit dem Stand dieses Betrachters. Körper und Objekte bleiben gleich, darum darf im Raum jedes Gerät seinen eigenen einsetzen. */
export const ownHome = ({ dawn, ...spec }: MapSpec, p: Pick<WorldSave, 'story'>): MapSpec => (spec.regionId === 'hub' && !spec.scene ? { ...spec, ...homeOf(p) } : { ...spec, ...(dawn ? { dawn } : {}) });
/** Stand der Zuflucht für ihre Karte: Kapitel und, nach dem Sieg über das Herz der Eclipse, das Tageslicht */
export const homeOf = (p: Pick<WorldSave, 'story'>): Pick<MapSpec, 'life' | 'dawn'> => ({ life: homeLife(p), ...(p.story.bosses.eclipse_heart ? { dawn: true as const } : {}) });
