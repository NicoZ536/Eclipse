/**
 * Schalttafel für Modelle aus dem 3D-Generator: Kennung im Spiel → Datei in `data/` (ohne Endung). Wer hier steht, erscheint neu; wer gelöscht wird, sieht wieder aus wie bisher.
 * Die bisherigen Modelle bleiben im Programm: Fehlt eine Datei oder scheitert das Laden, erscheinen sie von selbst. Anleitung: docs/NEUGESTALTUNG.md, „Ein Modell einbauen“.
 */
export type ImportedKind = 'figures' | 'items' | 'props';
export type ImportedTable = Record<ImportedKind, Record<string, string>>;
/**
 * Gegenstände nach Vorsatz der Kennung, kurz gehalten, weil die Liste schon mit dem Titel lädt. Die Datei heißt wie die Kennung (`#` wird `_`).
 * `=` am Ende: Beide Hände führen dasselbe Stück, `id#side` zeigt auf dieselbe Datei. Eintrag löschen heißt: zurück zum alten Modell.
 */
const FAMILIES: Record<string, string> = {
  a_boots_: 'apprentice banner bark cinder coral courier court crescent crypt delver drover dunes eel fernwitch goad hull iceweave kelp kiln leaf livery mercenary merchant mourner noon patchwork prism quietfolk rampart raven rimeguard sailcloth shell shutter smith stag tinder tyrant vigil',
  a_chest_: 'apprentice banner bark cinder coral courier court court#back crescent crypt delver drover dunes dunes#back eel fernwitch fernwitch#back goad hull iceweave kelp kiln leaf livery mercenary merchant mourner noon patchwork prism quietfolk rampart raven rimeguard sailcloth shell shutter smith stag stag#back tinder tyrant vigil',
  a_gloves_: 'apprentice banner bark cinder coral courier court crescent crypt delver drover dunes eel fernwitch goad hull iceweave kelp kiln leaf livery mercenary merchant mourner noon patchwork prism quietfolk rampart raven rimeguard sailcloth shell shutter smith stag tinder tyrant vigil',
  a_helm_: 'cinder court crescent delver drover dunes kiln mercenary merchant noon rampart raven shell shutter stag tinder',
  a_legs_: 'apprentice banner bark cinder coral courier court crescent delver drover dunes eel fernwitch goad hull iceweave kiln leaf livery mercenary merchant mourner noon patchwork prism quietfolk rampart raven rimeguard sailcloth shell shutter smith stag tinder tyrant vigil',
  j_: 'amulet_acorn amulet_amber amulet_appleblossom amulet_cellarkey amulet_chainlink amulet_citykey amulet_coalheart amulet_collier amulet_compass amulet_darkmoon amulet_emberglass amulet_fairlady amulet_fang amulet_firefly amulet_gravecoin amulet_guardorder amulet_heartshard amulet_lastcandle amulet_mourning amulet_nail amulet_noonstar amulet_oathcoin amulet_oracleeye amulet_pearlstring amulet_plumb amulet_pocketwatch amulet_princeseal amulet_prismcage amulet_ravenclaw amulet_scarab amulet_scent amulet_shellcoin amulet_skullcharm amulet_snowdrop amulet_stagheart amulet_thorncollar amulet_tidetear amulet_windkey ring_bone ring_bramble ring_burnglass ring_button ring_citizen ring_corona ring_dew ring_drowned ring_eel ring_ember ring_gambler ring_gravedigger ring_hunter ring_kings ring_lamplight ring_link ring_oracle ring_pearl ring_prism ring_rivet ring_root ring_slag ring_stagseal ring_tyrant ring_umbra ring_weld ring_wheat ring_widow',
  o_banner_: 'dusk tails torn',
  o_bell_: 'desk hand',
  o_codex_: 'eye',
  o_device_: 'hourglass mirror quill sextant',
  o_fetish_: 'bottle bundle eye jaw stag',
  o_knives_: 'star',
  o_lamp_: 'antler crown miner shell sledge spire',
  o_mask_: 'fox moon moth smile',
  o_orb_: 'nest snow wave',
  o_shield_: 'antler coffin king shell slag',
  o_shroud_: 'net pelt torn',
  o_tool_: 'grapple',
  o_urn_: 'ash canopic skull',
  o_wardstone_: 'cross menhir tile',
  o_warhorn_: 'ice ram',
  s_: 'ash_chain_amulet ash_chain_boots ash_chain_gloves ash_chain_legs back_to_back_amulet back_to_back_chest back_to_back_legs drowned_prayers_amulet drowned_prayers_chest drowned_prayers_ring endless_road_amulet endless_road_boots endless_road_legs endless_road_ring gravediggers_boots gravediggers_chest gravediggers_gloves gravediggers_legs half_dark_boots half_dark_gloves half_dark_ring kings_gate_chest kings_gate_gloves kings_gate_ring lampwrights_chest lampwrights_gloves lampwrights_ring sledge_ride_amulet sledge_ride_chest sledge_ride_chest#back sledge_ride_legs summer_garden_amulet summer_garden_chest summer_garden_chest#back summer_garden_gloves white_trail_boots white_trail_chest white_trail_legs',
  u_: 'ancestor_drum bear_trap borrowed_hands borrowed_hour bramble_mail captains_coat cast_net clapper coast_fires drowned_train ember_apron empty_locket felt_soles ferryman final_link frozen_tear hammer_beat hare_leap harpoon juggler key_bunch key_ring kings_promise ladle last_coal living_bark long_march lullaby marshal_chain mended_sky nesrin_lens open_eye oven_heart pearl_coat quiet_robe root_grip second_moon= shuttle= slag_hands smoke_kettle snow_shovel snuffer star_steps two_shadows tyrants_chain venom_ledger wager white_heart',
  w_crystal_: 'acorn geode hourglass lampglass scarab',
  w_cursedbook_: 'household',
  w_daggers_: 'barkthorns= forks= graverobbers= jackalteeth= noonshards= oysterknives= staghorns=',
  w_greatsword_: 'briar captainsaber warscythe',
  w_hammer_: 'emberkiln prismram',
  w_runefocus_: 'furnaceeye lens rosewood',
  w_shadowblades_: 'antlerhooks= fans= moonsickles= mourners= tyrantclaws=',
  w_shortsword_: 'eelspine khopesh nightnoon',
  w_soulstaff_: 'kingskull moon wreath',
  w_staff_: 'firebasket lenshook nightwatch shardwreath staghead starfinder trident wavecrook wispfork',
  w_sword_shield_: 'antlerward antlerward#side chainmaster chainmaster#side cryptblade cryptblade#side gatewatch gatewatch#side shutterward',
  w_totem_: 'bust drum fish furnace jackal stag winterdoll',
};
/** Objekte der Welt: Art, genauer `art/spielart`, `gebiet/art`, `gebiet/art/spielart`; die Datei heißt wie die Kennung (`/` wird `_`). Schreibt tools/modelle/objekt.mjs tabelle. */
const OBJECTS = 'altar/0 anchor/0 barrel/0 barrel/1 beehive/0 beehive/1 bell_frame/1 bh_column/0 bh_column/1 bones/2 brazier/1 buoy/1 charcoal_kiln/0 charcoal_kiln/1 coal_heap/0 coal_heap/1 figurehead/2 flower_bed/0 flower_bed/1 flower_bed/2 gravestone/0 h_find/0 i_apples/0 i_break/0 i_break_x/0 i_cursed/0 i_firebowl/0 i_frog/0 i_horse/0 lantern/1 log/0 log/1 monolith/0 monolith/1 monolith/2 ore_cart/0 ore_cart/2 pillar/0 pillar_broken/0 r_bellbrass_x/0 r_tidepearl/0 rock/1 rock_large/1 rock_large/2 roots/0 roots/1 roots/2 rune_stone/0 rune_stone/1 rune_stone/2 sacks/0 statue/0 statue/2 stump/0 stump/1 torch/0 torch/1 tree_dead/0 tree_dead/1 tree_dead/2 tree_twisted/1 urn/0 urn/2 urn/3 well/0';
const objects = (): Record<string, string> => Object.fromEntries(OBJECTS.split(' ').map((id) => [id, id.replaceAll('/', '_')]));
function pieces(): Record<string, string> {
  const all: Record<string, string> = {};
  for (const [family, list] of Object.entries(FAMILIES)) {
    for (const entry of list.split(' ')) {
      const id = family + entry.replace('=', '');
      all[id] = id.replace('#', '_');
      if (entry.endsWith('=')) all[id + '#side'] = id;
    }
  }
  return all;
}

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
  items: pieces(),
  /** Art der Requisite; genauer geht `art/variante`, `gebiet/art` und `gebiet/art/variante` */
  props: objects(),
};

/** Die Leute teilen sich drei Körper und ein Kind; Zubehör und Farben der Gewerbe steuert der Bauplan bei (`dye`) */
const body = (id: string): string => (id.startsWith('npc_kid') ? 'npc_kid' : id.startsWith('npc_woodcutter') ? 'npc_woodcutter' + (/\d/.exec(id)?.[0] ?? '') : id);

/** Entwicklerseiten dürfen einzelne Einträge ergänzen oder mit '' abschalten (tools/modelle/vergleich.mjs). In der gebauten Seite gibt es das nicht. */
const extra = import.meta.env.DEV ? (globalThis as { __imported?: Partial<ImportedTable> }).__imported : undefined;

/** Eigene Körper des Inhaltspakets: Gegnerart → Figur, von der Knochen, Bewegungen und Beiwerk kommen (src/pack/view/forge) */
export const BODIES = new Map<string, string>();
export const frameOf = (id: string): string => BODIES.get(id) ?? id;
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
