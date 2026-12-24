/** Leben im Land im Morgen: Hier dient, hütet und verhüllt noch jeder nach einem Befehl, den keiner mehr gibt. Alles ist ein Handgriff zu ordentlich. */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { death } from './midbosses_kit';
import { aim, bell, cast, draw, fallen, flit, heft, inhale, reelAs, swing, tow, type Life } from './life_kit';
import { seen } from './wardens_a_kit';

/** Lange Stange: die Spitze wandert, er sucht das Licht und hält sie dann ganz ruhig */
const poise = (k: number): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.1, 0.3, 0.62, 0.84) * k, s = Math.sin(u * 17); p[C.hip]! += 0.05 * s * w; p[C.chest + 1]! += 0.14 * s * w; p[C.chest + 2]! += 0.06 * Math.sin(u * 17 - 0.6) * w; p[C.R]! += 0.08 * s * w; p[C.head]! -= 0.12 * w; p[C.head + 1]! -= 0.1 * s * w; p[C.hip + 1]! += 0.04 * Math.sin(u * 11) * w; };
/** Läutet zum Dienst: rüttelt am Brett, verneigt sich, rüttelt wieder */
const service: Add = (p, t, u) => { const w = bell(u, 0.4, 0.9, 1.95, 2.3), q = 0.5 + 0.5 * Math.sin(t * 3.1), s = Math.sin(t * 24) * (0.4 + 0.6 * q); p[C.R]! += 0.07 * s * w; p[C.L]! += 0.07 * s * w; p[C.R + 1]! += (0.05 * Math.sin(t * 29) + 0.12 * q) * w; p[C.L + 1]! += (0.05 * Math.sin(t * 27) + 0.12 * q) * w; p[C.spine]! += 0.16 * (1 - q) * w; p[C.chest]! += 0.12 * (1 - q) * w; p[C.head + 2]! += 0.06 * s * w; p[C.hip + 1]! -= 0.05 * (1 - q) * w; };
/** Weben mit vier Armen: der Leib wiegt sich im Schuss des Schiffchens */
const loom = (k: number): Add => (p, t, u) => { const w = bell(u, 0.1, 0.4, 0.9, 0.985) * k, s = Math.sin(t * 5.4); p[C.hip]! += 0.05 * s * w; p[C.chest + 1]! += 0.18 * s * w; p[C.R + 2]! += 0.16 * s * w; p[C.L + 2]! -= 0.16 * s * w; p[C.R + 1]! += 0.1 * Math.cos(t * 5.4) * w; p[C.L + 1]! -= 0.1 * Math.cos(t * 5.4) * w; p[C.head + 2]! += 0.08 * Math.sin(t * 5.4 - 0.7) * w; };

/** Die Stange knickt weg: ein Ruck, die Arme fallen, dann rutscht das Bündel an sich selbst herunter */
const STRAW = death(1.6, [
  { u: 0.08, hip: [0, 0.02, -0.08], hipR: [-0.14, 0, 0.06], spine: [-0.1, 0, 0.06], chest: [-0.2, 0.1, 0.1], head: [0.3, 0.2, 0.2], R: [-0.9, 0.5, 0.1], L: [0.9, 0.5, 0.1], root: [0, 0, 0, 0, 0] },
  { u: 0.24, hip: [0, -0.04, 0], hipR: [0, 0, 0.1], spine: [0, 0, 0.1], chest: [0, 0, 0.14], head: [0.5, 0, 0.5], R: [-0.94, -0.1, 0], dR: [-0.3, -0.9, 0.2], L: [0.94, -0.1, 0], dL: [0.3, -0.9, 0.2], root: [0, 0, 0.04, 0, 0] },
  { u: 0.4, hip: [0, -0.3, 0], hipR: [0.1, 0, 0.1], spine: [0.24, 0, 0.12], chest: [0.24, 0, 0.16], head: [0.8, 0, 0.5], R: [-0.6, -0.8, 0.1], L: [0.6, -0.8, 0.1], fR: [-0.2, 0, -0.1, 0.4], fL: [0.24, 0, 0.1, 0.4], root: [0, 0, 0.1, 0, 0] },
  { u: 0.56, hip: [0, -0.72, -0.04], hipR: [0.2, 0.1, 0.1], spine: [0.4, 0, 0.14], chest: [0.36, 0, 0.2], head: [0.9, 0, 0.4], R: [-0.6, -0.7, 0.4], L: [0.62, -0.66, 0.4], fR: [-0.26, 0.02, -0.3, 1.2], fL: [0.3, 0.02, 0.1, 0.9], root: [0, 0, 0.16, 0, 0] },
  { u: 0.72, hip: [0, -0.6, 0], hipR: [0.3, 0.1, 0.1], spine: [0.46, 0, 0.14], chest: [0.4, 0, 0.2], head: [0.7, 0.2, 0.5], R: [-0.7, 0, 0.6], dR: [-0.4, 0.1, 0.9], L: [0.3, -0.5, 0.7], fR: [-0.2, 0.1, -0.1, 1], fL: [0.2, 0.2, 0.1, 0.9], root: [0.1, 0.1, 1.2, 0.02, 0] },
  { u: 1, hip: [0, -0.56, 0], hipR: [0.32, 0.1, 0.1], spine: [0.5, 0, 0.14], chest: [0.44, 0, 0.2], head: [0.8, 0.2, 0.6], R: [-0.76, 0.06, 0.6], L: [0.26, -0.56, 0.7], fR: [-0.2, 0.1, -0.1, 1], fL: [0.2, 0.16, 0.1, 0.9], root: [0.1, 0.1, 1.34, 0, 0] },
], [0.9, 1.2]);
/** Diener bis zuletzt: stellt das Brett ab, verneigt sich und bleibt so */
const BOW = fallen(1.7, [
  { u: 0.08, two: 0, hip: [0.02, -0.06, -0.14], hipR: [-0.16, 0.1, 0.03], spine: [-0.14, 0, 0], chest: [-0.24, 0, 0], head: [0.3, 0, 0], R: [-0.7, 0.2, 0.2], L: [0.7, 0.2, 0.2], fR: [-0.05, 0, -0.3, 0.2], fL: [0.05, 0.04, 0.1, -0.2], root: [0, 0, 0, 0, 0] },
  { u: 0.26, two: 0, hip: [0, -0.02, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.04, 0, 0], head: [-0.1, 0, 0], R: [-0.24, -0.5, 0.6], L: [0.24, -0.5, 0.6], fR: [-0.04, 0, 0], fL: [0.04, 0, 0.02], root: [0, 0, 0, 0, 0] },
  { u: 0.46, two: 0, hip: [0, -0.04, -0.14], hipR: [0.5, 0, 0], spine: [0.44, 0, 0], chest: [0.3, 0, 0], head: [0.3, 0, 0], R: [-0.3, -0.7, 0.4], L: [0.1, -0.5, 0.4], dL: [-0.9, 0, 0.3], fR: [-0.04, 0, 0], fL: [0.04, 0, 0.02], root: [0, 0, 0, 0, 0] },
  { u: 0.62, two: 0, hip: [0, -0.4, -0.06], hipR: [0.5, 0, 0], spine: [0.46, 0, 0], chest: [0.34, 0, 0], head: [0.4, 0, 0], R: [-0.3, -0.76, 0.4], L: [0.1, -0.5, 0.4], fR: [-0.06, 0.02, -0.36, 1.2], fL: [0.06, 0.02, -0.3, 1.15], root: [0, 0, 0, 0, 0] },
  { u: 0.8, two: 0, hip: [0, -0.36, 0], hipR: [0.4, 0, 0], spine: [0.5, 0, 0], chest: [0.4, 0, 0], head: [0.6, 0, 0.1], R: [-0.4, -0.2, 0.7], L: [0.2, -0.4, 0.6], fR: [-0.06, 0.14, -0.2, 1.3], fL: [0.06, 0.14, -0.16, 1.25], root: [0.06, 0.7, 0.05, 0.02, 0] },
  { u: 1, two: 0, hip: [0, -0.36, 0], hipR: [0.42, 0, 0], spine: [0.52, 0, 0], chest: [0.42, 0, 0], head: [0.6, 0.2, 0.1], R: [-0.44, -0.16, 0.7], L: [0.2, -0.36, 0.62], fR: [-0.06, 0.14, -0.2, 1.35], fL: [0.06, 0.14, -0.16, 1.3], root: [0.06, 0.76, 0.05, 0, 0] },
]);

/** Alle Läden zu: Er weist mit dem Leuchter auf jedes Fenster – rechts, links, vorn –, hebt ihn wie ein Taktgeber und stößt ihn auf. Schluss für heute */
const CURFEW: Key[] = seen([
  { u: 0.16, hip: [0, -0.02, 0], hipR: [0, -0.5, 0], spine: [-0.02, -0.2, 0], chest: [-0.06, -0.3, 0], head: [-0.06, -0.2, 0], R: [-0.8, 0.1, 0.4], dR: [-0.4, 0.9, 0.2], L: [0.2, -0.5, 0.3], fR: [-0.05, 0, -0.08], fL: [0.05, 0, 0.1] },
  { u: 0.3, hipR: [0, -0.56, 0], chest: [-0.06, -0.34, 0], head: [-0.06, -0.3, 0], R: [-0.84, 0.14, 0.4], dR: [-0.44, 0.88, 0.2] },
  { u: 0.42, hipR: [0, 0.4, 0], spine: [-0.02, 0.2, 0], chest: [-0.06, 0.34, 0], head: [-0.06, 0.4, 0], R: [0.1, 0.12, 0.8], dR: [0.2, 0.96, 0.1], L: [0.3, -0.5, -0.1] },
  { u: 0.56, hipR: [0, 0.44, 0], chest: [-0.06, 0.38, 0], head: [-0.06, 0.5, 0], R: [0.14, 0.16, 0.8], dR: [0.24, 0.95, 0.1] },
  { u: 0.68, hip: [0, -0.04, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.02, 0, 0], head: [-0.1, 0, 0], R: [-0.2, 0.1, 0.86], dR: [0, 0.98, 0.2], L: [0.3, -0.5, 0.2] },
  { u: 0.86, hip: [0, 0.04, -0.06], hipR: [-0.08, 0, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.2, 0, 0], R: [-0.3, 0.76, 0.4], dR: [0, 1, 0], L: [0.5, 0.1, 0.4], dL: [0.3, 0.8, 0.5], fR: [-0.05, 0, -0.08, 0.4], fL: [0.05, 0, 0.1, 0.4] },
  { u: 1.06, hip: [0, -0.18, 0.04], hipR: [0.12, 0, 0], spine: [0.12, 0, 0], chest: [0.08, 0, 0], head: [-0.2, 0, 0], jaw: 0.6, R: [-0.3, -0.4, 0.6], dR: [0, 1, 0.05], L: [0.7, -0.2, 0.2], dL: [0.6, -0.6, 0.5], fR: [-0.08, 0, -0.16, 0.2], fL: [0.08, 0, 0.2] },
  { u: 1.6, hip: [0, -0.14, 0.02], hipR: [0.08, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [-0.16, 0, 0], R: [-0.3, -0.4, 0.6], dR: [0, 1, 0.05], L: [0.66, -0.3, 0.2], fR: [-0.08, 0, -0.16, 0.2], fL: [0.08, 0, 0.2] },
]);
/** Licht aussperren: breitet die Arme aus wie zwei Vorhanghälften, geht ihnen einen Schritt entgegen und zieht sie vor der Brust zu */
const DRAPE: Key[] = seen([
  { u: 0.3, hip: [0, -0.06, -0.02], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [0.06, 0, 0], R: [-0.4, -0.3, 0.6], dR: [0, 1, 0.1], L: [0.4, -0.3, 0.6], dL: [0, 0.3, 0.9] },
  { u: 0.86, hip: [0, 0.03, -0.12], hipR: [-0.1, 0, 0], spine: [-0.14, 0, 0], chest: [-0.26, 0, 0], head: [-0.24, 0, 0], R: [-0.9, 0.36, 0.1], dR: [-0.3, 0.95, 0], L: [0.9, 0.36, 0.1], dL: [0.6, 0.7, 0.2], fR: [-0.06, 0, -0.2, 0.3], fL: [0.06, 0.06, 0.1, -0.1] },
  { u: 1.06, hip: [0, -0.16, 0.14], hipR: [0.14, 0, 0], spine: [0.2, 0, 0], chest: [0.2, 0, 0], head: [-0.1, 0, 0], R: [-0.02, -0.06, 0.76], dR: [0.1, 0.98, 0.1], L: [0.06, -0.12, 0.74], dL: [-0.9, 0.2, 0.3], fR: [-0.06, 0, -0.32, 0.5], fL: [0.06, 0, 0.32] },
  { u: 1.6, hip: [0, -0.18, 0.12], hipR: [0.18, 0, 0], spine: [0.26, 0, 0], chest: [0.26, 0, 0], head: [0.1, 0, 0], R: [-0.02, -0.2, 0.66], dR: [0.1, 0.98, 0.1], L: [0.04, -0.26, 0.64], dL: [-0.9, 0.2, 0.3], fR: [-0.06, 0, -0.32, 0.5], fL: [0.06, 0, 0.32] },
]);
const flat = { strike: true, fullBody: true, blend: 0.18 } as const;

export const MORNING_LIFE: Record<string, Life> = {
  veil_walker: { tense: 0.5, wind: { slam: cast(0.7, 1.5), attack1: swing(0.8) } },
  shutter_guard: { usual: 0.9, wind: { slam: heft(1.2), thrust: draw(1) } },
  night_moth: { tense: 0, wind: { dash: flit(1), leap: flit(1.2), attack1: flit(0.6) } },
  candle_snuffer: { tense: 0.4, wind: { castGround: poise(1), thrust: aim(0.6), cast: also(poise(0.5), swing(0.5)) } },
  bell_footman: { tense: 0.4, wind: { channel: service, castUp: inhale(1), attack1: heft(0.7) }, clips: { death: BOW } },
  scarecrow: { usual: 1, wind: { slam: heft(1.2), sweep: also(swing(1.2), tow(1.2, 6)), throw: swing(1.1) }, clips: { death: STRAW } },
  cloth_weaver: { usual: 0.8, wind: { castGround: loom(0.8), throw: loom(0.7), channel: loom(1.2), summon: loom(0.5), roar: inhale(0.9) }, stagger: reelAs('dizzy', 0.7, 0.9), fall: 0.5 },
  // Albrecht: Haltung ist alles, was ihm geblieben ist
  house_steward: {
    tense: 0.5, usual: 0.7, wind: { slam: heft(0.9), castUp: inhale(0.7), al_curfew: () => {}, al_close: () => {}, roar: inhale(0.9) },
    moves: { al_curfew: { k: CURFEW, o: { ...flat, heft: 0.5 } }, al_close: { k: DRAPE, o: { ...flat, heft: 0.4 } } }, stagger: reelAs('rise', 0.7, 0.9), fall: 0.6,
  },
};
