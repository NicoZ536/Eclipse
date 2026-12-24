/**
 * Was ein Spieler schon kennen darf: Nebengebiete erzählen von Dingen, die erst die Haupthandlung enthüllt (Linns Tod, das Ende der Nacht). Bis das Herz der Eclipse
 * besiegt ist, stehen sie darum nirgends: nicht auf der Karte, nicht im Archiv, Handbuch oder unter den Zielen. Wer als Gast schon dort war, sieht, was er kennt.
 */
import { EXPEDITION_REGIONS, type RegionId } from '../contracts/ids';
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import { REGION_GATE } from '../data/regions';
import { findSpecial } from '../data/specials';
import { Regions } from '../sim/registry';

type Known = Pick<ProfileSave, 'story'>;
export const storyDone = (p: Known): boolean => !!p.story.bosses.eclipse_heart;
export function regionKnown(p: Known, r: RegionId): boolean { const boss = Regions.find(r)?.boss; return !REGION_GATE[r] || storyDone(p) || p.story.unlockedRegions.includes(r) || (!!boss && !!p.story.bosses[boss]); }
export const knownRegions = (p: Known): RegionId[] => EXPEDITION_REGIONS.filter((r) => regionKnown(p, r));
/** Werkzeuge aus Nebengebieten stehen erst in den Listen, wenn man davon wissen kann */
export function specialShown(p: Known, c: Pick<CharacterSave, 'unlockedAbilities'>, id: string): boolean { const boss = findSpecial(id)?.needs; return !boss || storyDone(p) || !!p.story.bosses[boss] || c.unlockedAbilities.includes(id); }
