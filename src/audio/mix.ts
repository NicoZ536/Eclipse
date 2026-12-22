/**
 * Mischpult: Grundlautstärke je Klang und Mindestabstände. Die Dateien sind je Klasse angeglichen, aber Gegner und Bosse kamen rund 8 dB lauter
 * an als Schwünge und Treffer; hier stehen alle im Verhältnis. Reihenfolge: Boss und Parade vor eigenem Treffer, dann Schwünge und Gegner, zuletzt Schritte.
 */
export const GAIN: Record<string, number> = {
  // schwung
  swing_light: 0.58, swing_heavy: 0.87, bow: 0.93, dodge: 0.74, wp_sword_shield: 0.53, wp_hammer: 0.79, wp_greatsword: 0.6, wp_daggers: 0.44, wp_shortsword: 0.52, wp_shadowblades: 0.48, wp_staff: 0.6, wp_runefocus: 0.47, wp_crystal: 0.75, wp_soulstaff: 0.47, wp_totem: 0.57, wp_cursedbook: 0.58,
  // treffer
  hit: 1.34, hit_heavy: 1.14, hit_metal: 0.97, crit: 1.03, hurt: 1.35, block: 1.09, parry: 1.35, stagger: 1.02, slam: 1.28, ab_shield_bash: 1.01,
  // zauber
  warn: 0.85, ab_staff_h: 0.63, fire: 0.83, ice: 0.72, lightning: 0.8, shadow: 0.75, arcane: 0.5, poison: 0.58, spirit: 0.43, heal: 0.34,
  // einschlag
  imp_fire: 0.74, imp_ice: 0.63, imp_lightning: 0.55, imp_shadow: 0.76, imp_arcane: 0.56, imp_poison: 0.59, imp_spirit: 1,
  // faehigkeiten
  ab_soul_spark: 0.52, ab_markprey: 0.57, ab_shadow_snare: 0.62, ab_soul_bind: 0.60, ab_arcane_missiles: 0.66, ab_venom_fan: 0.63, ab_phase_step: 0.59, ab_iron_charge: 0.67, ab_judgement_leap: 0.74, ab_soul_exchange: 0.61, ab_life_return: 0.57, ab_soul_well: 0.62, ab_oath_link: 0.59, ab_spirit_guardian: 0.71, ab_grave_grasp: 0.68, ab_shadowstrike: 0.71, ab_deathblades: 0.65, ab_execution: 0.76, ab_earthsplitter: 0.75, ab_unyielding: 0.65, ab_challenge: 0.70, ab_warding_banner: 0.69, ab_flame_circle: 0.78, ab_sky_tear: 0.73,
  // gross
  eclipse_blast: 1.12, ult: 0.77, synergy: 0.96, ab_bulwark: 1.43, ab_wrath_of_oath: 0.72, ab_dance_of_darkness: 0.82, ab_night_of_knives: 1.09, ab_eclipse_nova: 1.43, ab_absolute_zero: 0.47, ab_army_of_lost: 0.95, ab_requiem: 0.68, ab_miststep: 0.51, ab_blade_storm: 0.77, ab_frost_nova: 0.94, ab_void_rift: 0.95, ab_chain_lightning: 0.97, ab_starfall: 0.8, ab_lament: 0.64, meteor_impact: 0.97, lightning_strike: 0.73, flood_burst: 0.83, shield_break: 1.07, wall_crash: 0.82, wall_crumble: 0.8, heart_collapse: 0.89,
  // gegner
  en_lost_attack: 0.35, en_lost_hurt: 0.24, en_lost_death: 0.55, en_beast_attack: 0.34, en_beast_hurt: 0.24, en_beast_death: 0.46, en_knight_attack: 0.36, en_knight_hurt: 0.35, en_knight_death: 0.42, en_caster_attack: 0.35, en_caster_hurt: 0.25, en_caster_death: 0.41, en_demon_attack: 0.34, en_demon_hurt: 0.24, en_demon_death: 0.41, en_giant_attack: 0.51, en_giant_hurt: 0.35, en_giant_death: 0.53,
  // boss
  boss_hollow_stag_roar: 0.96, boss_hollow_stag_phase: 0.84, boss_hollow_stag_death: 1.17, ab_hs_charge: 0.9, boss_hollow_stag_roots: 0.86, boss_fallen_guardian_roar: 0.85, boss_fallen_guardian_phase: 0.93, boss_fallen_guardian_death: 0.87, ab_fg_wave: 0.89, boss_drowned_oracle_roar: 0.84, boss_drowned_oracle_phase: 0.85, boss_drowned_oracle_death: 0.96, boss_drowned_oracle_tide: 0.76, boss_drowned_oracle_geyser: 0.57, boss_ash_tyrant_roar: 1.06, boss_ash_tyrant_phase: 0.85, boss_ash_tyrant_death: 0.84, boss_ash_tyrant_hammer: 0.78, boss_ash_tyrant_fissure: 0.92, boss_eclipse_heart_roar: 1.25, boss_eclipse_heart_phase: 1.04, boss_eclipse_heart_death: 1.14, ab_eh_dusk: 0.81, ab_eh_beams: 0.6, roar: 0.68,
  // welt
  death: 0.57, spawn: 0.48, downed: 0.92, revive: 0.9, break_object: 0.54, chest: 0.7, seal_break: 0.7, gate: 0.87, portal: 0.81, shrine: 0.55, forge: 0.65,
  // beute
  gold: 0.65, item: 0.48, item_rare: 0.5, item_epic: 0.51, legendary: 0.63, item_mythic: 0.68, levelup: 0.76, potion: 0.6, trade: 0.54,
  // schritt
  step: 0.4, step_grass: 0.44, step_stone: 0.38, step_water: 0.36, step_ash: 0.32, step_wood: 0.39,
  // ui
  click: 0.48, hover: 0.2, open: 0.41, close: 0.47, equip: 0.5, error: 0.46, success: 0.44,
};
/**
 * Gleiche Prozentzahl, gleiche Lautheit: Die Gebietsstücke liegen bei −20 LUFS, Bosse bei −17,5. Treffer kommen mit ihren Pegeln oben auf rund −21, große Zauber und Bossklänge
 * auf −15 bis −18 (lauteste 400 ms). Mit +1,6 dB steht die Musik bei gleichem Reglerstand auf derselben Höhe.
 */
export const MUSIC_TRIM = 1.2;
export const gainOf = (name: string) => GAIN[name] ?? 0.6;

/** Mindestabstand gleicher Klänge in Sekunden */
export const THROTTLE: Record<string, number> = {
  hit: 0.035, hit_heavy: 0.05, hit_metal: 0.05, step: 0.05, gold: 0.05, hover: 0.08, swing_light: 0.05, spawn: 0.12, warn: 0.12, heal: 0.15, levelup: 2, crit: 0.08, slam: 0.1,
  boss_hollow_stag_roots: 0.3, boss_drowned_oracle_tide: 1.5, boss_drowned_oracle_geyser: 0.12, boss_ash_tyrant_fissure: 0.3, boss_ash_tyrant_hammer: 0.12, lightning_strike: 0.1, meteor_impact: 0.1,
};
export const throttleOf = (name: string) => THROTTLE[name] ?? (/^en_.*_attack$/.test(name) ? 0.4 : /^en_.*_hurt$/.test(name) ? 0.25 : /^imp_/.test(name) ? 0.06 : 0.02);
