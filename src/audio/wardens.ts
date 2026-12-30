/** Klangliche Verwandtschaft der Wärter hinter den vereisten Türen der Hauptleute und der Leute vom Nebelmeer: Jeder leiht sich vorerst Stimme und Körper eines vorhandenen Bosses. */
import { CAPTAIN_IDS, SMITH_IDS, SEA_BOSS_IDS, WARDEN_IDS, type BossId, type CaptainId, type SmithId, type SeaBossId, type WardenId } from '../contracts/ids';
type Lender = WardenId | CaptainId | SmithId | SeaBossId | 'fleet_captain';
/** Alle, die leihen; der Platz gibt jedem eine eigene Tonhöhe */ export const LENDERS: Lender[] = [...WARDEN_IDS, ...CAPTAIN_IDS, ...SMITH_IDS, ...SEA_BOSS_IDS, 'fleet_captain'];
type Kin = 'fallen_guardian' | 'drowned_oracle' | 'ash_tyrant' | 'hollow_stag';
export const KIN: Record<Lender, Kin> = {
  mill_warden: 'fallen_guardian', lodge_warden: 'hollow_stag', archive_warden: 'drowned_oracle', belfry_warden: 'fallen_guardian',
  bath_warden: 'drowned_oracle', boat_warden: 'fallen_guardian', forge_warden: 'ash_tyrant', kiln_warden: 'ash_tyrant',
  cap_houndmaster: 'hollow_stag', cap_banner: 'drowned_oracle', cap_shield: 'fallen_guardian', cap_drummer: 'fallen_guardian', cap_ferryman: 'drowned_oracle', cap_surgeon: 'ash_tyrant',
  cap_powder: 'drowned_oracle', cap_chainer: 'fallen_guardian', cap_watcher: 'drowned_oracle', cap_twins: 'ash_tyrant', cap_quarter: 'fallen_guardian',
  chain_daughter: 'drowned_oracle', chain_father: 'ash_tyrant',
  net_master: 'fallen_guardian', fog_ringer: 'drowned_oracle', wreck_bosun: 'ash_tyrant', fleet_captain: 'drowned_oracle',
};
/** Eintrag je Wärter, abgeleitet vom Verwandten */
export const byKin = <T>(of: (kin: Kin, id: Lender) => T) => Object.fromEntries(LENDERS.map((id) => [id, of(KIN[id], id)])) as Record<Lender, T>;

/** Eigene Bosse aus dem Editor → Boss des Spiels, dessen Körper und Kampfplatz sie leihen (./standIns). */
const BODY = new Map<string, BossId>();
export const lendBody = (id: string, as: BossId): void => { BODY.set(id, as); };
/** Schlüssel für alle Tabellen je Boss: Ein eigener Boss steht in keiner davon. */
export const bodyOf = (id: BossId): BossId => BODY.get(id) ?? (id.startsWith('x_') ? 'fallen_guardian' : id);
