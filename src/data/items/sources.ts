/** Fundorte: Wo ein Stück herkommt, entscheidet, wo es fällt. Stücke ohne Angabe gibt es überall. */
import type { BossId, MiniBossId, RegionId } from '../../contracts/ids';

export type Region = Exclude<RegionId, 'hub'>;
export type Source = Region | Exclude<BossId, MiniBossId> | /** Wärter hinter vereisten Türen */ 'doors' | 'chest' | 'market' | /** gut ausgebauter Händler (ab Stufe 2) */ 'market2' | 'smithy' | /** Schmiede ab Stufe 2 */ 'smithy2';
export const SOURCE_TEXT: Record<Source, string> = {
  woods: 'Aus den Verlorenen Wäldern', valtheris: 'Aus den Ruinen von Valtheris', sanctum: 'Aus dem Versunkenen Heiligtum', ashlands: 'Aus den Aschelanden', citadel: 'Aus der Zitadelle der Eclipse', frostcrown: 'Aus der Frostkrone', lightsands: 'Aus der Wüste am Leuchtturm', skychain: 'Von der Kette der Sonne', mistsea: 'Vom Nebelmeer', morningland: 'Aus dem Land im Morgen',
  hollow_stag: 'Beute des Hohlen Hirsches', fallen_guardian: 'Beute des Gefallenen Wächters', drowned_oracle: 'Beute des Ertrunkenen Orakels', ash_tyrant: 'Beute des Aschefürsten', eclipse_heart: 'Beute des Herzens der Eclipse', frost_nurse: 'Beute von Edda, der Amme', light_keeper: 'Beute von Nesrin, der Lichtwärterin', fleet_captain: 'Beute von Kapitänin Runa', house_steward: 'Beute von Albrecht, dem Haushofmeister', doors: 'Hinter vereisten Türen',
  chest: 'Aus Truhen', market: 'Ware des Händlers', market2: 'Seltene Ware des Händlers', smithy: 'Aus Brannocs Schmiede', smithy2: 'Brannocs Meisterarbeit',
};
/** Ab diesem Gegenstandslevel erscheint ein Stück von dort */
export const SOURCE_LEVEL: Record<Source, number> = { woods: 1, hollow_stag: 2, valtheris: 5, fallen_guardian: 6, sanctum: 9, drowned_oracle: 10, ashlands: 13, ash_tyrant: 14, citadel: 17, eclipse_heart: 18, frostcrown: 21, frost_nurse: 22, lightsands: 23, light_keeper: 24, skychain: 22, mistsea: 22, fleet_captain: 23, morningland: 24, house_steward: 25, doors: 21, chest: 3, market: 2, market2: 10, smithy: 2, smithy2: 10 };
/** Gesamtmenge der Grundwerte gegenüber dem alten Bestand: Was weiter hinten liegt, ist etwas besser */
export const SOURCE_WORTH: Record<Source, number> = { woods: 1, hollow_stag: 1.01, valtheris: 1.015, fallen_guardian: 1.025, sanctum: 1.03, drowned_oracle: 1.04, ashlands: 1.045, ash_tyrant: 1.05, citadel: 1.06, eclipse_heart: 1.06, frostcrown: 1.06, frost_nurse: 1.06, lightsands: 1.06, light_keeper: 1.06, skychain: 1.06, mistsea: 1.06, fleet_captain: 1.06, morningland: 1.06, house_steward: 1.06, doors: 1.06, chest: 1.01, market: 1, market2: 1.03, smithy: 1.01, smithy2: 1.04 };
/** So viel häufiger fällt ein Stück an seinem Fundort als eines, das es überall gibt. Bosse und Truhen heben ihre eigenen Stücke hervor. */
export const SOURCE_PULL: Record<Source, number> = { woods: 2, valtheris: 2, sanctum: 2, ashlands: 2, citadel: 2, hollow_stag: 9, fallen_guardian: 9, drowned_oracle: 9, ash_tyrant: 9, eclipse_heart: 9, frostcrown: 2, frost_nurse: 9, lightsands: 2, light_keeper: 9, skychain: 2, mistsea: 2, fleet_captain: 9, morningland: 2, house_steward: 9, doors: 9, chest: 3, market: 2, market2: 3, smithy: 2, smithy2: 3 };
