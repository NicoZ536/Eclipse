import { MANIFEST } from './manifest';
import { FILE_LOUDNESS, SYNTH_LOUDNESS } from './levels';

/**
 * Mischpult: Wie laut ein Klang sein soll, in dB zum eigenen leichten Treffer. Je wichtiger und größer das Ereignis, desto lauter; was oft und nebenbei kommt, bleibt darunter.
 * Die Verstärkung wird nie von Hand gesetzt: Sie ergibt sich je Datei aus diesem Ziel und der gemessenen Lautheit in levels.ts, damit Varianten und Ersatzklänge gleich laut sind.
 */
export const HIT_LUFS = -17;
const each = (db: number, names: string) => Object.fromEntries(names.trim().split(/\s+/).map((n) => [n, db]));
export const TARGET: Record<string, number> = {
  // Treffer: leicht < kritisch < schwer < Parade
  ...each(0, 'hit hit_metal'), ...each(1, 'crit block ab_shield_bash stagger'), hurt: 2, hit_heavy: 2.5, slam: 2.5, parry: 4,
  // eigener Schwung und Grundzauber: vor dem Treffer, sehr häufig
  ...each(-5, 'swing_light wp_sword_shield wp_shortsword wp_shadowblades wp_staff wp_runefocus wp_crystal wp_soulstaff wp_totem wp_cursedbook dodge'), wp_daggers: -6, ...each(-4, 'wp_hammer wp_greatsword bow'), swing_heavy: -2.5, ab_staff_h: -2,
  ...each(-3.5, 'fire ice lightning shadow arcane poison spirit'), ...each(-3, 'imp_fire imp_ice imp_lightning imp_shadow imp_arcane imp_poison imp_spirit'), heal: -7,
  // Fähigkeiten: ruhige unter dem Treffer, wuchtige knapp darüber
  ...each(-2.5, 'ab_soul_spark ab_markprey ab_soul_bind ab_phase_step ab_miststep ab_soul_exchange ab_life_return ab_soul_well ab_oath_link ab_shadow_snare'),
  ...each(-1, 'ab_arcane_missiles ab_venom_fan ab_iron_charge ab_spirit_guardian ab_grave_grasp ab_shadowstrike ab_deathblades ab_unyielding ab_challenge ab_warding_banner ab_flame_circle ab_sky_tear ab_lament ab_blade_storm'),
  ...each(1, 'ab_judgement_leap ab_execution ab_earthsplitter ab_frost_nova ab_chain_lightning ab_void_rift ab_starfall'),
  // Ultimates aller Klassen gleich, Gruppenzauber knapp darunter
  ...each(4, 'ult ab_bulwark ab_wrath_of_oath ab_dance_of_darkness ab_night_of_knives ab_eclipse_nova ab_absolute_zero ab_army_of_lost ab_requiem'), synergy: 3, eclipse_blast: 5,
  // Gefahr
  warn: 3, ...each(3, 'meteor_impact shield_break'), ...each(2, 'lightning_strike flood_burst wall_crash'), wall_crumble: 0, heart_collapse: 4,
  // Gegner: Angriff und Tod hörbar, Laute bei Treffern im Hintergrund
  ...each(-4, 'en_lost_attack en_beast_attack en_knight_attack en_caster_attack en_demon_attack en_lost_death en_beast_death en_knight_death en_caster_death en_demon_death death'), ...each(-2.5, 'en_giant_attack en_giant_death'),
  ...each(-9, 'en_lost_hurt en_beast_hurt en_knight_hurt en_caster_hurt en_demon_hurt'), en_giant_hurt: -7.5, spawn: -6,
  // Bosse
  ...each(4.5, 'boss_hollow_stag_roar boss_fallen_guardian_roar boss_drowned_oracle_roar boss_ash_tyrant_roar boss_eclipse_heart_roar boss_hollow_stag_phase boss_fallen_guardian_phase boss_drowned_oracle_phase boss_ash_tyrant_phase boss_eclipse_heart_phase'),
  ...each(5.5, 'boss_hollow_stag_death boss_fallen_guardian_death boss_drowned_oracle_death boss_ash_tyrant_death boss_eclipse_heart_death'), roar: 2,
  ...each(3, 'ab_hs_charge ab_fg_wave ab_eh_dusk ab_eh_beams boss_drowned_oracle_tide boss_ash_tyrant_hammer'), boss_ash_tyrant_fissure: 1.5, ...each(0, 'boss_drowned_oracle_geyser boss_hollow_stag_roots'),
  // Welt
  downed: 2, revive: 1, seal_break: 0, ...each(-3, 'gate portal'), ...each(-4, 'chest forge'), ...each(-5, 'shrine break_object'),
  // Beute: steigt mit der Seltenheit, Gold liegt weit unten
  gold: -12, item: -9, trade: -9, item_rare: -7, item_epic: -5, legendary: -2, item_mythic: 0, levelup: 1, potion: -6,
  // Schritte und Oberfläche
  ...each(-13, 'step step_grass step_stone step_water step_ash step_wood'), hover: -16, click: -11, ...each(-10, 'open close'), ...each(-9, 'equip error success'),
};
/** Mehr wird nie verstärkt, sonst hebt ein leiser Ersatzklang sein Rauschen an */
const MOST = 4;
const gainFor = (name: string, loudness: number) => Math.min(MOST, 10 ** ((HIT_LUFS + (TARGET[name] ?? -5) - loudness) / 20));
const FILE_GAIN = new Map<string, number>();
for (const [name, files] of Object.entries(MANIFEST.sfx)) files.forEach((f, i) => { FILE_GAIN.set(f, gainFor(name, FILE_LOUDNESS[name]?.[i] ?? -15)); });
/** Verstärkung einer Datei aus dem Manifest */
export const fileGain = (file: string) => FILE_GAIN.get(file) ?? 0.5;
/** Verstärkung des prozeduralen Ersatzklangs */
export const synthGain = (name: string) => gainFor(name, SYNTH_LOUDNESS[name] ?? -12);
/**
 * Gleiche Prozentzahl, gleiche Lautheit: Die Gebietsstücke liegen bei −20 LUFS, Bosse bei −17,5. Mit +1,6 dB steht die Musik bei gleichem Reglerstand auf Höhe der Treffer.
 */
export const MUSIC_TRIM = 1.2;

/** Mindestabstand gleicher Klänge in Sekunden */
export const THROTTLE: Record<string, number> = {
  hit: 0.035, hit_heavy: 0.05, hit_metal: 0.05, step: 0.05, gold: 0.05, hover: 0.08, swing_light: 0.05, spawn: 0.12, warn: 0.12, heal: 0.15, levelup: 2, crit: 0.08, slam: 0.1,
  boss_hollow_stag_roots: 0.3, boss_drowned_oracle_tide: 1.5, boss_drowned_oracle_geyser: 0.12, boss_ash_tyrant_fissure: 0.3, boss_ash_tyrant_hammer: 0.12, lightning_strike: 0.1, meteor_impact: 0.1,
};
export const throttleOf = (name: string) => THROTTLE[name] ?? (/^en_.*_attack$/.test(name) ? 0.4 : /^en_.*_hurt$/.test(name) ? 0.25 : /^imp_/.test(name) ? 0.06 : 0.02);
