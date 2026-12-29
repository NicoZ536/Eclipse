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

export const CAPTAIN_LIFE: Record<string, Life> = {
  cap_houndmaster: { usual: 1, wind: { shout: inhale(1.1), attack2: swing(1.1) }, as: { rk_leash: 'attack2', rk_three: 'sweep', rk_whistle: 'shout', rk_fetch: 'shout', rk_snare: 'throw', rk_run: 'dash' }, stagger: reelAs('rage', 0.8), fall: 1 },
  cap_banner: { wind: { gl_plant: heft(0.6), gl_pennant: swing(0.8), gl_vault: scrape(0.8) }, stagger: reelAs('rise', 1), fall: 1.1 },
  // Schildträger: das Tor wiegt so viel wie er
  cap_shield: { wind: { bd_ram: scrape(1.2) }, stagger: reelAs('rise', 1.1), fall: 1.5 },
  cap_drummer: { wind: { tj_roll: roll(1.2) }, stagger: reelAs('dizzy', 1), fall: 1.4 },
  cap_ferryman: { wind: { im_anchor: swing(0.8), im_glide: scrape(0.6) }, stagger: reelAs('shake', 1), fall: 0.9 },
  // Feldscher: dürr und genau, tupft die Luft ab, ehe er sticht
  cap_surgeon: { wind: { vt_ether: cast(0.8, 2.5), vt_flasks: cast(0.6, 2) }, stagger: reelAs('grope', 1.1), fall: 0.7 },
  // Pulvermeister: Zappelei in jedem Glied
  cap_powder: { stagger: reelAs('shake', 0.9), fall: 0.8 },
  cap_chainer: { wind: { dash: scrape(1.2) }, stagger: reelAs('rage', 1.1), fall: 1.4 },
  // Turmwart: ruhig bis zur Unruhe – sucht, findet, atmet nicht mehr
  cap_watcher: { tense: 0, wind: { bow: also(aim(0.35), peer()), tw_snap: peer(1), tw_volley: peer(), leap: heft(0.6), summon: inhale(0.7) }, stagger: reelAs('rise', 0.9), fall: 0.8 },
  // Zwillinge: Fechtmeister, kein Schritt zu viel
  cap_twins: { tense: 0.4, wind: { thrust: fence(0.5), sweep: fence(0.4), summon: inhale(0.9) }, stagger: reelAs('shake', 0.7), fall: 0.7 },
  cap_quarter: { wind: { ot_belly: scrape(0.5), dash: scrape(1.1) }, stagger: reelAs('dizzy', 0.7), fall: 1.5 },
};
