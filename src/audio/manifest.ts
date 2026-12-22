/**
 * ERZEUGT von tools/audiomanifest.mjs aus tools/audio/listen und public/audio – nicht von Hand ändern.
 * `sfx`: Name -> Dateien (wechselnde Fassungen) · `music`/`ambience`: eine Datei · `voice`: Text-Hash (voiceKey) -> Datei.
 */
export interface AudioManifest { sfx: Record<string, string[]>; music: Record<string, string>; ambience: Record<string, string>; voice: Record<string, string> }
export interface SoundInfo {
  /** Wozu er gehört: kern, klasse:guardian, fam:lost, boss:ash_tyrant, region:woods … */ pack: string;
  /** now: liegt dekodiert bereit · demand: wird dekodiert, wenn er gebraucht wird · stream: läuft über ein Audio-Element */ load: 'now' | 'demand' | 'stream';
  /** Dekodierrate in Hz */ rate: number;
  /** Zielpegel in dB; 0 = eigener leichter Treffer = −20 LUFS am Ausgang */ level: number;
  /** gemessene Lautheit je Datei */ lufs: number[];
  /** Hauptton je Datei in Hz (null = unbekannt); fehlt bei Geräuschen. Töne bekommen keine zufällige Tonhöhe */ tone?: (number | null)[];
  /** Schleife je Datei in Sekunden */ loop?: [start: number, end: number][];
  /** Akzente: Hier liegt die Eins des neuen Abschnitts, in Sekunden */ one?: number;
}
export interface Piece {
  /** Bett und, bei Gebieten, die Kampfschicht (links Schlagwerk, rechts Blech) */ files: string[];
  /** Schleifen in Abtastwerten bei 48 kHz; Bosse: eine je Phase; leer = einmal abspielen */ loops: [start: number, end: number][];
  /** Lautheit: je Phase, bei Gebieten [Bett, mit Schlagwerk, alles] */ lufs: number[];
  /** Schläge in Abtastwerten */ beats: number[]; /** Stellen in `beats`, die eine Eins sind */ bars: number[];
}
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean), list = <T>(s: string, fn: (x: string) => T) => (s === '_' ? [] : s.split(',').map(fn));
/** Name Paket Ladeart kHz Zielpegel Lautheit,… Hauptton,… Schleife,… Eins */
const TABLE = `
ab_absolute_zero klasse:arcanist now 32 6 -14.4 _ _ _
ab_arcane_missiles klasse:arcanist now 32 0 -15.1,-15.2 _ _ _
ab_army_of_lost klasse:soulcaller now 32 6 -12.3 _ _ _
ab_blade_storm klasse:shade now 32 0 -15.3,-14.9 _ _ _
ab_bulwark klasse:guardian now 32 6 -11.7 _ _ _
ab_chain_lightning klasse:arcanist now 32 0 -15.1,-15.1 _ _ _
ab_challenge klasse:guardian now 32 0 -14,-15.5 _ _ _
ab_dance_of_darkness klasse:shade now 32 6 -15 _ _ _
ab_deathblades klasse:shade now 32 0 -13.5,-14 _ _ _
ab_earthsplitter klasse:guardian now 32 0 -13.7,-13.7 _ _ _
ab_eclipse_nova klasse:arcanist now 32 6 -13.2 _ _ _
ab_eh_beams boss:eclipse_heart now 32 3 -12.5 _ _ _
ab_eh_dusk boss:eclipse_heart now 32 3 -13.1 _ _ _
ab_execution klasse:shade now 32 0 -15.1,-15.1 _ _ _
ab_fg_wave boss:fallen_guardian now 32 5 -12.6 _ _ _
ab_flame_circle klasse:arcanist now 32 0 -15.3,-15 _ _ _
ab_frost_nova klasse:arcanist now 32 0 -15.5,-15.2 _ _ _
ab_grave_grasp klasse:soulcaller now 32 0 -15.8,-14.1 _ _ _
ab_hs_charge boss:hollow_stag now 32 3 -16.5 _ _ _
ab_iron_charge klasse:guardian now 32 0 -14.1,-13.7 _ _ _
ab_judgement_leap klasse:guardian now 32 0 -15.7,-14.5 _ _ _
ab_lament klasse:soulcaller now 32 0 -15.1,-14.6 _ _ _
ab_life_return klasse:soulcaller now 32 0 -15.6,-15.3 _ _ _
ab_markprey klasse:shade now 32 0 -14.1,-14.1 _ _ _
ab_miststep klasse:shade now 32 0 -15.5,-15.1 _ _ _
ab_night_of_knives klasse:shade now 32 6 -15.1 _ _ _
ab_oath_link klasse:guardian now 32 0 -13.2,-13.4 _ _ _
ab_phase_step klasse:arcanist now 32 0 -15.5,-14.8 _ _ _
ab_requiem klasse:soulcaller now 32 6 -14.5 _ _ _
ab_shadow_snare klasse:shade now 32 0 -13.4,-13.6 _ _ _
ab_shadowstrike klasse:shade now 32 0 -13.4,-13.2 _ _ _
ab_shield_bash klasse:guardian now 32 0 -16.8,-16.9 _ _ _
ab_sky_tear klasse:arcanist now 32 0 -15.2,-15.2 _ _ _
ab_soul_bind klasse:soulcaller now 32 0 -15.5,-15.1 _ _ _
ab_soul_exchange klasse:soulcaller now 32 0 -14.9,-14.2 _ _ _
ab_soul_spark klasse:soulcaller now 32 0 -13.8,-14.7 _ _ _
ab_soul_well klasse:soulcaller now 32 0 -14.6,-15.3 _ _ _
ab_spirit_guardian klasse:soulcaller now 32 0 -15.3,-15.8 _ _ _
ab_staff_h klasse:arcanist now 32 1 -14.8,-15 _ _ _
ab_starfall klasse:arcanist now 32 0 -15.1 _ _ _
ab_unyielding klasse:guardian now 32 0 -14.1,-13.9 _ _ _
ab_venom_fan klasse:shade now 32 0 -14.4,-14.9 _ _ _
ab_void_rift klasse:arcanist now 32 0 -11.3 _ _ _
ab_warding_banner klasse:guardian now 32 0 -14.7,-15 _ _ _
ab_wrath_of_oath klasse:guardian now 32 6 -13.8,-13.6 _ _ _
arcane kern now 32 -4 -14.7,-14.6 _ _ _
block kern now 32 2 -16.9,-17.1,-16.9 _ _ _
boss_ash_tyrant_death boss:ash_tyrant now 32 6 -13.7 _ _ _
boss_ash_tyrant_fissure boss:ash_tyrant now 32 1 -14.5 _ _ _
boss_ash_tyrant_hammer boss:ash_tyrant now 32 5 -11.1,-11.6 _ _ _
boss_ash_tyrant_phase boss:ash_tyrant now 32 6 -12.9 _ _ _
boss_ash_tyrant_roar boss:ash_tyrant now 32 6 -16.5 _ _ _
boss_drowned_oracle_death boss:drowned_oracle now 32 6 -16.5 _ _ _
boss_drowned_oracle_geyser boss:drowned_oracle now 32 1 -12.5,-12.9 _ _ _
boss_drowned_oracle_phase boss:drowned_oracle now 32 6 -13.2 _ _ _
boss_drowned_oracle_roar boss:drowned_oracle now 32 6 -14.3 _ _ _
boss_drowned_oracle_tide boss:drowned_oracle now 32 3 -13 _ _ _
boss_eclipse_heart_death boss:eclipse_heart now 32 6 -16.5 _ _ _
boss_eclipse_heart_phase boss:eclipse_heart now 32 6 -16.5 _ _ _
boss_eclipse_heart_roar boss:eclipse_heart now 32 6 -16.5 _ _ _
boss_fallen_guardian_death boss:fallen_guardian now 32 6 -12.9 _ _ _
boss_fallen_guardian_phase boss:fallen_guardian now 32 6 -12.3 _ _ _
boss_fallen_guardian_roar boss:fallen_guardian now 32 6 -13.6 _ _ _
boss_hollow_stag_death boss:hollow_stag now 32 6 -16.5 _ _ _
boss_hollow_stag_phase boss:hollow_stag now 32 6 -11.9 _ _ _
boss_hollow_stag_roar boss:hollow_stag now 32 6 -13.3 _ _ _
boss_hollow_stag_roots boss:hollow_stag now 32 2 -18,-17.6 _ _ _
bow kern now 32 -5 -18.8,-17.1,-18.1 _ _ _
break_object kern now 32 -8 -15.4,-16,-15.5,-15.5 _ _ _
chest lauf now 32 -4 -15.2,-15.4 _ _ _
crit kern now 32 0 -16.8 _ _ _
death kern now 32 -3 -15.6,-15.7 _ _ _
dodge kern now 32 -6 -17.1,-17.1,-18.4 _ _ _
eclipse_blast kern now 32 6 -11.4,-12.1 _ _ _
en_beast_attack fam:beast now 32 -4 -12.4,-11.6,-13.1 _ _ _
en_beast_death fam:beast now 32 -3 -12.7,-13.4 _ _ _
en_beast_hurt fam:beast now 32 -10 -13.4,-13.2,-13.7 _ _ _
en_caster_attack fam:caster now 32 -4 -11.8,-12,-12 _ _ _
en_caster_death fam:caster now 32 -3 -13.5,-13.1 _ _ _
en_caster_hurt fam:caster now 32 -10 -13.6,-12.9,-13.5 _ _ _
en_demon_attack fam:demon now 32 -4 -12.7,-12.8,-12.5 _ _ _
en_demon_death fam:demon now 32 -3 -13.8,-13.7 _ _ _
en_demon_hurt fam:demon now 32 -10 -13.5,-12.6,-12.7 _ _ _
en_giant_attack fam:giant now 32 -3 -16.5,-16.5 _ _ _
en_giant_death fam:giant now 32 -2 -12.5 _ _ _
en_giant_hurt fam:giant now 48 -9 -16.4,-10.8 _ _ _
en_knight_attack fam:knight now 32 -4 -11.5,-11.6,-11.2 _ _ _
en_knight_death fam:knight now 32 -3 -11.7,-12.5 _ _ _
en_knight_hurt fam:knight now 32 -10 -13.6,-14.1,-13.8 _ _ _
en_lost_attack fam:lost now 32 -4 -13.2,-13.1,-13.3 _ _ _
en_lost_death fam:lost now 32 -3 -14,-15.6 _ _ _
en_lost_hurt fam:lost now 32 -10 -13.1,-13.1,-12.8 _ _ _
equip basis now 32 -10 -17.5,-17.6,-17.2 _ _ _
fire kern now 32 -4 -13.5,-13.1 _ _ _
flood_burst kern now 32 4 -14 _ _ _
forge basis demand 32 -7 -15.3,-15.3 _ _ _
heal kern now 32 -7 -14.6,-14.6 4331.2,3895.1 _ _
heart_collapse boss:eclipse_heart now 32 6 -14.1 _ _ _
hit kern now 32 0 -16.9,-20.8,-17.2,-16.9 _ _ _
hit_heavy kern now 32 4 -16.8,-16.8,-16.7 _ _ _
hit_metal kern now 32 0 -17.2,-17.2,-17.5 _ _ _
hover start now 32 -20 -16.5,-16.6 _ _ _
hurt kern now 32 2 -17.6,-16.6 _ _ _
ice kern now 32 -4 -14.6,-16.9 _ _ _
imp_arcane kern now 48 -5 -16.7,-17,-16.7 _ _ _
imp_fire kern now 48 -5 -15.7,-16.1,-15.8 _ _ _
imp_ice kern now 48 -5 -17,-17.7,-16.6 _ _ _
imp_lightning kern now 48 -5 -16.9,-16.7,-16.5 _ _ _
imp_poison kern now 48 -5 -16.7 _ _ _
imp_shadow kern now 48 -5 -14.8,-15.9,-15.9 _ _ _
imp_spirit kern now 48 -5 -14.6,-14.4,-14.5 _ _ _
item kern now 32 -12 -13.8,-14.5 234,186.4 _ _
item_epic selten demand 32 -7 -14.3 628.8 _ _
item_mythic selten demand 32 0 -16.2 966 _ _
item_rare kern now 32 -9 -13.9 2003 _ _
legendary selten demand 32 -1 -15.6 644 _ _
lightning kern now 32 -4 -17.4,-15 _ _ _
lightning_strike kern now 32 4 -14.9,-14.9,-14.8 _ _ _
meteor_impact kern now 32 5 -13.4,-13.2 _ _ _
parry kern now 32 6 -17.1,-17.2 _ _ _
poison kern now 32 -4 -14.8,-14.5 _ _ _
portal selten demand 32 -5 -17.1 _ _ _
potion kern now 32 -6 -15,-14.2 186.5,239.5 _ _
revive selten now 32 2 -17.7 183.1 _ _
roar selten now 32 4 -13.8,-13.9 _ _ _
seal_break lauf demand 32 3 -16.5 _ _ _
shadow kern now 32 -4 -13.6,-13.6 _ _ _
shield_break selten now 32 5 -15 _ _ _
shrine lauf now 32 -5 -17.2 808 _ _
slam kern now 32 3 -16.3,-16.6,-15.7 _ _ _
spawn kern now 32 -8 -15.8,-16.3 _ _ _
spirit kern now 32 -4 -14.6,-14.7 _ _ _
stagger kern now 32 1 -17.1,-17.2 _ _ _
step_ash lauf now 32 -19 -17.7,-17.5,-17.5,-17.5 _ _ _
step_water lauf now 32 -19 -19.2,-18.1,-19.5,-19.6 _ _ _
swing_heavy kern now 32 -3 -16.2,-16.6,-16.8 _ _ _
swing_light kern now 32 -6 -16.2,-16.6,-17.1,-17.3 _ _ _
synergy kern now 32 3 -14.7,-14.4 189.9,166.2 _ _
trade basis demand 32 -9 -14.4,-13.2 _ _ _
ult selten now 32 5 -12.9,-15 _ _ _
wall_crash kern now 32 4 -15.2,-15.3 _ _ _
wall_crumble selten demand 32 0 -15.8 _ _ _
warn kern now 32 4 -14.5,-14.4 _ _ _
wp_crystal waffe now 32 -7 -16.2,-16.1,-16.1 _ _ _
wp_cursedbook waffe now 32 -7 -17.1,-17.2 _ _ _
wp_daggers waffe now 32 -7 -17.1,-17.4,-17.1,-17.1 _ _ _
wp_greatsword waffe now 32 -7 -16.9,-16.8,-16.9 _ _ _
wp_hammer waffe now 32 -7 -17.8,-17.4,-16.9 _ _ _
wp_runefocus waffe now 32 -7 -17,-17.5,-17.2 _ _ _
wp_shadowblades waffe now 32 -7 -17.7,-17 _ _ _
wp_shortsword waffe now 32 -7 -17.1,-17.1,-17 _ _ _
wp_soulstaff waffe now 32 -7 -16.7,-16.7,-16.5 _ _ _
wp_staff waffe now 48 -7 -17.4,-17.2,-17.5 _ _ _
wp_sword_shield waffe now 32 -7 -17.2,-17.1 _ _ _
wp_totem waffe now 32 -7 -17.1,-17.2,-17.1 _ _ _
dg_red kern now 32 4 -16.5,-16.5,-16.5,-16.5 _ _ _
dg_blade kern now 32 4 -16.5,-16.6,-16.4,-16.5 _ _ _
dg_ground kern now 32 4 -17.6,-17.6,-19,-18.4 _ _ _
tx_blade kern now 48 -4 -16.8,-17.9,-17.3,-16.4,-16.4,-16.4 _ _ _
bd_light kern now 24 0 -16.7,-18.7,-16.7,-16.5,-16.9,-16.7 _ _ _
bd_heavy kern now 24 3 -16.6,-16.6,-16.5,-16.5,-16.6 _ _ _
mt_bone fam:lost now 32 -7 -17.5,-16.6,-16.5,-18.1 _ _ _
pr_hit kern now 32 6 -16.4,-16.5,-16.5,-16.5 4033.3,160,147.9,2024.4 _ _
pr_gold kern now 48 3 -16.5,-16.4,-16.5 2349.3,2349.3,2349.3 _ _
hurt_body kern now 32 2 -16.9,-17.7,-16.5,-17,-16.5 _ _ _
dg_red_go kern now 32 6 -16.5,-16.4,-16.5 _ _ _
dg_blade_go kern now 32 4 -16.7,-16.5,-16.6 _ _ _
dg_shot kern now 32 4 -16.5,-16.5,-16.5 _ _ _
dg_magic kern now 32 4 -16.4,-16.5,-16.5 _ _ _
dg_charge kern now 32 4 -16.6,-18.2,-16.6 _ _ _
dg_fuse kern now 32 4 -16.7,-16.6 _ _ _
dg_pull kern now 32 4 -16.5,-16.5 _ _ _
dg_beam kern now 32 4 -16.5,-16.5 _ _ _
dg_call kern now 32 4 -16.7,-16.6 _ _ _
tx_blunt kern now 48 -4 -16.5,-16.6,-17.7,-16.6,-17 _ _ _
tx_magic kern now 48 -4 -16.6,-16.4,-16.5,-16.2,-17.1 _ _ _
bd_crit kern now 24 0 -17,-17.2,-17.3,-16.6 _ _ _
bd_kill kern now 24 4 -16.6,-16.6,-16.5,-16.5 _ _ _
tl_kill kern now 48 -4 -16.5,-16.5,-16.5 1174.2,1174.7,1174.7 _ _
mt_wet fam:drowned now 32 -7 -16.5,-17,-16.5,-16.5 _ _ _
mt_plate fam:knight now 32 -7 -16.5,-16.5,-16.6,-16.5 _ _ _
mt_cloth fam:caster now 32 -7 -16.5,-16.4,-16.5,-16.5 _ _ _
mt_rock fam:giant now 32 -7 -19.3,-17.4,-16.6 _ _ _
mt_hide fam:beast now 32 -7 -19,-16.4,-18.2,-16.5 _ _ _
mt_ember fam:ember now 32 -7 -17.3,-16.5,-16.6,-16.6 _ _ _
mt_shade fam:shade now 32 -7 -16.6,-16.9,-16.5,-16.5 _ _ _
mt_glass boss:drowned_oracle now 32 -7 -16.7,-16.5,-16.5 _ _ _
mt_ward kern now 32 -5 -16.6,-16.5,-16.5 _ _ _
mt_straw region:hub now 32 -7 -18.2,-16.6,-17.9 _ _ _
pr_heavy kern now 32 5 -16.5,-16.6 _ _ _
pd_in kern now 32 2 -16.5,-16.5,-16.5 _ _ _
pd_chime kern now 48 4 -16.5,-16.4 1760.1,1760 _ _
guard_hit kern now 32 2 -16.5,-16.5,-16.5,-16.5 _ _ _
guard_break kern now 32 5 -16.5,-16.7 _ _ _
hurt_heavy kern now 32 5 -16.9,-16.5,-16.5 _ _ _
low_hp kern now 24 -10 -16.7,-16.6 384,240.7 _ _
down_self selten demand 32 4 -17.3 _ _ _
down_loop selten demand 24 -10 -17 _ 0.05-4.05 _
down_ally kern now 24 3 -16.5,-16.5 _ _ _
ult_ready kern now 24 -4 -16.5 588.1 _ _
swing_big kern now 32 -3 -16.5,-16.5,-16.5,-16.4 _ _ _
wp_crystal2 waffe now 32 -8 -16.6,-16.5,-16.5,-16.5 _ _ _
imp_soul kern now 48 -9 -16.4,-16.8,-16.4,-16.5 _ _ _
imp_dark kern now 48 -9 -16.5,-16.4,-16.5,-18.2 _ _ _
sh_absorb kern now 32 0 -17.7,-16.5,-16.5 _ _ _
no_stamina kern now 24 -8 -16.5,-16.5 _ _ _
no_ready kern now 24 -12 -17.8,-16.5 _ _ _
cd_ready kern now 24 -20 -16.6 838.6 _ _
sy_core kern now 48 3 -16.7,-17.5,-16.6 _ _ _
sy_coop kern now 48 4 -16.5,-16.4 1760,1760.1 _ _
sp_throw kern now 32 -6 -16.6,-17.2 _ _ _
pt_light kern now 24 -11 -16.7,-17.1,-17.4,-16.6 _ _ _
pt_heavy kern now 24 -7 -16.6,-16.5,-16.5 _ _ _
pr_ally kern now 24 -5 -16.5,-16.5 _ _ _
cs_guardian klasse:guardian now 24 -6 -16.6,-16.6,-16.5,-16.5 _ _ _
cs_guardian_ult klasse:guardian now 24 -3 -16.5 _ _ _
gu_eid klasse:guardian now 32 3 -16.5,-16.5,-16.6 _ _ _
gu_rift klasse:guardian now 32 2 -16.9,-16.7 _ _ _
gu_unyielding klasse:guardian now 32 0 -16.5 _ _ _
gu_challenge klasse:guardian now 32 1 -16.4,-16.4 _ _ _
gu_charge klasse:guardian now 32 1 -16.5,-16.5 _ _ _
gu_banner klasse:guardian now 32 0 -16.5 _ _ _
gu_oath klasse:guardian now 32 0 -16.5 _ _ _
gu_leap klasse:guardian now 32 -1 -16.6 _ _ _
gu_land klasse:guardian now 32 5 -17,-16.5 _ _ _
gu_dome klasse:guardian now 32 7 -16.5 _ _ _
gu_wrath_wave klasse:guardian now 32 1 -16.5,-16.5,-16.5 _ _ _
cs_shade klasse:shade now 24 -6 -17.2,-16.4,-16.4,-17.2 _ _ _
cs_shade_ult klasse:shade now 24 -3 -16.5 _ _ _
sh_step klasse:shade now 32 0 -16.6,-16.5,-16.5 _ _ _
sh_stab klasse:shade now 32 1 -16.6,-16.4,-16.5 _ _ _
sh_flurry klasse:shade now 32 -2 -16.5,-16.4,-16.6,-16.5 _ _ _
sh_flurry_end klasse:shade now 32 3 -16.4,-16.5 _ _ _
sh_mark klasse:shade now 32 -2 -16.5 _ _ _
sh_claimed klasse:shade now 32 2 -16.4 _ _ _
sh_fan klasse:shade now 32 0 -16.6,-16.6 _ _ _
sh_snare_set klasse:shade now 32 -6 -16.5 _ _ _
sh_snare_snap klasse:shade now 32 2 -16.5,-16.5 _ _ _
sh_exec klasse:shade now 32 2 -16.5,-16.5 _ _ _
sh_exec_reset klasse:shade now 32 0 -16.6 _ _ _
sh_clone klasse:shade now 32 3 -16.5 _ _ _
cs_arcanist klasse:arcanist now 32 -6 -16.7,-16.6,-16.5,-16.4 _ _ _
cs_arcanist_ult klasse:arcanist now 24 -3 -16.4 _ _ _
ar_missile klasse:arcanist now 32 -4 -16.5,-16.5,-16.5,-16.5 _ _ _
ar_frost_echo klasse:arcanist now 32 0 -16.4 _ _ _
ar_rift_open klasse:arcanist now 32 1 -16.6 _ _ _
ar_rift_shut klasse:arcanist now 32 3 -16.5 _ _ _
ar_ring klasse:arcanist now 32 0 -16.5,-16.4 _ _ _
ar_chain klasse:arcanist now 32 -2 -17.3,-16.6,-16.8,-16.6 _ _ _
ar_blink klasse:arcanist now 32 -1 -16.6,-17.5,-17.2 _ _ _
ar_sky klasse:arcanist now 32 2 -16.6 _ _ _
ar_star_fall klasse:arcanist now 32 1 -16.5 _ _ _
ar_star_hit klasse:arcanist now 32 6 -16.5,-16.7 _ _ _
ar_nova_in klasse:arcanist now 32 2 -16.5 _ _ _
ar_nova_out klasse:arcanist now 32 7 -16.5 _ _ _
ar_zero_out klasse:arcanist now 32 7 -16.6 _ _ _
ar_prism klasse:arcanist now 32 3 -16.7,-16.5,-16.4 _ _ _
cs_soulcaller klasse:soulcaller now 24 -6 -16.6,-16.5,-16.5,-16.6 _ _ _
cs_soulcaller_ult klasse:soulcaller now 24 -3 -16.5 _ _ _
so_spark klasse:soulcaller now 32 -2 -16.5,-16.5,-16.4,-16.5 _ _ _
so_guard klasse:soulcaller now 32 1 -16.5 _ _ _
so_bind klasse:soulcaller now 32 0 -16.5 _ _ _
so_life klasse:soulcaller now 32 1 -16.4 _ _ _
so_lament klasse:soulcaller now 32 2 -16.5,-16.5 _ _ _
so_well klasse:soulcaller now 32 0 -16.4 _ _ _
so_well_tick klasse:soulcaller now 32 -12 -17.4,-17.2,-16.7 _ _ _
so_grasp klasse:soulcaller now 32 2 -16.6,-16.8 _ _ _
so_grasp_tick klasse:soulcaller now 32 -6 -16.6,-16.5,-16.5 _ _ _
so_exchange klasse:soulcaller now 32 2 -16.4 _ _ _
so_army_rise klasse:soulcaller now 32 0 -16.5,-16.5,-16.5 _ _ _
so_requiem_hit klasse:soulcaller now 32 7 -16.5 _ _ _
so_drum klasse:soulcaller now 32 3 -16.6,-16.5,-16.6 _ _ _
st_freeze kern now 32 -6 -16.5,-17,-16.6 _ _ _
st_stun kern now 32 -6 -16.5,-16.5 _ _ _
st_root kern now 32 -6 -16.8,-16.5 _ _ _
st_silence selten demand 32 -4 -16.7 _ _ _
st_curse selten demand 32 -4 -16.5 _ _ _
st_boon kern now 32 -6 -16.5,-16.5 _ _ _
sh_gain kern now 32 -6 -16.5,-16.5 _ _ _
pj_bow fam:lost now 32 -4 -16.5,-16.4,-17.3 _ _ _
by_sharp kern now 32 -2 -18,-17.1,-16.4 _ _ _
by_magic kern now 32 -3 -16.5,-16.5,-16.5 _ _ _
pj_loop_magic kern demand 24 -12 -16.5 _ 0.05-2.05 _
zl_fire kern demand 24 -12 -16.4 _ 0.05-3.05 _
zl_poison kern demand 24 -12 -18.1 _ 0.05-3.05 _
zl_frost kern demand 24 -12 -16.6 _ 0.05-3.05 _
zl_dark kern demand 24 -12 -16.4 _ 0.05-3.05 _
zl_ward kern demand 24 -14 -16.5 _ 0.05-4.05 _
zl_beam kern demand 24 -6 -16.5 _ 0.05-3.05 _
zl_roll kern demand 24 -6 -16.5 _ 0.05-3.05 _
sp_smoke_burst selten demand 32 0 -16.6 _ _ _
sp_ward_set selten demand 32 0 -16.5 _ _ _
sp_soulbell_hit selten demand 32 2 -16.5 _ _ _
ex_small kern now 32 2 -16.7,-16.7,-16.6 _ _ _
sum_out kern now 32 -8 -16.5,-16.5 _ _ _
bd_low kern now 32 -4 -16.4,-16.5 _ _ _
tx_soul kern now 48 -4 -16.6,-16.6,-16.6,-16.7 _ _ _
stag_boss bosskern now 32 5 -16.5,-16.5 _ _ _
expose_in bosskern now 32 2 -16.5 168.5 _ _
fw_lost fam:lost now 32 -6 -16.5,-17.2,-16.5 _ _ _
fw_drowned fam:drowned now 32 -6 -16.9,-16.6,-16.5 _ _ _
fw_knight fam:knight now 32 -6 -16.6,-16.8,-16.5 _ _ _
fw_caster fam:caster now 32 -6 -16.5,-16.5,-16.5 _ _ _
fw_giant fam:giant now 32 -5 -16.5,-16.5,-16.5 _ _ _
fw_beast fam:beast now 32 -6 -16.5,-16.4,-16.5 _ _ _
fw_shade fam:shade now 32 -6 -16.4,-16.4,-16.5 _ _ _
fw_ember fam:ember now 32 -6 -16.6,-18.1,-16.6 _ _ _
fa_drowned fam:drowned now 32 -4 -16.5,-16.5,-16.4 _ _ _
fa_ember fam:ember now 32 -4 -16.5,-16.5,-16.5 _ _ _
hs_gore_w boss:hollow_stag now 32 -1 -16.5,-16.5 _ _ _
hs_hooves boss:hollow_stag demand 32 3 -16.8 _ 0.05-1.65 _
hs_hoof_w boss:hollow_stag now 48 -1 -16.5,-17.3 _ _ _
hs_wall boss:hollow_stag now 32 5 -16.5 _ _ _
hs_antler boss:hollow_stag now 32 3 -16.5,-16.5,-16.4 _ _ _
hs_vanish2 boss:hollow_stag now 32 0 -16.5 _ _ _
hs_snared boss:hollow_stag now 32 5 -16.5 _ _ _
hs_call2 boss:hollow_stag now 32 2 -16.5 _ _ _
fg_draw boss:fallen_guardian now 32 -1 -16.5,-16.5,-16.5,-16.5 _ _ _
fg_cut boss:fallen_guardian now 32 4 -16.5,-16.4,-16.4 _ _ _
fg_ring boss:fallen_guardian now 32 5 -16.4,-16.4 _ _ _
fg_judge_loop boss:fallen_guardian demand 24 0 -16.5 _ 0.05-5.05 _
fg_rush boss:fallen_guardian now 32 2 -16.4 _ _ _
fg_seal_on boss:fallen_guardian demand 24 -6 -16.5 _ 0.05-3.05 _
fg_seal_done boss:fallen_guardian now 32 4 -16.5 _ _ _
fg_doom boss:fallen_guardian now 32 6 -16.5 _ _ _
fg_kneel boss:fallen_guardian now 32 3 -16.5 _ _ _
do_breath boss:drowned_oracle now 32 -1 -16.5,-16.7,-16.5 _ _ _
do_weep boss:drowned_oracle demand 32 -2 -16.5 _ 0.05-3 _
do_drown_up boss:drowned_oracle now 32 3 -16.5 _ _ _
do_tear boss:drowned_oracle now 32 -2 -17.3,-16.5,-16.6 _ _ _
do_whip boss:drowned_oracle now 32 3 -16.4,-16.6,-16.5 _ _ _
do_mirror_on boss:drowned_oracle now 32 2 -16.5 _ _ _
do_mirror_off boss:drowned_oracle now 32 2 -16.6,-16.5 _ _ _
do_gasp boss:drowned_oracle now 32 3 -16.3 _ _ _
at_lift boss:ash_tyrant now 32 -1 -16.5,-16.5,-16.5,-16.5 _ _ _
at_blow boss:ash_tyrant now 32 6 -16.5,-16.6,-16.5 _ _ _
at_bellows boss:ash_tyrant demand 32 0 -16.5 _ 0.05-3 _
at_ward_break boss:ash_tyrant now 32 5 -16.5 _ _ _
at_spark boss:ash_tyrant now 32 1 -16.5,-16.4 _ _ _
at_land boss:ash_tyrant now 32 6 -16.5 _ _ _
at_white boss:ash_tyrant now 32 6 -16.5 _ _ _
eh_beat boss:eclipse_heart now 32 -6 -16.5,-16.7 156.9,442.1 _ _
eh_draw boss:eclipse_heart now 32 -1 -17.1,-16.5,-16.6,-16.5 _ _ _
eh_dark_loop boss:eclipse_heart demand 32 -4 -16.5 _ 0.05-4.65 _
eh_sealed_loop boss:eclipse_heart demand 24 0 -16.4 _ 0.05-4.65 _
eh_lash2 boss:eclipse_heart now 32 3 -16.6,-16.5,-16.5 _ _ _
eh_nova2 boss:eclipse_heart now 32 4 -16.4,-16.4 _ _ _
eh_fold2 boss:eclipse_heart now 32 2 -16.5 _ _ _
eh_open boss:eclipse_heart now 32 5 -16.5 _ _ _
eh_echo boss:eclipse_heart now 32 0 -16.5,-16.5,-16.5,-16.5 _ _ _
el_shield_pop selten demand 32 2 -16.5 _ _ _
el_frenzy selten demand 32 0 -16.5 _ _ _
heavy_step fam:giant now 32 -10 -16.5,-16.5,-16.6 _ _ _
hoof_step boss:hollow_stag now 32 -10 -20.4,-16.6,-18.1 _ _ _
paw_step fam:beast now 32 -16 -16.5,-16.5,-16.6 _ _ _
bone_step fam:lost now 32 -20 -17.5,-18.1,-20.5 _ _ _
knight_step fam:knight now 32 -13 -16.5,-16.5,-16.6 _ _ _
wet_step fam:drowned now 32 -14 -16.5,-16.5,-16.6 _ _ _
bed_woods region:woods stream 48 -20 -26.2 _ _ _
gate_portcullis_close region:valtheris now 32 -3 -16.2,-16.4 _ _ _
em_fire lauf demand 24 -13 -27,-26.3 _ 0.05-8.05,0.05-8.05 _
foot_stone region:valtheris+sanctum+citadel+hub now 32 -19 -19.6,-16.6,-17.3,-17.3,-16.6 _ _ _
ui_tap start now 48 -14 -16.5,-16.3,-16.5 3948.7,4359.2,3513.4 _ _
bed_hub region:hub stream 48 -20 -26.6 _ _ _
bed_valtheris region:valtheris stream 48 -20 -19.8 _ _ _
bed_sanctum region:sanctum stream 48 -20 -26.3 _ _ _
bed_ashlands region:ashlands stream 48 -20 -26.4 _ _ _
bed_citadel region:citadel stream 48 -20 -21.5 _ _ _
gate_thorns_close region:woods now 32 -3 -16.4 _ _ _
gate_thorns_open region:woods now 32 -4 -15.9 _ _ _
gate_portcullis_open region:valtheris now 32 -4 -16.2 _ _ _
gate_veil_close region:sanctum+citadel now 32 -3 -16.3 _ _ _
gate_veil_open region:sanctum+citadel now 32 -4 -15.9 _ _ _
gate_fire_close region:ashlands now 32 -3 -16.6 _ _ _
gate_fire_open region:ashlands now 32 -4 -16.2 _ _ _
room_locked lauf demand 32 -2 -16.7 _ _ _
em_water_edge region:woods+sanctum+hub demand 24 -15 -20.5 _ 0.05-10.05 _
em_lava region:ashlands demand 24 -13 -20.7 _ 0.05-6.65 _
em_void region:citadel demand 24 -16 -20.4 _ 0.05-10.05 _
em_portal lauf demand 24 -12 -19.8 _ 0.05-8.05 _
foot_grass region:woods+hub now 32 -19 -16.4,-16.9,-15.9,-16,-16.3 _ _ _
foot_wood region:hub now 32 -19 -16.6,-16.6,-16.6,-16.6 _ _ _
foot_dirt region:woods+valtheris+ashlands+hub now 32 -19 -16.4,-16.4,-16.5,-16.6,-16.4 _ _ _
foot_tile region:valtheris+sanctum now 32 -19 -17.4,-16.5,-16.5,-18.8 _ _ _
foot_crystal region:citadel now 32 -19 -16.6,-17.8,-16.4,-16.3 _ _ _
coin_up kern now 48 -10 -16,-16.1,-16.1,-15.8 _ _ _
ui_tab start now 48 -14 -16.4,-16.4 4420.8,2945.9 _ _
ui_toggle_on start now 48 -14 -16.5 3939.6 _ _
ui_toggle_off start now 48 -14 -16.6 369.2 _ _
ui_slide start now 48 -18 -17.6,-17.5 1467.4,2782.6 _ _
ui_panel_open start now 48 -11 -16.4 1287.6 _ _
ui_panel_close start now 48 -12 -16.4 231.7 _ _
ui_confirm start now 48 -9 -16.5 2243 _ _
ui_deny start now 48 -11 -16.7 381.4 _ _
wx_rain_stone region:sanctum demand 24 -17 -20.2 _ 0.05-14.05 _
wx_rain_roof region:sanctum demand 24 -20 -20.4 _ 0.05-14.05 _
gear_guardian klasse:guardian now 32 -23 -16.5,-16.6,-16.4,-16.3 _ _ _
gear_shade klasse:shade now 32 -27 -16.6,-16.5,-19,-17.4 _ _ _
gear_arcanist klasse:arcanist now 32 -25 -16.6,-18.8,-16.6,-17.2 _ _ _
gear_soulcaller klasse:soulcaller now 32 -25 -16.6,-17,-16.6,-17.3 _ _ _
chest_creak lauf demand 32 -8 -17.4 _ _ _
chest_t3 selten demand 32 -2 -16.4 _ _ _
chest_t4 selten demand 32 0 -16.4 _ _ _
chest_burst lauf demand 48 -4 -15.9,-16.4 _ _ _
drop_common lauf now 32 -12 -16.4,-16.5,-16.4 _ _ _
drop_rare lauf now 32 -6 -16.1,-16.6 2003.4,2003.5 _ _
drop_epic selten demand 32 -3 -16.2 4557.3 _ _
drop_legendary selten demand 32 2 -16.4 643.8 _ _
drop_mythic selten demand 32 4 -16.5 482.9 _ _
ui_coin_pay basis now 48 -9 -16.4,-16.5 4159.8,992.9 _ _
ui_dialog_next lauf now 48 -14 -16.3,-16.5 1087.7,2335.8 _ _
ui_map_open basis now 48 -12 -16.5 869.4 _ _
ui_map_close basis now 48 -13 -16.3 1911.4 _ _
ui_open_smithy basis demand 48 -10 -16.5 4908.6 _ _
ui_open_archive basis demand 48 -10 -16.5 731.3 _ _
ui_open_sanctuary basis demand 48 -10 -16.5 1730.9 _ _
ui_open_market basis demand 48 -10 -16.4 4350.8 _ _
ui_open_training basis demand 48 -10 -16.5 448 _ _
ui_open_portal basis demand 48 -10 -16.3 809.6 _ _
ui_talent basis now 48 -7 -16.4 1938.8 _ _
ui_attribute basis now 48 -10 -16.4,-16.5 2959.4,2959.3 _ _
ui_ability_learn basis now 48 -6 -16.4 1491.9 _ _
ui_vow basis now 48 -6 -16.4 540.7 _ _
ui_enhance basis now 48 -7 -16.4,-16.3 3207,1348.3 _ _
ui_reforge basis now 48 -7 -16.3 3877.9 _ _
ui_craft basis now 48 -5 -16.4 3208.1 _ _
ui_salvage basis now 48 -9 -16.9,-16.5 412.1,505.1 _ _
ui_potion_slot basis now 48 -12 -19 412.4 _ _
ui_boon_offer lauf now 48 -7 -16.3 2003.9 _ _
ui_join basis now 48 -8 -16.6 2003.7 _ _
ui_leave basis now 48 -10 -16.5 4219.6 _ _
ui_ready basis now 48 -9 -16.6 392.6 _ _
ui_embark basis now 48 -3 -16.6 274.6 _ _
ping_mark kern now 24 -3 -16.6 _ _ _
harvest_wood region:woods demand 32 -7 -16.6,-16.4 _ _ _
harvest_stone region:valtheris+citadel demand 32 -7 -16.2,-16 _ _ _
harvest_pearl region:sanctum demand 32 -7 -16.3 _ _ _
harvest_glass region:ashlands demand 32 -7 -17.2 _ _ _
eclipse_bed lauf demand 24 -18 -19.7 _ 0.05-14.05 _
eclipse_shift selten demand 24 -8 -16.5,-16.5 _ _ _
cloak_land kern now 32 -10 -16.6,-16.5 _ _ _
loot_beam lauf demand 24 -16 -20.4 _ 0.05-6.05 _
build_up selten demand 32 -4 -16.8 _ _ _
forge_hammer region:hub demand 24 -14 -16.4,-16.5,-16.3 _ _ _
sc_hub_near region:hub demand 32 -17 -16.4,-17.3,-16.2 _ _ _
sc_hub_mid region:hub demand 24 -19 -16.6,-16.6 _ _ _
sc_hub_far region:hub demand 24 -22 -16.4 _ _ _
sc_woods_near region:woods demand 32 -15 -16.1,-18.6,-18.8,-16.2 _ _ _
sc_woods_mid region:woods demand 24 -18 -16.7,-16.5,-16.5 _ _ _
sc_woods_far region:woods demand 24 -22 -16.5 _ _ _
sc_valtheris_near region:valtheris demand 32 -15 -17.4,-20.1,-16.4,-16.9 _ _ _
sc_valtheris_mid region:valtheris demand 24 -18 -16.4,-16.6,-16.5 _ _ _
sc_valtheris_far region:valtheris demand 24 -22 -16.5,-16.5 _ _ _
sc_sanctum_near region:sanctum demand 32 -15 -17.7,-16.7,-16.5,-16.6,-17.5 _ _ _
sc_sanctum_mid region:sanctum demand 24 -18 -16.5,-16.5,-16.9 _ _ _
sc_sanctum_far region:sanctum demand 24 -22 -16.5 _ _ _
sc_ashlands_near region:ashlands demand 32 -15 -17.4,-18.5,-18,-16.7 _ _ _
sc_ashlands_mid region:ashlands demand 24 -18 -16.4,-16.5,-16.5 _ _ _
sc_ashlands_far region:ashlands demand 24 -22 -16.6,-16.6 _ _ _
sc_citadel_near region:citadel demand 48 -15 -16.4,-16.8,-17.1,-16.2 _ _ _
sc_citadel_mid region:citadel demand 24 -18 -16.5,-16.5,-16.5 _ _ _
sc_citadel_far region:citadel demand 24 -22 -16.5,-16.5 _ _ _
wx_gust lauf demand 24 -17 -16.5,-16.5,-15.8 _ _ _
wx_thunder_far region:sanctum+ashlands demand 24 -15 -16.6,-16.6 _ _ _
wx_ember_gust region:ashlands demand 24 -16 -16.4,-16.3 _ _ _
em_forge region:hub demand 24 -14 -20.5 _ 0.05-10.05 _
em_archive region:hub demand 24 -17 -22.2 _ 0.05-10.05 _
em_soulflame region:hub demand 24 -15 -20 _ 0.05-10.05 _
em_market region:hub demand 24 -16 -20.7 _ 0.05-10.05 _
em_training region:hub demand 24 -17 -25.2 _ 0.05-8.05 _
em_crystal lauf demand 24 -17 -20.4 _ 0.05-8.05 _
em_obelisk selten demand 24 -15 -20.5 _ 0.05-8.05 _
em_chain region:ashlands demand 24 -16 -21.1 _ 0.05-8.05 _
em_rift selten demand 24 -14 -20.2 _ 0.05-8.05 _
em_vent region:ashlands demand 24 -15 -19.8 _ 0.05-8.05 _
em_blood selten demand 24 -14 -21.3 _ 0.05-8.05 _
rune_on selten demand 32 -5 -16.5 _ _ _
rune_off selten demand 32 -8 -16.1 _ _ _
rune_fail selten demand 32 -3 -16.4 _ _ _
lever selten demand 32 -6 -16.4 _ _ _
break_urn lauf demand 32 -8 -16.5,-16.4,-16.5 _ _ _
break_barrel lauf demand 32 -8 -16.5,-16.3 _ _ _
curse_bind selten demand 32 -4 -16.2 _ _ _
blood_rite selten demand 32 -4 -16.4 _ _ _
soul_release selten demand 32 -5 -16.5 _ _ _
lore_read lauf demand 32 -10 -16.4 _ _ _
campfire_rest selten demand 32 -6 -16.6 _ _ _
chain_break selten demand 32 -3 -16.3 _ _ _
mirror_break selten demand 32 -3 -16 _ _ _
rift_close selten demand 32 -4 -16.7 _ _ _
scales_tip selten demand 32 -6 -16.6 _ _ _
dice selten demand 32 -8 -16.6,-16.6 _ _ _
well_drop selten demand 32 -8 -16.5 _ _ _
far_hollow_stag region:woods demand 24 -16 -16.4 _ _ _
far_fallen_guardian region:valtheris demand 24 -16 -16.5 _ _ _
far_drowned_oracle region:sanctum demand 24 -16 -16.5 _ _ _
far_ash_tyrant region:ashlands demand 24 -16 -16.5 _ _ _
far_eclipse_heart region:citadel demand 24 -16 -16.6 _ _ _
sig_ravens selten demand 24 -17 -16.6 _ _ _
sig_bell_dead selten demand 24 -17 -16.6,-16.6 _ _ _
sig_clock selten demand 24 -17 -16.3,-16.4 _ _ _
sig_whisper selten demand 24 -18 -16.6,-16.6,-16.6 _ _ _
sig_bones selten demand 24 -17 -16.5,-16.5 _ _ _
sig_forge_dead selten demand 24 -17 -16.2,-16.4 _ _ _
sig_house selten demand 24 -17 -16.5,-16.4 _ _ _
sig_pages selten demand 24 -17 -16.4 _ _ _
sig_boat selten demand 24 -17 -16.6,-16.5 _ _ _
sig_frogs selten demand 24 -18 -16.3,-16.5 _ _ _
arena_hs boss:hollow_stag demand 24 -16 -20.7 _ 0.05-12.05 _
arena_fg boss:fallen_guardian demand 24 -16 -20.4 _ 0.05-12.05 _
arena_do boss:drowned_oracle demand 24 -16 -20.4 _ 0.05-11.05 _
arena_at boss:ash_tyrant demand 24 -16 -20.1 _ 0.05-11.05 _
arena_eh boss:eclipse_heart demand 24 -16 -19.7 _ 0.05-11.05 _
ak_aufgerichtet_c ton:c demand 32 1 -16.1 263 _ _
ak_aufgerichtet_d ton:d demand 32 1 -16.1 294.2 _ _
ak_aufgerichtet_e ton:e demand 32 1 -16.1 327.8 _ _
ak_aufgerichtet_f ton:f demand 32 1 -16.1 352.5 _ _
ak_aufgerichtet_h ton:h demand 32 1 -16.1 247.7 _ _
ak_aufstieg_c ton:c demand 32 2 -16.1 522.2 _ _
ak_aufstieg_d ton:d demand 32 2 -16.1 587.6 _ _
ak_aufstieg_e ton:e demand 32 2 -16.1 658.5 _ _
ak_aufstieg_f ton:f demand 32 2 -16.1 351.4 _ _
ak_aufstieg_h ton:h demand 32 2 -16.1 498.3 _ _
ak_boss_auftritt_ash_tyrant boss:ash_tyrant demand 32 1 -16.1 392.9 _ _
ak_boss_auftritt_drowned_oracle boss:drowned_oracle demand 32 1 -16.1 1174.8 _ _
ak_boss_auftritt_eclipse_heart boss:eclipse_heart demand 32 1 -16.1 467.3 _ _
ak_boss_auftritt_fallen_guardian boss:fallen_guardian demand 32 1 -16.1 294.4 _ _
ak_boss_auftritt_hollow_stag boss:hollow_stag demand 32 1 -16.1 587.4 _ _
ak_boss_phase_ash_tyrant_2 boss:ash_tyrant demand 32 1 -16.1 554.8 _ 3.53
ak_boss_phase_ash_tyrant_3 boss:ash_tyrant demand 32 1 -16.1 554.8 _ 3.53
ak_boss_phase_drowned_oracle_2 boss:drowned_oracle demand 32 1 -16.1 466.8 _ 3.076
ak_boss_phase_drowned_oracle_3 boss:drowned_oracle demand 32 1 -16.1 466.8 _ 3.076
ak_boss_phase_eclipse_heart_2 boss:eclipse_heart demand 32 1 -16.1 466.4 _ 3.376
ak_boss_phase_eclipse_heart_3 boss:eclipse_heart demand 32 1 -16.1 466.4 _ 3.376
ak_boss_phase_fallen_guardian_2 boss:fallen_guardian demand 32 1 -16.1 416.7 _ 3.582
ak_boss_phase_fallen_guardian_3 boss:fallen_guardian demand 32 1 -16.1 416.7 _ 3.582
ak_boss_phase_hollow_stag_2 boss:hollow_stag demand 32 1 -16.1 314.5 _ 3.454
ak_boss_phase_hollow_stag_3 boss:hollow_stag demand 32 1 -16.1 467.4 _ 3.454
ak_boss_tod_ash_tyrant boss:ash_tyrant demand 32 4 -16.1 415.5 _ _
ak_boss_tod_drowned_oracle boss:drowned_oracle demand 32 4 -16.1 310.1 _ _
ak_boss_tod_eclipse_heart boss:eclipse_heart demand 32 4 -16.1 329 _ _
ak_boss_tod_fallen_guardian boss:fallen_guardian demand 32 4 -16.1 294.7 _ _
ak_boss_tod_hollow_stag boss:hollow_stag demand 32 4 -16.1 353.6 _ _
ak_elite_c ton:c demand 32 0 -16.1 522.9 _ _
ak_elite_d ton:d demand 32 0 -16.1 587.3 _ _
ak_elite_e ton:e demand 32 0 -16.1 496.7 _ _
ak_elite_f ton:f demand 32 0 -16.1 700.3 _ _
ak_elite_h ton:h demand 32 0 -16.1 492 _ _
ak_gefallen_c ton:c demand 32 2 -16.1 294.3 _ _
ak_gefallen_d ton:d demand 32 2 -16.1 329.2 _ _
ak_gefallen_e ton:e demand 32 2 -16.1 367.9 _ _
ak_gefallen_f ton:f demand 32 2 -16.1 391.8 _ _
ak_gefallen_h ton:h demand 32 2 -16.1 184 _ _
ak_geraeumt_c ton:c demand 32 0 -16.1 588.1 _ _
ak_geraeumt_d ton:d demand 32 0 -16.1 440.7 _ _
ak_geraeumt_e ton:e demand 32 0 -16.1 786.1 _ _
ak_geraeumt_f ton:f demand 32 0 -16.1 829.8 _ _
ak_geraeumt_h ton:h demand 32 0 -16.1 588.2 _ _
ak_hinterhalt_c ton:c demand 32 2 -16.1 392 _ _
ak_hinterhalt_d ton:d demand 32 2 -16.1 165.3 _ _
ak_hinterhalt_e ton:e demand 32 2 -16 165.3 _ _
ak_hinterhalt_f ton:f demand 32 2 -16.1 345.4 _ _
ak_hinterhalt_h ton:h demand 32 2 -16.1 498.2 _ _
ak_letztes_siegel_c ton:c demand 32 3 -16.1 293.8 _ _
ak_letztes_siegel_d ton:d demand 32 3 -16.1 261.7 _ _
ak_letztes_siegel_e ton:e demand 32 3 -16.1 367.9 _ _
ak_letztes_siegel_f ton:f demand 32 3 -16.1 392.9 _ _
ak_letztes_siegel_h ton:h demand 32 3 -16.1 466.9 _ _
ak_puls_c ton:c demand 24 -4 -16.1 - 0.108354-6.342354 _
ak_puls_d ton:d demand 24 -4 -16.1 - 0.108354-6.782354 _
ak_puls_e ton:e demand 24 -4 -16.1 - 0.108354-6.184354 _
ak_puls_f ton:f demand 24 -4 -16 - 0.108354-5.804354 _
ak_puls_h ton:h demand 24 -4 -16.1 - 0.108354-6.964354 _
ak_segen_c ton:c demand 32 0 -16.1 398.2 _ _
ak_segen_d ton:d demand 32 0 -16.1 441.7 _ _
ak_segen_e ton:e demand 32 0 -16.1 498.1 _ _
ak_segen_f ton:f demand 32 0 -16.1 262.5 _ _
ak_segen_h ton:h demand 32 0 -16.1 247.9 _ _
ak_siegel_c ton:c demand 32 2 -16.1 314.3 _ _
ak_siegel_d ton:d demand 32 2 -16.1 329.1 _ _
ak_siegel_e ton:e demand 32 2 -16.1 585.3 _ _
ak_siegel_f ton:f demand 32 2 -16.1 587.3 _ _
ak_siegel_h ton:h demand 32 2 -16.1 293.8 _ _
ak_ton_c ton:c demand 24 -6 -16.1 - 0.108354-7.608354 _
ak_ton_d ton:d demand 24 -6 -16.1 - 0.108354-7.608354 _
ak_ton_e ton:e demand 24 -6 -16.1 - 0.108354-7.608354 _
ak_ton_f ton:f demand 24 -6 -16.1 - 0.108354-7.608354 _
ak_ton_h ton:h demand 24 -6 -16.1 - 0.108354-7.608354 _
ak_welle_c ton:c demand 32 0 -16 212.1 _ 0.6
ak_welle_d ton:d demand 32 0 -16.1 200.9 _ 0.6
ak_welle_e ton:e demand 32 0 -16.1 215.4 _ 0.6
ak_welle_f ton:f demand 32 0 -16.1 227 _ 0.6
ak_welle_h ton:h demand 32 0 -16.1 217.2 _ 0.6
`;
const files: Record<string, string[]> = {}, beds: Record<string, string> = {};
export const SOUNDS: Record<string, SoundInfo> = {};
for (const line of TABLE.trim().split('\n')) {
  const [name, pack, load, khz, level, lufs, tone, loop, one] = line.split(' ') as [string, string, SoundInfo['load'], string, string, string, string, string, string];
  const s: SoundInfo = { pack, load, rate: +khz * 1000, level: +level, lufs: list(lufs, Number) }; SOUNDS[name] = s;
  if (tone !== '_') s.tone = list(tone, (x) => (x === '-' ? null : +x)); if (loop !== '_') s.loop = list(loop, (x) => x.split('-').map(Number) as [number, number]); if (one !== '_') s.one = +one;
  if (load === 'stream') beds[name.slice(4)] = `ambience/${name}.mp3`; else files[name] = name.startsWith('ak_') ? [`music/${name}.mp3`] : s.lufs.map((_, i) => `sfx/${name}_${i + 1}.mp3`);
}
/** Schläge stehen als Abstände zur Basis 36 */
const beats = (s: string) => { let at = 0; return words(s).map((x) => (at += parseInt(x, 36))); };
export const PIECES: Record<string, Piece> = {
  woods: { files: ["music/woods_bett.mp3","music/woods_kampf.mp3"], loops: [[1176608,5259296]], lufs: [-25.6,-22.8,-19.7], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144], beats: beats('6us s2n s3h s32 s32 s2r s3w s3t s40 s4p s5h s5t s56 s4w s59 s4g s4y s4q s5e s4e s3v s5g s4l s5b s45 s4d s53 s4t s3x s5b s4h s4o s4r s55 s4a s4x s4w s4n s4u s5a s4g s4y s4s s4v s4x s4w s51 s51 s4t s4s s4v s4u s4m s4n s4h s4k s4p s4k s4e s56 s4q s36 s4h s4b s49 s4c s3f s3r s4a s42 s54 s4u s5g s4d s4n s52 s4r s55 s4g s4t s4j s53 s49 s4d s53 s4u s4m s4o s4s s4q s5c s44 s4i s4u s4b s4f s53 s3t s3y s4g s4a s42 s4t s49 s49 s4i s4q s4r s4q s4m s44 s3g s4w s4k s4y s55 s5f s41 s4u s56 s4o s44 s4s s4n s48 s56 s4z s4t s4u s4t s4u s4u s4h s4g s4v s4d s4b s43 s40 s4a s3z s3y s4o s5a s3v') },
  ashlands: { files: ["music/ashlands_bett.mp3","music/ashlands_kampf.mp3"], loops: [[2204688,6573888]], lufs: [-25.7,-23.3,-21.2], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192], beats: beats('6ts qlu ql7 qj4 qif qhn qg7 qfm qg3 qg0 qg7 qfy qfq qft qf0 qfm qes qeu qfd qfk qhg qia qin qhu qhh qhd qg6 qga qf1 qeb qf5 qep qfc qfp qed qeu qf0 qew qf9 qfw qg4 qh5 qho qin qio qj5 qic qik qgz qgq qg1 qgm qf5 qf5 qfc qgb qgi qht qi5 qgl qg5 qfg qeu qeq qct qdm qdv qd3 qdf qdn qdt qdu qeh qe7 qeb qeb qdz qen qdx qem qe9 qe7 qeb qen qe4 qds qem qdh qdy qds qd0 qbw qau qc9 qcm qdh qe9 qed qem qet qe4 qef qch qci qbp qbb qbk qbj qd4 qdt qe6 qer qen qe8 qek qen qde qd9 qem qcu qcy qcj qc5 qcb qbp qbw qbz qcx qd8 qcv qe4 qd9 qcb qbu qaz qa2 qa9 qa5 qb6 qax qbj qbg qbq qbl qbg qb8 qc5 qbo qbc qby qbr qbd qbu qbj qbx qbz qbu qbw qbe qco qb7 qbi qbf q9t qb5 qa0 qam qa6 qam qax qa5 qad qa6 qb4 qaj qay qam qay qap qa6 qb6 qav qal qam qay qav q9k q9z qa4 qa1 qa1 q9v qa8') },
  sanctum: { files: ["music/sanctum_bett.mp3","music/sanctum_kampf.mp3"], loops: [[669088,6593392]], lufs: [-24.5,-21.7,-19.1], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,150,152,156,160], beats: beats('71e vqb vr9 vq7 vqw vrf vrz vqr vrb vr7 vqc vqo vqt vpu vqy vqw vql vq0 vra vqn vqr vqy vr2 vrf vqr vr3 vr2 vr4 vrb vrd vqx vqo vpt vpk vp8 vpb vpj vra vr3 vri vrm vs0 vsb vrx vri vq5 vqp vqb vqb vq0 vpz vq1 vq9 vq5 vqy vqs vqh vrw vr1 vr2 vr3 vrh vqj vpn vr6 vqi vqr vqv vrv vqq vqy vrh vqs vqz vpy vqp vqs vqi vqy vr8 vqd vqs vqt vqs vqf vr2 vqk vqg vqo vqz vq3 vqo vq5 vqz vqz vr4 vrb vqz vqw vr2 vri vra vrb vqy vq5 vra vpe vq4 vqi vqy vqs vr5 vqz vr3 vqr vqx vqq vqi vrf vr4 vpy vq3 vqh vq7 vqq vq6 vr9 vq6 vr5 vre vrc vq7 vqv vr1 vr1 vrh vqz vqy vqk vqw vqk vqx vq7 vqb vqi vqn vq6 vq2 vqp vqf vqr vr4 vs6 vr8 vrr vr0 vqr vru vr1 vr0 vr8') },
  citadel: { files: ["music/citadel_bett.mp3","music/citadel_kampf.mp3"], loops: [[2548656,6468624]], lufs: [-23.8,-21.4,-19.8], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,90,92,94,96,98,100,102,104,106,108,110,112,114,116,118,120,122,126,130,134,136,138,142,146,150,154,156,158,160], beats: beats('5da uwk uw6 uvz uvo uvp uvf uvg uui uvc uvi uvb uuw uvl uux uve uva uv5 uv0 uvf uuh uuc uun uux uu4 uui uuo uv1 uuo uv1 uv0 uv2 uv2 uv2 uv6 uvd uv3 uw2 uuw uui utp uup uv6 uwd ux8 uv7 uv0 utz uu9 utp utm uuf uuk uvl uwi uwp uw8 uvt uuv uvf uvx uvd uvc uvr uu9 uw0 uv7 uv1 uv9 uur uv2 uv8 uvb uvf uvi uva uvj uue uun uuz uv6 uvg uvh uv4 uui utn uuz uu1 uuh utx uvc uuy uwc uvq uvs uvf uv8 uv8 uus uuo uvd uv8 uva uva uv3 uvn uv9 uvb uvb uva uvo uuo uvu uuv uuz uuy uux uuz uv3 uv6 uv8 uvd uvh uv5 uvy uve uuy uun uup uun uty uuw uvb uvo uvs uvs uvf uvp uve uvx uvi uv9 uuq uuy uum uur uuz uuo uva uup uv8 uur uv7 uv9 uvz uw4 uvs uvp uuz uv0 uuc uvi') },
  valtheris: { files: ["music/valtheris_bett.mp3","music/valtheris_kampf.mp3"], loops: [[574992,5818999]], lufs: [-25.4,-22.5,-19.8], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152], beats: beats('6do ty9 tod tf0 t57 sxu swm sx7 sy7 sy2 sz2 sz3 szy t0t szl t07 t08 t0r t0i t2d t2h t2u t2c t2m t20 t37 t32 t2m t22 t1o t1a t23 t1e t2e t2l t2i t2h t2l t2j t28 t1x t30 t23 t2j t2l t30 t2q t2y t2y t30 t0y sz1 sx2 sv4 st6 sr2 sr8 sry srn ss3 ssg ssr ssh srw ss4 ssv stu sun svv ste srn spd spg ssg sur sxt t08 t32 t33 t24 t3b t21 sy6 su8 sq7 spn sqk sr8 stn stf suw sw9 svd svw su8 sus sub sua suj sun stw suf suc sul su6 suv suv suk svb sur sv7 suf sw3 str suy sug su6 suv stp stt suz sv3 sus sur svk sut stz sva su8 suj suq suq sv6 suj svg sup sv2 sv1 suu sv3 suy sv4 suv su8 sud sv2 sso std ss7 sst ssm ssz stm sus svm sx1') },
  boss_hollow_stag: { files: ["music/boss_hollow_stag.mp3"], loops: [[1105,1327504],[1347793,3999932],[4019281,5346386]], lufs: [-20,-18.1,-16.2], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220,224,228,232,236,240,244,248,252], beats: beats('u3 g2z g2c g0w g0b g0n fz8 fzm fzf fzk fzk fzj fzx fzk fzg g09 fzb g0f g05 fzd fzn g00 fzu fze g0v fzw fys fzs fzj fz1 fyo fys fxx fzc g02 fzk g00 fz4 fzh fzu fzi fz6 fzx fzf fzb g07 fz5 fzi fzm fz2 fyw fzo fzm fzd fzf fzw g01 g0g fzw fzl g02 fzi fzh fys vnx fzc g02 fzk g00 fz4 fzh fzu fzi fz6 fzx fzf fzb g07 fz5 fzi fzm fz2 fyw fzo fzm fzd fzf fzw g01 g0g fzw fzl g02 fzi fzh fys fz5 fyo fyh fyr fyv fz8 fyz fzh fzl fzq fzy fzk fzo fzn fzn fzi fzl fzh fzo fzl fzu fz3 fzl fzg fzm fze fzh g11 g03 g0z g0u g0i g0s g03 fzf g0i fzn fzg fyv fzl fz7 fz3 fyp fzh fzi fzp fzb fze fzj fzo fzs fzk fzk g03 fzj fzx g05 fzd fzp fzv fzb fzd fzf fz5 fyp fza fyq fyq fz6 fzl fye fz7 fz5 fz7 fzu fzj fzp fzw fz4 fzx fzr fzt fzv fzt fzm fzz fza fzl fzh fzg fzh fzl fzp fzk fzt fzm uwp g0a g0e g09 g06 fzz fzl fyr fz8 fyi fym fz3 g07 g0z g1h g17 g0r g0c fyz fz4 fzb g0a fzd fzx g0a fzf g0u g08 fzz g0n g0e g07 fzf fzg g02 fzc fzs fyo fye fza fyt fz3 fzf fzg fzs fzr g0j g08 g0k g0j g04 g11 g0e g06 g11 g0g g0j g0m g0f g0i g0l g0j g0x g0o') },
  boss_fallen_guardian: { files: ["music/boss_fallen_guardian.mp3"], loops: [[1105,1377396],[1397329,3460635],[3480145,4855311]], lufs: [-20,-18.1,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220], beats: beats('uu gs3 gre gqh gq6 gou gp2 go9 gmt gm8 glq gl0 gkx gku gkm gl5 gkj gl8 gkk gla gl2 gkl gks gkt gkp glo gkd gkp gkq gkz gkp gk8 gks gka gkc gkg gjk gk2 gjt gkl gju gkq gkc gkw gk8 gl5 gjz gk8 gk0 gjs gkc gjt giu gkn gk7 glf gku gkp glf gll gmu glg gm7 glj vzf gka gkc gkg gjk gk2 gjt gkl gju gkq gkc gkw gk8 gl5 gjz gk8 gk0 gjs gkc gjt giu gkn gk7 glf gku gkp glf gll gmu glg gm7 glj gla gl7 gkr gkl gkx gkv gky glg gkt gl7 gll gly gld gl6 glf gl5 gkv gkj gki gjk gkj gkg gke gkl gkw gkw gl2 gld glm gkz glq glg gks gl6 gli gl6 gl4 gks gkt gkv gkz gl1 gla gl9 gl6 gmb gms gmg gn1 gnf gmo gmy gn0 gln glj gkq gl2 gln gkd gl2 gkw glc glj gjq vlg gl8 gkn gkx gl1 gl2 gl6 gkf gkt gks gkk gl9 gkb gkd gkl gk6 gkt gle gkb gk6 glr gkr gkw gke gkn glj gk9 gl5 gki gl0 gk7 gkl gkl gky gkc gjx gke gkb gks gkw gkx gl8 glo gkz glj glr gkt gl9 gkj glb gks gl5 gko gju glc gks gkj gku gkn glv gl0 gkj gld gml') },
  boss_ash_tyrant: { files: ["music/boss_ash_tyrant.mp3"], loops: [[1105,1357474],[1377745,3410749],[3430609,5463771]], lufs: [-20.1,-18.1,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220,224,228,232,236,240,244,248,252], beats: beats('u4 ggx gg6 gfi ge1 ge1 gdi gd2 gcz gc9 gcz gcf gbv gc7 gbi gap gch gbr gbx gcv gdt gck gdb gci gdn gch gch gc0 gbw gcp gbk gbl gci gb7 gcd gcf gd8 gcj gcz gcs gch gdi gbr gc9 gc3 gca gbr gbz gbr gc7 gd0 gbw gcx gdj gch gen gdc gdg gdd gcj gc8 gbq gcg gc2 vyz gb7 gcd gcf gd8 gcj gcz gcs gch gdi gbr gc9 gc3 gca gbr gbz gbr gc7 gd0 gbw gcx gdj gch gen gdc gdg gdd gcj gc8 gbq gcg gc2 gbv gcb gbu gbs gbw gc8 gbj gby gc5 gcd gbp gc2 gbz gbp gcl gbj gcn gc4 gc3 gc2 gc1 gc5 gcx gbw gco gcq gcy gd3 gd5 gdy gd0 gd5 gd2 gca gch gbj gbr gbm ga9 ga2 gaf g9k g9r g9x gao gbh gap gcs gcb gdc gcb gcy gc5 gcy gci gck gck gcj gcf gcm gcv gda gci gcs vph gbe gck gbk gcx gcg gcl gcq gd0 gcs gcy gd6 gco gcc gbz gc4 gcb gc2 gch gbp gc2 gbx gcc gca gbw gc5 gbn gc4 gc0 gcz gbp gcf gcj gcn gcs gcf gd7 gcf gdc gdh gbw gbr gcd gbw gc8 gbr gbp gbr gbn gbl gck gc4 gcg gcl gck gbx gc9 gae gbq gb0 gc4 gbm gbl gbx gbx gc6 gcy gcc gd8 gd0 gdk gdu gd9 gdi gci gdj gbt gce gbd gbw gc2 gb0 gcc gc3 gdh gbb gcy gbf gda gcm gc7 gc3 gc8 gck gch gch') },
  boss_eclipse_heart: { files: ["music/boss_eclipse_heart.mp3"], loops: [[1105,1303379],[1323601,3917986],[3937489,5229181]], lufs: [-20.1,-18.1,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220,224,228,232,236,240,244,248,252], beats: beats('u8 fvi fvm fuf fur fu4 ft2 fse frn fqv fqs fqk fq0 fr4 fqi fpp fql fpu fpr fpc fq0 fon fp7 fph fpj fqu frr fqx fsc fry frz fr6 fqp fnx fn0 fnm fmh fn8 fn3 fmj fni fmk fmq fn7 fm7 fn7 fli fn7 fn3 fna fn3 fnl fn9 fni fn1 fo5 fnk fn8 fnc foe fmp fmz fms fna v8a fnx fn0 fnm fmh fn8 fn3 fmj fni fmk fmq fn7 fm7 fn7 fli fn7 fn3 fna fn3 fnl fn9 fni fn1 fo5 fnk fn8 fnc foe fmp fmz fms fna fmn fmr fn4 fmv fn0 fmb fnd fn0 fnb fn5 fn5 fmj fnf fmm fn4 fns fmo fn1 fn0 fmz fn1 fnk fmr fne fn6 fog fn6 fn8 fo0 fn5 fnl fni fnk foj fmz fom fo7 fn7 fnh fn9 fmw fni fm7 fms fmi flx fn9 fm5 fn1 fnu fnp fnw fo7 fni fnf fml fmq fmc flz flm fmp fmt fn8 fmq fnv fmi fna fnj fmy fnd fms fmx fnn fm3 fnw fna fmk fnf fn3 fms fmb fli fkx fk6 fk1 flg flk fm6 fmq fni fo5 foa fob fnh fmm fn3 unw fix fj8 fim fiv fje fk0 fk6 fkr fl2 fkw fkq fl4 fln fkf fky fl6 fkl flg fkp fle fkx fl8 fkh flm fl2 fkz fl3 fke flx fl1 fkw fky flu fl6 fkw fkz fkx fka fkh fjz fkt fkj fkb fjh fl4 fkd fl1 fll fm1 fm2 flz fl1 fkf fkk fjk fjl fkh fjr fjq fk8 fjz fk7 fkc') },
  boss_drowned_oracle: { files: ["music/boss_drowned_oracle.mp3"], loops: [[1105,584792],[604753,2404156],[2423761,3578244]], lufs: [-20,-18.1,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188], beats: beats('vb e6f e5s e6a e70 e66 e5b e4q e4w e39 e3a e3i e1n e1v e18 e0r e0q e0t e0s e0a e1s e1s e1z e2p e3i e2e e22 e24 e0v e1c e0l e05 tcx eij ejn ej6 eiy eja eip ej1 eig ein ei8 eiz ei8 eiq eio eil ei2 ejd ehz eib eir eht ei0 eho eha ehm egm eh6 ehe egy ehg ehg ego eho eh2 ehb eha eho ehh egt ehd egv eh9 eh6 ehu eh8 eh7 eh4 ehn ehf egs egv egj eg4 efp efg efw ef2 eft eew eez eg3 efe ef1 ef9 eft eez ef0 ef2 eet ee0 eef eeh eet eeq ef5 efd efi efo efv efq eft efs efo efj efi ef7 eez ef9 eey ef3 ef3 ef6 ef3 efg eg8 tjs e06 dzg dy7 dy0 dy7 dyl dy8 dyr dys dyp e0g dzg e03 e0f dyv dzh dzb dy9 dym dyh dxp dxz dy3 dxh dxi dxc dxl dxx dxc dxj dxa dxp dxx dxg dxh dxd dwx dx7 dwl dwp dw8 dvw dvs dvb dv5 dvf dus dva dul dv3 dv4 duz dv2 duz dv4 dv0 dv9 duw dva dup dv4 duu dvu') },
  title: { files: ["music/title.mp3"], loops: [[361392,6293904]], lufs: [-20.4], bars: [0,4,8,12,16,20,24,26,28,32,36,40,42,44,48,50,52,54,56,58,60,64,66,68,70,72,76,78,80,84,88,92,96,98,100,102,104,106,108,110,112,114,116,118,120,124,128,132,136,140,144], beats: beats('7ho xxg xv1 xsi xrv xsf xrj xpg xoq xmt xm9 xn7 xnf xnj xno xn2 xo3 xnp xnt xnh xmx xnj xnf xo1 xn8 xo5 xoy xox xoi xof xoe xnu xo6 xo6 xoq xol xox xp4 xoh xo2 xnf xmn xmm xnc xmw xmt xnj xny xon xpi xoh xnq xoq xng xnk xnl xnl xnm xnt xo1 xng xnt xnu xo2 xnw xnb xop xo0 xnh xos xn6 xoh xor xpi xoq xn6 xmd xm9 xmf xmr xnh xnr xnl xnr xo7 xmo xo3 xo6 xog xph xoc xpb xoy xow xot xop xp0 xov xnr xop xn8 xnj xna xn5 xnn xo6 xnh xnl xnv xnw xn7 xnk xmz xnw xnk xn4 xo6 xn0 xnd xo8 xmz xo7 xnk xo3 xor xoy xp4 xp3 xow xnt xnh xmz xny xmw xnp xns xnu xny xni xn6 xlw xl3 xm0 xpq xyd') },
  hub: { files: ["music/hub.mp3"], loops: [[2001600,5794368]], lufs: [-20.5], bars: [0,2,4,6,10,12,14,18,20,22,24,26,28,30,32,36,38,40,44,48,52,56,60,64,66,68,70,72,74,76,78,82,86,90,94,98,102,106,110,114,118,122,126,130,132,134,136,138,142], beats: beats('6sa ve5 vd3 vcv vb8 vcl vcr vdb vdw vei vf3 vg3 vft vju vmw vq7 vu7 vtv vll vc0 v3b v3q v38 v7m vd4 vhj vm7 vrb vwl w0x w2z w38 vtb vl8 vcj v39 uvo us8 us7 utn uu0 uvw uw8 uxg uxm uy0 utu uqs unl ulb ulb uky uq1 uu2 uyd v2n v6n vaa ve1 vi5 vl4 vpa vsd vtm vsz vgn v4a ury ut8 uun uvy uxx v4s vcj vkb vr8 vr8 vs0 vmx vev v5b ux9 uy3 ux9 uwn uxl ux4 uve ur1 uni uyj vaj vl4 vd5 v6x uyt urc uqt uq2 uqe uuw uwu v0q v3h v76 vao vcw vdg vdh vdh v6c uvv ule ulq ur2 uxd v3m v68 v8c vbo vcx vgf vjs vni vqi vvj vv1 vht v4k upu uqc us0 utm uvd ux0 uyp uzr v0m v0y uzv uzi uz6 uz2 uyl') },
  victory: { files: ["music/victory.mp3"], loops: [], lufs: [-17.9], bars: [], beats: beats('') },
  defeat: { files: ["music/defeat.mp3"], loops: [], lufs: [-18], bars: [], beats: beats('') },
};
/** Hallzubringer in dB für Sprechzeilen, die mehr Raum bekommen als die üblichen −20 */
export const VOICE_SEND: Record<string, number> = Object.fromEntries(([
  [-10, `
  1o4xf2b 1pbwk6j urm4mx 10jcnd 1cdxm4j 18s2dz6 m30iug 2u68wl 1d85rj4 sntxn9 1afi498 la6s7r 14mgjrb wc3hh4 15azqpn k918sk pkt0bc 17ldm8b 1iesraa 15e3z8l 1w8rfsr 1k7thyp
  my73wn kzk2zy
  `],
  [-9, `
  lq7aus sy84vn 1fczsdq 1zeytg bt1xzv 91p2p2 1eenxq8 6bp4uu m9o72g u5odb2 ffabrq 83cxrd zdfarx 1v6ilgl 1616wfi 1uuztiv 1iq8ex6 1lgb81j j77kk7 uv6x0v 15yy76x 1me09qp y14n6t
  1e51l0q hglt73 3j1zb3 18gkjyx 1o2nxya 1s1quvq 1724nut owr23c 3zis6v 17q9qdr 1ubow80 14l1ikk 1bbahqc 1d1nx0d 5tvmu7 1174xgu 1s1piq5 1pwdx9y g2ynx4 cjk4ez o7jd05 nnwmay
  qblyne 1cckv0p 479xs3 15fer9t xked1j 3x1941 z26zpb 1cufk4u 1x9z4x8 6p69ei gyov8w cn7c2h wmg89a 12t5pgl 1wodk1z ansk8h 1t0c0y0 tcgxhv 1ux3qcc 16attgm 16td5cx 14o7jlj
  10y50aj 1e4vebs 142tp7n 3oewch enf4ei 1urkpao 3hyzsi 71jya8 csckyu odrz0j 1rwucua 93iog 19m53h9 qfg6b0 1wvjnc1 1rug3mp 1bhatw7 7dnr1o 24os9b 119kdaq 1h8sjt7 1b1k2xl
  shczkx 1w6d8hn 17gv372 71el4m 5amika 8rgilu peua94 18wzm3p vpwkjg 40hs3d fsc5b3 t6irj 14ilquw o5ua63 p3lrjv 1cszwxf 1wxqvd 1i9o481 o8vahu 1pldc0k 1ekst5j yjkd80
  `],
] as [number, string][]).flatMap(([db, keys]) => words(keys).map((k) => [k, db])));
export const MANIFEST: AudioManifest = {
  sfx: files,
  /** `boss`: Ersatz für Bosse, deren eigenes Stück nicht lädt */
  music: { ...Object.fromEntries(Object.entries(PIECES).map(([n, p]) => [n, p.files[0]!])), boss: 'music/boss_fallen_guardian.mp3' },
  ambience: beds,
  voice: Object.fromEntries(words(`
  10g714h 10jcnd 10y50aj 10ysuhf 113c41t 1174xgu 119irn8 119kdaq 11gwtld 11khu6p 11pwo64 11q4l58 11xqv6m 122vd36 12mqspd 12qtep8 12t5pgl 1325a6t 13fyhqe 13lqfxf 13qgry2
  142tp7n 14ilquw 14l1ikk 14mgjrb 14o7jlj 14s2e4i 14xb146 14xks2q 14zjrgg 1535lac 158dxbg 15a81jq 15azqpn 15b17h1 15e3z8l 15fer9t 15g3jqj 15gocqr 15helpd 15i4a4f 15yy76x
  1616wfi 164fllw 164sjar 167gm0 168cuup 169cu37 16attgm 16esszx 16j5xlo 16mf4g3 16szym5 16td5cx 1724nut 172wskb 17bwnfi 17gv372 17hknq8 17i18ve 17j85yi 17koa3m 17ldm8b
  17q9qdr 17s4nrz 17wv1k6 1829gq0 187zelv 18dpkdu 18gkjyx 18h6lmm 18my56s 18s2dz6 18wzm3p 199mhj7 199vvj4 19acant 19ig0rp 19m53h9 19vuspb 1abmqf7 1afi498 1ahva7n 1aiwxjf
  1aj7c0y 1as3z5v 1av47ay 1b0uj8e 1b1k2xl 1b31720 1b639ng 1bbahqc 1bhatw7 1bjacbs 1bq14xo 1bzmprj 1c1bvtn 1c1u0uk 1c2cb4t 1c40hm 1c7cvfj 1cckv0p 1cdxm4j 1cmhz6b 1cpwk3v
  1cszwxf 1cufk4u 1cv6nkn 1cwt5zy 1czfqzv 1d1nx0d 1d2rxkq 1d85rj4 1d8rn5c 1douq9v 1e2jco9 1e4vebs 1e51l0q 1eda4xz 1edpmk4 1eenxq8 1ekst5j 1emzn1t 1fczsdq 1fh2wj7 1fp388c
  1fqa2nz 1g11wy1 1g3t76k 1ggefo 1h19dbw 1h35yl1 1h3ocro 1h8sjt7 1h8ylh8 1hiuxt3 1hp61bk 1hr9ql0 1hrvrbr 1hvpa65 1hwjqzd 1hxwl5q 1i1ni5n 1i5rfeo 1i6zvyz 1i7dlhm 1i9o481
  1iesraa 1ihsw0r 1ippwgt 1iq8ex6 1iw7wd8 1j6a2ac 1jdag8k 1jed78z 1jh7775 1jkac2z 1ju8kt6 1jvenq1 1k1cie4 1k7thyp 1k9yhsg 1kfjf1y 1kozxwh 1kt6i6z 1ktrks0 1kz7irx 1l2wbii
  1l6lmhz 1l6z8kq 1lgb81j 1liwuwi 1lvpk3j 1m1tq7v 1m2syv0 1m4fogk 1me09qp 1mejiyp 1mg5c2d 1mmwzog 1moo0rk 1mp3wim 1mr6gju 1mt1pxs 1myqmes 1n7qjhy 1nauwrl 1nemh3q 1ngp51c
  1nqlsht 1nr0c7y 1nyg35z 1o2nxya 1o3zkf1 1o4xf2b 1oigtrd 1omlv8z 1p1o75m 1pbwk6j 1pcpmvn 1pieeom 1pkp4nj 1pkywcm 1pldc0k 1pplnoi 1pqtwvx 1pulwgb 1pw9xp9 1pwcnqy 1pwdx9y
  1q5uim3 1qbrfvk 1qcmrte 1qkeclj 1qs1ka3 1qya484 1qypz5b 1r4eqyo 1rbeoy1 1rm5urq 1rpqkuu 1rr2nao 1rug3mp 1rwucua 1s0nc9z 1s1elmx 1s1piq5 1s1quvq 1s7cvtv 1snk8vs 1svb2nl
  1t0c0y0 1t3e6k3 1tm4ay7 1u5rebs 1uaz8cl 1ubow80 1uci217 1ug6h5r 1urkpao 1uuztiv 1uvw7e9 1ux3qcc 1v52g6r 1v6ilgl 1ve3ho1 1vj57hm 1vlobb5 1vrwxwn 1vvn1ay 1w6d8hn 1w7wqk9
  1w8rfsr 1wazudx 1whwapn 1wjw1xi 1wodk1z 1wvjnc1 1wxqvd 1wzoges 1x02rwq 1x9z4x8 1xfzv11 1xgmi7u 1xjup4e 1xpq5n8 1xwqkez 1y2d4lk 1y2md0k 1y4muu7 1y8xj0q 1zeytg 24os9b
  27rski 2821aw 2ang18 2i389a 2s5uhs 2u68wl 33wkdh 34al2a 34yet5 3hyzsi 3j1zb3 3o9z9i 3oewch 3wi8kx 3x1941 3zis6v 40hs3d 41phpo 46rcnz 479xs3 47rib7 4nh4yz 4p70f9 4ue594
  4wijo4 4yb1ge 50dko2 561f9i 5amika 5c1jbr 5qsny2 5tvmu7 6bp4uu 6c64u7 6p69ei 6uznka 6w8wna 71el4m 71jya8 71x26e 7456u1 78mql3 7dnr1o 7kkyth 7q68cu 7uwcif 7wztwt 7zftqh
  83cxrd 8h601j 8lwlb0 8m99b3 8rgilu 8vytpj 8waqc3 915tkj 91p2p2 93iog 98dt3k 98zff4 9chcwl 9iubwm 9kt17w 9olmmo 9vcc1i a6njdk a6uds5 a9on3w afbwbl ansk8h aqtqa8 ayw7hh
  bajt2t bgqyyl bmipip bn151c bo4xke bpucv1 bt1xzv c9a6li cbz0ly ceg79t cfzc9d cjk4ez cmrk96 cn4a8j cn7c2h csckyu d5x2ou do13jl dvjjol ei0fhi eims3b ek9bag ekuaga enajej
  enf4ei f34x8h feqkud ffabrq fsc5b3 fvmr90 fw2klk g2ynx4 g3b5ca guomfn gvpxi7 gyov8w h3epgl h9njgr hglt73 hkcorg hrycr2 hsl64i hz3zmd ipubgt itu89h iw8zzy ixr32m j2ckfs
  j4ipqz j77kk7 jeekzv jeysh jr904r jt4lyd k2f76a k8cdc3 k918sk khurbo ksylqf kuvw41 kzk2zy l1fqfs l87tuo la6s7r lnp512 lq7aus lsx8s7 lx329f lxtd0b m30iug m9o72g mewnjy
  mjkg3s mpk3iq mtz3ey mun0dg my73wn mz80iy n0h1f4 ndc1cc ni0b3f nmsb25 nnwmay noi8gr o0nwva o2lcph o55x0l o5ekex o5oey0 o5ua63 o7jd05 o81gjw o8vahu oa604t odrz0j ofl6t9
  ong2tk oop7mx owr23c p3lrjv p99uh6 peua94 pjn8v3 pkt0bc pp1ei ppdob9 pra8xn pxdjel pzjhkz q9rxrf qblyne qfg6b0 qui7va r2sh2t r9h4nc r9o5hv rbv5ny rdc14m rh5xl2 rlxb0u
  rmdzu9 rn48ej s3ho2m s9h36c sbr1lv sfgvpo sfx0p3 shczkx sl5r4f sntxn9 spg2ex sw7e6i sy84vn t0k4sz t54g74 t6irj ta0bdu tas4v tcgxhv tcu3hz twl1q6 u5odb2 u6uv88 u8nmd8
  uazuh9 uiaz3v uj9gmh up246p urm4mx ut3xfd uv6x0v valyly vos32k vpwkjg w5s8ph wc3hh4 wcuxor wgdtti wmg89a wrrfx3 wyr7hb x3miaf x4f5co ximy3w xked1j xmopgi xns400 xnylne
  xttqvf xytwpg y14n6t yjkd80 yzrg90 z136we z1g0jk z1zoyw z26zpb zdfarx ze02cy zr4waw
  `).map((k) => [k, `voice/${k}.mp3`])),
};
