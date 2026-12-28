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
  a_boots_: 'apprentice banner cinder coral courier court crescent crypt drover dunes eel fernwitch goad hull iceweave kelp kiln leaf livery mercenary merchant mourner noon patchwork prism quietfolk rampart raven rimeguard shell shutter smith stag tinder tyrant vigil',
  a_chest_: 'banner bark bark#shoulder crypt fernwitch#shoulder kiln kiln#back leaf#shoulder rampart stag stag#back stag#shoulder',
  a_gloves_: 'bark courier court goad prism rampart',
  a_helm_: 'banner bark cinder coral courier court crescent crypt delver drover dunes fernwitch hull kiln mercenary merchant noon prism rampart rimeguard shell shutter smith stag tinder',
  a_legs_: 'bark eel rampart',
  j_: 'amulet_acorn amulet_chainlink amulet_citykey amulet_coalheart amulet_emberglass amulet_fang amulet_firefly amulet_guardorder amulet_mourning amulet_oathcoin amulet_oracleeye amulet_pearlstring amulet_princeseal amulet_shellcoin amulet_stagheart amulet_thorncollar amulet_tidetear ring_bramble ring_citizen ring_corona ring_dew ring_drowned ring_eel ring_ember ring_hunter ring_judge ring_kings ring_link ring_pearl ring_prism ring_root ring_stagseal ring_tyrant ring_umbra ring_widow',
  o_banner_: 'dusk sheet tails torn',
  o_bell_: 'cage desk hand shell twin',
  o_codex_: 'cinder eye herbal law moss tide',
  o_device_: 'astrolabe hourglass mirror musicbox quill sextant spyglass',
  o_fetish_: 'bottle bundle corn eye jaw stag star',
  o_knives_: 'leaf shard star thorn',
  o_lamp_: 'antler crown miner shell sledge spire tower',
  o_mask_: 'fox moon moth smile',
  o_orb_: 'chain claw honey nest rings snow wave',
  o_poison_: 'courtly eel ember spore',
  o_relic_: 'dome gable',
  o_shield_: 'antler buckler coffin corona gate king masterwork porthole shell slag sledge tray',
  o_shroud_: 'pelt sheet',
  o_tool_: 'claws crampons whip',
  o_urn_: 'canopic skull tall',
  o_wardstone_: 'cross menhir ring tile',
  o_warhorn_: 'conch ram stag',
  s_: 'ash_chain_boots drowned_prayers_amulet drowned_prayers_helm endless_road_boots gravediggers_boots half_dark_boots half_dark_helm kings_gate_helm lampwrights_helm sledge_ride_chest#shoulder sledge_ride_helm summer_garden_chest#shoulder white_trail_boots',
  u_: 'ancestor_drum anvil_song ashen_wreath borrowed_hour clockwork crier_hat death_knell deep_voice ferryman flood_staff frozen_tear half_gate hare_leap hollow_star judges_hood kindled_crown kings_promise last_daylight last_word living_bark long_debt name_lantern needle_thread= oak_oath oak_oath#side open_eye second_moon= shuttle= smoke_mirror snow_shovel snuffer star_steps straw_hat tyrants_chain unwritten_name venom_ledger white_antlers',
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
const OBJECTS = 'barrel/0 barrel/1 gravestone/0 pillar/0 pillar_broken/0 rock_large/0 sacks/0 statue/0 tree_pine/0 tree_twisted/0 urn/0 well';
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
