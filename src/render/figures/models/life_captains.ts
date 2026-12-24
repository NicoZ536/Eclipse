/** Leben der elf Hauptleute: gemeinsamer Drill, aber jeder nimmt anders Anlauf und jeder verliert die Haltung auf seine Weise. */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { aim, bell, cast, draw, heft, inhale, reelAs, scrape, swing, type Life } from './life_kit';

/** Fechter: wippt auf den Ballen, die Klinge spielt, kurz vor dem Stoß steht alles still */
const fence = (k = 1): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.08, 0.3, 0.62, 0.84) * k, s = Math.sin(u * 26), c = Math.cos(u * 26); p[C.hip + 1]! += (0.035 * s - 0.04) * w; p[C.hip + 2]! += 0.07 * Math.sin(u * 13) * w; p[C.R]! += 0.12 * c * w; p[C.R + 1]! += 0.13 * s * w; p[C.L + 1]! += 0.07 * c * w; p[C.head + 2]! += 0.08 * Math.sin(u * 13) * w; };
/** Trommler: zwei Vorschläge auf dem Fell, dann der große */
const roll = (k = 1): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.06, 0.16, 0.6, 0.74) * k, s = Math.sin(u * 34), a = Math.max(0, s), b = Math.max(0, -s); p[C.R + 1]! += (0.3 * a - 0.06) * w; p[C.L + 1]! += (0.3 * b - 0.06) * w; p[C.chest + 2]! += 0.06 * s * w; p[C.hip + 1]! -= 0.04 * (a + b) * w; p[C.head]! += 0.1 * (a + b) * w; };
/** Nachgedanke: späht nach dem Schuss über die Waffe, wo er saß */
const peer = (k = 1): Add => (p, _t, u) => { const w = bell(u, 1.5, 1.8, 2.3, 2.8) * k; p[C.head + 1]! += 0.3 * Math.sin((u - 1.5) * 6) * w; p[C.head]! -= 0.12 * w; p[C.hip + 1]! += 0.06 * w; };

/** Finte: stößt halb vor, zieht blitzschnell zurück, tritt um und kommt erst dann wirklich */
const FEINT: Key[] = [
  { u: 0.3, hip: [0, -0.24, 0.16], hipR: [0.1, 0.5, 0], chest: [0, 0.12, 0], head: [-0.1, -0.66, 0], R: [-0.44, -0.04, 0.66], dR: [-0.66, 0.12, 0.74], L: [0.5, 0.0, -0.6], fR: [0, 0, 0.46, 0, 0.2], fL: [0, 0, -0.36, 0.2, 0.85] },
  { u: 0.45, hip: [0, -0.16, 0.04], R: [-0.3, 0.1, 0.5], dR: [-0.4, 0.6, 0.7], fR: [0, 0.1, 0.3, -0.1, 0.3], fL: [0, 0, -0.26, 0, 0.9] },
  { u: 0.62, hip: [0.06, -0.2, -0.22], hipR: [-0.06, 0.66, -0.06], chest: [-0.12, 0.2, -0.06], head: [0.06, -0.86, 0.1], R: [-0.24, 0.24, 0.12], dR: [-0.5, 0.5, 0.8], L: [0.4, 0.4, -0.36], fR: [0, 0, 0.08, 0, 0.3], fL: [0, 0, -0.3, 0, 0.9] },
];

export const CAPTAIN_LIFE: Record<string, Life> = {
  cap_houndmaster: { usual: 1, wind: { shout: inhale(1.1), attack2: swing(1.1) }, as: { rk_leash: 'attack2', rk_three: 'sweep', rk_whistle: 'shout', rk_fetch: 'shout', rk_snare: 'throw', rk_run: 'dash' }, stagger: reelAs('rage', 0.8), fall: 1 },
  cap_banner: { usual: 0.9, wind: { slam: heft(1.2), spin: swing(1.3), attack3: fence(0.9) }, as: { gl_pole: 'thrust', gl_wave: 'spin', gl_plant: 'slam', gl_sabre: 'attack3', gl_pennant: 'throw', gl_vault: 'leap' }, stagger: reelAs('rise', 1), fall: 1.1 },
  // Schildträger: das Tor wiegt so viel wie er
  cap_shield: { usual: 1.1, wind: { slam: heft(1.5), dash: scrape(1.4), bd_shove: scrape(0.9), thrust: also(draw(1.1), scrape(0.4)) }, as: { bd_bash: 'thrust', bd_gate: 'slam', bd_ram: 'dash', bd_swing: 'spin', bd_planks: 'throw' }, stagger: reelAs('rise', 1.1), fall: 1.5 },
  cap_drummer: { usual: 0.9, wind: { attack1: roll(0.8), castGround: roll(1.2), shout: also(roll(0.7), inhale(0.9)), dash: scrape(1.2) }, as: { tj_mallet: 'attack1', tj_belly: 'dash', tj_roll: 'castGround', tj_throw: 'throw', tj_march: 'shout' }, stagger: reelAs('dizzy', 1), fall: 1.4 },
  cap_ferryman: { usual: 1, wind: { attack2: heft(1), throw: swing(1.1), slam: heft(1.2) }, as: { im_pole: 'thrust', im_sweep: 'sweep', im_anchor: 'throw', im_haul: 'attack2', im_glide: 'dash', im_tide: 'slam' }, stagger: reelAs('shake', 1), fall: 0.9 },
  // Feldscher: dürr und genau, tupft die Luft ab, ehe er sticht
  cap_surgeon: { usual: 0.9, wind: { attack3: fence(1), heavy: heft(1), castUp: cast(1.1, 2.5), summon: cast(1, 2), throw: draw(1) }, as: { vt_scalpel: 'attack3', vt_saw: 'heavy', vt_syringe: 'throw', vt_ether: 'castUp', vt_flasks: 'summon' }, stagger: reelAs('grope', 1.1), fall: 0.7 },
  // Pulvermeister: Zappelei in jedem Glied
  cap_powder: { usual: 1.2, wind: { castGround: also(cast(0.6, 3), (p, t, u) => { const w = bell(u, 0.3, 0.5, 0.85, 0.96); p[C.R]! += 0.04 * Math.sin(t * 31) * w; p[C.head + 1]! += 0.12 * Math.sin(t * 17) * w; }), ap_crackers: swing(1.2) }, stagger: reelAs('shake', 0.9), fall: 0.8 },
  cap_chainer: { usual: 1.1, wind: { thrust: also(draw(1.2), scrape(0.4)), slam: heft(1.2), throw: swing(1.2) }, as: { kn_stomp: 'slam' }, stagger: reelAs('rage', 1.1), fall: 1.4 },
  // Turmwart: ruhig bis zur Unruhe – sucht, findet, atmet nicht mehr
  cap_watcher: { tense: 0, moves: { tw_volley: { each: ({ hip, fR, fL, ...k }) => ({ ...k, ...(hip ? { hip: [hip[0], hip[1] * 0.36, hip[2]] } : {}), ...(fR ? { fR: [-0.09, 0, -0.26, 0.15] } : {}), ...(fL ? { fL: [0.09, 0, 0.24] } : {}) }) } }, wind: { bow: also(aim(0.6), peer()), tw_snap: peer(1), tw_volley: also(aim(0.8), peer()), heavy: swing(0.9), leap: heft(0.6), summon: inhale(1) }, stagger: reelAs('rise', 0.9), fall: 0.8 },
  // Zwillinge: Fechtmeister, kein Schritt zu viel
  cap_twins: { tense: 0.5, usual: 0.7, wind: { thrust: fence(1), ha_feint: fence(0.4), sweep: fence(0.8), throw: also(fence(0.5), swing(0.6)), summon: inhale(0.9) }, moves: { ha_feint: { from: 'thrust', keys: FEINT } }, stagger: reelAs('shake', 0.7), fall: 0.7 },
  cap_quarter: { usual: 1, wind: { heavy: heft(1.2), leap: scrape(0.9), dash: scrape(1.1) }, stagger: reelAs('dizzy', 0.7), fall: 1.5 },
};
