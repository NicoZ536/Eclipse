/** Leben der Wüste am Leuchtturm: sieben Gegner, Kasimir und Nesrin. */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { bell, brace, cast, draw, heft, inhale, lurk, rake, reelAs, swing, tow, type Life } from './life_kit';

/** Stein erwacht: ein Beben läuft von den Füßen hoch, jedes Stück rückt einzeln an seinen Platz */
const quake = (k: number): Add => (p, t, u) => { const w = bell(u, 0.05, 0.6, 0.93, 0.99) * k, j = (a: number) => bell(u, a, a + 0.04, a + 0.06, a + 0.12) * k; p[C.hip]! += 0.02 * Math.sin(t * 37) * w; p[C.chest + 2]! += 0.035 * Math.sin(t * 43 + 1) * w; p[C.head + 2]! += 0.05 * Math.sin(t * 49) * w; p[C.hipR + 1]! += 0.12 * j(0.2); p[C.chest + 1]! -= 0.2 * j(0.38); p[C.head + 1]! += 0.34 * j(0.56); p[C.head]! += 0.16 * j(0.72); p[C.hip + 1]! += 0.05 * (j(0.3) + j(0.5) + j(0.7)); };
/** Joch mit zwei Krügen: Es schaukelt gegen den Leib, auch beim Ausholen */
const yoke = (k: number): Add => (p, t, u) => { const w = bell(u, 0.05, 0.25, 0.86, 0.985) * k, s = Math.sin(t * 7); p[C.hip]! += 0.045 * s * w; p[C.chest + 2]! += 0.09 * Math.sin(t * 7 - 0.6) * w; p[C.head + 2]! -= 0.07 * Math.sin(t * 7 - 0.9) * w; p[C.hip + 1]! -= 0.04 * Math.abs(s) * w; };
/** Licht der ganzen Linse: Es zieht ihr die Arme auf, in Wellen, immer stärker; die Knie geben nach, sie richtet sich wieder auf */
const flood: Add = (p, t, u) => { const w = bell(u, 0.12, 0.7, 0.92, 0.99), s = Math.sin(t * 4.2), q = u * w; p[C.R]! -= (0.14 + 0.1 * s) * q; p[C.L]! += (0.14 + 0.1 * s) * q; p[C.R + 1]! += (0.1 + 0.12 * s) * q; p[C.L + 1]! += (0.1 + 0.12 * s) * q; p[C.hip + 1]! += (0.05 * s - 0.05) * q; p[C.spine]! -= 0.07 * s * q; p[C.chest]! -= (0.08 + 0.12 * s) * q; p[C.head]! -= 0.14 * s * q; p[C.chest + 2]! += 0.02 * Math.sin(t * 41) * q; };
/** Flügelschläge vor dem Sturz: steigt in drei Zügen */
const flutter = (k: number): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.05, 0.3, 0.82, 0.97) * k, s = Math.sin(u * 20); p[C.hip + 1]! += (0.1 * s + 0.06) * w; p[C.chest]! -= 0.12 * s * w; p[C.hipR + 2]! += 0.1 * Math.sin(u * 10) * w; p[C.head]! += 0.1 * s * w; };

/** Kasimir hebt das Bein bis zur Hüfte, die Kette fliegt mit hoch; dann steht er im Loch, das er getreten hat */
const STOMP: Key[] = [
  { u: 0.24, hip: [0.02, -0.26, 0], hipR: [0.12, 0.1, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.2, 0, 0], R: [-0.4, -0.4, 0.5], L: [0.5, -0.7, 0.2], fR: [-0.12, 0, 0.02], fL: [0.1, 0, 0] },
  { u: 0.86, hip: [0.15, 0.04, -0.12], hipR: [-0.2, 0.1, -0.14], spine: [-0.14, 0, -0.04], chest: [-0.24, 0, -0.06], head: [0.16, 0, 0], L: [0.8, 0.4, 0.14], dL: [0.6, 0.5, 0.6], fR: [-0.1, 0.78, 0.5, -0.3], fL: [0.06, 0, -0.02, 0.35] },
  { u: 1.36, hip: [-0.03, -0.44, 0.1], hipR: [0.32, 0, 0.03], spine: [0.28, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0], L: [0.7, -0.4, 0.3], fR: [-0.15, 0, 0.32], fL: [0.15, 0, -0.22, 0.4] },
];
/** Nesrin ruft die Motten: hebt beide Hände wie zu einem alten Lied, öffnet sie über dem Kopf */
const MOTHS: Key[] = [
  { u: 0.4, hip: [0, -0.08, 0.02], spine: [0.08, 0, 0], chest: [0.08, 0, 0], head: [0.2, 0.1, 0.06], L: [0.1, -0.24, 0.6], dL: [-0.4, 0.4, 0.8] },
  { u: 0.9, hip: [0, 0.02, -0.02], spine: [-0.08, 0, 0], chest: [-0.14, 0, 0], head: [-0.3, 0.1, 0.1], L: [0.36, 0.72, 0.34], dL: [0, 1, 0.1] },
  { u: 1.2, hip: [0, 0.03, -0.02], spine: [-0.1, 0.05, 0], chest: [-0.2, 0.08, 0], head: [-0.42, 0.16, 0.12], L: [0.66, 0.74, 0.1], dL: [0.5, 0.9, 0] },
  { u: 1.8, spine: [-0.08, 0.05, 0], chest: [-0.16, 0.06, 0], head: [-0.36, 0.2, 0.1], L: [0.8, 0.5, 0.1], dL: [0.7, 0.6, 0] },
];

export const DESERT_LIFE: Record<string, Life> = {
  dune_walker: { usual: 0.8, wind: { attack2: heft(1) } },
  sand_jackal: { tense: 0.4, wind: { attack1: lurk(1), leap: lurk(1.2), roar: rake(0.7) } },
  // Der Panzer ist schwer: Alles kommt aus den Beinen
  glass_beetle: { tense: 0.5, wind: { attack1: rake(0.8), dash: rake(1.3), cast: lurk(0.7) }, fall: 1.2 },
  mirror_bearer: { tense: 0.6, wind: { cast: heft(0.7), thrust: draw(1), attack1: draw(1) } },
  lamp_moth: { tense: 0, wind: { cast: flutter(1), dash: flutter(1.3), leap: flutter(1) } },
  oil_carrier: { usual: 0.7, wind: { attack1: also(yoke(0.8), tow(0.9, 7)), throw: also(swing(0.7), yoke(0.7), tow(1, 7)) } },
  tomb_guard: { usual: 1.1, wind: { roar: quake(1.2), slam: also(heft(1.2), quake(0.5)), sweep: also(swing(1.1), tow(0.6, 4.4)) }, fall: 1.4 },
  // Kasimir: Feldherr, vergeudet keine Bewegung – nur das Licht im Gefäß ist stärker als er
  chain_marshal: { usual: 0.9, wind: { channel: also(heft(0.9), brace(1)), sweep: also(swing(1), tow(0.8, 6)), slam: heft(0.4), castGround: cast(0.5, 1), ka_links: cast(0.8, 2.5), roar: inhale(1.2) }, clips: { slam: { keys: STOMP } }, stagger: reelAs('rise', 1), fall: 1.2 },
  // Taumeln heißt bei ihr geblendet: Die Hand bleibt vor dem Gesicht. Sonst sehr alt, aufrecht, müde; Kraft kosten sie nur der Haken und das Licht
  light_keeper: { tense: 0.6, usual: 0.6, wind: { slam: heft(0.8), castUp: inhale(0.9), castGround: cast(0.6, 1.5), summon: cast(0.4, 1), channel: brace(0.7, 1.05, 1.97, 2.2), lk_dawn: flood }, clips: { summon: { keys: MOTHS } }, stagger: reelAs('rise', 0.7), fall: 0.6 },
};
