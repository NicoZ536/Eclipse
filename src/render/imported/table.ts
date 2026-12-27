/**
 * Schalttafel für Modelle aus dem 3D-Generator: Kennung im Spiel → Datei in `data/` (ohne Endung). Wer hier steht, erscheint neu; wer gelöscht wird, sieht wieder aus wie bisher.
 * Die bisherigen Modelle bleiben im Programm: Fehlt eine Datei oder scheitert das Laden, erscheinen sie von selbst. Anleitung: docs/NEUGESTALTUNG.md, „Ein Modell einbauen“.
 */
export type ImportedKind = 'figures' | 'items' | 'props';
export type ImportedTable = Record<ImportedKind, Record<string, string>>;
export const IMPORTED: ImportedTable = {
  /** Figuren-ID; `guardian@3` gilt ab Rüstungsstufe 3. Waffe und angelegte Ausrüstung eines Helden zeichnet weiter das Spiel. */
  figures: {
    anchor_hauler: 'anchor_hauler', arcanist: 'arcanist', archive_warden: 'archive_warden', ash_shaman: 'ash_shaman', ash_tyrant: 'ash_tyrant',
    bath_warden: 'bath_warden', beam_carrier: 'beam_carrier', belfry_warden: 'belfry_warden', bell_bearer: 'bell_bearer', bell_footman: 'bell_footman',
    boat_warden: 'boat_warden', c_arcanist: 'c_arcanist', c_guardian: 'c_guardian', c_healer: 'c_healer', c_hunter: 'c_hunter', candle_snuffer: 'candle_snuffer',
    cap_banner: 'cap_banner', cap_chainer: 'cap_chainer', cap_drummer: 'cap_drummer', cap_ferryman: 'cap_ferryman', cap_houndmaster: 'cap_houndmaster',
    cap_powder: 'cap_powder', cap_quarter: 'cap_quarter', cap_shield: 'cap_shield', cap_surgeon: 'cap_surgeon', cap_twins: 'cap_twins', cap_watcher: 'cap_watcher',
    cave_bat: 'cave_bat', cellar_dweller: 'cellar_dweller', chain_daughter: 'chain_daughter', chain_father: 'chain_father', chain_marshal: 'chain_marshal',
    chain_master: 'chain_master', chain_smith: 'chain_smith', cloth_weaver: 'cloth_weaver', colossus: 'colossus', councilman: 'councilman', creek_eel: 'creek_eel',
    crown_archer: 'crown_archer', cursed_knight: 'cursed_knight', drowned: 'drowned', drowned_oracle: 'drowned_oracle', dune_walker: 'dune_walker',
    eclipse_acolyte: 'eclipse_acolyte', eclipse_heart: 'eclipse_heart', ember_fiend: 'ember_fiend', fallen_guardian: 'fallen_guardian',
    fleet_captain: 'fleet_captain', fog_ringer: 'fog_ringer', fog_singer: 'fog_singer', forge_warden: 'forge_warden', frost_nurse: 'frost_nurse',
    frost_weaver: 'frost_weaver', glacier: 'glacier', glass_beetle: 'glass_beetle', guardian: 'guardian', high_priest: 'high_priest', hollow_stag: 'hollow_stag',
    house_steward: 'house_steward', ice_hound: 'ice_hound', kiln_warden: 'kiln_warden', lamp_moth: 'lamp_moth', light_keeper: 'light_keeper',
    lodge_warden: 'lodge_warden', lost: 'lost', lure_fisher: 'lure_fisher', mill_warden: 'mill_warden', mirror_bearer: 'mirror_bearer',
    mirror_image: 'drowned_oracle', mist_witch: 'mist_witch', net_master: 'net_master', night_moth: 'night_moth', npc_albrecht: 'house_steward',
    npc_arnulf: 'npc_arnulf', npc_berta: 'npc_berta', npc_brannoc: 'npc_brannoc', npc_corvin: 'npc_corvin', npc_frauke: 'npc_frauke', npc_greta: 'npc_greta',
    npc_guest_archive: 'npc_guest_archive', npc_guest_bath: 'npc_guest_bath', npc_guest_belfry: 'npc_guest_belfry', npc_guest_boathouse: 'npc_guest_boathouse',
    npc_guest_chainforge: 'npc_guest_chainforge', npc_guest_kiln: 'npc_guest_kiln', npc_guest_lodge: 'npc_guest_lodge', npc_guest_mill: 'npc_guest_mill',
    npc_guest_shepherd: 'npc_guest_shepherd', npc_joren: 'npc_joren', npc_jost: 'npc_jost', npc_kid: 'npc_kid', npc_lore: 'npc_lore', npc_lost_soul: 'npc_lost_soul',
    npc_maera: 'npc_maera', npc_merchant: 'npc_merchant', npc_mule: 'npc_mule', npc_nameless: 'npc_nameless', npc_onno: 'npc_onno', npc_osric: 'npc_osric',
    npc_swantje: 'npc_swantje', npc_talla: 'npc_talla', npc_tarik: 'npc_tarik', npc_veyra: 'npc_veyra', npc_woodcutter: 'npc_woodcutter',
    npc_woodcutter1: 'npc_woodcutter1', npc_woodcutter2: 'npc_woodcutter2', npc_ysolde: 'npc_ysolde', oil_carrier: 'oil_carrier', raven_hunter: 'raven_hunter',
    rime_walker: 'rime_walker', ruin_archer: 'ruin_archer', sand_jackal: 'sand_jackal', scarecrow: 'scarecrow', shade: 'shade', shadeling: 'shadeling',
    shadow_hunter: 'shadow_hunter', shell_crab: 'shell_crab', shutter_guard: 'shutter_guard', snow_lurker: 'snow_lurker', snow_warden: 'snow_warden',
    sol_crossbow: 'sol_crossbow', sol_drum: 'sol_drum', sol_hook: 'sol_hook', sol_medic: 'sol_medic', sol_pike: 'sol_pike', sol_sapper: 'sol_sapper',
    sol_shield: 'sol_shield', soul_eater: 'soul_eater', soulcaller: 'soulcaller', storm_gull: 'storm_gull', thorn_beast: 'thorn_beast', tide_priest: 'tide_priest',
    tomb_guard: 'tomb_guard', town_crier: 'town_crier', tunnel_digger: 'tunnel_digger', twin_image: 'twin_image', veil_walker: 'veil_walker',
    wall_captain: 'wall_captain', wall_listener: 'wall_listener', war_hound: 'war_hound', warmth_thief: 'warmth_thief', wreck_bosun: 'wreck_bosun',
    wreck_sailor: 'wreck_sailor',
  },
  /** Gegenstands-ID; `id#side` = Stück der linken Hand, `id#shoulder` und `id#back` = Teile der Brustrüstung */
  items: {
    u_ancestor_drum: 'u_ancestor_drum', u_anvil_song: 'u_anvil_song', u_clockwork: 'u_clockwork', u_death_knell: 'u_death_knell', u_ferryman: 'u_ferryman',
    u_flood_staff: 'u_flood_staff', u_hollow_star: 'u_hollow_star', u_kindled_crown: 'u_kindled_crown', u_last_word: 'u_last_word', u_long_debt: 'u_long_debt',
    u_needle_thread: 'u_needle_thread', 'u_needle_thread#side': 'u_needle_thread', u_oak_oath: 'u_oak_oath', 'u_oak_oath#side': 'u_oak_oath_side',
    u_second_moon: 'u_second_moon', 'u_second_moon#side': 'u_second_moon', u_shuttle: 'u_shuttle', 'u_shuttle#side': 'u_shuttle', u_snow_shovel: 'u_snow_shovel',
    w_crystal_acorn: 'w_crystal_acorn', w_crystal_amberdrop: 'w_crystal_amberdrop', w_crystal_crownjewel: 'w_crystal_crownjewel',
    w_crystal_emberheart: 'w_crystal_emberheart', w_crystal_geode: 'w_crystal_geode', w_crystal_hourglass: 'w_crystal_hourglass',
    w_crystal_icicle: 'w_crystal_icicle', w_crystal_keystone: 'w_crystal_keystone', w_crystal_lampglass: 'w_crystal_lampglass', w_crystal_pearl: 'w_crystal_pearl',
    w_crystal_scarab: 'w_crystal_scarab', w_crystal_thorncage: 'w_crystal_thorncage', w_daggers_barkthorns: 'w_daggers_barkthorns',
    'w_daggers_barkthorns#side': 'w_daggers_barkthorns', w_daggers_clothespegs: 'w_daggers_clothespegs', 'w_daggers_clothespegs#side': 'w_daggers_clothespegs',
    w_daggers_courtpins: 'w_daggers_courtpins', 'w_daggers_courtpins#side': 'w_daggers_courtpins', w_daggers_eelteeth: 'w_daggers_eelteeth',
    'w_daggers_eelteeth#side': 'w_daggers_eelteeth', w_daggers_forks: 'w_daggers_forks', 'w_daggers_forks#side': 'w_daggers_forks',
    w_daggers_graverobbers: 'w_daggers_graverobbers', 'w_daggers_graverobbers#side': 'w_daggers_graverobbers', w_daggers_iciclepair: 'w_daggers_iciclepair',
    'w_daggers_iciclepair#side': 'w_daggers_iciclepair', w_daggers_jackalteeth: 'w_daggers_jackalteeth', 'w_daggers_jackalteeth#side': 'w_daggers_jackalteeth',
    w_daggers_noonshards: 'w_daggers_noonshards', 'w_daggers_noonshards#side': 'w_daggers_noonshards', w_daggers_oysterknives: 'w_daggers_oysterknives',
    'w_daggers_oysterknives#side': 'w_daggers_oysterknives', w_daggers_ringknives: 'w_daggers_ringknives', 'w_daggers_ringknives#side': 'w_daggers_ringknives',
    w_daggers_slagfangs: 'w_daggers_slagfangs', 'w_daggers_slagfangs#side': 'w_daggers_slagfangs', w_daggers_staghorns: 'w_daggers_staghorns',
    'w_daggers_staghorns#side': 'w_daggers_staghorns', w_greatsword_briar: 'w_greatsword_briar', w_greatsword_captainsaber: 'w_greatsword_captainsaber',
    w_greatsword_chainsplitter: 'w_greatsword_chainsplitter', w_greatsword_doubletooth: 'w_greatsword_doubletooth', w_greatsword_judge: 'w_greatsword_judge',
    w_greatsword_kingguard: 'w_greatsword_kingguard', w_greatsword_noonblade: 'w_greatsword_noonblade', w_greatsword_obsidianfang: 'w_greatsword_obsidianfang',
    w_greatsword_sawback: 'w_greatsword_sawback', w_greatsword_sledgerunner: 'w_greatsword_sledgerunner', w_greatsword_sunglass: 'w_greatsword_sunglass',
    w_greatsword_tideturner: 'w_greatsword_tideturner', w_greatsword_warscythe: 'w_greatsword_warscythe', w_hammer_anchor: 'w_hammer_anchor',
    w_hammer_antlermaul: 'w_hammer_antlermaul', w_hammer_anvil: 'w_hammer_anvil', w_hammer_conch: 'w_hammer_conch', w_hammer_emberkiln: 'w_hammer_emberkiln',
    w_hammer_glacierram: 'w_hammer_glacierram', w_hammer_piledriver: 'w_hammer_piledriver', w_hammer_prismram: 'w_hammer_prismram',
    w_hammer_skullram: 'w_hammer_skullram', w_hammer_tombram: 'w_hammer_tombram', w_hammer_wallbreaker: 'w_hammer_wallbreaker', w_runefocus_cog: 'w_runefocus_cog',
    w_runefocus_gate: 'w_runefocus_gate', w_runefocus_lens: 'w_runefocus_lens', w_runefocus_rosewood: 'w_runefocus_rosewood', w_runefocus_seal: 'w_runefocus_seal',
    w_runefocus_shipwheel: 'w_runefocus_shipwheel', w_runefocus_sundial: 'w_runefocus_sundial', w_shadowblades_antlerhooks: 'w_shadowblades_antlerhooks',
    'w_shadowblades_antlerhooks#side': 'w_shadowblades_antlerhooks', w_shadowblades_boathooks: 'w_shadowblades_boathooks',
    'w_shadowblades_boathooks#side': 'w_shadowblades_boathooks', w_shadowblades_cinderwings: 'w_shadowblades_cinderwings',
    'w_shadowblades_cinderwings#side': 'w_shadowblades_cinderwings', w_shadowblades_fans: 'w_shadowblades_fans', 'w_shadowblades_fans#side': 'w_shadowblades_fans',
    w_shadowblades_gravewhisper: 'w_shadowblades_gravewhisper', 'w_shadowblades_gravewhisper#side': 'w_shadowblades_gravewhisper',
    w_shadowblades_hedgeshears: 'w_shadowblades_hedgeshears', 'w_shadowblades_hedgeshears#side': 'w_shadowblades_hedgeshears',
    w_shadowblades_jinglesickles: 'w_shadowblades_jinglesickles', 'w_shadowblades_jinglesickles#side': 'w_shadowblades_jinglesickles',
    w_shadowblades_moonsickles: 'w_shadowblades_moonsickles', 'w_shadowblades_moonsickles#side': 'w_shadowblades_moonsickles',
    w_shadowblades_mothwings: 'w_shadowblades_mothwings', 'w_shadowblades_mothwings#side': 'w_shadowblades_mothwings',
    w_shadowblades_mourners: 'w_shadowblades_mourners', 'w_shadowblades_mourners#side': 'w_shadowblades_mourners',
    w_shadowblades_tyrantclaws: 'w_shadowblades_tyrantclaws', 'w_shadowblades_tyrantclaws#side': 'w_shadowblades_tyrantclaws',
    w_shadowblades_undertow: 'w_shadowblades_undertow', 'w_shadowblades_undertow#side': 'w_shadowblades_undertow',
    w_shadowblades_voidpair: 'w_shadowblades_voidpair', 'w_shadowblades_voidpair#side': 'w_shadowblades_voidpair', w_shortsword_duelist: 'w_shortsword_duelist',
    w_shortsword_eelspine: 'w_shortsword_eelspine', w_shortsword_herald: 'w_shortsword_herald', w_shortsword_icesaw: 'w_shortsword_icesaw',
    w_shortsword_khopesh: 'w_shortsword_khopesh', w_shortsword_linkcutter: 'w_shortsword_linkcutter', w_shortsword_nightnoon: 'w_shortsword_nightnoon',
    w_shortsword_oathbreaker: 'w_shortsword_oathbreaker', w_shortsword_sirenblade: 'w_shortsword_sirenblade', w_shortsword_wolfsong: 'w_shortsword_wolfsong',
    w_soulstaff_beeskep: 'w_soulstaff_beeskep', w_soulstaff_bellbuoy: 'w_soulstaff_bellbuoy', w_soulstaff_crow: 'w_soulstaff_crow',
    w_soulstaff_fan: 'w_soulstaff_fan', w_soulstaff_jelly: 'w_soulstaff_jelly', w_soulstaff_jinglering: 'w_soulstaff_jinglering',
    w_soulstaff_kingskull: 'w_soulstaff_kingskull', w_soulstaff_moon: 'w_soulstaff_moon', w_soulstaff_spine: 'w_soulstaff_spine',
    w_soulstaff_sunsail: 'w_soulstaff_sunsail', w_soulstaff_urn: 'w_soulstaff_urn', w_soulstaff_wreath: 'w_soulstaff_wreath', w_soulstaff_yoke: 'w_soulstaff_yoke',
    w_staff_candelabra: 'w_staff_candelabra', w_staff_firebasket: 'w_staff_firebasket', w_staff_lenshook: 'w_staff_lenshook',
    w_staff_lighthouse: 'w_staff_lighthouse', w_staff_nightwatch: 'w_staff_nightwatch', w_staff_sceptre: 'w_staff_sceptre',
    w_staff_shardwreath: 'w_staff_shardwreath', w_staff_snowstar: 'w_staff_snowstar', w_staff_staghead: 'w_staff_staghead', w_staff_starfinder: 'w_staff_starfinder',
    w_staff_trident: 'w_staff_trident', w_staff_wavecrook: 'w_staff_wavecrook', w_staff_wispfork: 'w_staff_wispfork',
    w_sword_shield_antlerward: 'w_sword_shield_antlerward', 'w_sword_shield_antlerward#side': 'w_sword_shield_antlerward_side',
    w_sword_shield_caravaner: 'w_sword_shield_caravaner', 'w_sword_shield_caravaner#side': 'w_sword_shield_caravaner_side',
    w_sword_shield_chainmaster: 'w_sword_shield_chainmaster', 'w_sword_shield_chainmaster#side': 'w_sword_shield_chainmaster_side',
    w_sword_shield_coronaedge: 'w_sword_shield_coronaedge', 'w_sword_shield_coronaedge#side': 'w_sword_shield_coronaedge_side',
    w_sword_shield_cryptblade: 'w_sword_shield_cryptblade', 'w_sword_shield_cryptblade#side': 'w_sword_shield_cryptblade_side',
    w_sword_shield_floeward: 'w_sword_shield_floeward', 'w_sword_shield_floeward#side': 'w_sword_shield_floeward_side',
    w_sword_shield_gatewatch: 'w_sword_shield_gatewatch', 'w_sword_shield_gatewatch#side': 'w_sword_shield_gatewatch_side',
    w_sword_shield_journeyman: 'w_sword_shield_journeyman', 'w_sword_shield_journeyman#side': 'w_sword_shield_journeyman_side',
    w_sword_shield_mirrorguard: 'w_sword_shield_mirrorguard', 'w_sword_shield_mirrorguard#side': 'w_sword_shield_mirrorguard_side',
    w_sword_shield_shutterward: 'w_sword_shield_shutterward', w_sword_shield_thornguard: 'w_sword_shield_thornguard',
    'w_sword_shield_thornguard#side': 'w_sword_shield_thornguard_side', w_sword_shield_tideward: 'w_sword_shield_tideward',
    'w_sword_shield_tideward#side': 'w_sword_shield_tideward_side', w_totem_bark: 'w_totem_bark', w_totem_bust: 'w_totem_bust', w_totem_drum: 'w_totem_drum',
    w_totem_figurehead: 'w_totem_figurehead', w_totem_fish: 'w_totem_fish', w_totem_furnace: 'w_totem_furnace', w_totem_hands: 'w_totem_hands',
    w_totem_idol: 'w_totem_idol', w_totem_jackal: 'w_totem_jackal', w_totem_spiral: 'w_totem_spiral', w_totem_stag: 'w_totem_stag',
    w_totem_strawman: 'w_totem_strawman', w_totem_winterdoll: 'w_totem_winterdoll',
  },
  /** Art der Requisite; genauer geht `art/variante`, `gebiet/art` und `gebiet/art/variante` */
  props: { well: 'well' },
};

/** Die Leute teilen sich drei Körper und ein Kind; Zubehör und Farben der Gewerbe steuert der Bauplan bei (`dye`) */
const body = (id: string): string => (id.startsWith('npc_kid') ? 'npc_kid' : id.startsWith('npc_woodcutter') ? 'npc_woodcutter' + (/\d/.exec(id)?.[0] ?? '') : id);

/** Entwicklerseiten dürfen einzelne Einträge ergänzen oder mit '' abschalten (tools/modelle/vergleich.mjs). In der gebauten Seite gibt es das nicht. */
const extra = import.meta.env.DEV ? (globalThis as { __imported?: Partial<ImportedTable> }).__imported : undefined;

/** Datei zur ersten Kennung, die einen Eintrag hat; '' = bisheriges Modell */
export function importedName(kind: ImportedKind, ...ids: string[]): string {
  for (const id of ids) {
    const name = extra?.[kind]?.[id] ?? IMPORTED[kind][id] ?? IMPORTED[kind][body(id)];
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
