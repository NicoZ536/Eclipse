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
  j_: 'amulet_acorn amulet_amber amulet_appleblossom amulet_cellarkey amulet_chainlink amulet_citykey amulet_coalheart amulet_collier amulet_compass amulet_darkmoon amulet_emberglass amulet_fairlady amulet_fang amulet_firefly amulet_gravecoin amulet_guardorder amulet_heartshard amulet_lastcandle amulet_mourning amulet_nail amulet_noonstar amulet_oathcoin amulet_oracleeye amulet_pearlstring amulet_plumb amulet_pocketwatch amulet_princeseal amulet_prismcage amulet_ravenclaw amulet_scarab amulet_scent amulet_shellcoin amulet_skullcharm amulet_snowdrop amulet_stagheart amulet_thorncollar amulet_tidetear amulet_windkey ring_bone ring_bramble ring_burnglass ring_button ring_citizen ring_corona ring_dew ring_digger ring_drowned ring_eel ring_ember ring_fleet ring_gambler ring_gravedigger ring_hunter ring_judge ring_kings ring_lamplight ring_link ring_oracle ring_pearl ring_prism ring_rivet ring_root ring_slag ring_stagseal ring_trader ring_tyrant ring_umbra ring_vigil ring_weld ring_wheat ring_widow',
  o_banner_: 'dusk sheet tails torn',
  o_bell_: 'cage desk hand shell twin',
  o_codex_: 'cinder eye herbal law moss',
  o_device_: 'astrolabe hourglass mirror musicbox quill sextant spyglass',
  o_fetish_: 'bottle bundle corn eye jaw stag star',
  o_knives_: 'leaf shard star thorn',
  o_lamp_: 'antler crown miner shell sledge spire tower',
  o_mask_: 'fox moon moth smile',
  o_orb_: 'chain claw honey nest rings snow wave',
  o_poison_: 'courtly eel ember spore',
  o_relic_: 'dome gable',
  o_shield_: 'antler coffin corona gate king masterwork porthole shell slag sledge tray',
  o_shroud_: 'net pelt raven sheet torn',
  o_tool_: 'claws crampons grapple whip',
  o_urn_: 'ash canopic skull tall',
  o_wardstone_: 'cross menhir ring tile',
  o_warhorn_: 'ice ram stag',
  s_: 'ash_chain_amulet ash_chain_boots ash_chain_gloves ash_chain_legs back_to_back_amulet back_to_back_chest back_to_back_legs drowned_prayers_amulet drowned_prayers_chest drowned_prayers_ring endless_road_amulet endless_road_boots endless_road_legs endless_road_ring gravediggers_boots gravediggers_chest gravediggers_gloves gravediggers_legs half_dark_boots half_dark_gloves half_dark_ring kings_gate_chest kings_gate_gloves kings_gate_ring lampwrights_chest lampwrights_gloves lampwrights_ring sledge_ride_amulet sledge_ride_chest sledge_ride_chest#back sledge_ride_legs summer_garden_amulet summer_garden_chest summer_garden_chest#back summer_garden_gloves white_trail_boots white_trail_chest white_trail_legs',
  u_: 'ancestor_drum anvil_song bear_trap borrowed_hands borrowed_hour bramble_mail captains_coat cast_net clapper clockwork coast_fires death_knell drowned_train ember_apron empty_locket felt_soles ferryman final_link flood_staff frozen_tear half_gate hammer_beat hare_leap harpoon hollow_star juggler key_bunch key_ring kindled_crown kings_promise ladle last_coal last_word living_bark long_debt long_march lullaby marshal_chain mended_sky name_lantern needle_thread= nesrin_lens oak_oath oak_oath#side open_eye oven_heart pearl_coat quiet_robe root_grip second_moon= shuttle= slag_hands smoke_kettle smoke_mirror snow_shovel snuffer star_steps two_shadows tyrants_chain unwritten_name venom_ledger wager white_heart',
  w_crystal_: 'acorn amberdrop crownjewel emberheart geode hourglass icicle keystone lampglass pearl scarab thorncage',
  w_cursedbook_: 'chainplan household scroll tablets',
  w_daggers_: 'barkthorns= clothespegs= courtpins= eelteeth= forks= graverobbers= iciclepair= jackalteeth= noonshards= oysterknives= ringknives= slagfangs= staghorns=',
  w_greatsword_: 'briar captainsaber chainsplitter doubletooth judge kingguard noonblade obsidianfang sawback sledgerunner sunglass tideturner warscythe',
  w_hammer_: 'anchor antlermaul anvil conch emberkiln glacierram piledriver prismram skullram tombram wallbreaker',
  w_runefocus_: 'brokensun cog furnaceeye gate lattice lens musicwork nautilus rosewood seal shipwheel sundial',
  w_shadowblades_: 'antlerhooks= boathooks= cinderwings= fans= gravewhisper= hedgeshears= jinglesickles= moonsickles= mothwings= mourners= tyrantclaws= undertow= voidpair=',
  w_shortsword_: 'duelist eelspine herald icesaw khopesh linkcutter nightnoon oathbreaker sirenblade wolfsong',
  w_soulstaff_: 'beeskep bellbuoy crow fan jelly jinglering kingskull moon spine sunsail urn wreath yoke',
  w_staff_: 'candelabra firebasket lenshook lighthouse nightwatch sceptre shardwreath snowstar staghead starfinder trident wavecrook wispfork',
  w_sword_shield_: 'antlerward antlerward#side caravaner caravaner#side chainmaster chainmaster#side coronaedge coronaedge#side cryptblade cryptblade#side floeward floeward#side gatewatch gatewatch#side journeyman journeyman#side mirrorguard mirrorguard#side shutterward thornguard thornguard#side tideward tideward#side',
  w_totem_: 'bark bust drum figurehead fish furnace hands idol jackal spiral stag strawman winterdoll',
};
/** Objekte der Welt: Art, genauer `art/spielart`, `gebiet/art`, `gebiet/art/spielart`; die Datei heißt wie die Kennung (`/` wird `_`). Schreibt tools/modelle/objekt.mjs tabelle. */
const OBJECTS = 'altar/0 altar/1 anchor/0 apple_tree/0 apple_tree/1 apple_tree/2 arch/0 arch/1 b_sanctuary/1 b_sanctuary/2 b_sanctuary/3 barrel/0 barrel/1 barrel/2 barrel/3 bd_needle/0 bd_needle/1 bd_needle/2 bd_needle/3 beehive/0 beehive/1 bell_frame/1 bh_column/0 bh_column/1 blind_mirror/0 blind_mirror/1 blind_mirror/2 bones/0 bones/1 bones/2 bookshelf/0 bookshelf/1 brass_lamp/0 brass_lamp/1 brass_lamp/2 brazier/0 brazier/1 brazier/2 bridge_rail/0 bridge_rail/1 buoy/1 candles/0 candles/1 candles/2 cart/0 cask/0 chain_pillar/0 chain_pillar/1 charcoal_kiln/0 charcoal_kiln/1 coal_heap/0 coal_heap/1 coffin/0 coffin/1 crate/0 crate/1 crate/2 crate/3 feast/0 figurehead/2 fire_bowl/0 fire_bowl/1 firewood/1 firewood/2 flour_sacks/0 flower_bed/0 flower_bed/1 flower_bed/2 glass_orbs/1 gravestone/0 gravestone/1 gravestone/2 gravestone/3 gravestone/4 h_find/0 haystack/2 i_apples/0 i_blood/0 i_break/0 i_break_x/0 i_cursed/0 i_firebowl/0 i_frog/0 i_horse/0 i_lore_base/0 i_shrine/0 lantern/0 lantern/1 lantern/2 log/0 log/1 millstone/1 monolith/0 monolith/1 monolith/2 mooring/1 ore_cart/0 ore_cart/1 ore_cart/2 pillar/0 pillar/1 pillar/2 pillar_broken/0 pillar_broken/1 pillar_broken/2 pillar_broken/3 r_bellbrass_x/0 r_dawnamber/0 r_emberglass/0 r_moonwood/0 r_tidepearl/0 rock/0 rock/1 rock/2 rock/3 rock_large/0 rock_large/1 rock_large/2 rock_large/3 rubble/0 rubble/1 rubble/2 rubble/3 rune_stone/0 rune_stone/1 rune_stone/2 sacks/0 skull_pile/0 stairs/0 stairs/1 statue/0 statue/1 statue/2 statue_broken/0 statue_broken/1 statue_broken/2 statue_giant/0 statue_giant/1 stump/0 stump/1 table/0 table/1 table/2 torch/0 torch/1 torch/2 tree_dead/0 tree_dead/1 tree_dead/2 tree_giant/0 tree_giant/1 tree_pine/0 tree_pine/1 tree_pine/2 tree_twisted/0 tree_twisted/1 tree_twisted/2 urn/0 urn/1 urn/2 urn/3 well well/1 woodpile/0';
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
