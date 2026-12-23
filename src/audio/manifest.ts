import { MUSIC } from './music';

/**
 * ERZEUGT von tools/audiomanifest.mjs aus public/audio – nicht von Hand ändern.
 * Fehlt ein Klang (`sfx`), übernimmt synth.ts; Musik, Ambiente und Sprache bleiben ohne Datei still.
 * `sfx`: Name -> Dateien (zufällige Variante); `ab_<Fähigkeits-ID>` ersetzt den allgemeinen Klang einer Fähigkeit, auch bei Ultimates. `music`/`ambience`: eine Datei. `voice`: Text-Hash (voiceKey) -> Datei.
 */
export interface AudioManifest { sfx: Record<string, string[]>; music: Record<string, string>; ambience: Record<string, string>; voice: Record<string, string> }
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const one = (dir: string, s: string) => Object.fromEntries(words(s).map((n) => [n, `${dir}/${n}.mp3`]));
/** name:Anzahl -> sfx/name_1.mp3 … */
const many = (s: string) => Object.fromEntries(words(s).map((w) => { const [n, c] = w.split(':') as [string, string]; return [n, Array.from({ length: +c }, (_, i) => `sfx/${n}_${i + 1}.mp3`)]; }));
export const MANIFEST: AudioManifest = {
  sfx: many(`
  ab_absolute_zero:1 ab_arcane_missiles:2 ab_army_of_lost:1 ab_blade_storm:2 ab_bulwark:1 ab_chain_lightning:2 ab_challenge:2 ab_dance_of_darkness:1 ab_deathblades:2
  ab_earthsplitter:2 ab_eclipse_nova:1 ab_eh_beams:1 ab_eh_dusk:1 ab_execution:2 ab_fg_wave:1 ab_flame_circle:2 ab_frost_nova:2 ab_grave_grasp:2 ab_hs_charge:1
  ab_iron_charge:2 ab_judgement_leap:2 ab_lament:2 ab_life_return:2 ab_markprey:2 ab_miststep:2 ab_night_of_knives:1 ab_oath_link:2 ab_phase_step:2 ab_requiem:1
  ab_shadow_snare:2 ab_shadowstrike:2 ab_shield_bash:2 ab_sky_tear:2 ab_soul_bind:2 ab_soul_exchange:2 ab_soul_spark:2 ab_soul_well:2 ab_spirit_guardian:2 ab_staff_h:2
  ab_starfall:1 ab_unyielding:2 ab_venom_fan:2 ab_void_rift:1 ab_warding_banner:2 ab_wrath_of_oath:2 arcane:2 block:3 boss_ash_tyrant_death:1 boss_ash_tyrant_fissure:1
  boss_ash_tyrant_hammer:2 boss_ash_tyrant_phase:1 boss_ash_tyrant_roar:1 boss_drowned_oracle_death:1 boss_drowned_oracle_geyser:2 boss_drowned_oracle_phase:1
  boss_drowned_oracle_roar:1 boss_drowned_oracle_tide:1 boss_eclipse_heart_death:1 boss_eclipse_heart_phase:1 boss_eclipse_heart_roar:1 boss_fallen_guardian_death:1
  boss_fallen_guardian_phase:1 boss_fallen_guardian_roar:1 boss_hollow_stag_death:1 boss_hollow_stag_phase:1 boss_hollow_stag_roar:1 boss_hollow_stag_roots:2 bow:3
  break_object:4 chest:2 click:1 close:2 crit:1 death:2 dodge:3 downed:1 eclipse_blast:2 en_beast_attack:3 en_beast_death:2 en_beast_hurt:3 en_caster_attack:3
  en_caster_death:2 en_caster_hurt:3 en_demon_attack:3 en_demon_death:2 en_demon_hurt:3 en_giant_attack:2 en_giant_death:1 en_giant_hurt:2 en_knight_attack:3
  en_knight_death:2 en_knight_hurt:3 en_lost_attack:3 en_lost_death:2 en_lost_hurt:3 equip:3 error:1 fire:2 flood_burst:1 forge:2 gate:2 gold:4 heal:2 heart_collapse:1
  hit:4 hit_heavy:3 hit_metal:3 hover:2 hurt:2 ice:2 imp_arcane:3 imp_fire:3 imp_ice:3 imp_lightning:3 imp_poison:1 imp_shadow:3 imp_spirit:3 item:2 item_epic:1
  item_mythic:1 item_rare:1 legendary:1 levelup:1 lightning:2 lightning_strike:3 meteor_impact:2 open:2 parry:2 poison:2 portal:1 potion:2 revive:1 roar:2 seal_break:1
  shadow:2 shield_break:1 shrine:1 slam:3 spawn:2 spirit:2 stagger:2 step:4 step_ash:4 step_grass:4 step_stone:4 step_water:4 step_wood:3 success:1 swing_heavy:3
  swing_light:4 synergy:2 trade:2 ult:2 wall_crash:2 wall_crumble:1 warn:2 wp_crystal:3 wp_cursedbook:2 wp_daggers:4 wp_greatsword:3 wp_hammer:3 wp_runefocus:3
  wp_shadowblades:2 wp_shortsword:3 wp_soulstaff:3 wp_staff:3 wp_sword_shield:2 wp_totem:3
  `),
  music: MUSIC,
  ambience: one('ambience', 'ashlands citadel hub sanctum valtheris woods'),
  voice: one('voice', `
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
  `),
};
