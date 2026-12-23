/** Klangliche Verwandtschaft der Wärter hinter den vereisten Türen: Jeder leiht sich vorerst Stimme und Körper eines vorhandenen Bosses. */
import { WARDEN_IDS, type WardenId } from '../contracts/ids';
type Kin = 'fallen_guardian' | 'drowned_oracle' | 'ash_tyrant' | 'hollow_stag';
export const KIN: Record<WardenId, Kin> = {
  mill_warden: 'fallen_guardian', lodge_warden: 'hollow_stag', archive_warden: 'drowned_oracle', belfry_warden: 'fallen_guardian',
  bath_warden: 'drowned_oracle', boat_warden: 'fallen_guardian', forge_warden: 'ash_tyrant', kiln_warden: 'ash_tyrant',
};
/** Eintrag je Wärter, abgeleitet vom Verwandten */
export const byKin = <T>(of: (kin: Kin, id: WardenId) => T) => Object.fromEntries(WARDEN_IDS.map((id) => [id, of(KIN[id], id)])) as Record<WardenId, T>;
