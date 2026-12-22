/**
 * ERZEUGT von tools/audio/lautheit.ts aus public/audio/sfx und synth.ts – nicht von Hand ändern.
 * Gemessene Lautheit der lautesten 100 ms in LUFS. Wie laut ein Klang im Spiel sein soll, steht in mix.ts.
 */
/** je Name eine Zahl je Variante, in der Reihenfolge des Manifests */
export const FILE_LOUDNESS: Record<string, number[]> = {
  ab_absolute_zero: [-14.5], ab_arcane_missiles: [-15.1, -15.1], ab_army_of_lost: [-14.6], ab_blade_storm: [-15.2, -15.4], ab_bulwark: [-14.8], ab_chain_lightning: [-15.1, -15],
  ab_challenge: [-14, -15.4], ab_dance_of_darkness: [-15.1], ab_deathblades: [-13.5, -13.9], ab_earthsplitter: [-13.9, -14], ab_eclipse_nova: [-16.1], ab_eh_beams: [-12.7], ab_eh_dusk: [-14.6],
  ab_execution: [-15.3, -15.1], ab_fg_wave: [-12.7], ab_flame_circle: [-16.7, -16.7], ab_frost_nova: [-15.4, -15.2], ab_grave_grasp: [-15.9, -14.3], ab_hs_charge: [-15.2],
  ab_iron_charge: [-14.1, -13.9], ab_judgement_leap: [-16.6, -14.8], ab_lament: [-15, -14.6], ab_life_return: [-15.5, -15.2], ab_markprey: [-14.1, -14], ab_miststep: [-15.6, -15.1],
  ab_night_of_knives: [-15.1], ab_oath_link: [-13.2, -13.4], ab_phase_step: [-15.5, -14.8], ab_requiem: [-14.5], ab_shadow_snare: [-13.4, -13.6], ab_shadowstrike: [-13.4, -13.3],
  ab_shield_bash: [-17.9, -17.6], ab_sky_tear: [-15.4, -15.3], ab_soul_bind: [-15.5, -15], ab_soul_exchange: [-14.8, -14.2], ab_soul_spark: [-13.7, -14.6], ab_soul_well: [-14.6, -15.7],
  ab_spirit_guardian: [-15.7, -15.9], ab_staff_h: [-14.8, -14.9], ab_starfall: [-15.6], ab_unyielding: [-14.1, -13.9], ab_venom_fan: [-14.4, -14.8], ab_void_rift: [-14.2],
  ab_warding_banner: [-15, -15.6], ab_wrath_of_oath: [-13.8, -13.5], arcane: [-14.7, -14.5], block: [-17.5, -17.3, -17.7], boss_ash_tyrant_death: [-13.8], boss_ash_tyrant_fissure: [-15.1],
  boss_ash_tyrant_hammer: [-11.2, -11.7], boss_ash_tyrant_phase: [-13.1], boss_ash_tyrant_roar: [-15.5], boss_drowned_oracle_death: [-16.1], boss_drowned_oracle_geyser: [-12.5, -13.2],
  boss_drowned_oracle_phase: [-13.1], boss_drowned_oracle_roar: [-14.3], boss_drowned_oracle_tide: [-13.9], boss_eclipse_heart_death: [-13.4], boss_eclipse_heart_phase: [-14.2],
  boss_eclipse_heart_roar: [-14.4], boss_fallen_guardian_death: [-13.2], boss_fallen_guardian_phase: [-13.1], boss_fallen_guardian_roar: [-13.8], boss_hollow_stag_death: [-14.6],
  boss_hollow_stag_phase: [-11.8], boss_hollow_stag_roar: [-14.4], boss_hollow_stag_roots: [-18.1, -17.7], bow: [-19.3, -17.3, -18.6], break_object: [-15.5, -16.5, -15.6, -16], chest: [-15.9, -15.7],
  click: [-18.6], close: [-19.9, -17.7], crit: [-18.1], death: [-17, -16.8], dodge: [-17.8, -17.8, -18.9], downed: [-16.8], eclipse_blast: [-13.3, -14.4], en_beast_attack: [-12.7, -12.1, -13.3],
  en_beast_death: [-13.8, -14.4], en_beast_hurt: [-14.2, -13.5, -14.6], en_caster_attack: [-11.7, -11.9, -11.9], en_caster_death: [-13.4, -13.1], en_caster_hurt: [-13.8, -13, -13.6],
  en_demon_attack: [-12.6, -12.8, -12.5], en_demon_death: [-13.8, -13.7], en_demon_hurt: [-13.5, -12.6, -12.6], en_giant_attack: [-15.8, -15.5], en_giant_death: [-14.1], en_giant_hurt: [-13.8, -13.5],
  en_knight_attack: [-11.5, -11.6, -11.8], en_knight_death: [-11.7, -12.6], en_knight_hurt: [-14.1, -15, -14.9], en_lost_attack: [-13.3, -13.2, -13.5], en_lost_death: [-13.9, -15.6],
  en_lost_hurt: [-13.1, -13.2, -12.8], equip: [-17.7, -18, -17.6], error: [-18.6], fire: [-16.5, -16], flood_burst: [-15], forge: [-15.3, -15.3], gate: [-19, -18.5], gold: [-13.6, -13.7, -13.8, -13.6],
  heal: [-14.5, -14.6], heart_collapse: [-14.5], hit: [-17.5, -22, -17.9, -19], hit_heavy: [-17.2, -17.3, -17.3], hit_metal: [-17.1, -17.2, -17], hover: [-16.5, -16.6], hurt: [-19.3, -18.8],
  ice: [-14.6, -17.1], imp_arcane: [-16.8, -16.7, -16.6], imp_fire: [-18.2, -17.9, -18.3], imp_ice: [-17, -17.7, -16.6], imp_lightning: [-17, -16.7, -16.5], imp_poison: [-16.8],
  imp_shadow: [-17.7, -17.2, -17.8], imp_spirit: [-17.6, -17.3, -17.5], item: [-14.5, -15.5], item_epic: [-14.3], item_mythic: [-16.2], item_rare: [-13.9], legendary: [-15.6], levelup: [-16.3],
  lightning: [-17.4, -15], lightning_strike: [-15.6, -15.6, -16], meteor_impact: [-15.3, -14.4], open: [-17.9, -18], parry: [-17.1, -17.1], poison: [-15, -14.6], portal: [-20.2],
  potion: [-17.5, -15.6], revive: [-18.4], roar: [-14.3, -14.2], seal_break: [-16.4], shadow: [-15.9, -15.4], shield_break: [-15.4], shrine: [-17.2], slam: [-18.1, -17.8, -17.9], spawn: [-16.3, -16.4],
  spirit: [-14.5, -14.6], stagger: [-17.1, -17.3], step: [-20.6, -19.8, -20.3, -20.3], step_ash: [-18.2, -17.5, -17.5, -17.5], step_grass: [-20.3, -20.3, -20.3, -18.4],
  step_stone: [-19.7, -19.4, -19.6, -20.4], step_water: [-19.3, -18.1, -19.5, -19.8], step_wood: [-20.3, -20.2, -20.3], success: [-17.8], swing_heavy: [-18.6, -19.6, -18.2],
  swing_light: [-17.9, -17.6, -17.6, -17.3], synergy: [-15.5, -15.6], trade: [-14.3, -13.2], ult: [-13.7, -15.5], wall_crash: [-15.9, -15.9], wall_crumble: [-15.8], warn: [-14.9, -15.1],
  wp_crystal: [-19.2, -19, -19], wp_cursedbook: [-17.1, -17.2], wp_daggers: [-17.1, -17.3, -17.1, -17.1], wp_greatsword: [-17.9, -17.6, -18.3], wp_hammer: [-18.9, -18.3, -19.1],
  wp_runefocus: [-17.8, -17.9, -17.6], wp_shadowblades: [-17.7, -16.9], wp_shortsword: [-17.1, -17.1, -17], wp_soulstaff: [-18.4, -18.3, -18.1], wp_staff: [-17.3, -17.2, -17.5],
  wp_sword_shield: [-17.3, -17.1], wp_totem: [-17, -17.2, -17.2],
};
/** prozedurale Ersatzklänge */
export const SYNTH_LOUDNESS: Record<string, number> = {
  arcane: -11, block: -10, bow: -15, chest: -16, click: -24, close: -23, crit: -10, death: -17, dodge: -28, downed: -9, equip: -14, error: -20, fire: -22, gate: -16, gold: -17, heal: -13, hit: -13,
  hit_heavy: -7, hit_metal: -10, hover: -33, hurt: -10, ice: -4, item: -16, legendary: -9, levelup: -9, lightning: -4, open: -29, parry: -3, poison: -12, portal: -16, revive: -12, roar: -11,
  shadow: -12, shrine: -12, slam: -7, spawn: -17, spirit: -14, stagger: -15, step: -41, success: -17, swing_heavy: -25, swing_light: -24, synergy: -8, ult: -12, warn: -18,
};
