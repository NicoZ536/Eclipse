/** Zuordnung von Zonen zu ihrer Darstellung: erst bekannte Namen, dann Schlagworte, zuletzt das Element. */
import type { Element } from '../../contracts/ids';
import type { Zone } from '../../contracts/sim';
import type { GroundStyle } from './zonesGround';
import type { Pal } from './zonesGl';
import { MORNING_LOOKS, type MorningForm } from './zonesMorningGl';

/** großer aufrechter Körper einer Zone, siehe zonesForms.ts */
export type ZoneForm = 'tide' | 'geyser' | 'sickle' | 'heave' | 'wall' | 'thorns' | /** leichte Dornenspur */ 'briar' | 'gaze' | /** Kettenglieder entlang Bahn oder Ring */ 'chain' | /** glühende Kette */ 'hotChain' | /** Kettenglied fällt vom Himmel */ 'linkfall' | /** Raben stürzen die Bahn entlang */ 'ravens';
/** Körper der Frostkrone, siehe zonesFrost.ts */
export type FrostForm = 'icicle' | 'spires' | 'thread' | 'floe' | 'slide' | 'dump' | 'heap' | 'mound' | 'sledge' | 'blaze' | 'lantern' | /** Fundstücke aus dem Land im Morgen */ 'apple' | 'spool';
/** Orte hinter vereisten Türen, siehe zonesDoors.ts */
export type DoorForm = 'floor' | 'turn' | 'stone' | 'plank' | 'trap' | 'shut' | 'landing' | 'wax' | 'snuff' | 'soot' | 'peal' | 'weight' | 'flood' | 'slick' | 'plinth' | 'wavelet' | 'hole' | 'sunk' | 'net' | 'hammer' | /** kleiner Hammer eines Fundstücks */ 'tap' | 'links' | 'fume' | 'trail' | 'coals' | 'lamp';
/** Jagd: Hauptleute und Soldaten, siehe zonesHunts.ts */
export type HuntForm = 'march' | 'dressing' | 'stakes' | 'paws' | 'sun' | 'lash' | 'pennant' | 'vault' | 'cobble' | 'count' | 'wave' | 'roll' | 'tread' | 'wet' | 'bow' | 'ether' | 'glow' | 'barrel' | 'cracker' | 'fuse' | 'charge' | 'chain' | 'peg' | 'whip' | 'rust' | 'gabion' | 'line' | 'rack' | 'crank' | 'caltrops' | 'shade' | 'shards' | 'cane' | 'ambush' | 'fur' | 'belly' | 'snow' | 'stores';
/** Wüste am Leuchtturm, siehe zonesLight.ts */
export type LightForm = 'prism' | 'glare' | 'wreath' | 'stream' | 'hand' | /** Turmlicht im Weltmaterial, hier nur Funken */ 'cast' | 'strand' | 'drop' | 'disc' | 'focus' | 'splat' | 'puddle' | 'fire' | 'scales' | 'wake' | 'swell' | 'block' | 'shell' | 'gauge' | 'shard' | 'crank' | 'dawn';
/** Nebelmeer, siehe zonesSea.ts */
export type SeaForm = 'anchor' | 'barrels' | 'crew' | 'mast' | 'ball' | 'lure' | 'lamp' | 'pool' | 'back' | 'wake' | 'song' | 'stream';
/** Land im Morgen: Tücher, Wachs, Fäden, Teppiche, siehe zonesMorningFoes.ts */
export type DawnForm = 'shade' | 'cloth' | 'candles' | 'dust' | 'pool' | 'bell' | 'tone' | 'straw' | 'lane' | 'thread' | 'snap' | 'fall' | 'gust' | 'run' | 'drop' | 'carpet' | 'keys' | 'pull' | 'whip' | 'blind' | 'grief';
/** Unterstadt, siehe zonesUnder.ts */
export type UnderForm = 'soil' | 'rock' | 'latch' | 'gavel' | 'crowd';
export interface ZoneLook {
  sun?: LightForm;
  sea?: SeaForm;
  dawn?: DawnForm; /** Mehrere Flächen nacheinander: Bis so viele Sekunden vor dem Einschlag nur Schraffur, erst dann füllt sie sich */ late?: number;
  under?: UnderForm;
  hunt?: HuntForm; /** helle Plätze, siehe zonesMorning.ts */ morn?: MorningForm;
  door?: DoorForm; /** ohne Bodenbild: Der Körper zeigt schon alles */ hide?: boolean; /** ganzer Raum: Ankündigung nur als Schraffur, damit Boden und rettende Kreise lesbar bleiben */ wide?: boolean; /** gehört Gegnern, tut aber nicht weh: keine Ankündigung in Rot */ still?: boolean;
  frost?: FrostForm; /** keine Gefahr: ohne roten Saum, auch wenn sie Gegnern gehört */ calm?: boolean;
  form?: ZoneForm; /** Farbe des Körpers, sonst wie der Boden */ formPal?: Pal;
  ground: GroundStyle; pal: Pal;
  /** aufrechte Zeichnungen je Quadratmeter Fläche (Höchstzahl begrenzt zones.ts) */ up?: 'flame' | 'wisp' | 'curl' | 'rays'; upN?: number; upSize?: [w: number, h: number]; /** nur am Rand */ upRim?: boolean;
  solid?: 'ice' | 'rock' | 'arrow' | 'jaw' | 'shade'; solidN?: number; dome?: boolean; bolt?: boolean;
  /** Lichtstärke, 0 = keins */ light?: number; /** Aufgerissener Himmel: kreisende Wolken mit Vorblitzen über der Fläche */ sky?: boolean; /** Ausklang in Sekunden, wenn er vom üblichen abweicht */ fade?: number;
  /** Auslösen zeichnet ein eigenes Rezept (recipes/bossesB.ts), hier entfallen Aufriss und Stoff */ quiet?: boolean; /** Rezept zeichnet den Körper, hier fliegt nur loses Zeug */ bare?: boolean;
}
const FIRE: ZoneLook = { ground: 'fire', pal: 'fire', up: 'flame', upN: 1.1, upSize: [1, 1.5], light: 15 }, FROST: ZoneLook = { ground: 'frost', pal: 'ice', solid: 'ice', solidN: 0.75, light: 6 }, POISON: ZoneLook = { ground: 'poison', pal: 'poison', light: 4 },
  SHADOW: ZoneLook = { ground: 'shadow', pal: 'shadow', up: 'flame', upN: 0.5, upSize: [0.7, 1.15], light: 6 }, VORTEX: ZoneLook = { ground: 'vortex', pal: 'shadow', light: 10 }, RUNE: ZoneLook = { ground: 'rune', pal: 'arcane', light: 8 }, STORM: ZoneLook = { ground: 'storm', pal: 'lightning', light: 14 },
  SOUL: ZoneLook = { ground: 'soul', pal: 'spirit', up: 'wisp', upN: 0.4, upSize: [0.5, 1.05], light: 7 }, WARD: ZoneLook = { ground: 'ward', pal: 'ward', dome: true, light: 7 }, HEAL: ZoneLook = { ground: 'heal', pal: 'heal', up: 'rays', upN: 0.45, upSize: [1.1, 1.5], light: 8 },
  SMOKE: ZoneLook = { ground: 'smoke', pal: 'smoke', up: 'curl', upN: 0.85, upSize: [2.1, 1.6] }, QUAKE: ZoneLook = { ground: 'quake', pal: 'physical', solid: 'rock', solidN: 0.9 }, WATER: ZoneLook = { ground: 'water', pal: 'water', light: 3 }, PLAIN: ZoneLook = { ground: 'plain', pal: 'physical' };
const ECLIPSE: ZoneLook = { ground: 'rune', pal: 'eclipse', light: 12 }, VOID: ZoneLook = { ground: 'void', pal: 'eclipse' }, LAMP: ZoneLook = { ground: 'lamp', pal: 'gold', light: 11 };

const RIFT: ZoneLook = { ...SHADOW, up: undefined, solid: 'shade', solidN: 1.2, light: 14 }, OATH: ZoneLook = { ...RUNE, pal: 'gold' };
const ICY: ZoneLook = { ground: 'frost', pal: 'ice', light: 4 }, DRIFT: ZoneLook = { ground: 'snow', pal: 'snow' };
const NAMED: Record<string, ZoneLook> = {
  fire_pool: FIRE, fire_burst: { ...FIRE, light: 26 }, volatile: { ...FIRE, light: 34 }, frost_field: FROST, ice_burst: { ...FROST, solidN: 1.4 }, poison_pool: POISON, shadow_pool: SHADOW, void_rift: VORTEX,
  rift: RIFT, hex: { ...RUNE, pal: 'shadow', light: 14 }, quake: QUAKE, boulder: { ...QUAKE, solidN: 1.1 }, ground_wave: { ground: 'quake', pal: 'physical', form: 'heave', formPal: 'dust' },
  eclipse_wave: { ground: 'wave', pal: 'eclipse', light: 12, form: 'sickle' }, eclipse_ring: { ...ECLIPSE, form: 'wall', formPal: 'eclipse' }, eclipse_burst: { ...ECLIPSE, light: 22 }, eclipse_void: VOID, lightning_strike: { ...STORM, bolt: true, light: 40 }, arrow_rain: { ground: 'rain', pal: 'physical', solid: 'arrow', solidN: 1.5 },
  snare: { ground: 'snare', pal: 'gold', solid: 'jaw' }, shadow_snare: { ground: 'snare', pal: 'shadow', solid: 'jaw' }, protect_field: WARD, seal: { ground: 'seal', pal: 'eclipse', light: 5 },
  // Klassen, Segen, Legendäre, Spezialgegenstände
  burning_ground: FIRE, flame_circle: FIRE, flame_mantle: FIRE, fire_trail: FIRE, firebomb: { ...FIRE, light: 26 }, meteor: { ...FIRE, light: 34 }, blizzard: { ...FROST, solidN: 0.5 }, frostflask: FROST, ice_ground: FROST, frost_trail: FROST, frost_echo: FROST, venom_wake: POISON,
  crystal_mine: { ...RUNE, pal: 'ice' }, sky_tear: { ground: 'sky', pal: 'lightning', light: 20, sky: true }, smoke: SMOKE, shade_mist: SMOKE, shadow_echo: SHADOW, prey_mark: { ...RUNE, pal: 'shadow' }, void_heart: VORTEX, maw: { ...QUAKE, solidN: 0.6 }, oath_ring: OATH, wrath_aura: OATH, judgement_mark: { ...OATH, light: 20, fade: 0.06 }, judgement_pull: { ...VORTEX, pal: 'gold' },
  stone_calm: { ground: 'ward', pal: 'gold', light: 4 }, warding_banner: WARD, bulwark: WARD, life_thread: HEAL, grave_hands: SOUL, open_graves: SOUL, soul_well: { ...VORTEX, pal: 'spirit' },
  // Bosse
  aftershock: QUAKE, leap_landing: { ...QUAKE, quiet: true }, hoof_ring: { ground: 'wave', pal: 'physical', form: 'wall', formPal: 'dust' }, antler_roots: { ground: 'quake', pal: 'poison', form: 'thorns' }, thorn_ring: { ground: 'quake', pal: 'poison', form: 'thorns' }, thorn_trail: { ground: 'quake', pal: 'poison', form: 'briar' }, hunting_fissure: { ...FIRE, light: 12, bare: true }, void_rift_line: { ...RIFT, quiet: true }, fold_scar: RIFT, fold_exit: { ...RIFT, light: 20, quiet: true },
  geyser: { ...WATER, light: 10, form: 'geyser' }, cold_spring: WATER, drowning_flood: WATER, undertow: { ...VORTEX, pal: 'water' }, tidal_wave: { ground: 'wave', pal: 'water', form: 'tide' }, /* warm und still gegen die blaue Flut: hier bleibt es trocken */ tide_gap: { ground: 'ward', pal: 'gold', light: 6 }, safe_bubble: { ...WARD, pal: 'water' }, mirror_burst: { ...FROST, pal: 'water' }, gaze_beam: { ground: 'rune', pal: 'water', light: 16, form: 'gaze' },
  lava_fissure: { ...FIRE, bare: true }, lava_flood: FIRE, ember_pool: FIRE, ember_burst: { ...FIRE, light: 26 }, forge_embers: { ...FIRE, bare: true }, ash_meteor: { ...FIRE, light: 34, quiet: true }, ash_ring: { ground: 'wave', pal: 'fire', light: 12 },
  void_beam: { ...VOID, light: 18 }, /* Vorlauf: blass, damit nur der Strahl selbst tödlich aussieht */ void_beam_lead: { ground: 'lead', pal: 'eclipse' }, void_thorn: { ...RIFT, solidN: 1.6, bare: true }, wandering_void: VORTEX, eclipse_dark: { ground: 'dusk', pal: 'eclipse' }, shared_light: LAMP, lone_light: LAMP, fallen_light: LAMP, heart_ring: { ...ECLIPSE, bare: true }, heart_counter_ring: { ground: 'wave', pal: 'eclipse', light: 12 },
  // Frostkrone
  icicle: { ...ICY, frost: 'icicle', light: 7 }, ice_spikes: { ...ICY, frost: 'spires' }, frost_thread: { ...ICY, frost: 'thread', light: 5 }, ice_crack: { ...ICY, frost: 'floe' }, roof_slide: { ...DRIFT, frost: 'slide' }, snow_load: { ...DRIFT, frost: 'dump' }, snow_heap: { ...DRIFT, frost: 'heap', calm: true, fade: 1 }, snow_mound: { ...DRIFT, frost: 'mound', calm: true, fade: 0.35 },
  sledge_run: { ...DRIFT, frost: 'sledge' }, lantern_ring: { ...FIRE, up: undefined, light: 26, frost: 'blaze' }, /** Ofen auf dem Schlitten, wandert mit */ sled_stove: { ground: 'hearth', pal: 'gold', calm: true, light: 15, fade: 0.7 }, linn_lantern: { ground: 'hearth', pal: 'gold', calm: true, light: 15, fade: 0.7, frost: 'lantern' },
  /** Laterne beim Morgenzug, wandert mit: ein ganzer Kreis Tageslicht */ dawn_lantern: { ground: 'hearth', pal: 'gold', calm: true, light: 22, fade: 0.5 },
  // Wüste am Leuchtturm
  prism_ray: { ground: 'light', pal: 'light', sun: 'prism' }, shell_open: { ground: 'light', pal: 'gold', sun: 'shell', calm: true, still: true, fade: 0.25 }, mirror_glare: { ground: 'light', pal: 'light', sun: 'glare' }, moth_dust: { ground: 'light', pal: 'ether', sun: 'scales', fade: 0.5 },
  oil_splash: { ground: 'quake', pal: 'oil', sun: 'splat' }, oil_puddle: { ground: 'light', pal: 'oil', sun: 'puddle', calm: true, still: true, fade: 0.3 }, oil_fire: { ...FIRE, upN: 1.6, upSize: [1.15, 1.9], light: 18, sun: 'fire' }, wake_ring: { ground: 'quake', pal: 'sand', sun: 'wake' }, grave_crack: { ground: 'quake', pal: 'sand', sun: 'block' },
  jar_glow: { ground: 'light', pal: 'gold', sun: 'gauge', calm: true, still: true, fade: 0.25 }, jar_beam: { ground: 'light', pal: 'light', sun: 'stream', light: 22, fade: 0.25 }, light_drop: { ground: 'light', pal: 'light', sun: 'drop' }, jar_shard: { ground: 'light', pal: 'gold', sun: 'shard', calm: true, still: true, light: 5, fade: 0.4 }, shard_line: { ground: 'light', pal: 'light', sun: 'strand' },
  wreath_ray: { ground: 'light', pal: 'light', sun: 'wreath' }, disc_flash: { ground: 'light', pal: 'light', sun: 'disc' }, lens_spot: { ground: 'light', pal: 'light', sun: 'focus' }, hook_ring: { ground: 'quake', pal: 'sand', sun: 'swell' }, tower_sweep: { ground: 'light', pal: 'gold', sun: 'crank', calm: true, still: true, fade: 0.3 }, dawn_flash: { ground: 'plain', pal: 'light', sun: 'dawn', hide: true, wide: true, quiet: true }, hand_mirror: { ground: 'light', pal: 'light', sun: 'hand', calm: true, light: 14, fade: 0.25 },
  // Unterstadt
  earth_mound: { ground: 'quake', pal: 'physical', under: 'soil', hide: true, calm: true, still: true, fade: 0.35 }, rockfall: { ground: 'quake', pal: 'physical', under: 'rock' }, lock_snap: { ground: 'quake', pal: 'gold', under: 'latch' }, gavel_fall: { ground: 'quake', pal: 'physical', under: 'gavel' }, crowd_run: { ground: 'quake', pal: 'physical', under: 'crowd', fade: 0.7 },
  // Orte hinter vereisten Türen
  mill_floor: { ground: 'plain', pal: 'dust', door: 'floor', hide: true, calm: true, fade: 0.05 }, mill_turn: { ground: 'turn', pal: 'gold', door: 'turn', calm: true, fade: 0.3 }, millstone_drop: { ...QUAKE, quiet: true, solid: undefined }, millstone: { ground: 'plain', pal: 'dust', door: 'stone', hide: true, fade: 0.02 }, millstone_path: { ground: 'plain', pal: 'physical', quiet: true, hide: true, fade: 0.02 }, plank_burst: { ground: 'quake', pal: 'physical', door: 'plank' },
  trap: { ground: 'snare', pal: 'physical', door: 'trap' }, trap_shut: { ground: 'plain', pal: 'physical', door: 'shut', hide: true, calm: true, fade: 0.4 }, pounce_landing: { ground: 'quake', pal: 'physical', door: 'landing' },
  lamp_light: { ground: 'lamp', pal: 'gold', door: 'lamp', calm: true, light: 13, fade: 0.4 }, snuff: { ground: 'shadow', pal: 'soot', door: 'snuff' }, hot_wax: { ground: 'fire', pal: 'gold', door: 'wax', light: 12 }, dark_ring: { ground: 'wave', pal: 'soot', door: 'soot' },
  straw_mat: { ground: 'plain', pal: 'gold', hide: true, calm: true }, bell_toll: { ground: 'plain', pal: 'gold', hide: true, wide: true, quiet: true }, bell_ring: { ground: 'wave', pal: 'physical', door: 'peal' }, bell_weight: { ground: 'quake', pal: 'physical', door: 'weight' },
  ice_flood: { ground: 'flood', pal: 'water', door: 'flood', wide: true, calm: true, fade: 1.3 }, bath_refuge: { ground: 'ward', pal: 'gold', light: 5 }, bath_ice: { ground: 'flood', pal: 'ice', door: 'slick', wide: true, calm: true, still: true, fade: 0.9 }, plinth_ice: { ...ICY, door: 'plinth', calm: true, light: 7 }, bucket_wave: { ground: 'water', pal: 'water', door: 'wavelet' },
  ice_hole: { ground: 'hole', pal: 'ice', door: 'hole', fade: 0.7 }, warden_sunk: { ground: 'plain', pal: 'ice', door: 'sunk', hide: true, calm: true, fade: 0.5 }, fish_net: { ground: 'net', pal: 'dust', door: 'net', fade: 0.3 },
  drop_hammer: { ground: 'quake', pal: 'physical', door: 'hammer' }, chain_roll: { ground: 'quake', pal: 'physical', door: 'links', fade: 0.4 }, smoke_fill: { ground: 'fume', pal: 'smoke', door: 'fume', fade: 0.6 }, smoke_trail: { ground: 'fume', pal: 'smoke', door: 'trail', fade: 0.5 }, coal_spill: { ...FIRE, upN: 0.7, light: 12, door: 'coals' },
  // Fundstücke aus diesen Orten: eigene Namen, damit deren Regeln sie nicht mitzählen
  set_trap: { ground: 'plain', pal: 'physical', door: 'trap', hide: true, calm: true, fade: 0.05 }, beat_hammer: { ground: 'quake', pal: 'physical', door: 'tap' }, /* ohne Laterne, damit niemand es mit Runas Lichtinseln verwechselt */ coast_fire: { ground: 'hearth', pal: 'gold', up: 'flame', upN: 0.8, upSize: [0.9, 1.5], light: 11, calm: true, fade: 0.6 },
  // Nebelmeer
  anchor_fall: { ground: 'quake', pal: 'physical', sea: 'anchor', fade: 0.4 }, anchor_drag: { ground: 'quake', pal: 'physical', hunt: 'whip' }, barrel_run: { ground: 'quake', pal: 'physical', sea: 'barrels' }, mast_fall: { ground: 'quake', pal: 'physical', sea: 'mast' }, boarding_rush: { ...SHADOW, up: undefined, sea: 'crew' }, cannon_fall: { ...FIRE, light: 26, sea: 'ball' },
  net_row: { ground: 'net', pal: 'dust' }, mud_flat: { ground: 'water', pal: 'soot', calm: true, fade: 1.2 }, eel_wake: { ground: 'water', pal: 'water', sea: 'wake', calm: true, fade: 0.2 }, lure: { ...LAMP, light: 9, sea: 'lure', calm: true, fade: 0.15 }, lure_snap: { ground: 'snare', pal: 'physical', solid: 'jaw' },
  fog_song: { ground: 'soul', pal: 'smoke', sea: 'song', calm: true, light: 5, fade: 0.4 }, fog_hands: { ...SHADOW, up: undefined, solid: 'shade', solidN: 1.3 }, deck_fog: { ...SMOKE, ground: 'brume', upN: 0.05, upSize: [4.4, 2], calm: true, wide: true, still: true, fade: 1.6 }, signal_light: { ...LAMP, light: 17, sea: 'lamp', calm: true, fade: 0.5 },
  sound_ring: { ground: 'wave', pal: 'gold', door: 'peal' }, sound_burst: { ...SOUL, pal: 'gold', up: undefined, light: 9 }, sound_crack: { ground: 'quake', pal: 'gold', solid: 'rock', solidN: 0.7 }, sound_lee: { ground: 'ward', pal: 'gold', light: 6, calm: true, fade: 0.3 },
  whirlpool: { ground: 'vortex', pal: 'water', sea: 'pool', calm: true, still: true }, sea_back: { ground: 'water', pal: 'water', sea: 'back', fade: 0.3 }, /* Bootsstrecken der Aufträge */ sea_stream: { ground: 'water', pal: 'water', sea: 'stream', calm: true, still: true, fade: 0.5 }, sea_lure: { ground: 'vortex', pal: 'gold', light: 11, sea: 'lure', calm: true, still: true, fade: 0.3 },
  // Fundstücke aus dem Land im Morgen: Sonnenfleck, Garnspule, Fallobst
  sun_patch: { ground: 'lamp', pal: 'gold', up: 'rays', upN: 0.42, upSize: [1.3, 2.3], calm: true, light: 15, fade: 0.8 }, thread_pin: { ground: 'ward', pal: 'gold', frost: 'spool', calm: true, fade: 0.15 }, windfall: { ground: 'ward', pal: 'heal', frost: 'apple', calm: true, light: 5, fade: 0.2 },
  // Zwischengegner
  iron_snare: { ground: 'snare', pal: 'gold', solid: 'jaw' }, raven_dive: { ...SHADOW, up: undefined, form: 'ravens' }, arrow_volley: { ground: 'rain', pal: 'physical', solid: 'arrow', solidN: 0.7 }, arrow_mark: { ground: 'rain', pal: 'physical', solid: 'arrow', solidN: 1.3 },
  baptism_pool: { ...WATER, light: 5 }, baptism_burst: { ...WATER, light: 10, form: 'geyser' }, tide_ring: { ground: 'wave', pal: 'water', form: 'wall', formPal: 'water' }, hot_chain: { ground: 'plain', pal: 'fire', light: 10, form: 'hotChain' },
  chain_hand: { ground: 'quake', pal: 'gold', form: 'chain' }, chain_ring: { ...RUNE, pal: 'gold', light: 6, form: 'chain' }, shackle: { ...RUNE, pal: 'gold', light: 8, form: 'chain' }, chain_link: { ground: 'quake', pal: 'physical', form: 'linkfall' },
  // Turmlicht: zeichnet das Weltmaterial (environment/beam.ts), hier liegt nichts darüber
  open_lens: { ground: 'plain', pal: 'gold', hide: true, calm: true, still: true }, mirror_shade: { ground: 'plain', pal: 'gold', hide: true, calm: true, still: true }, mirror_ray: { ground: 'plain', pal: 'gold', sun: 'cast', hide: true, calm: true, still: true },
  // Die Kette hinauf: Der Zug ist keine Trefferfläche, Striche und Ringe zeigen ihn (recipes/chain.ts, chainKinds.ts)
  chain_pull: { ground: 'plain', pal: 'gold', hide: true, calm: true, still: true, wide: true, fade: 0.2 }, glow_plate: { ...FIRE, upN: 0.5, upSize: [0.7, 0.9], light: 12 }, rivet: { ...FIRE, upN: 0.8, upSize: [0.5, 0.7], light: 6 }, ring_blow: { ground: 'wave', pal: 'physical' },
  // Land im Morgen
  ...MORNING_LOOKS,
  // Soldaten und Hauptleute; was nur anzeigt oder im Weg steht, ist `still`
  drum_circle: { ground: 'hunt', pal: 'dust', hunt: 'march', calm: true, still: true, fade: 0.3 }, field_dressing: { ground: 'hunt', pal: 'spirit', hunt: 'dressing', calm: true, still: true, fade: 0.3 }, stakes: { ground: 'plain', pal: 'dust', hunt: 'stakes', hide: true, fade: 0.5 },
  fetch_mark: { ground: 'hunt', pal: 'gold', hunt: 'paws', calm: true, still: true, fade: 0.3 }, banner_circle: { ground: 'hunt', pal: 'gold', hunt: 'sun', calm: true, still: true, fade: 0.4 }, banner_ring: { ground: 'wave', pal: 'soot', hunt: 'lash' }, pennant_drop: { ground: 'quake', pal: 'physical', hunt: 'pennant' }, vault_landing: { ground: 'quake', pal: 'physical', hunt: 'vault' }, cobble_burst: { ground: 'quake', pal: 'physical', hunt: 'cobble' },
  kettle_count: { ground: 'hunt', pal: 'gold', hunt: 'count', calm: true, still: true, fade: 0.25 }, kettle_wave: { ground: 'hunt', pal: 'physical', hunt: 'wave', fade: 0.08 }, kettle_roll: { ground: 'quake', pal: 'physical', hunt: 'roll' }, march_step: { ground: 'quake', pal: 'physical', hunt: 'tread' },
  wet_lane: { ground: 'hunt', pal: 'water', hunt: 'wet', calm: true, fade: 0.4 }, bow_wave: { ground: 'water', pal: 'water', hunt: 'bow' }, ether_cloud: { ground: 'smoke', pal: 'ether', hunt: 'ether', fade: 0.7 }, flask_glow: { ground: 'hunt', pal: 'heal', hunt: 'glow', calm: true, still: true, light: 5, fade: 0.2 },
  powder_barrel: { ground: 'plain', pal: 'gold', hunt: 'barrel', hide: true, calm: true, still: true, light: 5, fade: 0.02 }, barrel_ring: { ...FIRE, light: 26, quiet: true }, cracker: { ground: 'quake', pal: 'physical', hunt: 'cracker' }, fuse_line: { ground: 'plain', pal: 'gold', hunt: 'fuse', hide: true, calm: true, still: true }, fuse_charge: { ground: 'fire', pal: 'fire', hunt: 'charge', light: 24 },
  shackle_chain: { ground: 'plain', pal: 'physical', hunt: 'chain', hide: true, calm: true, still: true, fade: 0.3 }, chain_peg: { ground: 'plain', pal: 'physical', hunt: 'peg', hide: true, calm: true, still: true, fade: 0.4 }, chain_lash: { ground: 'quake', pal: 'physical', hunt: 'whip' }, rust_ring: { ground: 'wave', pal: 'rust', hunt: 'rust' },
  gabion: { ground: 'plain', pal: 'dust', hunt: 'gabion', hide: true, calm: true, still: true, fade: 0.4 }, sniper_line: { ground: 'plain', pal: 'physical', hunt: 'line', hide: true, quiet: true }, bolt_rack: { ground: 'hunt', pal: 'gold', hunt: 'rack', calm: true, still: true, fade: 0.25 }, reload_crank: { ground: 'hunt', pal: 'grit', hunt: 'crank', calm: true, still: true, fade: 0.25 }, caltrops: { ground: 'plain', pal: 'grit', hunt: 'caltrops', fade: 0.4 },
  true_shadow: { ground: 'plain', pal: 'soot', hunt: 'shade', hide: true, calm: true, still: true, fade: 0.25 }, shard_wave: { ground: 'wave', pal: 'ice', hunt: 'shards' }, cane_back: { ground: 'quake', pal: 'physical', hunt: 'cane' }, mirror_ambush: { ground: 'rune', pal: 'ice', hunt: 'ambush', light: 12 },
  fur_light: { ground: 'hunt', pal: 'snow', hunt: 'fur', calm: true, still: true, fade: 0.2 }, fur_heavy: { ground: 'hunt', pal: 'dust', hunt: 'fur', calm: true, still: true, fade: 0.2 }, fur_ability: { ground: 'hunt', pal: 'gold', hunt: 'fur', calm: true, still: true, fade: 0.2 }, fur_bare: { ground: 'hunt', pal: 'ice', hunt: 'fur', calm: true, still: true, fade: 0.2 },
  belly_landing: { ...DRIFT, hunt: 'belly', quiet: true }, snow_ring: { ground: 'wave', pal: 'snow', hunt: 'snow' }, stores_drop: { ground: 'quake', pal: 'physical', hunt: 'stores' },
  // Land im Morgen; Tücher, Fäden, Klang und Vorhang sind `still`: Rot trägt dort nur, was wehtut
  shade_falling: { ground: 'hunt', pal: 'plum', dawn: 'shade', calm: true, still: true, fade: 0.3 }, shade_cloth: { ground: 'hunt', pal: 'plum', dawn: 'cloth', calm: true, still: true, fade: 0.22 }, black_candles: { ground: 'hunt', pal: 'plum', dawn: 'candles', calm: true, still: true, fade: 0.4 },
  wing_dust: { ground: 'hunt', pal: 'linen', dawn: 'dust', fade: 0.5 }, wax_pool: { ground: 'hunt', pal: 'wax', dawn: 'pool', fade: 0.6 }, bell_circle: { ground: 'hunt', pal: 'brass', dawn: 'bell', calm: true, still: true, fade: 0.2 }, bell_tone: { ground: 'hunt', pal: 'brass', dawn: 'tone', light: 8 }, straw_drop: { ground: 'quake', pal: 'straw', dawn: 'straw' },
  thread_lane: { ground: 'hunt', pal: 'linen', dawn: 'lane' }, floor_thread: { ground: 'hunt', pal: 'linen', dawn: 'thread', calm: true, still: true, fade: 0.5 }, thread_snap: { ground: 'hunt', pal: 'linen', dawn: 'snap' }, falling_cloth: { ground: 'hunt', pal: 'linen', dawn: 'fall' }, cloth_gust: { ground: 'wave', pal: 'linen', dawn: 'gust' },
  wax_run: { ground: 'quake', pal: 'wax', dawn: 'run' }, wax_drop: { ground: 'quake', pal: 'wax', dawn: 'drop' }, carpet_run: { ground: 'hunt', pal: 'plum', dawn: 'carpet', late: 1.7 }, keys_landing: { ground: 'quake', pal: 'brass', dawn: 'keys' },
  curtain_pull: { ground: 'hunt', pal: 'plum', dawn: 'pull', calm: true, still: true, fade: 0.25 }, curtain_snap: { ground: 'quake', pal: 'plum', dawn: 'whip' }, blind_swing: { ground: 'quake', pal: 'brass', dawn: 'blind', late: 0.85 }, grief_ring: { ground: 'hunt', pal: 'sorrow', dawn: 'grief', light: 7 },
  echo_embers: { ...FIRE, pal: 'eclipse', bare: true }, echo_flood: { ...WATER, pal: 'eclipse', quiet: true }, echo_wave: { ground: 'quake', pal: 'eclipse', quiet: true }, echo_hammer: { ...QUAKE, pal: 'eclipse', quiet: true }, echo_shockring: { ground: 'wave', pal: 'eclipse', light: 8 }, echo_stag_lane: { ...SHADOW, pal: 'eclipse' },
};
/** eigene Zuordnung vorhanden (kein Rückfall auf Wortbestandteile oder Element)? */
export const hasZoneLook = (look: string) => look in NAMED;
/** Zuordnung allein nach dem Namen, ohne Zuteilung: für Fragen, die je Bild gestellt werden */
export const namedLook = (look: string): ZoneLook | undefined => NAMED[look];
const RULES: [RegExp, ZoneLook][] = [
  [/seal/, NAMED.seal!], [/heal|sanct|regen|bless|bloom|grove/, HEAL], [/protect|ward|shield|barrier|dome|aegis|bulwark/, WARD], [/smoke|fog|mist|veil|cloud|haze/, SMOKE], [/vortex|pull|gravity|void_?rift|singularity|black_?hole|maelstrom|suck/, VORTEX],
  [/eclipse/, ECLIPSE], [/meteor|fire|flame|burn|lava|ember|magma|ash|inferno/, FIRE], [/frost|ice|blizzard|snow|freez|glaci/, FROST], [/poison|venom|toxic|acid|plague|spore/, POISON], [/lightning|storm|thunder|shock|static/, STORM],
  [/soul|spirit|ghost|totem|wisp|ancest/, SOUL], [/water|tide|wave|flood|drown|whirl|geyser|bubble/, WATER], [/quake|slam|rock|stone|boulder|crush|crack/, QUAKE], [/arrow|volley|rain/, NAMED.arrow_rain!], [/trap|snare/, NAMED.snare!], [/shadow|dark|curse|hex|night|umbra/, SHADOW], [/arcane|rune|glyph|sigil|circle/, RUNE],
];
const ELEMENT: Record<Element, ZoneLook> = { physical: PLAIN, fire: FIRE, ice: FROST, lightning: STORM, shadow: SHADOW, arcane: RUNE, poison: POISON, spirit: SOUL };
const cache = new Map<string, ZoneLook>();
export function zoneLook(z: Zone): ZoneLook {
  const key = `${z.look}|${z.element}|${z.tags.join()}`; let l = cache.get(key); if (l) return l;
  l = NAMED[z.look] ?? RULES.find(([r]) => r.test(z.look))?.[1];
  if (!l) { const t = z.tags; l = z.progress !== undefined ? NAMED.seal! : t.includes('protect') ? WARD : t.includes('heal') ? HEAL : t.includes('pull') ? VORTEX : t.includes('smoke') ? SMOKE : ELEMENT[z.element] ?? PLAIN; }
  // Ein Sog bleibt an der Spirale erkennbar, Schutz an der Kuppel – in der Farbe des Elements
  if (z.tags.includes('pull') && l.ground !== 'vortex') l = { ...VORTEX, pal: z.element === 'physical' ? 'shadow' : z.element }; else if (z.tags.includes('protect') && !l.dome) l = { ...l, dome: true };
  if (z.element === 'poison' && l.ground === 'rain') l = { ...l, pal: 'poison' }; if (/tide|water|whirl/.test(z.look) && l.ground === 'vortex') l = { ...l, pal: 'water' };
  cache.set(key, l); return l;
}
