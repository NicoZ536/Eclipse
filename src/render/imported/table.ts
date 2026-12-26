/**
 * Schalttafel für Modelle aus dem 3D-Generator: Kennung im Spiel → Datei in `data/` (ohne Endung). Wer hier steht, erscheint neu; wer gelöscht wird, sieht wieder aus wie bisher.
 * Die bisherigen Modelle bleiben im Programm: Fehlt eine Datei oder scheitert das Laden, erscheinen sie von selbst. Anleitung: docs/NEUGESTALTUNG.md, „Ein Modell einbauen“.
 */
export type ImportedKind = 'figures' | 'items' | 'props';
export type ImportedTable = Record<ImportedKind, Record<string, string>>;
export const IMPORTED: ImportedTable = {
  /** Figuren-ID; `guardian@3` gilt ab Rüstungsstufe 3. Waffe und angelegte Ausrüstung eines Helden zeichnet weiter das Spiel. */
  figures: {
    anchor_hauler: 'anchor_hauler', archive_warden: 'archive_warden', ash_shaman: 'ash_shaman', ash_tyrant: 'ash_tyrant', bath_warden: 'bath_warden',
    beam_carrier: 'beam_carrier', belfry_warden: 'belfry_warden', bell_bearer: 'bell_bearer', bell_footman: 'bell_footman', boat_warden: 'boat_warden',
    candle_snuffer: 'candle_snuffer', cap_banner: 'cap_banner', cap_chainer: 'cap_chainer', cap_drummer: 'cap_drummer', cap_ferryman: 'cap_ferryman',
    cap_houndmaster: 'cap_houndmaster', cap_powder: 'cap_powder', cap_quarter: 'cap_quarter', cap_shield: 'cap_shield', cap_surgeon: 'cap_surgeon',
    cap_twins: 'cap_twins', cap_watcher: 'cap_watcher', cellar_dweller: 'cellar_dweller', chain_daughter: 'chain_daughter', chain_father: 'chain_father',
    chain_marshal: 'chain_marshal', chain_master: 'chain_master', chain_smith: 'chain_smith', cloth_weaver: 'cloth_weaver', colossus: 'colossus',
    councilman: 'councilman', crown_archer: 'crown_archer', cursed_knight: 'cursed_knight', drowned: 'drowned', dune_walker: 'dune_walker',
    eclipse_acolyte: 'eclipse_acolyte', ember_fiend: 'ember_fiend', fallen_guardian: 'fallen_guardian', fleet_captain: 'fleet_captain', fog_ringer: 'fog_ringer',
    fog_singer: 'fog_singer', forge_warden: 'forge_warden', frost_nurse: 'frost_nurse', frost_weaver: 'frost_weaver', glacier: 'glacier', high_priest: 'high_priest',
    house_steward: 'house_steward', kiln_warden: 'kiln_warden', light_keeper: 'light_keeper', lodge_warden: 'lodge_warden', lost: 'lost', lure_fisher: 'lure_fisher',
    mill_warden: 'mill_warden', mirror_bearer: 'mirror_bearer', mist_witch: 'mist_witch', net_master: 'net_master', npc_arnulf: 'npc_arnulf',
    npc_brannoc: 'npc_brannoc', npc_corvin: 'npc_corvin', npc_frauke: 'npc_frauke', npc_guest_archive: 'npc_guest_archive', npc_guest_bath: 'npc_guest_bath',
    npc_guest_belfry: 'npc_guest_belfry', npc_guest_boathouse: 'npc_guest_boathouse', npc_guest_chainforge: 'npc_guest_chainforge', npc_guest_kiln: 'npc_guest_kiln',
    npc_guest_lodge: 'npc_guest_lodge', npc_guest_mill: 'npc_guest_mill', npc_maera: 'npc_maera', npc_merchant: 'npc_merchant', npc_onno: 'npc_onno',
    npc_osric: 'npc_osric', npc_swantje: 'npc_swantje', npc_talla: 'npc_talla', npc_tarik: 'npc_tarik', npc_ysolde: 'npc_ysolde', oil_carrier: 'oil_carrier',
    raven_hunter: 'raven_hunter', rime_walker: 'rime_walker', ruin_archer: 'ruin_archer', scarecrow: 'scarecrow', shadeling: 'shadeling',
    shadow_hunter: 'shadow_hunter', shutter_guard: 'shutter_guard', snow_warden: 'snow_warden', sol_crossbow: 'sol_crossbow', sol_drum: 'sol_drum',
    sol_hook: 'sol_hook', sol_medic: 'sol_medic', sol_pike: 'sol_pike', sol_sapper: 'sol_sapper', sol_shield: 'sol_shield', soul_eater: 'soul_eater',
    thorn_beast: 'thorn_beast', tide_priest: 'tide_priest', tomb_guard: 'tomb_guard', town_crier: 'town_crier', tunnel_digger: 'tunnel_digger',
    twin_image: 'twin_image', veil_walker: 'veil_walker', wall_captain: 'wall_captain', wall_listener: 'wall_listener', warmth_thief: 'warmth_thief',
    wreck_bosun: 'wreck_bosun', wreck_sailor: 'wreck_sailor',
  },
  /** Gegenstands-ID; `id#side` = Stück der linken Hand, `id#shoulder` und `id#back` = Teile der Brustrüstung */
  items: { w_greatsword_judge: 'w_greatsword_judge' },
  /** Art der Requisite; genauer geht `art/variante`, `gebiet/art` und `gebiet/art/variante` */
  props: { well: 'well' },
};

/** Entwicklerseiten dürfen einzelne Einträge ergänzen oder mit '' abschalten (tools/modelle/vergleich.mjs). In der gebauten Seite gibt es das nicht. */
const extra = import.meta.env.DEV ? (globalThis as { __imported?: Partial<ImportedTable> }).__imported : undefined;

/** Datei zur ersten Kennung, die einen Eintrag hat; '' = bisheriges Modell */
export function importedName(kind: ImportedKind, ...ids: string[]): string {
  for (const id of ids) {
    const name = extra?.[kind]?.[id] ?? IMPORTED[kind][id];
    if (name !== undefined) return name;
  }
  return '';
}
/** Kennungen eines Helden, die höchste passende Rüstungsstufe zuerst */
export const heroTiers = (id: string, tier: number): string[] => {
  const ids: string[] = [];
  for (let t = tier; t > 0; t--) ids.push(`${id}@${t}`);
  return [...ids, id];
};
/** alle Kennungen mit Eintrag */
export const importedIds = (kind: ImportedKind): string[] => Object.keys({ ...IMPORTED[kind], ...extra?.[kind] });
