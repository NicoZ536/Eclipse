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
  `),
};
