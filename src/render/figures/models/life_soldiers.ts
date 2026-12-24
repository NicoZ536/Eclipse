/** Leben der Soldaten: ein Handgriff je Waffe, den man auch von hinten erkennt. */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { aim, bell, draw, heft, inhale, lurk, scrape, swing, type Life } from './life_kit';

/** Lange Handgriffe (Spannen, Trommeln, Verbinden): der Leib arbeitet im Takt mit */
const toil = (k: number, f: number): Add => (p, t, u) => { const w = bell(u, 0.6, 1, 1.9, 2.3) * k, s = Math.sin(t * f), b = Math.sin(t * f - 0.7); p[C.hip + 1]! += 0.028 * s * w; p[C.spine]! += 0.06 * s * w; p[C.chest]! += 0.07 * b * w; p[C.chest + 2]! += 0.05 * Math.sin(t * f * 0.5) * w; p[C.head]! += 0.08 * Math.sin(t * f - 1.2) * w; };
/** Blickt sich um, ob der Rücken frei ist */
const glance = (k: number): Add => (p, t, u) => { const w = bell(u, 1, 1.3, 1.8, 2.1) * k, s = Math.tanh(3 * Math.sin(t * 1.9)); p[C.head + 1]! += 0.42 * s * w; p[C.chest + 1]! += 0.08 * s * w; };
/** Schütze kniet zum Schuss */
const KNEEL: Key[] = [
  { u: 0.34, hip: [0, -0.3, -0.04], fR: [-0.08, 0.02, -0.4, 0.9], fL: [0.07, 0, 0.26] }, { u: 0.86, hip: [0, -0.46, 0], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.08, 0, 0.3] },
  { u: 1.06, hip: [0, -0.46, 0], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.08, 0, 0.3] }, { u: 1.36, hip: [0, -0.46, -0.12], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.08, 0, 0.3] }, { u: 2.1, hip: [0, -0.24, -0.02], fR: [-0.08, 0.02, -0.34, 0.8], fL: [0.07, 0, 0.26] },
];

/** Marschtakt: tritt auf der Stelle, die Knie gehen hoch, die Schlägel holen mit aus */
const march: Add = (p, t, u) => { const w = bell(u, 0.7, 1.05, 1.95, 2.2), a = t * 6.4, s = Math.sin(a), r = Math.max(0, s), l = Math.max(0, -s); p[C.fR + 1]! += 0.34 * r * w; p[C.fL + 1]! += 0.34 * l * w; p[C.fR + 2]! += 0.1 * r * w; p[C.fL + 2]! += 0.1 * l * w; p[C.hip]! += 0.04 * -s * w; p[C.hip + 1]! += 0.03 * Math.abs(s) * w; p[C.hipR + 2]! += 0.05 * s * w; p[C.chest + 2]! -= 0.1 * s * w; p[C.R + 1]! += 0.22 * l * w; p[C.L + 1]! += 0.22 * r * w; p[C.head]! += 0.06 * Math.cos(a * 2) * w; };
/** Verband anlegen: die Rolle fliegt in hohem Bogen, der ganze Arm folgt ihr */
const SALVE: Key[] = [
  { u: 0.5, L: [0.6, -0.5, 0.1], hip: [0, -0.2, -0.05], hipR: [0.05, 0.24, 0], spine: [0.14, 0.1, 0], chest: [0.1, 0.16, 0] }, { u: 0.86, L: [0.66, -0.2, -0.56], dL: [0.2, 0, -1], hip: [0.02, -0.26, -0.16], hipR: [0, 0.5, 0], spine: [0.1, 0.24, 0], chest: [0.04, 0.4, 0], head: [-0.1, -0.7, 0], fR: [-0.04, 0.04, 0.02], fL: [0.05, 0, -0.18, 0.1] },
  { u: 1.06, L: [0.04, 0.44, 0.88], hip: [0, -0.02, 0.14], hipR: [0, -0.3, 0], spine: [-0.06, -0.2, 0], chest: [-0.14, -0.3, 0], fR: [-0.04, 0, -0.3, 0.6], fL: [0.06, 0, 0.36] }, { u: 1.5, L: [0.0, 0.6, 0.72], dL: [0, 1, 0.2], hip: [0, 0, 0.14], chest: [-0.18, -0.34, 0], head: [-0.2, 0.3, 0], fR: [-0.04, 0, -0.3, 0.6], fL: [0.06, 0, 0.36] },
];

export const SOLDIER_LIFE: Record<string, Life> = {
  sol_pike: { usual: 0.9, wind: { thrust: draw(1), pike_lunge: also(draw(1.2), scrape(0.5)), sweep: draw(0.7) } },
  sol_shield: { usual: 1, wind: { slam: heft(1.2), thrust: scrape(0.7) } },
  sol_crossbow: { tense: 0.3, wind: { bow: aim(0.9), thrust: draw(0.8), interact: also(toil(1, 7), glance(1)) }, clips: { bow: { keys: KNEEL } } },
  sol_drum: { usual: 0.9, wind: { slam: heft(1.3), channel: march } },
  sol_medic: { usual: 0.8, wind: { castUp: inhale(0.4), channel: also(toil(0.9, 5), glance(0.9)) }, clips: { castUp: { keys: SALVE } } },
  sol_hook: { usual: 1, wind: { throw: swing(1.1) } },
  sol_sapper: { usual: 1, wind: { slam: heft(1.2), castGround: heft(0.7) } },
  war_hound: { tense: 0.4, wind: { attack1: lurk(1), leap: lurk(0.9) }, as: { hound_snap: 'attack1', hound_heel: 'leap' } },
};
