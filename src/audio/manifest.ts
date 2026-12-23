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
ab_absolute_zero klasse:arcanist now 32 6 -16.4 _ _ _
ab_army_of_lost klasse:soulcaller now 24 6 -16.5 _ _ _
ab_blade_storm klasse:shade now 32 0 -16.3,-16.4 _ _ _
ab_bulwark klasse:guardian now 24 6 -11.7 _ _ _
ab_chain_lightning klasse:arcanist now 32 0 -16.4,-16.6 _ _ _
ab_dance_of_darkness klasse:shade now 32 6 -15 _ _ _
ab_eh_beams boss:eclipse_heart now 32 3 -16.5 _ _ _
ab_eh_dusk boss:eclipse_heart now 24 3 -13.1 _ _ _
ab_fg_wave boss:fallen_guardian now 32 5 -12.6 _ _ _
ab_frost_nova klasse:arcanist now 32 0 -15.5,-15.2 _ _ _
ab_hs_charge boss:hollow_stag now 24 3 -16.5 _ _ _
ab_lament klasse:soulcaller now 32 0 -15.1,-14.6 _ _ _
ab_miststep klasse:shade now 32 0 -15.5,-16.5 _ _ _
ab_night_of_knives klasse:shade now 32 6 -16.4 _ _ _
ab_requiem klasse:soulcaller now 24 6 -14.5 _ _ _
ab_shield_bash klasse:guardian now 32 0 -16.8,-16.9 _ _ _
ab_wrath_of_oath klasse:guardian now 32 6 -16.5,-16.5 _ _ _
boss_ash_tyrant_death boss:ash_tyrant now 24 6 -13.7 _ _ _
boss_ash_tyrant_fissure boss:ash_tyrant now 32 1 -14.5 _ _ _
boss_ash_tyrant_hammer boss:ash_tyrant now 32 5 -11.1,-16.5 _ _ _
boss_ash_tyrant_phase boss:ash_tyrant now 32 6 -12.9 _ _ _
boss_ash_tyrant_roar boss:ash_tyrant now 16 6 -16.5 _ _ _
boss_drowned_oracle_death boss:drowned_oracle now 16 6 -16.5 _ _ _
boss_drowned_oracle_geyser boss:drowned_oracle now 32 1 -12.5,-12.9 _ _ _
boss_drowned_oracle_phase boss:drowned_oracle now 24 6 -16.5 _ _ _
boss_drowned_oracle_roar boss:drowned_oracle now 16 6 -16.5 _ _ _
boss_drowned_oracle_tide boss:drowned_oracle now 32 3 -13 _ _ _
boss_eclipse_heart_death boss:eclipse_heart now 16 6 -16.5 _ _ _
boss_eclipse_heart_phase boss:eclipse_heart now 16 6 -16.5 _ _ _
boss_eclipse_heart_roar boss:eclipse_heart now 16 6 -16.5 _ _ _
boss_fallen_guardian_death boss:fallen_guardian now 32 6 -12.9 _ _ _
boss_fallen_guardian_phase boss:fallen_guardian now 32 6 -12.3 _ _ _
boss_fallen_guardian_roar boss:fallen_guardian now 32 6 -13.6 _ _ _
boss_hollow_stag_death boss:hollow_stag now 24 6 -16.5 _ _ _
boss_hollow_stag_phase boss:hollow_stag now 16 6 -11.9 _ _ _
boss_hollow_stag_roar boss:hollow_stag now 32 6 -16.5 _ _ _
boss_hollow_stag_roots boss:hollow_stag now 32 2 -18,-17.6 _ _ _
bow kern now 32 -5 -18.8,-17.1,-18.1 _ _ _
break_object kern now 32 -8 -15.4,-16,-15.5,-15.5 _ _ _
chest lauf now 32 -4 -15.2,-15.4 _ _ _
death kern now 32 -3 -15.6,-15.7 _ _ _
dodge kern now 32 -6 -17.1,-17.1,-18.4 _ _ _
eclipse_blast kern now 32 6 -11.4,-12.1 _ _ _
en_beast_attack fam:beast now 32 -4 -12.4,-11.6,-16.5 _ _ _
en_beast_death fam:beast now 32 -3 -12.7,-13.4 _ _ _
en_beast_hurt fam:beast now 32 -10 -13.4,-16.5,-16.5 _ _ _
en_caster_attack fam:caster now 32 -4 -11.8,-12,-12 _ _ _
en_caster_death fam:caster now 32 -3 -13.5,-13.1 _ _ _
en_caster_hurt fam:caster now 32 -10 -13.6,-12.9,-13.5 _ _ _
en_demon_attack fam:demon now 32 -4 -12.7,-12.8,-16.5 _ _ _
en_demon_death fam:demon now 32 -3 -13.8,-13.7 _ _ _
en_demon_hurt fam:demon now 32 -10 -13.5,-12.6,-12.7 _ _ _
en_giant_attack fam:giant now 24 -3 -16.5,-16.5 _ _ _
en_giant_death fam:giant now 24 -2 -12.5 _ _ _
en_giant_hurt fam:giant now 32 -9 -16.4,-10.8 _ _ _
en_knight_attack fam:knight now 32 -4 -11.5,-11.6,-11.2 _ _ _
en_knight_death fam:knight now 32 -3 -11.7,-12.5 _ _ _
en_knight_hurt fam:knight now 32 -10 -13.6,-14.1,-13.8 _ _ _
en_lost_attack fam:lost now 32 -4 -13.2,-13.1,-13.3 _ _ _
en_lost_death fam:lost now 32 -3 -14,-15.6 _ _ _
en_lost_hurt fam:lost now 32 -10 -13.1,-13.1,-12.8 _ _ _
equip basis now 32 -10 -17.5,-17.6,-17.2 _ _ _
flood_burst kern now 32 4 -14 _ _ _
forge basis demand 32 -7 -15.3,-15.3 _ _ _
heal kern now 24 -7 -14.6,-14.6 4331.2,3895.1 _ _
heart_collapse boss:eclipse_heart now 32 6 -14.1 _ _ _
hit_metal kern now 32 0 -17.2,-17.2,-17.5 _ _ _
hover start now 32 -20 -16.4,-16.5 _ _ _
imp_arcane kern now 48 -5 -16.5,-16.5,-16.5 _ _ _
imp_fire kern now 48 -5 -15.7,-16.1,-15.8 _ _ _
imp_ice kern now 48 -5 -17,-17.7,-16.6 _ _ _
imp_lightning kern now 48 -5 -16.5,-16.7,-16.5 _ _ _
imp_poison kern now 32 -5 -16.7 _ _ _
item kern now 32 -12 -16.5,-16.5 364.7,361 _ _
item_epic selten demand 32 -7 -14.3 628.8 _ _
item_mythic selten demand 24 0 -16.2 966 _ _
item_rare kern now 32 -9 -13.9 2003 _ _
legendary selten demand 24 -1 -15.6 644 _ _
lightning_strike kern now 32 4 -14.9,-14.9,-14.8 _ _ _
meteor_impact kern now 32 5 -13.4,-13.2 _ _ _
portal selten demand 24 -5 -17.1 _ _ _
potion kern now 32 -6 -16.5,-16.5 379,637.1 _ _
revive selten now 32 2 -16.5 228.8 _ _
seal_break lauf demand 32 3 -16.5 _ _ _
shrine lauf now 32 -5 -17.2 808 _ _
slam kern now 32 3 -16.3,-16.6,-15.7 _ _ _
spawn kern now 32 -8 -15.8,-16.3 _ _ _
step_ash lauf now 32 -19 -17.7,-17.5,-17.5,-17.5 _ _ _
step_water lauf now 32 -19 -19.2,-18.1,-19.5,-19.6 _ _ _
swing_light kern now 32 -6 -16.4,-16.5,-17.1,-16.5 _ _ _
trade basis demand 32 -9 -14.4,-13.2 _ _ _
wall_crash kern now 32 4 -15.2,-15.3 _ _ _
wall_crumble selten demand 32 0 -15.8 _ _ _
wp_cursedbook waffe now 32 -7 -17.1,-17.2 _ _ _
wp_daggers waffe now 32 -7 -16.5,-16.4,-16.6,-16.4 _ _ _
wp_greatsword waffe now 32 -7 -16.9,-16.8,-16.9 _ _ _
wp_hammer waffe now 24 -7 -16.5,-16.5,-16.5 _ _ _
wp_runefocus waffe now 32 -7 -17,-17.5,-17.2 _ _ _
wp_shadowblades waffe now 32 -7 -17.7,-17 _ _ _
wp_shortsword waffe now 32 -7 -17.1,-17.1,-17 _ _ _
wp_soulstaff waffe now 32 -7 -16.7,-16.7,-16.5 _ _ _
wp_staff waffe now 48 -7 -16.5,-16.4,-16.5 _ _ _
wp_sword_shield waffe now 32 -7 -16.5,-16.4 _ _ _
wp_totem waffe now 32 -7 -16.5,-16.4,-16.5 _ _ _
dg_red kern now 32 4 -16.5,-16.5,-16.5,-16.5 _ _ _
dg_blade kern now 32 4 -16.5,-16.6,-16.4,-16.5 _ _ _
dg_ground kern now 32 4 -17.6,-17.6,-19,-18.4 _ _ _
tx_blade kern now 48 -4 -16.8,-17.9,-17.3,-16.4,-16.4,-16.4 _ _ _
bd_light kern now 24 0 -16.7,-18.7,-16.7,-16.5,-16.9,-16.7 _ _ _
bd_heavy kern now 24 3 -16.6,-16.6,-16.5,-16.5,-16.6 _ _ _
mt_bone fam:lost now 32 -7 -17.5,-16.6,-16.5,-18.1 _ _ _
pr_hit kern now 32 6 -16.5,-16.5,-16.5,-16.5 168,160,1112.7,188.4 _ _
pr_gold kern now 32 3 -16.5,-16.4,-16.5 2349.3,2349.3,2349.3 _ _
hurt_body kern now 32 2 -16.9,-16.5,-16.5,-16.5,-16.5 _ _ _
dg_red_go kern now 32 6 -16.5,-16.4,-16.5 _ _ _
dg_blade_go kern now 32 4 -16.7,-16.5,-16.6 _ _ _
dg_shot kern now 32 4 -16.5,-16.5,-16.5 _ _ _
dg_magic kern now 32 4 -16.4,-16.5,-16.4 _ _ _
dg_charge kern now 32 4 -16.6,-18.2,-16.6 _ _ _
dg_fuse kern now 32 4 -16.7,-16.6 _ _ _
dg_pull kern now 24 4 -16.5,-16.5 _ _ _
dg_beam kern now 32 4 -16.5,-16.5 _ _ _
dg_call kern now 24 4 -16.7,-16.6 _ _ _
tx_blunt kern now 32 -4 -16.5,-16.6,-17.7,-16.6,-17 _ _ _
tx_magic kern now 48 -4 -16.6,-16.4,-16.5,-16.2,-17.1 _ _ _
bd_crit kern now 24 0 -17,-17.2,-17.3,-16.6 _ _ _
bd_kill kern now 24 4 -16.6,-16.6,-16.5,-16.5 _ _ _
tl_kill kern now 32 -4 -16.5,-16.5,-16.5 576.3,1312.2,705.4 _ _
mt_wet fam:drowned now 32 -7 -16.5,-17,-16.5,-16.5 _ _ _
mt_plate fam:knight now 32 -7 -16.5,-16.5,-16.4,-16.5 _ _ _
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
pd_chime kern now 32 4 -16.5,-16.4 1760.1,1760 _ _
guard_hit kern now 32 2 -16.5,-16.5,-16.5,-16.5 _ _ _
guard_break kern now 32 5 -16.5,-16.7 _ _ _
hurt_heavy kern now 32 5 -16.9,-16.5,-16.5 _ _ _
low_hp kern now 24 -10 -16.7,-16.6 384,240.7 _ _
down_self selten demand 32 4 -17.3 _ _ _
down_loop selten demand 16 -10 -17 _ 0.05-4.05 _
down_ally kern now 24 3 -16.5,-16.5 _ _ _
ult_ready kern now 24 -4 -16.5 588.1 _ _
swing_big kern now 32 -3 -16.5,-16.5,-16.5,-16.4 _ _ _
wp_crystal2 waffe now 32 -8 -16.6,-16.5,-16.5,-16.5 _ _ _
imp_soul kern now 32 -9 -16.4,-16.8,-16.4,-16.5 _ _ _
imp_dark kern now 32 -9 -16.5,-16.4,-16.5,-18.2 _ _ _
sh_absorb kern now 32 0 -17.7,-16.5,-16.5 _ _ _
no_stamina kern now 24 -8 -16.5,-16.5 _ _ _
no_ready kern now 24 -12 -17.8,-16.5 _ _ _
cd_ready kern now 24 -20 -16.5 _ _ _
sy_core kern now 32 3 -16.7,-17.5,-16.6 _ _ _
sy_coop kern now 32 4 -16.5,-16.4 1760,1760.1 _ _
sp_throw kern now 32 -6 -16.5,-16.5 _ _ _
pt_light kern now 24 -11 -16.7,-17.1,-17.4,-16.6 _ _ _
pt_heavy kern now 24 -7 -16.6,-16.5,-16.5 _ _ _
pr_ally kern now 24 -5 -16.5,-16.5 _ _ _
cs_guardian klasse:guardian now 24 -6 -16.6,-16.6,-16.5,-16.5 _ _ _
cs_guardian_ult klasse:guardian now 24 -3 -16.5 _ _ _
gu_eid klasse:guardian now 32 3 -16.5,-16.5,-16.5 _ _ _
gu_rift klasse:guardian now 32 2 -16.9,-16.7 _ _ _
gu_unyielding klasse:guardian now 32 0 -16.5 _ _ _
gu_challenge klasse:guardian now 32 1 -16.5,-16.5 _ _ _
gu_charge klasse:guardian now 32 1 -16.5,-16.5 _ _ _
gu_banner klasse:guardian now 32 0 -16.5 _ _ _
gu_oath klasse:guardian now 24 0 -16.5 _ _ _
gu_leap klasse:guardian now 32 -1 -16.6 _ _ _
gu_land klasse:guardian now 32 5 -17,-16.5 _ _ _
gu_dome klasse:guardian now 24 7 -16.5 _ _ _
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
ar_rift_pull klasse:arcanist now 32 4 -16.5 _ _ _
ar_rift_shut klasse:arcanist now 32 3 -16.5 _ _ _
ar_ring klasse:arcanist now 32 0 -16.5,-16.5 _ _ _
ar_chain klasse:arcanist now 32 -2 -16.5,-16.6,-16.7,-16.4 _ _ _
ar_blink klasse:arcanist now 32 -1 -16.6,-16.5,-17.2 _ _ _
ar_sky klasse:arcanist now 32 2 -16.6 _ _ _
ar_star_fall klasse:arcanist now 32 1 -16.5 _ _ _
ar_star_hit klasse:arcanist now 32 6 -16.5,-16.5 _ _ _
ar_nova_in klasse:arcanist now 32 2 -16.5 _ _ _
ar_nova_out klasse:arcanist now 32 7 -16.5 _ _ _
ar_zero_out klasse:arcanist now 32 7 -16.6 _ _ _
ar_prism klasse:arcanist now 32 3 -16.7,-16.5,-16.4 _ _ _
cs_soulcaller klasse:soulcaller now 24 -6 -16.6,-16.5,-16.5,-16.6 _ _ _
cs_soulcaller_ult klasse:soulcaller now 24 -3 -16.5 _ _ _
so_spark klasse:soulcaller now 32 -2 -16.5,-16.5,-16.4,-16.5 _ _ _
so_guard klasse:soulcaller now 32 1 -16.5 _ _ _
so_bind klasse:soulcaller now 32 0 -16.5 _ _ _
so_life klasse:soulcaller now 24 1 -16.4 _ _ _
so_lament klasse:soulcaller now 32 2 -16.5,-16.5 _ _ _
so_well klasse:soulcaller now 32 0 -16.4 _ _ _
so_well_tick klasse:soulcaller now 32 -12 -16.5,-16.5,-16.5 _ _ _
so_grasp klasse:soulcaller now 32 2 -16.6,-16.8 _ _ _
so_grasp_tick klasse:soulcaller now 32 -6 -16.6,-16.5,-16.5 _ _ _
so_exchange klasse:soulcaller now 32 2 -16.4 _ _ _
so_army_rise klasse:soulcaller now 32 0 -16.5,-16.5,-16.5 _ _ _
so_requiem_hit klasse:soulcaller now 24 7 -16.5 _ _ _
so_drum klasse:soulcaller now 32 3 -16.6,-16.5,-16.6 _ _ _
st_freeze kern now 32 -6 -16.5,-17,-16.6 _ _ _
st_stun kern now 24 -6 -16.5,-16.5 _ _ _
st_root kern now 32 -6 -16.8,-16.5 _ _ _
st_silence selten demand 24 -4 -16.7 _ _ _
st_curse selten demand 24 -4 -16.5 _ _ _
st_boon kern now 24 -6 -16.5,-16.5 _ _ _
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
bd_low kern now 24 -4 -16.4,-16.5 _ _ _
tx_soul kern now 32 -4 -16.6,-16.6,-16.5,-16.6 _ _ _
stag_boss bosskern now 32 5 -16.5,-16.5 _ _ _
expose_in bosskern now 32 2 -16.5 168.5 _ _
fw_lost fam:lost now 32 -6 -16.5,-17.2,-16.5 _ _ _
fw_drowned fam:drowned now 32 -6 -16.9,-16.6,-16.5 _ _ _
fw_knight fam:knight now 32 -6 -16.6,-16.8,-16.5 _ _ _
fw_caster fam:caster now 24 -6 -16.5,-16.5,-16.5 _ _ _
fw_giant fam:giant now 32 -5 -16.5,-16.5,-16.5 _ _ _
fw_beast fam:beast now 32 -6 -16.5,-16.4,-16.5 _ _ _
fw_shade fam:shade now 32 -6 -16.4,-16.4,-16.5 _ _ _
fw_ember fam:ember now 32 -6 -16.6,-18.1,-16.6 _ _ _
fa_drowned fam:drowned now 32 -4 -16.5,-16.5,-16.4 _ _ _
fa_ember fam:ember now 32 -4 -16.5,-16.5,-16.5 _ _ _
hs_gore_w boss:hollow_stag now 32 -1 -16.5,-16.5 _ _ _
hs_hooves boss:hollow_stag demand 32 3 -16.8 _ 0.05-1.65 _
hs_hoof_w boss:hollow_stag now 32 -1 -16.5,-17.3 _ _ _
hs_wall boss:hollow_stag now 32 5 -16.5 _ _ _
hs_antler boss:hollow_stag now 32 3 -16.5,-16.5,-16.4 _ _ _
hs_vanish2 boss:hollow_stag now 32 0 -16.5 _ _ _
hs_snared boss:hollow_stag now 32 5 -16.5 _ _ _
hs_call2 boss:hollow_stag now 24 2 -16.5 _ _ _
fg_draw boss:fallen_guardian now 32 -1 -16.5,-16.5,-16.5,-16.5 _ _ _
fg_cut boss:fallen_guardian now 32 4 -16.5,-16.4,-16.4 _ _ _
fg_ring boss:fallen_guardian now 32 5 -16.4,-16.4 _ _ _
fg_judge_loop boss:fallen_guardian demand 24 0 -16.5 _ 0.05-5.05 _
fg_rush boss:fallen_guardian now 32 2 -16.4 _ _ _
fg_seal_on boss:fallen_guardian demand 16 -6 -16.5 _ 0.05-3.05 _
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
do_gasp boss:drowned_oracle now 32 3 -16.5 _ _ _
at_lift boss:ash_tyrant now 32 -1 -16.5,-16.5,-16.5,-16.5 _ _ _
at_blow boss:ash_tyrant now 32 6 -16.5,-16.5,-16.5 _ _ _
at_bellows boss:ash_tyrant demand 32 0 -16.5 _ 0.05-3 _
at_ward_break boss:ash_tyrant now 32 5 -16.5 _ _ _
at_spark boss:ash_tyrant now 32 1 -16.5,-16.4 _ _ _
at_land boss:ash_tyrant now 32 6 -16.5 _ _ _
at_white boss:ash_tyrant now 32 6 -16.5 _ _ _
eh_beat boss:eclipse_heart now 24 -6 -16.5,-16.7 156.9,442.1 _ _
eh_draw boss:eclipse_heart now 32 -1 -17.1,-16.5,-16.6,-16.5 _ _ _
eh_dark_loop boss:eclipse_heart demand 32 -4 -16.5 _ 0.05-4.65 _
eh_sealed_loop boss:eclipse_heart demand 24 0 -16.4 _ 0.05-4.65 _
eh_lash2 boss:eclipse_heart now 32 3 -16.6,-16.5,-16.5 _ _ _
eh_nova2 boss:eclipse_heart now 32 4 -16.4,-16.4 _ _ _
eh_fold2 boss:eclipse_heart now 32 2 -16.5 _ _ _
eh_open boss:eclipse_heart now 32 5 -16.5 _ _ _
eh_echo boss:eclipse_heart now 32 0 -16.5,-16.5,-16.4,-16.5 _ _ _
el_shield_pop selten demand 32 2 -16.5 _ _ _
el_frenzy selten demand 32 0 -16.5 _ _ _
heavy_step fam:giant now 32 -10 -16.5,-16.5,-16.6 _ _ _
hoof_step boss:hollow_stag now 32 -10 -20.4,-16.6,-18.1 _ _ _
paw_step fam:beast now 32 -16 -16.5,-16.5,-16.5 _ _ _
bone_step fam:lost now 32 -20 -17.5,-18.1,-20.5 _ _ _
knight_step fam:knight now 32 -13 -16.6,-16.6,-16.7 _ _ _
wet_step fam:drowned now 32 -14 -16.5,-16.5,-16.6 _ _ _
at_breath boss:ash_tyrant now 32 -9 -16.5,-16.5 _ _ _
at_crack boss:ash_tyrant now 32 4 -16.6 _ _ _
at_flood_go boss:ash_tyrant demand 24 4 -16.5 _ _ _
at_forge_start boss:ash_tyrant demand 32 4 -16.5 _ _ _
at_hurt boss:ash_tyrant now 32 -6 -16.5,-16.5,-16.5 _ _ _
at_leap_fall boss:ash_tyrant now 32 1 -16.5 _ _ _
at_leap_up boss:ash_tyrant now 32 3 -16.5 _ _ _
at_meteor_fall boss:ash_tyrant now 32 -1 -16.5,-16.5 _ _ _
at_rain_start boss:ash_tyrant demand 24 2 -16.5 _ _ _
at_step boss:ash_tyrant now 32 -6 -16.5,-16.5,-16.5,-16.5 _ _ _
at_strain_loop boss:ash_tyrant demand 24 -8 -16.5 _ 0.05-4.05 _
at_ward_on boss:ash_tyrant now 32 2 -16.5 _ _ _
do_drain boss:drowned_oracle demand 24 -2 -16.5 _ _ _
do_fade_in boss:drowned_oracle now 32 2 -16.5 _ _ _
do_fade_out boss:drowned_oracle now 32 0 -16.5 _ _ _
do_glide boss:drowned_oracle demand 24 -14 -16.4 _ 0.05-3.05 _
do_gurgle boss:drowned_oracle now 32 -1 -16.5 _ _ _
do_hurt boss:drowned_oracle now 32 -6 -16.5,-16.5,-16.4 _ _ _
do_idle boss:drowned_oracle now 32 -9 -16.8 _ _ _
do_strain_loop boss:drowned_oracle demand 24 -8 -16.5 _ 0.05-4.05 _
do_wave_go boss:drowned_oracle now 32 4 -16.5 _ _ _
do_wave_loop boss:drowned_oracle demand 24 -2 -16.5 _ 0.05-2.45 _
eh_breath boss:eclipse_heart now 32 -9 -16.6,-16.5 _ _ _
eh_dark_bite boss:eclipse_heart now 32 3 -16.7 _ _ _
eh_dusk_w boss:eclipse_heart now 24 3 -16.5 _ _ _
eh_fold_in boss:eclipse_heart now 32 2 -16.5 _ _ _
eh_hammer_fall boss:eclipse_heart now 24 1 -16.5 _ _ _
eh_hurt boss:eclipse_heart now 32 -6 -16.6,-16.5,-16.9 _ _ _
eh_rift boss:eclipse_heart now 32 -1 -16.4,-16.4,-16.4,-16.4 _ _ _
eh_seal_start boss:eclipse_heart demand 24 3 -16.5 _ _ _
fg_blade_run boss:fallen_guardian now 32 0 -16.5 _ _ _
fg_breath boss:fallen_guardian now 32 -9 -16.5,-16.5 _ _ _
fg_fade_in boss:fallen_guardian now 32 3 -16.5 _ _ _
fg_fade_out boss:fallen_guardian now 32 0 -16.5 _ _ _
fg_hurt boss:fallen_guardian now 32 -6 -16.5,-16.5,-16.6 _ _ _
fg_slab boss:fallen_guardian now 32 -2 -16.7,-16.6,-16.6 _ _ _
fg_step boss:fallen_guardian now 32 -6 -16.7,-16.7,-16.6,-16.5 _ _ _
hs_breath boss:hollow_stag now 32 -9 -16.5,-16.5 _ _ _
hs_hurt boss:hollow_stag now 32 -6 -16.5,-16.5 _ _ _
hs_land boss:hollow_stag now 32 2 -16.6 _ _ _
hs_leap boss:hollow_stag now 32 0 -16.5 _ _ _
hs_mist_out boss:hollow_stag now 32 1 -16.4 _ _ _
hs_ring_grow boss:hollow_stag demand 24 2 -16.4 _ _ _
hs_ring_shut boss:hollow_stag demand 32 5 -16.7 _ _ _
hs_root_plant boss:hollow_stag now 32 3 -16.4 _ _ _
hs_skid boss:hollow_stag now 32 -2 -16.5 _ _ _
hs_strain_loop boss:hollow_stag demand 24 -8 -16.5 _ 0.05-4.05 _
hs_thorn_ripe boss:hollow_stag now 32 -3 -18.8,-19,-17.8 _ _ _
hs_vanish_w boss:hollow_stag now 32 0 -16.5 _ _ _
beam_ignite bosskern now 32 4 -16.3 _ _ _
boss_empower bosskern now 32 1 -16.5 _ _ _
boss_open bosskern now 32 0 -16.5 _ _ _
seal_appear bosskern now 32 0 -16.5 _ _ _
ward_deflect bosskern now 32 -3 -16.5,-16.4,-16.5 _ _ _
arrow_rain fam:lost now 32 2 -16.5 _ _ _
foe_blink kern now 32 -2 -16.7,-16.6 _ _ _
bed_woods region:woods stream 48 -20 -26.2 _ _ _
gate_portcullis_close region:valtheris now 32 -3 -16.2,-16.4 _ _ _
em_fire lauf demand 24 -13 -27,-26.3 _ 0.05-8.05,0.05-8.05 _
foot_stone region:valtheris+sanctum+citadel+hub now 32 -19 -19.6,-16.6,-17.3,-17.3,-16.6 _ _ _
ui_tap start now 32 -14 -16.5,-16.3,-16.5 3948.7,4359.2,3513.4 _ _
bed_hub region:hub stream 48 -20 -26.6 _ _ _
bed_valtheris region:valtheris stream 48 -20 -19.8 _ _ _
bed_sanctum region:sanctum stream 48 -20 -26.3 _ _ _
bed_ashlands region:ashlands stream 48 -20 -26.4 _ _ _
bed_citadel region:citadel stream 48 -20 -21.5 _ _ _
gate_thorns_close region:woods now 32 -3 -16.4 _ _ _
gate_thorns_open region:woods now 32 -4 -15.9 _ _ _
gate_portcullis_open region:valtheris now 32 -4 -16.2 _ _ _
gate_veil_close region:sanctum+citadel now 32 -3 -16.5 _ _ _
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
ui_toggle_on start now 32 -14 -16.5 3939.6 _ _
ui_toggle_off start now 32 -14 -16.6 369.2 _ _
ui_slide start now 32 -18 -17.6,-17.5 1467.4,2782.6 _ _
ui_panel_open start now 32 -11 -16.4 1287.6 _ _
ui_panel_close start now 32 -12 -16.4 231.7 _ _
ui_confirm start now 32 -9 -16.5 2243 _ _
ui_deny start now 32 -11 -16.7 381.4 _ _
wx_rain_stone region:sanctum demand 24 -17 -20.2 _ 0.05-14.05 _
wx_rain_roof region:sanctum demand 24 -20 -20.4 _ 0.05-14.05 _
steam_hiss lauf demand 32 -5 -16.4 _ _ _
gear_guardian klasse:guardian now 32 -23 -16.5,-16.6,-16.4,-16.3 _ _ _
gear_shade klasse:shade now 32 -27 -16.6,-16.5,-19,-17.4 _ _ _
gear_arcanist klasse:arcanist now 32 -25 -16.6,-18.8,-16.6,-17.2 _ _ _
gear_soulcaller klasse:soulcaller now 32 -25 -16.6,-17,-16.6,-17.3 _ _ _
chest_creak lauf demand 24 -8 -17.4 _ _ _
chest_t3 selten demand 32 -2 -16.4 _ _ _
chest_t4 selten demand 32 0 -16.4 _ _ _
chest_burst lauf demand 48 -4 -15.9,-16.4 _ _ _
drop_common lauf now 32 -12 -16.4,-16.5,-16.4 _ _ _
drop_rare lauf now 32 -6 -16.1,-16.6 2003.4,2003.5 _ _
drop_epic selten demand 32 -3 -16.2 4557.3 _ _
drop_legendary selten demand 24 2 -16.4 643.8 _ _
drop_mythic selten demand 24 4 -16.5 482.9 _ _
ui_coin_pay basis now 32 -9 -16.4,-16.5 4159.8,992.9 _ _
ui_dialog_next lauf now 32 -14 -16.5,-16.6 1039.9,1199.2 _ _
ui_map_open basis now 32 -12 -16.5 869.4 _ _
ui_map_close basis now 48 -13 -16.3 1911.4 _ _
ui_open_smithy basis demand 32 -10 -16.5 4908.6 _ _
ui_open_archive basis demand 32 -10 -16.5 731.3 _ _
ui_open_sanctuary basis demand 32 -10 -16.5 1730.9 _ _
ui_open_market basis demand 48 -10 -16.4 4350.8 _ _
ui_open_training basis demand 32 -10 -16.5 448 _ _
ui_open_portal basis demand 32 -10 -16.3 809.6 _ _
ui_talent basis now 32 -7 -16.4 1938.8 _ _
ui_attribute basis now 32 -10 -16.4,-16.5 2959.4,2959.3 _ _
ui_ability_learn basis now 32 -6 -16.4 1491.9 _ _
ui_vow basis now 32 -6 -16.4 540.7 _ _
ui_enhance basis now 48 -7 -16.4,-16.3 3207,1348.3 _ _
ui_reforge basis now 48 -7 -16.3 3877.9 _ _
ui_craft basis now 32 -5 -16.4 3208.1 _ _
ui_salvage basis now 32 -9 -16.9,-16.5 412.1,505.1 _ _
ui_potion_slot basis now 32 -12 -19 412.4 _ _
ui_boon_offer lauf now 48 -7 -16.3 2003.9 _ _
ui_join basis now 48 -8 -16.6 2003.7 _ _
ui_leave basis now 32 -10 -16.5 4219.6 _ _
ui_ready basis now 32 -9 -16.6 392.6 _ _
ui_embark basis now 32 -3 -16.6 274.6 _ _
ping_mark kern now 24 -3 -16.6 _ _ _
harvest_wood region:woods demand 32 -7 -16.6,-16.4 _ _ _
harvest_stone region:valtheris+citadel demand 32 -7 -16.2,-16 _ _ _
harvest_pearl region:sanctum demand 32 -7 -16.3 _ _ _
harvest_glass region:ashlands demand 32 -7 -17.2 _ _ _
eclipse_bed lauf demand 24 -18 -19.7 _ 0.05-14.05 _
eclipse_shift selten demand 24 -8 -16.5,-16.5 _ _ _
cloak_land kern now 32 -10 -16.6,-16.5 _ _ _
loot_beam lauf demand 16 -16 -23.7 _ 0.05-6.05 _
build_up selten demand 32 -4 -16.8 _ _ _
forge_hammer region:hub demand 24 -14 -16.4,-16.5,-16.3 _ _ _
sc_hub_near region:hub demand 24 -17 -16.4,-17.3,-16.2 _ _ _
sc_hub_mid region:hub demand 24 -19 -16.6,-16.6 _ _ _
sc_hub_far region:hub demand 16 -22 -16.4 _ _ _
sc_woods_near region:woods demand 32 -15 -16.1,-18.6,-18.8,-16.2 _ _ _
sc_woods_mid region:woods demand 24 -18 -16.7,-16.5,-16.5 _ _ _
sc_woods_far region:woods demand 16 -22 -16.5 _ _ _
sc_valtheris_near region:valtheris demand 32 -15 -17.4,-20.1,-16.4,-16.9 _ _ _
sc_valtheris_mid region:valtheris demand 24 -18 -16.4,-16.6,-16.5 _ _ _
sc_valtheris_far region:valtheris demand 24 -22 -16.5,-16.5 _ _ _
sc_sanctum_near region:sanctum demand 32 -15 -17.7,-16.7,-16.5,-16.6,-17.5 _ _ _
sc_sanctum_mid region:sanctum demand 24 -18 -16.5,-16.5,-16.9 _ _ _
sc_sanctum_far region:sanctum demand 16 -22 -16.5 _ _ _
sc_ashlands_near region:ashlands demand 32 -15 -17.4,-18.5,-18,-16.7 _ _ _
sc_ashlands_mid region:ashlands demand 24 -18 -16.4,-16.5,-16.5 _ _ _
sc_ashlands_far region:ashlands demand 16 -22 -16.6,-16.6 _ _ _
sc_citadel_near region:citadel demand 48 -15 -16.4,-16.8,-17.1,-16.2 _ _ _
sc_citadel_mid region:citadel demand 24 -18 -16.5,-16.5,-16.5 _ _ _
sc_citadel_far region:citadel demand 16 -22 -16.5,-16.5 _ _ _
wx_gust lauf demand 24 -17 -16.5,-16.5,-15.8 _ _ _
wx_thunder_far region:sanctum+ashlands demand 16 -15 -16.6,-16.6 _ _ _
wx_ember_gust region:ashlands demand 24 -16 -16.4,-16.3 _ _ _
em_forge region:hub demand 24 -14 -20.5 _ 0.05-10.05 _
em_archive region:hub demand 24 -17 -24.9 _ 0.05-10.05 _
em_soulflame region:hub demand 24 -15 -20 _ 0.05-10.05 _
em_market region:hub demand 24 -16 -20.7 _ 0.05-10.05 _
em_training region:hub demand 24 -17 -25.2 _ 0.05-8.05 _
em_crystal lauf demand 24 -17 -23.9 _ 0.05-8.05 _
em_obelisk selten demand 24 -15 -20.5 _ 0.05-8.05 _
em_chain region:ashlands demand 16 -16 -21.1 _ 0.05-8.05 _
em_rift selten demand 24 -14 -20.2 _ 0.05-8.05 _
em_vent region:ashlands demand 24 -15 -19.8 _ 0.05-8.05 _
em_blood selten demand 16 -14 -21.3 _ 0.05-8.05 _
rune_on selten demand 32 -5 -16.5 _ _ _
rune_off selten demand 32 -8 -16.1 _ _ _
rune_fail selten demand 32 -3 -16.4 _ _ _
lever selten demand 32 -6 -16.4 _ _ _
break_urn lauf demand 32 -8 -16.5,-16.4,-16.5 _ _ _
break_barrel lauf demand 32 -8 -16.5,-16.3 _ _ _
curse_bind selten demand 32 -4 -16.2 _ _ _
blood_rite selten demand 24 -4 -16.4 _ _ _
soul_release selten demand 24 -5 -16.5 _ _ _
lore_read lauf demand 24 -10 -16.4 _ _ _
campfire_rest selten demand 32 -6 -16.6 _ _ _
chain_break selten demand 32 -3 -16.3 _ _ _
mirror_break selten demand 32 -3 -16 _ _ _
rift_close selten demand 32 -4 -16.7 _ _ _
scales_tip selten demand 32 -6 -16.6 _ _ _
dice selten demand 24 -8 -16.6,-16.6 _ _ _
well_drop selten demand 32 -8 -16.5 _ _ _
far_hollow_stag region:woods demand 16 -16 -16.4 _ _ _
far_fallen_guardian region:valtheris demand 16 -16 -16.5 _ _ _
far_drowned_oracle region:sanctum demand 16 -16 -16.5 _ _ _
far_ash_tyrant region:ashlands demand 16 -16 -16.5 _ _ _
far_eclipse_heart region:citadel demand 16 -16 -16.6 _ _ _
sig_ravens selten demand 24 -17 -16.6 _ _ _
sig_bell_dead selten demand 16 -17 -16.6,-16.6 _ _ _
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
foe_heal lauf now 24 -6 -16.5 _ _ _
pool_poison lauf now 32 -4 -16.5,-16.5 _ _ _
elite_death lauf now 32 1 -16.5 _ _ _
elite_mark lauf now 32 0 -16.5 _ _ _
ambush_hit lauf now 32 3 -16.7 _ _ _
ak_aufgerichtet_c ton:c demand 16 1 -16.1 263 _ _
ak_aufgerichtet_d ton:d demand 16 1 -16.1 294.2 _ _
ak_aufgerichtet_e ton:e demand 16 1 -16.1 327.8 _ _
ak_aufgerichtet_f ton:f demand 16 1 -16.1 346.6 _ _
ak_aufgerichtet_g ton:g demand 16 1 -16.1 192.4 _ _
ak_aufstieg_c ton:c demand 16 2 -16.1 522.2 _ _
ak_aufstieg_d ton:d demand 16 2 -16.1 587.6 _ _
ak_aufstieg_e ton:e demand 16 2 -16.1 658.5 _ _
ak_aufstieg_f ton:f demand 16 2 -16.1 699.7 _ _
ak_aufstieg_g ton:g demand 16 2 -16.1 587.2 _ _
ak_boss_auftritt_ash_tyrant boss:ash_tyrant demand 32 1 -16.1 392.9 _ _
ak_boss_auftritt_drowned_oracle boss:drowned_oracle demand 16 1 -16.1 294.8 _ _
ak_boss_auftritt_eclipse_heart boss:eclipse_heart demand 24 1 -16.1 467.3 _ _
ak_boss_auftritt_fallen_guardian boss:fallen_guardian demand 16 1 -16.1 294.4 _ _
ak_boss_auftritt_hollow_stag boss:hollow_stag demand 16 1 -16.1 587.4 _ _
ak_boss_phase_ash_tyrant_2 boss:ash_tyrant demand 24 1 -16.1 554.8 _ 3.53
ak_boss_phase_ash_tyrant_3 boss:ash_tyrant demand 24 1 -16.1 554.8 _ 3.53
ak_boss_phase_drowned_oracle_2 boss:drowned_oracle demand 16 1 -16.1 467.2 _ 3.201
ak_boss_phase_drowned_oracle_3 boss:drowned_oracle demand 24 1 -16.1 467.2 _ 3.201
ak_boss_phase_eclipse_heart_2 boss:eclipse_heart demand 24 1 -16.1 466.4 _ 3.376
ak_boss_phase_eclipse_heart_3 boss:eclipse_heart demand 24 1 -16.1 466.4 _ 3.376
ak_boss_phase_fallen_guardian_2 boss:fallen_guardian demand 24 1 -16.1 416.7 _ 3.582
ak_boss_phase_fallen_guardian_3 boss:fallen_guardian demand 24 1 -16.1 416.7 _ 3.582
ak_boss_phase_hollow_stag_2 boss:hollow_stag demand 24 1 -16.1 314.5 _ 3.454
ak_boss_phase_hollow_stag_3 boss:hollow_stag demand 24 1 -16.1 467.4 _ 3.454
ak_boss_tod_ash_tyrant boss:ash_tyrant demand 24 4 -16.1 415.5 _ _
ak_boss_tod_drowned_oracle boss:drowned_oracle demand 16 4 -16.1 294.9 _ _
ak_boss_tod_eclipse_heart boss:eclipse_heart demand 24 4 -16.1 329 _ _
ak_boss_tod_fallen_guardian boss:fallen_guardian demand 16 4 -16.1 294.7 _ _
ak_boss_tod_hollow_stag boss:hollow_stag demand 16 4 -16.1 353.6 _ _
ak_elite_d ton:d demand 24 0 -16.1 587.3 _ _
ak_elite_e ton:e demand 24 0 -16.1 496.7 _ _
ak_elite_f ton:f demand 24 0 -16.1 700.3 _ _
ak_elite_g ton:g demand 24 0 -16.1 587 _ _
ak_gefallen_c ton:c demand 16 2 -16.1 294.3 _ _
ak_gefallen_d ton:d demand 16 2 -16.1 329.2 _ _
ak_gefallen_e ton:e demand 16 2 -16.1 367.9 _ _
ak_gefallen_f ton:f demand 16 2 -16.1 391.9 _ _
ak_gefallen_g ton:g demand 16 2 -16.1 218.6 _ _
ak_geraeumt_d ton:d demand 32 0 -16.1 440.7 _ _
ak_geraeumt_e ton:e demand 32 0 -16.1 786.1 _ _
ak_geraeumt_f ton:f demand 32 0 -16.1 522.7 _ _
ak_geraeumt_g ton:g demand 32 0 -16.1 586.8 _ _
ak_hinterhalt_d ton:d demand 32 2 -16 165.3 _ _
ak_hinterhalt_e ton:e demand 32 2 -16 165.3 _ _
ak_hinterhalt_f ton:f demand 32 2 -16.2 345.5 _ _
ak_hinterhalt_g ton:g demand 32 2 -16.2 392.2 _ _
ak_letztes_siegel_d ton:d demand 16 3 -16.1 261.7 _ _
ak_letztes_siegel_e ton:e demand 16 3 -16.1 367.9 _ _
ak_letztes_siegel_f ton:f demand 16 3 -16.1 586.6 _ _
ak_letztes_siegel_g ton:g demand 16 3 -16.1 498.3 _ _
ak_puls_d ton:d demand 24 -4 -16.1 - 0.108354-6.822563 _
ak_puls_e ton:e demand 24 -4 -16.1 - 0.108354-6.184354 _
ak_puls_f ton:f demand 16 -4 -16 - 0.108354-5.819146 _
ak_puls_sanctum ton:g demand 16 -4 -16 - 0.108354-6.965562 _
ak_puls_valtheris ton:g demand 16 -4 -16.1 - 0.108354-6.42675 _
ak_segen_c ton:c demand 16 0 -16.1 398.2 _ _
ak_segen_d ton:d demand 16 0 -16.1 295.1 _ _
ak_segen_e ton:e demand 16 0 -16.1 498.1 _ _
ak_segen_f ton:f demand 24 0 -16.1 262.5 _ _
ak_segen_g ton:g demand 16 0 -16.1 392.3 _ _
ak_siegel_d ton:d demand 16 2 -16.1 587.1 _ _
ak_siegel_e ton:e demand 16 2 -16.1 585.3 _ _
ak_siegel_f ton:f demand 16 2 -16.1 587.3 _ _
ak_siegel_g ton:g demand 16 2 -16.1 466.8 _ _
ak_ton_d ton:d demand 24 -6 -16.1 - 0.108354-7.608354 _
ak_ton_e ton:e demand 16 -6 -16.1 - 0.108354-7.608354 _
ak_ton_f ton:f demand 16 -6 -16.1 - 0.108354-7.608354 _
ak_ton_g ton:g demand 16 -6 -16.1 - 0.108354-7.608354 _
ak_welle_d ton:d demand 32 0 -16.1 200.9 _ 0.6
ak_welle_e ton:e demand 32 0 -16.1 215.4 _ 0.6
ak_welle_f ton:f demand 32 0 -16.1 227 _ 0.6
ak_welle_g ton:g demand 32 0 -16.1 212.1 _ 0.6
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
  ashlands: { files: ["music/ashlands_bett.mp3","music/ashlands_kampf.mp3"], loops: [[9662,5493194]], lufs: [-25.4,-21.7,-19], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156], beats: beats('7ge qek qf1 qfa qfi qfq qg7 qfa qgo qgu qh5 qg8 qgl qfy qgi qgo qg0 qgw qgn qgq qgr qgs qh8 qg4 qgr qgd qgt qgr qge qgo qgi qgv qgf qfz qf2 qel qdk qcl qcb qat qal qbd qb1 qb7 qaw qb5 qb7 qbi qar qcw qd8 qfa qfe qft qfs qfs qfy qh1 qjd qmj qpc qsg qv0 qu5 quw qrb qms qk3 qf9 qeo qe5 qe2 qe5 qej qdz qe9 qe5 qeb qdo qd8 qbg qay q9k q9k q87 q7u q8b q8e q85 qa4 qbo qdl qfe qhc qj9 qkd qlq qld qlc qlq qka qii qi9 qgl qfb qe4 qcy qbf qay qay qc0 qdy qfv qht qj2 qic qhy qh5 qfx qfp qeh qe8 qcl qdj qdf qd9 qdb qfq qhr qji qjs qip qhm qgk qfh qf7 qe3 qe0 qdx qe2 qfd qgt qhv qja qj9 qjc qi8 qhb qfq qew qdp qdy qe8 qfe qgk qho qj9 qlc qno qo8') },
  sanctum: { files: ["music/sanctum_bett.mp3","music/sanctum_kampf.mp3"], loops: [[10537,5605965]], lufs: [-25.5,-21.3,-19.2], bars: [0,4,8,12,16,20,24,28,32,34,38,42,46,50,54,58,62,66,70,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132], beats: beats('84p vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv vqv vqu vqv vqv vqv vqv vqv') },
  citadel: { files: ["music/citadel_bett.mp3","music/citadel_kampf.mp3"], loops: [[987036,4853272]], lufs: [-25.2,-21.3,-19.1], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116], beats: beats('dw3 vbg vaw vaa v82 v6k v5r v51 v3v v2z v41 v30 v5i v4h v73 v6h v81 v8q v8t v6i v49 v21 uzy uzu v03 v0v v2k v3n v4c v44 v4s v3m v2u v1u v1g v0h uzp uzn v0f v12 v1v v2z v3h v3a v3n v3s v3h v36 v37 v38 v2z v2w v3e v2a v2u v3k v2r v2p v39 v39 v4e v4n v66 v4e v3o v15 uzc v04 v2g v3d v55 v4m v6l v42 v45 v33 v2y v2t v16 v22 v2t v1i v2q v0w uzf uym uye uxx uxt uz3 uz8 v1j v22 v5b v4w v5l v6q v4q v4k v3t v3k v2s v3k v2s v3p v2p v3a v3c v3q v2j v3t v2n v2w v27 v33 v2i v2f v2g v3a v2b') },
  valtheris: { files: ["music/valtheris_bett.mp3","music/valtheris_kampf.mp3"], loops: [[8233,5467295]], lufs: [-25.4,-21.6,-18.9], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140], beats: beats('6cp t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92 t92 t92 t92 t93 t92 t92') },
  boss_hollow_stag: { files: ["music/boss_hollow_stag.mp3"], loops: [[1105,1327504],[1347793,3999932],[4019281,5346386]], lufs: [-20,-18.1,-16.2], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220,224,228,232,236,240,244,248,252], beats: beats('u3 g2z g2c g0w g0b g0n fz8 fzm fzf fzk fzk fzj fzx fzk fzg g09 fzb g0f g05 fzd fzn g00 fzu fze g0v fzw fys fzs fzj fz1 fyo fys fxx fzc g02 fzk g00 fz4 fzh fzu fzi fz6 fzx fzf fzb g07 fz5 fzi fzm fz2 fyw fzo fzm fzd fzf fzw g01 g0g fzw fzl g02 fzi fzh fys vnx fzc g02 fzk g00 fz4 fzh fzu fzi fz6 fzx fzf fzb g07 fz5 fzi fzm fz2 fyw fzo fzm fzd fzf fzw g01 g0g fzw fzl g02 fzi fzh fys fz5 fyo fyh fyr fyv fz8 fyz fzh fzl fzq fzy fzk fzo fzn fzn fzi fzl fzh fzo fzl fzu fz3 fzl fzg fzm fze fzh g11 g03 g0z g0u g0i g0s g03 fzf g0i fzn fzg fyv fzl fz7 fz3 fyp fzh fzi fzp fzb fze fzj fzo fzs fzk fzk g03 fzj fzx g05 fzd fzp fzv fzb fzd fzf fz5 fyp fza fyq fyq fz6 fzl fye fz7 fz5 fz7 fzu fzj fzp fzw fz4 fzx fzr fzt fzv fzt fzm fzz fza fzl fzh fzg fzh fzl fzp fzk fzt fzm uwp g0a g0e g09 g06 fzz fzl fyr fz8 fyi fym fz3 g07 g0z g1h g17 g0r g0c fyz fz4 fzb g0a fzd fzx g0a fzf g0u g08 fzz g0n g0e g07 fzf fzg g02 fzc fzs fyo fye fza fyt fz3 fzf fzg fzs fzr g0j g08 g0k g0j g04 g11 g0e g06 g11 g0g g0j g0m g0f g0i g0l g0j g0x g0o') },
  boss_fallen_guardian: { files: ["music/boss_fallen_guardian.mp3"], loops: [[1105,1377396],[1397329,3460635],[3480145,4855311]], lufs: [-20,-18.1,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220], beats: beats('uu gs3 gre gqh gq6 gou gp2 go9 gmt gm8 glq gl0 gkx gku gkm gl5 gkj gl8 gkk gla gl2 gkl gks gkt gkp glo gkd gkp gkq gkz gkp gk8 gks gka gkc gkg gjk gk2 gjt gkl gju gkq gkc gkw gk8 gl5 gjz gk8 gk0 gjs gkc gjt giu gkn gk7 glf gku gkp glf gll gmu glg gm7 glj vzf gka gkc gkg gjk gk2 gjt gkl gju gkq gkc gkw gk8 gl5 gjz gk8 gk0 gjs gkc gjt giu gkn gk7 glf gku gkp glf gll gmu glg gm7 glj gla gl7 gkr gkl gkx gkv gky glg gkt gl7 gll gly gld gl6 glf gl5 gkv gkj gki gjk gkj gkg gke gkl gkw gkw gl2 gld glm gkz glq glg gks gl6 gli gl6 gl4 gks gkt gkv gkz gl1 gla gl9 gl6 gmb gms gmg gn1 gnf gmo gmy gn0 gln glj gkq gl2 gln gkd gl2 gkw glc glj gjq vlg gl8 gkn gkx gl1 gl2 gl6 gkf gkt gks gkk gl9 gkb gkd gkl gk6 gkt gle gkb gk6 glr gkr gkw gke gkn glj gk9 gl5 gki gl0 gk7 gkl gkl gky gkc gjx gke gkb gks gkw gkx gl8 glo gkz glj glr gkt gl9 gkj glb gks gl5 gko gju glc gks gkj gku gkn glv gl0 gkj gld gml') },
  boss_ash_tyrant: { files: ["music/boss_ash_tyrant.mp3"], loops: [[1105,1357474],[1377745,3410749],[3430609,5463771]], lufs: [-20.1,-18.1,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220,224,228,232,236,240,244,248,252], beats: beats('u4 ggx gg6 gfi ge1 ge1 gdi gd2 gcz gc9 gcz gcf gbv gc7 gbi gap gch gbr gbx gcv gdt gck gdb gci gdn gch gch gc0 gbw gcp gbk gbl gci gb7 gcd gcf gd8 gcj gcz gcs gch gdi gbr gc9 gc3 gca gbr gbz gbr gc7 gd0 gbw gcx gdj gch gen gdc gdg gdd gcj gc8 gbq gcg gc2 vyz gb7 gcd gcf gd8 gcj gcz gcs gch gdi gbr gc9 gc3 gca gbr gbz gbr gc7 gd0 gbw gcx gdj gch gen gdc gdg gdd gcj gc8 gbq gcg gc2 gbv gcb gbu gbs gbw gc8 gbj gby gc5 gcd gbp gc2 gbz gbp gcl gbj gcn gc4 gc3 gc2 gc1 gc5 gcx gbw gco gcq gcy gd3 gd5 gdy gd0 gd5 gd2 gca gch gbj gbr gbm ga9 ga2 gaf g9k g9r g9x gao gbh gap gcs gcb gdc gcb gcy gc5 gcy gci gck gck gcj gcf gcm gcv gda gci gcs vph gbe gck gbk gcx gcg gcl gcq gd0 gcs gcy gd6 gco gcc gbz gc4 gcb gc2 gch gbp gc2 gbx gcc gca gbw gc5 gbn gc4 gc0 gcz gbp gcf gcj gcn gcs gcf gd7 gcf gdc gdh gbw gbr gcd gbw gc8 gbr gbp gbr gbn gbl gck gc4 gcg gcl gck gbx gc9 gae gbq gb0 gc4 gbm gbl gbx gbx gc6 gcy gcc gd8 gd0 gdk gdu gd9 gdi gci gdj gbt gce gbd gbw gc2 gb0 gcc gc3 gdh gbb gcy gbf gda gcm gc7 gc3 gc8 gck gch gch') },
  boss_eclipse_heart: { files: ["music/boss_eclipse_heart.mp3"], loops: [[1105,1303379],[1323601,3917986],[3937489,5229181]], lufs: [-20.1,-18.1,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220,224,228,232,236,240,244,248,252], beats: beats('u8 fvi fvm fuf fur fu4 ft2 fse frn fqv fqs fqk fq0 fr4 fqi fpp fql fpu fpr fpc fq0 fon fp7 fph fpj fqu frr fqx fsc fry frz fr6 fqp fnx fn0 fnm fmh fn8 fn3 fmj fni fmk fmq fn7 fm7 fn7 fli fn7 fn3 fna fn3 fnl fn9 fni fn1 fo5 fnk fn8 fnc foe fmp fmz fms fna v8a fnx fn0 fnm fmh fn8 fn3 fmj fni fmk fmq fn7 fm7 fn7 fli fn7 fn3 fna fn3 fnl fn9 fni fn1 fo5 fnk fn8 fnc foe fmp fmz fms fna fmn fmr fn4 fmv fn0 fmb fnd fn0 fnb fn5 fn5 fmj fnf fmm fn4 fns fmo fn1 fn0 fmz fn1 fnk fmr fne fn6 fog fn6 fn8 fo0 fn5 fnl fni fnk foj fmz fom fo7 fn7 fnh fn9 fmw fni fm7 fms fmi flx fn9 fm5 fn1 fnu fnp fnw fo7 fni fnf fml fmq fmc flz flm fmp fmt fn8 fmq fnv fmi fna fnj fmy fnd fms fmx fnn fm3 fnw fna fmk fnf fn3 fms fmb fli fkx fk6 fk1 flg flk fm6 fmq fni fo5 foa fob fnh fmm fn3 unw fix fj8 fim fiv fje fk0 fk6 fkr fl2 fkw fkq fl4 fln fkf fky fl6 fkl flg fkp fle fkx fl8 fkh flm fl2 fkz fl3 fke flx fl1 fkw fky flu fl6 fkw fkz fkx fka fkh fjz fkt fkj fkb fjh fl4 fkd fl1 fll fm1 fm2 flz fl1 fkf fkk fjk fjl fkh fjr fjq fk8 fjz fk7 fkc') },
  boss_drowned_oracle: { files: ["music/boss_drowned_oracle.mp3"], loops: [[1105,1232407],[1252177,3402201],[3422545,5265711]], lufs: [-20,-18.2,-16.3], bars: [0,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76,80,84,88,92,96,100,104,108,112,116,120,124,128,132,136,140,144,148,152,156,160,164,168,172,176,180,184,188,192,196,200,204,208,212,216,220,224,228,232,236,240,244,248,252,256,260,264,268], beats: beats('up ev9 ew5 ewb ewd ewl exw exg ewz ext ey0 exq ewd ew6 evk evz euq evw euc etb es9 er5 eql erd erz es9 etg etc etn etz evj euh ev4 euu eun etd etb eu6 eu6 etg et7 eur evc ev3 eva ewa ev5 euq eu0 eu1 eu3 etd et9 eto eth et9 esj etv esp etl es6 eth et6 etf u2h esq esm erw es9 esk esu et1 etk et8 euj ets eti et9 et0 esr esc etc esj esr esn eup ev2 ewi eyn exu ew9 euw etm esa esk es0 ero es1 es8 esq etc ety euk ev6 ew7 ew0 ewj eu1 ess eqq ep4 eoa eps eqv eru eti etc evk evg ewu ew9 ewv evz et4 eta eqp ep8 eq0 eql equ eqs esw et3 et8 etj evg euw ew9 eve eus eti eu9 esv eto et2 etx ev2 eux evo etq ets ers eqk eqw eql eqr erm eqq eqx ert esr esg ess etd etb etc et8 etf etf etx es4 etd et4 esj esc ete uie euq eub etj etj etk et7 et2 esb eth et4 esy et4 esl et9 etr eta etd est etb etg ete et6 etc ese etg et1 est etk et8 eti ety et3 eu1 et4 etm etx esk ett esv ett eta ete esz eu9 et9 etv etm ev3 ev7 euu euw evc euh evk ev4 eup etl et8 es0 esc er0 eqq epq ept epw eqn et5 etj etc eu5 etf et5 esn et7 eta etc eth etn eup eu1 euf ett eue etg et5 etc etc es5 etd es6 et9 etc etf etf eth') },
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
  1027lbc 105xd7l 107tiic 10uxhef 10xhdpt 10y50aj 11gu3tk 11ig3es 11oanx0 11pwo64 11tzw7w 11xtewk 12436gg 12mqspd 1303i1m 1325a6t 1362uig 13fkm7 13fyhqe 13hsmvc 13lqfxf
  13ua3n0 145kjy9 14a3mmd 14c8o2d 14c9ssu 14l1ikk 14n1on9 14nhte3 14zjrgg 1525a4f 15a81jq 15e3z8l 15i8pu9 15n9xus 15vzp3d 1616wfi 164fllw 167gm0 168cuup 16fe01t 16onref
  16s3ps0 16sgh2k 1791sr4 17f0oze 17hknq8 17icvui 17q9qdr 17r0gd1 17t0jy9 17vlg2t 17wv1k6 17wyrvc 1829gq0 186b4yv 18a5ck2 18c35xo 18dpkdu 18lp7cr 18mzj50 18mztm4 18uz3k2
  18wzm3p 192j5d3 1963utp 199mhj7 19acant 19e9hpe 19gfetd 1a274my 1a572pi 1a5s8u1 1a74wqm 1a8jwfy 1ady49t 1alyip7 1aquimk 1as3z5v 1at4kdl 1b3jsqm 1b72y5c 1b8eojn 1bhatw7
  1bhduzd 1bjacbs 1bsfy4h 1c09xx3 1c2cb4t 1c7cvfj 1cba0kf 1ce9zoc 1cfx18g 1ci35u4 1cjez1z 1cr0108 1csypo6 1cufk4u 1d1luj9 1dd8il5 1dpr2w3 1drmc8n 1e0a4gq 1e47f1q 1e76o3q
  1e7bbbk 1e86y3a 1eaqbw8 1eda4xz 1edm12g 1emzn1t 1f9f9f6 1fadbts 1fbing5 1fl9ng3 1fsnt9b 1fvnh1a 1fxqaeh 1g3t76k 1ghbqq4 1gk7utb 1gqf8xg 1gr8i3q 1h2b1gi 1h3ocro 1h67pot
  1h6djub 1h8sjt7 1h8tq17 1hh8g3p 1hiuxt3 1hkzsym 1hojd3b 1i7fohr 1idpqiv 1ik0y8g 1imwufn 1it4pef 1j179e1 1j63i76 1j6a2ac 1jhfa9k 1jk6tgx 1jvv4et 1k20qs7 1k4yxe1 1k712qj
  1kdp9hw 1kgzzvs 1kqjul9 1ktusg6 1kwu0vj 1kyw63e 1lfykob 1lidxah 1liwuwi 1lvnj79 1lz2dtt 1m1tq7v 1m1u928 1mg5c2d 1mhoo0y 1mlyo59 1moo0rk 1mqhtop 1n34o1r 1n7qjhy 1n89tog
  1ndnv3o 1nemh3q 1ngp51c 1np1o5q 1nr0c7y 1o2nxya 1o319sy 1o3zkf1 1o4xf2b 1o58rey 1obj1pz 1odr783 1ohnz8c 1oo3gm1 1ooip61 1p1o75m 1p84csg 1p8xb4k 1pcpmvn 1pdd852 1pieeom
  1pu2l3g 1pv1l4g 1py74yr 1qm3xth 1qq2yrb 1qv2l0g 1r2itn4 1rds7oe 1rixhdr 1rug3mp 1rwmgaq 1rwqqpd 1rwucua 1s1quvq 1s2fd20 1s6us60 1sakj3y 1satp2h 1sgk2f3 1sk5neq 1stvy7
  1t3e6k3 1tj04tz 1tj4wta 1tj853z 1tjw1pk 1tk9rps 1tl2blk 1trubic 1u2ue9k 1u5rebs 1uqlcc 1uuztiv 1uwpp1a 1v1p0b3 1v6ilgl 1v7zi5v 1vj57hm 1vonewj 1vrocpq 1vsuvpl 1vtdync
  1vvhd8s 1w4nm6v 1w8rfsr 1wdcr0v 1wg5ykn 1wil2i1 1wjw1xi 1ws8df 1wtw256 1wvjnc1 1wywj1w 1wzoges 1x3iczd 1x9z4x8 1xeanzq 1xiwrnp 1y24f99 1y8xj0q 1y9lw3w 1yinv50 1ymuly0
  1ysdyiw 1yyq8c8 248jjp 24hqtz 25ucxf 27rski 2a6251 2ang18 2dljrh 2k8mw5 2kflde 2mtjnc 2pr233 2ri1i8 2s5uhs 34yet5 361vnt 36drno 36tdqr 3ascz7 3hyzsi 3k0fjv 3ktn74 3s2fzt
  3uqor0 3w2zyg 44fu00 44yqvu 4bedmu 4d06w9 4myytk 4oi6gj 4p70f9 4s4e47 4wijo4 4ybxl4 5a4agh 5c3j9j 5du010 5hj3pv 5lnu4y 5mgssx 5ueurz 61kfcz 633qal 64ky71 681wmd 6j38c3
  6jwsxw 6m6m18 6nr498 6o2nav 6qmj31 71x26e 7dks5p 7onlzu 7qkp01 7tcavq 7zftqh 7zv4gh 8e0qgs 8k8fu4 8o7zj 8qsqep 8rslwl 8si20l 8yej8w 8zjjx4 93df7s 93iog 93yk4w 98dt3k
  9j8ln8 9olmmo 9uiqr1 9zp8oc a09bgx a5gyuu a9on3w a9u8sl aaywe5 b2n0xb b56924 b5tjzv b70g8j bcihu be9fp9 bfv03p bhxq3j bn151c bnvqr1 bpucv1 brcv5o c68jwr c6oey4 cbz0ly
  cdx45h cfibyc cga49a csckyu d5x2ou d6ma4o d9juze ddxmq1 dfcy2g dhpvdo dnurx3 dxi75t e0jvh6 e2ald1 e2fli5 e5esot e7uiro e9d4fs ecq3xc ee5eg1 eitlcw enf4ei er89mt esa8mb
  esjxs2 ex0g72 f52gd2 f7m6g7 f9fh2o fb7708 fd99h4 fdv3aw fjnp69 fknu5m fw2klk fyku1r g2if70 g6k6i3 gbr2wi gczavg glh4fv gmh1hp gp4r08 gpmgi8 gsrzte h9e448 hac7qc hb84s9
  hkcorg i1ky4 i7vu9q ieuy94 imt7ar ini9iv iva8fv ixr32m j4ipqz jeekzv jir5i5 jk6fkn jmvxo7 juaq3c jukdrr k2os7t k2us8t k521en klgy9f ksylqf ktubar l8j7oa l8wvkb leez6r
  leiw2n lhwoa4 lqxdn0 lwcoz0 ma7957 mamu8i mf45fo mhs4nn mipgdv mj6iir mnitzt msx877 mu83gr na9i5z ndifoe nhrbug ni0b3f njiedr nn0191 o3ncny o5ua63 ocml06 oczbzh odrz0j
  odu7rf olqe61 ong2tk pjn8v3 pjq98j pkt0bc px993x pxdjel q822ns q9w8f7 qfg6b0 qmxtp0 qmyp76 qo8emi qsd4ll qujxo5 qv26z qzewx4 r83znr r8ypn0 r9h4nc rbv5ny rdc14m rknjbi
  rlxb0u rn6agp rtcpib s9u3ne spm15r srgdu4 sxlrqt t3nwsn t54g74 thz6u0 tib72g tj4u57 tkfn0x tmd6d2 tn30kj ts13aa twl1q6 tx3t3a u1tbn u3m9tz u6p0gw uc2xbo uj9gmh upylnk
  uszhpk uuzuf4 uw50yc v6i5y7 valyly vicbj3 vjfxeb vos32k vqcm34 vrlyve vwhdw4 vygh3e w5wrb2 w6bsp1 w94d7z wa8b5y wd3hxp wht3c1 wwf39a x3g90f x4f5co xked1j xkumrx xu4kw9
  xxdl6m y0v5g0 y9dqc5 yjkd80 ylzywa you9jv yswl2z yw8aew z686wo zhh7iz zi1364 zvqavk
  `).map((k) => [k, `voice/${k}.mp3`])),
};
