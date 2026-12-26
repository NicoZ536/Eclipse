/** Was zum Bezahlen fehlt und woher es kommt. Ohne DOM. */
import { RESOURCE_IDS, type ResourceId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { canAfford, costText, missing, type Cost } from '../../../meta/actions';

/** Wo es einen Stoff gibt. Gold, Essenz und Splitter fallen überall, der Rest nur in seinem Gebiet. */
const FROM: Record<ResourceId, string> = {
  gold: 'Gold bringt jede Expedition, und Corvin kauft dir Funde ab.', essence: 'Seelenessenz bekommst du, wenn du in der Schmiede Funde zerlegst.', shards: 'Eclipse-Splitter lassen Bosse fallen.',
  moonwood: 'Mondholz gibt es in den Verlorenen Wäldern.', valtherite: 'Valtherit gibt es in den Ruinen von Valtheris.', tidepearl: 'Gezeitenperlen gibt es im Versunkenen Heiligtum.', emberglass: 'Glutglas gibt es in den Aschelanden.', voidcore: 'Leerenkerne gibt es in der Zitadelle der Eclipse.', wintersilver: 'Wintersilber gibt es in der Frostkrone.', sunglass: 'Sonnenglas gibt es in der Wüste am Leuchtturm.', seaamber: 'Nebelbernstein gibt es im Nebelmeer.', bellbrass: 'Glockenmessing gibt es in der Unterstadt von Valtheris.', dawnamber: 'Morgenbernstein gibt es im Land im Morgen.',
};
const rarest = (ids: ResourceId[]) => ids.filter((r) => !['gold', 'essence'].includes(r)).at(-1) ?? ids.at(-1)!;
/** „940 Gold und 14 Mondholz“ */
export const listed = (c: Cost): string => costText(c).replace(/, ([^,]*)$/, ' und $1');
/** Was zum Bezahlen fehlt; `where` nennt dazu die Quelle des seltensten Stoffs */
export function lackText(p: ProfileSave, cost: Cost | null, where = true): string | null {
  if (!cost || canAfford(p, cost)) return null; const m = missing(p, cost), ids = RESOURCE_IDS.filter((r) => m[r]), rare = rarest(ids);
  return `Dir ${ids.length === 1 && m[ids[0]!] === 1 ? 'fehlt' : 'fehlen'} noch ${listed(m)}.${where ? ' ' + FROM[rare] : ''}`;
}
/** Kurz für eine Karte: höchstens zwei Posten */
export function lackShort(p: ProfileSave, cost: Cost | null): string | null {
  if (!cost || canAfford(p, cost)) return null; const m = missing(p, cost), ids = RESOURCE_IDS.filter((r) => m[r]); return ids.length < 3 ? lackText(p, cost, false) : `Dir fehlen noch ${costText({ [ids[0]!]: m[ids[0]!] })} und anderes Material.`;
}
/** Nur die Quelle, wenn die Mengen schon daneben stehen */
export const lackHint = (p: ProfileSave, cost: Cost): string | null => (canAfford(p, cost) ? null : `Dir fehlt noch Material. ${FROM[rarest(RESOURCE_IDS.filter((r) => (cost[r] ?? 0) > p.resources[r]))]}`);
