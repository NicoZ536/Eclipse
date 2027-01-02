/** Zentrale ID-Listen. Alle Pakete (Sim, Render, UI, Netz, Audio) beziehen sich ausschließlich auf diese Namen. */
import { CHAIN_READY, FROST_READY, LIGHT_READY, MORNING_READY, SEA_READY, UNDERCITY_READY } from '../data/stages';

export type ClassId = 'guardian' | 'shade' | 'arcanist' | 'soulcaller';
export const CLASS_IDS: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];

/** KI-Begleiter: Wächter, Arkanist, Jäger, Seelenheiler. */
export type CompanionId = 'c_guardian' | 'c_arcanist' | 'c_hunter' | 'c_healer';
export const COMPANION_IDS: CompanionId[] = ['c_guardian', 'c_arcanist', 'c_hunter', 'c_healer'];

export type Element = 'physical' | 'fire' | 'ice' | 'lightning' | 'shadow' | 'arcane' | 'poison' | 'spirit';
export const ELEMENTS: Element[] = ['physical', 'fire', 'ice', 'lightning', 'shadow', 'arcane', 'poison', 'spirit'];

export type WeaponType =
  | 'sword_shield' | 'hammer' | 'greatsword'
  | 'daggers' | 'shortsword' | 'shadowblades'
  | 'staff' | 'runefocus' | 'crystal'
  | 'soulstaff' | 'totem' | 'cursedbook';
export const CLASS_WEAPONS: Record<ClassId, WeaponType[]> = {
  guardian: ['sword_shield', 'hammer', 'greatsword'],
  shade: ['daggers', 'shortsword', 'shadowblades'],
  arcanist: ['staff', 'runefocus', 'crystal'],
  soulcaller: ['soulstaff', 'totem', 'cursedbook'],
};

/** Nur aus dem Inhaltspaket: eigene Klassen und Waffenarten, und von welchen des Spiels sie Körper, Stimme, Haltung und Bewegungen haben. Im Spiel leer. */
export const CLASS_KIN: Record<string, ClassId> = {}, WEAPON_KIN: Record<string, WeaponType> = {};
export const classKin = (id: string): ClassId => CLASS_KIN[id] ?? (id as ClassId), weaponKin = (id: string): WeaponType => WEAPON_KIN[id] ?? (id as WeaponType);

/** Darf diese Klasse tragen, was für jene gemacht ist? Eigene Klassen teilen die Ausrüstung ihres Vorbilds. */ export const wears = (classId: string, made: string | null | undefined): boolean => !made || made === classId || made === CLASS_KIN[classId];

/** Kapitel: eines je Gebiet, dazu die vereisten Türen, die in mehreren alten Gebieten spielen */ export type ChapterId = RegionId | 'doors';
export type RegionId = 'hub' | 'woods' | 'valtheris' | 'sanctum' | 'ashlands' | 'citadel'
  /** Nebengebiet: hängt über REGION_GATE an einem Boss, nicht an der Reihenfolge der Haupthandlung */ | 'frostcrown' /** Wüste am Leuchtturm, öffnet sich nach der letzten Jagd */ | 'lightsands'
  /** Die Kette hinauf: Aufstieg ohne Ende (sim/world/climb) */ | 'skychain' /** Nebelmeer: Inseln, dazwischen das Boot */ | 'mistsea' /** Land im Morgen, ganz am Ende */ | 'morningland' | 'undercity';
/** Alle Gebiete, die es im Spiel gerade gibt; Nebengebiete nur, wenn ihre Etappe eingeschaltet ist (data/stages) */
export const EXPEDITION_REGIONS: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', ...(FROST_READY ? ['frostcrown' as const] : []), ...(LIGHT_READY ? ['lightsands' as const] : []), ...(CHAIN_READY ? ['skychain' as const] : []), ...(SEA_READY ? ['mistsea' as const] : []), ...(UNDERCITY_READY ? ['undercity' as const] : []), ...(MORNING_READY ? ['morningland' as const] : [])];
/** Kennung eines eigenen Gebiets aus dem Editor. Der Hauptfaden des Spielservers kennt dessen Inhalt nicht; ob es das Gebiet gibt und der Held hinein darf, sagt `Hero.base.regions`. */
export const isOwnRegion = (v: unknown): v is RegionId => typeof v === 'string' && /^x_[a-z0-9_]{1,36}$/.test(v);
/** Gebiete der Haupthandlung: Jedes öffnet sich mit dem Boss des vorigen. */
export const STORY_REGIONS: RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];

export type EnemyId =
  // Grundrollen (alle Regionen, Auswahl je Region)
  | 'lost' | 'shadow_hunter' | 'cursed_knight' | 'mist_witch' | 'soul_eater' | 'colossus' | 'shadeling'
  // Regionale Gegner
  | 'thorn_beast'      // Wälder: vierbeinige Dornenbestie, Sturmangriff
  | 'ruin_archer'      // Valtheris: Skelettschütze
  | 'drowned'          // Heiligtum: Ertrunkener, greift und durchnässt
  | 'tide_priest'      // Heiligtum: heilt und schützt andere
  | 'ember_fiend'      // Aschelande: schnell, explodiert
  | 'ash_shaman'       // Aschelande: Feuerzonen, Verstärkung
  | 'eclipse_acolyte'  // Zitadelle: teleportierender Zauberer
  // Frostkrone
  | 'rime_walker'      // erfrorener Reisender, Eispanzer
  | 'ice_hound'        // Schlittenhund, jagt im Rudel
  | 'snow_lurker'      // gräbt sich durch den Schnee
  | 'crown_archer'     // Armbrust von den Zinnen
  | 'frost_weaver'     // löscht Feuer, panzert andere
  | 'warmth_thief'     // stiehlt Wärme
  | 'glacier'          // Eisriese, rollt Schneekugeln
  // Wüste am Leuchtturm
  | 'dune_walker'      // ausgetrockneter Reisender, deckt im Licht die Augen ab
  | 'sand_jackal'      // Rudel, meidet den Strahl
  | 'glass_beetle'     // bricht den Strahl in drei Lichtbahnen
  | 'mirror_bearer'    // Messingspiegel als Schild
  | 'lamp_moth'        // im Licht stärker statt schwächer
  | 'oil_carrier'      // wirft Öllachen
  | 'tomb_guard'       // steht starr im Dunkeln
  // Nebelmeer
  | 'wreck_sailor'     // Ertrunkener Matrose, zieht mit dem Enterhaken heran
  | 'shell_crab'       // Panzerkrabbe, von vorn gepanzert
  | 'storm_gull'       // kreist und stößt herab
  | 'anchor_hauler'    // wirft den Anker, der danach feststeckt
  | 'fog_singer'       // ihr Lied zieht heran
  | 'lure_fisher'      // lockt mit einem leuchtenden Köder
  | 'creek_eel'        // taucht aus Watt und Wasser auf
  // Das Land im Morgen
  | 'veil_walker'      // unter einem Leintuch durchs Licht
  | 'shutter_guard'    // Fensterladen als Schild
  | 'night_moth'       // Falterschwarm, meidet Licht
  | 'candle_snuffer'   // hängt helle Plätze zu
  | 'bell_footman'     // treibt andere an
  | 'scarecrow'        // steht still im Feld
  // Unterstadt: alle blind, sie hören (sim/world/noise)
  | 'cellar_dweller'   // tastet sich voran
  | 'wall_listener'    // hört am weitesten, ruft die anderen
  | 'tunnel_digger'    // gräbt sich zum Geräusch
  | 'bell_bearer'      // Handglocken, Schallwellen
  | 'cave_bat'         // Fledermaus, kommt im Schwarm
  | 'beam_carrier'     // Riese mit Stützbalken
  // Karhaz' Soldaten
  | SoldierId
  // Die Kette hinauf
  | 'link_crawler'     // Kettenwurm: schnellt in gerader Bahn vor
  | 'link_mender'      // Flickgeselle: dreht Bolzen fest, schweißt Schilde an
  // Zerschlagbares der Hauptleute: Gerlinds Fahne, Veits Flaschen
  | 'war_banner' | 'tonic_flask' | 'boat_hull' /** Kern einer Brutstelle (data/quests/beats/nest) */ | 'beat_core'
  // Bosse
  | BossId
  // Zwischengegner
  | MidbossId
  // Trainingsplatz
  | 'training_dummy';
export type BossId = 'hollow_stag' | 'fallen_guardian' | 'drowned_oracle' | 'ash_tyrant' | 'eclipse_heart' | 'frost_nurse' | 'light_keeper' | 'fleet_captain' | 'house_steward' | 'councilman'
  /** Zwischenbosse: stehen in Siegelräumen, zählen nicht als Boss des Gebiets */ | MiniBossId;
export type MiniBossId = 'snow_warden' | 'town_crier' | WardenId | CaptainId /** Kasimir, der letzte Hauptmann: steht nicht auf dem Jagdbrett */ | 'chain_marshal' | SmithId | SeaBossId /** Weberin im Land im Morgen */ | 'cloth_weaver';
/** Arnulf und Frauke, die Schmiede oben an der Kette */
export type SmithId = 'chain_father' | 'chain_daughter';
export const SMITH_IDS: SmithId[] = ['chain_daughter', 'chain_father'];
/** Wer im Nebelmeer die Signalfeuer hütet, Reihenfolge der Inseln */
export type SeaBossId = 'net_master' | 'fog_ringer' | 'wreck_bosun';
export const SEA_BOSS_IDS: SeaBossId[] = ['net_master', 'fog_ringer', 'wreck_bosun'];
/** Inseln des Nebelmeers */
export type IsleId = 'holm' | 'reef' | 'wrecks' | 'watch';
export const ISLE_IDS: IsleId[] = ['holm', 'reef', 'wrecks', 'watch'];
/** Karhaz' Hauptleute auf dem Jagdbrett, Reihenfolge der Gebiete (data/hunts) */
export type CaptainId = 'cap_houndmaster' | 'cap_banner' | 'cap_shield' | 'cap_drummer' | 'cap_ferryman' | 'cap_surgeon' | 'cap_powder' | 'cap_chainer' | 'cap_watcher' | 'cap_twins' | 'cap_quarter';
/** Was am Jagdbrett zur Wahl steht: ein Hauptmann oder, nach allen elf, der letzte Zettel */
export type HuntPick = CaptainId | 'last_camp';
export const CAPTAIN_IDS: CaptainId[] = ['cap_houndmaster', 'cap_banner', 'cap_shield', 'cap_drummer', 'cap_ferryman', 'cap_surgeon', 'cap_powder', 'cap_chainer', 'cap_watcher', 'cap_twins', 'cap_quarter'];
/** Ihre Soldaten */
export type SoldierId = 'sol_pike' | 'sol_shield' | 'sol_crossbow' | 'sol_drum' | 'sol_medic' | 'sol_hook' | 'sol_sapper' | 'war_hound';
export const SOLDIER_IDS: SoldierId[] = ['sol_pike', 'sol_shield', 'sol_crossbow', 'sol_drum', 'sol_medic', 'sol_hook', 'sol_sapper', 'war_hound'];
/** Regeln der Aufträge vom Brett (sim/world/hunts/jobs) */
export type JobRule = 'parcel' | 'gather' | 'dry' | 'swift' | 'elites' | 'patrol' | 'standing' | 'pages';
/** Wärter hinter den vereisten Türen, Reihenfolge wie DOOR_IDS */
export type WardenId = 'mill_warden' | 'lodge_warden' | 'archive_warden' | 'belfry_warden' | 'bath_warden' | 'boat_warden' | 'forge_warden' | 'kiln_warden';
export const WARDEN_IDS: WardenId[] = ['mill_warden', 'lodge_warden', 'archive_warden', 'belfry_warden', 'bath_warden', 'boat_warden', 'forge_warden', 'kiln_warden'];
/** Vereiste Türen: Orte hinter einer Tür, je Lauf höchstens einer (sim/world/doors) */
export type DoorId = 'mill' | 'lodge' | 'archive' | 'belfry' | 'bath' | 'boathouse' | 'chainforge' | 'kiln';
export const DOOR_IDS: DoorId[] = ['mill', 'lodge', 'archive', 'belfry', 'bath', 'boathouse', 'chainforge', 'kiln'];
/** Bosse der Gebiete, in der Reihenfolge von EXPEDITION_REGIONS; auch die ausgeschalteter Etappen */
export const BOSS_IDS: Exclude<BossId, MiniBossId>[] = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper', 'fleet_captain', 'councilman', 'house_steward'];
/** Bosse der Haupthandlung */
export const STORY_BOSSES: BossId[] = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'];
export const MINI_BOSS_IDS: MiniBossId[] = ['snow_warden', 'town_crier', ...WARDEN_IDS, ...CAPTAIN_IDS, 'chain_marshal', ...SMITH_IDS, ...SEA_BOSS_IDS, 'cloth_weaver'];

/** Zwischengegner: einer je Gebiet, in der Mitte seines Kapitels. Stärker als eine Elite, schwächer als der Boss. */
export type MidbossId = 'raven_hunter' | 'wall_captain' | 'high_priest' | 'chain_smith' | 'chain_master';
export const MIDBOSS_IDS: MidbossId[] = ['raven_hunter', 'wall_captain', 'high_priest', 'chain_smith', 'chain_master'];

/** Beschworene Verbündete. */
export type SummonId = /** Schützlinge der Aufträge, siehe data/quests/ward.ts */ 'ward_guest' | 'ward_fire' | 'ward_site' | /** kämpft nach einem Ablauf mit (data/quests/beats/ally) */ 'beat_friend' | 'spirit_guard' | 'lost_soul' | 'shadow_clone'
  /** Spiegelbild des Ertrunkenen Orakels (gegnerisch, verblasste Kopie des Bosses) */ | 'mirror_image'
  /** Spiegelbild Hannos: sieht genau aus wie er, wirft aber keinen Schatten */ | 'twin_image';

export type StatusId =
  | 'burn' | 'chill' | 'freeze' | 'shock' | 'wet' | 'weaken' | 'mark' | 'poison' | 'bleed'
  | 'stun' | 'root' | 'slow' | 'silence' | 'vulnerable' | 'soulbind' | 'taunt' | 'curse'
  | 'invisible' | 'invulnerable' | 'haste' | 'regen' | 'fortify' | 'empower' | 'enrage'
  /** Kälte der Frostkrone: steigt fern von Feuern in Stufen */ | 'cold' /** aufgewärmt */ | 'warm'
  /** Rauch der Köhlerhütte: Atemnot */ | 'breathless'
  /** Hitze im Turmlicht: steigt in Stufen (sim/world/beam) */ | 'heat' /** vom Licht geblendet: mehr Schaden, langsamer */ | 'dazzled'
  /** an Bord: Die Bewegung rudert das Boot, die Figur sitzt still */ | 'aboard'
  /** Land im Morgen: Held im Licht, Verlorener im Licht, Verlorener im Schatten */ | 'daylit' | 'sunstruck' | 'shaded'
  /** Unterstadt: So laut ist man gerade, Stufe 1 bis 3 */ | 'loud';

export type EliteModId = 'volatile' | 'summoner' | 'defiler' | 'mender' | 'frenzied' | 'shielded' | 'swift' | 'vampiric' | 'frostbound' | 'stormcharged';

export type DifficultyId = 'wanderer' | 'veteran' | 'nightmare' | 'eclipse';
export const DIFFICULTY_IDS: DifficultyId[] = ['wanderer', 'veteran', 'nightmare', 'eclipse'];

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic';
export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#b9bcc6', uncommon: '#6fcf7a', rare: '#5aa2ff', epic: '#b66bff', legendary: '#ff9b3d', mythic: '#ff4d6d',
};
export const RARITY_NAME: Record<Rarity, string> = {
  common: 'Gewöhnlich', uncommon: 'Ungewöhnlich', rare: 'Selten', epic: 'Episch', legendary: 'Legendär', mythic: 'Mythisch',
};

export type EquipSlot = 'weapon' | 'offhand' | 'helm' | 'chest' | 'gloves' | 'legs' | 'boots' | 'amulet' | 'ring1' | 'ring2';
export const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring1', 'ring2'];

/** Dauerhafte Ressourcen. `gold`/`essence`/`shards` überall, der Rest regional. */
export type ResourceId = 'gold' | 'essence' | 'shards' | 'moonwood' | 'valtherite' | 'tidepearl' | 'emberglass' | 'voidcore' | 'wintersilver' | 'sunglass' | 'seaamber' | 'dawnamber' | 'bellbrass';
export const RESOURCE_IDS: ResourceId[] = ['gold', 'essence', 'shards', 'moonwood', 'valtherite', 'tidepearl', 'emberglass', 'voidcore', 'wintersilver', 'sunglass', 'seaamber', 'bellbrass', 'dawnamber'];
export const RESOURCE_NAME: Record<ResourceId, string> = {
  gold: 'Gold', essence: 'Seelenessenz', shards: 'Eclipse-Splitter', moonwood: 'Mondholz',
  valtherite: 'Valtherit', tidepearl: 'Gezeitenperle', emberglass: 'Glutglas', voidcore: 'Leerenkern', wintersilver: 'Wintersilber', sunglass: 'Sonnenglas', seaamber: 'Nebelbernstein', dawnamber: 'Morgenbernstein', bellbrass: 'Glockenmessing',
};
export const REGION_RESOURCE: Record<Exclude<RegionId, 'hub'>, ResourceId> = {
  woods: 'moonwood', valtheris: 'valtherite', sanctum: 'tidepearl', ashlands: 'emberglass', citadel: 'voidcore', frostcrown: 'wintersilver', lightsands: 'sunglass', skychain: 'voidcore', mistsea: 'seaamber', morningland: 'dawnamber', undercity: 'bellbrass',
};

export type BuildingId = 'smithy' | 'archive' | 'sanctuary' | 'market' | 'training' | 'portal';
export const BUILDING_IDS: BuildingId[] = ['smithy', 'archive', 'sanctuary', 'market', 'training', 'portal'];

/** Animationsnamen, die die Simulation setzt und die Figuren-Darstellung abspielt. */
export type AnimClip =
  | 'idle' | 'walk' | 'run' | 'sprint' | 'dodge'
  | 'attack1' | 'attack2' | 'attack3' | 'heavy' | 'thrust' | 'sweep' | 'slam' | 'spin' | 'leap' | 'dash'
  | 'cast' | 'castUp' | 'castGround' | 'channel' | 'summon' | 'throw' | 'bow' | 'shout' | 'roar'
  | 'guard' | 'parry' | 'hit' | 'stagger' | 'stun' | 'downed' | 'death' | 'revive' | 'interact' | 'spawn' | 'victory';

/** Bodenarten der begehbaren Zellen. */
export const GROUND = { grass: 0, path: 1, stone: 2, dirt: 3, shallow: 4, ash: 5, tile: 6, corrupted: 7, moss: 8, ember: 9, wood: 10, snow: 11, ice: 12, /** Dünen mit Rippeln */ sand: 13, /** versandete Platten */ slab: 14, /** Acker und Stoppelfeld */ field: 15 } as const;
/** Füllung nicht begehbarer Zellen (bestimmt, was die Umgebung dort zeigt). */
export const SOLID = { none: 0, void: 1, cliff: 2, wall: 3, forest: 4, water: 5, lava: 6, ruin: 7 } as const;

export type PropKind =
  // Natur
  | 'tree_dead' | 'tree_pine' | 'tree_twisted' | 'tree_giant' | 'stump' | 'log' | 'bush' | 'fern' | 'mushroom_glow' | 'rock' | 'rock_large' | 'roots' | 'reeds' | 'coral' | 'vines' | 'thorns'
  // Ruinen und Bauwerke
  | 'pillar' | 'pillar_broken' | 'wall_ruin' | 'arch' | 'arch_broken' | 'statue' | 'statue_broken' | 'statue_giant' | 'stairs' | 'obelisk' | 'rubble' | 'gravestone' | 'coffin' | 'altar' | 'well' | 'fence' | 'gatehouse' | 'tower_ruin' | 'house_ruin' | 'bridge_rail'
  // Lager und Kleinteile
  | 'tent' | 'campfire' | 'crate' | 'barrel' | 'cart' | 'sled' | 'banner' | 'banner_torn' | 'cage' | 'bones' | 'skull_pile' | 'weapon_rack' | 'bookshelf' | 'table' | 'candles' | 'urn'
  // Licht und Magie
  | 'torch' | 'brazier' | 'lantern' | 'crystal_blue' | 'crystal_violet' | 'rune_stone' | 'rift' | 'monolith' | 'chain_pillar' | 'eclipse_shard'
  // Aschelande
  | 'lava_vent' | 'charred_tree' | 'obsidian' | 'giant_ribs' | 'forge_ruin'
  // Heimatbasis: Brannocs Arbeitsplatz
  | 'anvil'
  // Aschelande: Erzbahn, Glashütte, Kohle, Zoll und Sonnenkette
  | 'rail_track' | 'ore_cart' | 'crane' | 'chimney' | 'glass_kiln' | 'glass_orbs' | 'coal_heap' | 'toll_bar' | 'roof_buried' | 'sun_link' | 'trip_hammer' | 'giant_skull' | 'fire_bowl' | /** großes Fernrohr der Sternwarte */ 'telescope' | /** liegendes Riesenfass */ 'cask'
  // Heimatbasis: was mit den Kapiteln einzieht
  | 'woodpile' | 'sacks' | 'blocks' | 'boat' | 'hen' | 'nets' | 'easel' | 'laundry' | 'lamp_line' | 'bunting' | 'feast'
  // Frostkrone
  | 'ice_spire' | 'snow_drift' | 'sledge' | 'frozen_traveler' | 'frozen_fountain' | 'firewood' | 'child_bed'
  // Wüste am Leuchtturm
  | 'lighthouse' | 'wind_stone' | 'dune_tent' | 'blind_mirror' | 'buried_colossus' | 'brass_lamp' | 'drafting_table' | /** Sandwehe, man läuft hindurch */ 'sand_drift' | /** kahle, windschiefe Palme */ 'dead_palm'
  // Orte hinter vereisten Türen
  | 'millstone' | 'gearwork' | /** einzelnes Zahnrad, das man tragen kann */ 'cogwheel' | 'flour_sacks' | 'pelt_rack' | 'hearth' | 'fur_rug' | 'archive_shelf' | 'lectern' | 'book_pile' | 'bell_frame' | 'bell_rope' | 'straw_mat' | 'plinth' | 'bath_stove' | 'pipes' | 'bath_tub' | 'boat_wreck' | 'net_rack' | 'mooring' | 'chain_link' | 'drop_hammer' | 'hammer_pad' | 'cold_forge' | 'charcoal_kiln' | 'bellows'
  // Nebelmeer
  | 'ship_rib' | 'mast' | 'ship_stern' | 'figurehead' | 'anchor' | 'stilt_hut' | 'fish_rack' | 'smoke_hut' | 'buoy' | 'kelp' | 'shells' | /** offene Riesenmuschel mit Perle */ 'giant_clam' | 'driftwood' | 'sea_stack' | 'bell_tower' | 'jetty' | 'sail_tent'
  // Unterstadt
  | 'cellar_door' | 'prop_beam' | 'bunk' | 'candle_wall' | 'chalk_wall' | 'dug_earth'
  // Das Land im Morgen
  | 'cloth_line' | 'wheat' | 'haystack' | 'apple_tree' | 'flower_bed' | 'farmhouse' | 'sun_gate' | 'garden_bench' | 'loom' | 'long_table' | 'greenhouse_wall' | 'sundial' | 'swing' | 'beehive'
  // Wahrzeichen: Stadt und Handwerk
  | 'printing_press' | 'wine_press' | 'kettledrums' | /** erhöhtes Pult mit drei hohen Lehnen */ 'judge_seat' | /** Bühnenportal: 0 mit Vorhang, 6 m · 1 offen, 12 m bei Größe 1,2 */ 'stage_arch' | /** halb herabgelassenes Fallgitter */ 'portcullis' | /** Sänfte */ 'palanquin' | 'gallows'
  // Wahrzeichen: Aschelande und Wüste
  | 'coal_tower' | 'salt_hill' | /** 0 stehend · 1 liegend */ 'donkey' | /** Zolltor mit zwei Türmen, 8 m Durchfahrt bei Größe 1,25 */ 'toll_gate' | /** Kuppelgerippe, 14 m bei Größe 1,5 */ 'dome_ribs' | /** Tür des Leuchtturms mit Freitreppe */ 'tower_door' | /** aufgerissener Schiffsrumpf, 14 m bei Größe 1,5 */ 'ship_hull' | /** verhängter Standspiegel */ 'veiled_mirror'
  // Wahrzeichen: Zuflucht, Land im Morgen, Himmelskette, Unterstadt
  | 'bread_oven' | /** Stein der Fortgegangenen */ 'memorial_stone' | /** großes Lesepult mit aufgeschlagenem Buch */ 'grand_lectern' | 'scarecrow_post' | 'coach' | /** Holzhund auf Rädern neben Kinderschuhen */ 'toy_dog' | 'hammock' | /** der große Nagel der Himmelskette */ 'great_nail' | /** Lastenkorb am Seil */ 'cargo_basket' | /** offene Bodenklappe */ 'trapdoor'
  // Heimatbasis: Gebäude (scale = 1, variant = Ausbaustufe 0..3)
  /** Altar der vier Wege am Weiher */ | 'path_altar'
  | 'b_smithy' | 'b_archive' | 'b_sanctuary' | 'b_market' | 'b_training' | 'b_portal';
