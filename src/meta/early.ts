/** Alte Gebiete am frühen Morgen: ab wann man sie wählen kann. Gewählt wird am Portal über die Kennung `EARLY` anstelle eines Auftrags, so braucht der Raum keine neue Nachricht. */
import { STORY_REGIONS, type RegionId } from '../contracts/ids';
import type { WorldSave } from '../contracts/meta';
import { MORNING_READY } from '../data/stages';
import { Regions } from '../sim/registry';

export const EARLY = 'early';
/** Erst Albrecht und das Herz der Eclipse besiegen (ein Gast kann Albrecht früher begegnen), und im Gebiet selbst muss der Boss schon gefallen sein: Das Kapitel geht vor. */
export function earlyOpen(p: Pick<WorldSave, 'story'>, region: RegionId): boolean {
  if (!MORNING_READY || p.story.bosses.house_steward === undefined || p.story.bosses.eclipse_heart === undefined || !STORY_REGIONS.includes(region)) return false; const b = Regions.find(region)?.boss; return !!b && p.story.bosses[b] !== undefined;
}
