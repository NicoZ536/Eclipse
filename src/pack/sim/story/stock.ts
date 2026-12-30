/** Geltender Stand der vier Abschnitte der Geschichte. Sie verweisen aufeinander (Kapitel nennen Aufträge, Aufträge Gebiete), darum setzt ./book sie immer gemeinsam. */
import { type CampaignData, shape as campaign } from '../../shape/campaign';
import { type DialogueData, shape as dialogue } from '../../shape/dialogue';
import { type QuestsData, shape as quests } from '../../shape/quests';
import { type RegionsData, shape as regions } from '../../shape/regions';

export interface Stock { regions: Readonly<RegionsData>; quests: Readonly<QuestsData>; dialogue: Readonly<DialogueData>; campaign: Readonly<CampaignData>; /** zählt jedes Eintragen; wer Gerechnetes merkt, vergleicht damit */ stamp: number }
export const stock: Stock = { regions: regions.empty(), quests: quests.empty(), dialogue: dialogue.empty(), campaign: campaign.empty(), stamp: 0 };
