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

export const MIST_LIFE: Record<string, Life> = {
  wreck_sailor: { usual: 0.9, wind: { throw: also(swing(1), swell(0.6)) } },
  shell_crab: { tense: 0.5, wind: { slam: heft(0.6), attack1: swing(0.6), dash: swell(1) }, clips: { slam: { o: { add: pry } } } },
  storm_gull: { tense: 0, wind: { dash: flit(1.2), attack1: flit(0.6), roar: inhale(0.8) } },
  anchor_hauler: { wind: { slam: heft(1.4), sweep: also(swing(1), tow(1, 4)), throw: also(swing(0.8), heft(0.5)), ah_drag: haul(1.2) } },
  fog_singer: { tense: 0.3, wind: { channel: song, castUp: cast(1, 1.5), cast: cast(0.9, 1) } },
  lure_fisher: { tense: 0.6, wind: { attack1: swing(0.9), throw: also(swing(0.6), draw(0.6)) } },
  creek_eel: { tense: 0.5, wind: { attack1: heft(0.8) } },
  net_master: { tense: 0.8, wind: { thrust: swell(0.5), sweep: tow(0.7, 5), throw: swell(0.5), dash: scrape(1.3), roar: tow(0.3, 5) }, stagger: reelAs('rage', 0.9), fall: 1.2 },
  // Glöckner im Nebel: hört mehr, als er sieht
  fog_ringer: { tense: 0.3, wind: { sweep: tow(0.7, 4.4), channel: tow(0.7, 4.4) }, stagger: reelAs('grope', 0.9), fall: 1 },
  wreck_bosun: { tense: 0.9, wind: { dash: scrape(1.3), summon: inhale(0.6) }, stagger: reelAs('rage', 1.1), fall: 1.4 },
  // Runa: gerade wie ein Mast, auch wenn alles kippt
  fleet_captain: { tense: 0.5, wind: { roar: swell(1) }, stagger: reelAs('rise', 0.9), fall: 0.9 },
};
