/** Leben im Nebelmeer: Alle stehen, als schwankte noch ein Deck unter ihnen. */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { bell, cast, draw, flit, heft, inhale, reelAs, scrape, swing, tow, type Life } from './life_kit';
import { seen } from './wardens_a_kit';

/** Seegang: das Gewicht rollt beim Ausholen von einem Bein aufs andere */
const swell = (k: number): Add => (p, t, u) => { const w = bell(u, 0.05, 0.3, 0.84, 0.985) * k, s = Math.sin(t * 3.6); p[C.hip]! += 0.06 * s * w; p[C.hipR + 2]! += 0.06 * s * w; p[C.chest + 2]! -= 0.08 * Math.sin(t * 3.6 - 0.5) * w; p[C.head + 2]! += 0.07 * Math.sin(t * 3.6 - 1) * w; };
/** Lied: der Leib singt in langen Bögen mit, die Hände ziehen den Nebel nach */
const song: Add = (p, t, u) => { const w = bell(u, 0.5, 1, 1.95, 2.4), a = t * 2.2, s = Math.sin(a); p[C.hip]! += 0.06 * s * w; p[C.hip + 1]! += 0.05 * Math.cos(a * 2) * w; p[C.chest + 1]! += 0.22 * Math.sin(a - 0.4) * w; p[C.head + 2]! += 0.16 * Math.sin(a - 0.8) * w; p[C.head]! -= (0.12 + 0.08 * Math.cos(a)) * w; p[C.R + 1]! += 0.26 * Math.sin(a) * w; p[C.L + 1]! += 0.26 * Math.sin(a + 1.8) * w; p[C.R]! -= 0.12 * Math.cos(a) * w; p[C.L]! += 0.12 * Math.cos(a + 1.8) * w; };
/** Hand über Hand an der Kette, bis der Anker nachgibt */
const haul = (k: number): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.05, 0.25, 0.84, 0.97) * k, s = Math.sin(u * 20), a = Math.max(0, s), b = Math.max(0, -s); p[C.R + 2]! += (0.24 * a - 0.1) * w; p[C.L + 2]! += (0.24 * b - 0.1) * w; p[C.hip + 2]! -= 0.1 * Math.abs(s) * w; p[C.hip + 1]! -= 0.07 * w; p[C.spine]! -= 0.1 * Math.abs(s) * w; p[C.chest + 1]! += 0.16 * s * w; };

/** Krabbe zerrt ihre Schere aus den Planken, in Rucken, bis sie frei ist */
const pry: Add = (p, t, u) => { const k = Math.max(0, Math.sin(t * 6)) ** 3 * 0.9 * bell(u, 1.5, 1.65, 2.3, 2.5); p[C.hip + 2]! -= 0.18 * k; p[C.hipR]! -= 0.1 * k; p[C.hipR + 1]! += 0.05 * Math.sin(t * 17) * k; };
/** „Entern!“: zieht die Klinge durch die Luft über das Deck und zeigt mit ihr und dem ganzen Leib, wohin */
const BOARD: Key[] = seen([
  { u: 0.4, hip: [0, -0.1, -0.06], hipR: [0, -0.3, 0], spine: [-0.02, -0.16, 0], chest: [-0.06, -0.2, 0], head: [0, 0.5, 0], R: [-0.7, -0.1, 0], dR: [-0.8, 0.2, -0.4], L: [0.4, 0, 0.6], fR: [-0.06, 0, -0.26, 0.1], fL: [0.06, 0, 0.1] },
  { u: 0.88, hip: [-0.02, 0.02, -0.12], hipR: [-0.08, -0.5, 0], spine: [-0.1, -0.24, 0], chest: [-0.18, -0.34, 0], head: [-0.1, 0.8, 0], jaw: 0.6, R: [-0.4, 0.84, -0.1], dR: [-0.2, 0.9, -0.4], L: [0.5, -0.1, 0.6], fR: [-0.06, 0, -0.28, 0.3], fL: [0.06, 0.12, 0.16, -0.2] },
  { u: 1.06, hip: [0, -0.22, 0.24], hipR: [0.12, 0.3, 0], spine: [0.1, 0.16, 0], chest: [0.04, 0.24, 0], head: [-0.3, -0.4, 0], jaw: 1, R: [-0.02, 0.1, 0.98], dR: [0, 0.1, 1], L: [0.6, -0.1, -0.5], fR: [-0.06, 0, -0.44, 0.8], fL: [0.06, 0, 0.46] },
  { u: 1.7, hip: [0, -0.2, 0.24], hipR: [0.1, 0.3, 0], spine: [0.08, 0.16, 0], chest: [0.02, 0.24, 0], head: [-0.3, -0.4, 0], jaw: 0.6, R: [-0.02, 0.14, 0.97], dR: [0, 0.12, 1], L: [0.6, -0.06, -0.5], fR: [-0.06, 0, -0.44, 0.8], fL: [0.06, 0, 0.46] },
  { u: 2.4, hip: [0, -0.08, 0.02], fR: [-0.05, 0, -0.2, 0.2], fL: [0.05, 0, 0.2] },
]);
/** Mannschaft rufen: der Pfiff mit zwei Fingern, der Säbel klopft den Takt auf die Planken, dann ein Wink über die Schulter */
const PIPE: Key[] = seen([
  { u: 0.4, hip: [0, -0.08, 0], hipR: [0, 0.2, 0], spine: [0.06, 0.06, 0], chest: [0.06, 0.06, 0], head: [0.1, 0, 0], R: [-0.36, -0.6, 0.4], dR: [0.1, -0.86, 0.5], L: [0.02, 0.1, 0.44], dL: [-0.6, 0.7, 0.2], fR: [-0.05, 0, -0.14], fL: [0.05, 0, 0.18] },
  { u: 0.88, hip: [0, 0, -0.06], hipR: [-0.06, 0.2, 0], spine: [-0.1, 0.06, 0], chest: [-0.2, 0.06, 0], head: [-0.1, 0, 0], R: [-0.36, -0.44, 0.44], dR: [0.1, -0.86, 0.5], L: [0, 0.16, 0.4], dL: [-0.6, 0.7, 0.2] },
  { u: 1.06, hip: [0, -0.08, 0.04], hipR: [0.06, 0.2, 0], spine: [0.08, 0.06, 0], chest: [0.06, 0.1, 0], head: [-0.24, 0, 0], R: [-0.36, -0.66, 0.42], dR: [0.1, -0.86, 0.5], L: [0, 0.18, 0.42], dL: [-0.6, 0.7, 0.2] },
  { u: 1.45, hip: [0.02, -0.04, 0], hipR: [0, 0.5, 0], spine: [0, 0.2, 0], chest: [-0.06, 0.3, 0], head: [-0.1, 0.4, 0], R: [-0.4, -0.6, 0.36], dR: [0.1, -0.86, 0.5], L: [0.7, 0.44, 0], dL: [0.5, 0.8, -0.2] },
  { u: 1.8, L: [0.5, 0.1, 0.6], dL: [0, 0.4, 0.9], hipR: [0, 0.1, 0], chest: [0, 0.06, 0], head: [-0.1, 0, 0] },
]);

export const MIST_LIFE: Record<string, Life> = {
  wreck_sailor: { usual: 0.9, wind: { throw: also(swing(1), swell(0.6)) } },
  shell_crab: { tense: 0.5, wind: { slam: heft(0.6), attack1: swing(0.6), dash: swell(1) }, clips: { slam: { o: { add: pry } } } },
  storm_gull: { tense: 0, wind: { dash: flit(1.2), attack1: flit(0.6), roar: inhale(0.8) } },
  anchor_hauler: { wind: { slam: heft(1.4), sweep: also(swing(1), tow(1, 4)), throw: also(swing(0.8), heft(0.5)), ah_drag: haul(1.2) } },
  fog_singer: { tense: 0.3, wind: { channel: song, castUp: cast(1, 1.5), cast: cast(0.9, 1) } },
  lure_fisher: { tense: 0.6, wind: { attack1: swing(0.9), throw: also(swing(0.6), draw(0.6)) } },
  creek_eel: { tense: 0.5, wind: { attack1: heft(0.8) } },
  net_master: { usual: 1, wind: { thrust: also(draw(1.1), swell(0.5)), sweep: also(swing(1.1), tow(0.9, 5)), throw: also(swing(0.9), swell(0.5)), dash: scrape(1.3), roar: heft(1) }, stagger: reelAs('rage', 0.9), fall: 1.2 },
  // Glöckner im Nebel: hört mehr, als er sieht
  fog_ringer: { usual: 0.9, tense: 0, wind: { slam: () => {}, sweep: also(swing(1), tow(0.8, 4.4)), castUp: inhale(1), channel: also(swing(0.7), tow(0.8, 4.4)) }, stagger: reelAs('grope', 0.9), fall: 1 },
  wreck_bosun: { usual: 1.1, wind: { slam: heft(1.3), dash: scrape(1.3), roar: heft(0.9), summon: inhale(1.2) }, stagger: reelAs('rage', 1.1), fall: 1.4 },
  // Runa: gerade wie ein Mast, auch wenn alles kippt
  fleet_captain: {
    usual: 0.8, tense: 0.6, wind: { thrust: () => {}, roar: also(inhale(0.8), swell(1)), slam: heft(0.9), shout: inhale(1.1), fc_board: () => {}, fc_crew: () => {} },
    moves: { fc_board: { k: BOARD, o: { strike: true, heft: 0.4, fullBody: true, blend: 0.18 } }, fc_crew: { k: PIPE, o: { strike: true, heft: 0.2, fullBody: true, blend: 0.18 } } }, stagger: reelAs('rise', 0.9), fall: 0.9,
  },
};
