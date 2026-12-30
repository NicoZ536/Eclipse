/**
 * Was ein Spieler schon kennen darf: Nebengebiete erzählen von Dingen, die erst die Haupthandlung enthüllt (Linns Tod, das Ende der Nacht). Bis das Herz der Eclipse
 * besiegt ist, stehen sie darum nirgends: nicht auf der Karte, nicht im Archiv, Handbuch oder unter den Zielen. Wer als Gast schon dort war, sieht, was er kennt.
 */
import { EXPEDITION_REGIONS, type DifficultyId, type RegionId } from '../contracts/ids';
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import { LANDS, landFlag } from '../data/lands';
import { REGION_GATE } from '../data/regions';
import { findSpecial } from '../data/specials';
import { Regions } from '../sim/registry';

type Known = Pick<ProfileSave, 'story'>;
export const storyDone = (p: Known): boolean => !!p.story.bosses.eclipse_heart;
/** Auf welchem Grad ist das Gebiet geschafft? Eigene Gebiete kennen keinen Grad */ export const wonOn = (p: Known, r: RegionId): DifficultyId | undefined => { if (LANDS.has(r)) return p.story.flags[landFlag(r)] ? 'wanderer' : undefined; const b = Regions.find(r)?.boss; return b ? p.story.bosses[b] : undefined; };
export function regionKnown(p: Known, r: RegionId): boolean { if (LANDS.has(r)) return true; const boss = Regions.find(r)?.boss; return !REGION_GATE[r] || storyDone(p) || p.story.unlockedRegions.includes(r) || (!!boss && !!p.story.bosses[boss]); }
export const knownRegions = (p: Known): RegionId[] => EXPEDITION_REGIONS.filter((r) => regionKnown(p, r));
/** Werkzeuge aus Nebengebieten stehen erst in den Listen, wenn man davon wissen kann */
export function specialShown(p: Known, c: Pick<CharacterSave, 'unlockedAbilities'>, id: string): boolean { const boss = findSpecial(id)?.needs; return !boss || storyDone(p) || !!p.story.bosses[boss] || c.unlockedAbilities.includes(id); }
