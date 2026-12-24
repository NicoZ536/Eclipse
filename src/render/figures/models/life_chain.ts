/**
 * Leben auf der Kette am Himmel: Kriecher, Flickgeselle und die zwei Schmiede. Arnulf ist alt und schwer, jeder Schlag ist Arbeit; Frauke spielt mit dem Hammer, den er kaum noch hebt.
 * Beide hängen an der Kette: Sie steigen nicht in den Kampf ein, sie unterbrechen die Arbeit.
 */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { bell, brace, draw, fallen, heft, inhale, reelAs, scene, scrape, stumble, swing, tow, type Life } from './life_kit';
import { seen } from './wardens_a_kit';

/** Funkenschlag: kurze harte Rucke in der Faust, während geschweißt oder geschraubt wird */
const sparks = (k: number, a = 0.4, b = 2): Add => (p, t, u) => { const w = bell(u, a, a + 0.15, b - 0.1, b) * k, s = Math.sin(t * 9) ** 3; p[C.R + 2]! += 0.06 * s * w; p[C.R + 1]! += 0.05 * Math.sin(t * 27) * w; p[C.chest + 1]! += 0.08 * s * w; p[C.hipR + 1]! += 0.05 * s * w; p[C.head + 2]! += 0.08 * Math.sin(t * 2.3) * w; p[C.head]! -= 0.12 * bell(Math.sin(t * 1.7), 0.7, 0.9, 1.1, 1.2) * w; };
/** Boden klingt nach: der Schlag läuft vom Hammer durch die Arme bis in den Nacken */
const ring = (k: number): Add => (p, t, u) => { if (u < 1.08 || u > 2.2) return; const e = Math.min(1, (u - 1.08) * 14) * Math.exp(-(u - 1.08) * 3.2) * k; p[C.R + 1]! += 0.05 * Math.sin(t * 57) * e; p[C.chest]! += 0.05 * Math.sin(t * 49) * e; p[C.head]! += 0.09 * Math.sin(t * 53 + 1) * e; p[C.L + 1]! += 0.05 * Math.sin(t * 51) * e; };

// ---------------------------------------------------------------- Arnulf
const ANVIL: Omit<Key, 'u'> = { two: 1, hip: [0, -0.24, 0.02], hipR: [0.22, 0, 0], spine: [0.28, 0, 0], chest: [0.2, 0, 0], head: [-0.06, 0, 0], R: [-0.12, -0.42, 0.74], dR: [0.05, -0.42, 0.9], fR: [-0.14, 0, -0.18], fL: [0.14, 0, 0.18] };
const RAISED: Omit<Key, 'u'> = { two: 1, hip: [0, -0.1, -0.06], hipR: [0, -0.1, 0], spine: [0.04, -0.06, 0], chest: [-0.06, -0.08, 0], head: [0.24, 0.1, 0], R: [-0.16, 0.36, 0.56], dR: [-0.1, 0.9, -0.42] };
const ARNULF_INTRO = scene(2.6, [
  { u: 0, ...ANVIL }, { u: 0.11, ...RAISED }, { u: 0.18, ...ANVIL }, { u: 0.22, ...ANVIL, R: [-0.12, -0.36, 0.72], dR: [0.05, -0.3, 0.95] }, { u: 0.34, ...RAISED }, { u: 0.41, ...ANVIL, hip: [0, -0.28, 0.04] }, { u: 0.46, ...ANVIL, R: [-0.12, -0.36, 0.72], dR: [0.05, -0.32, 0.94] },
  { u: 0.56, ...ANVIL, head: [-0.5, 0.06, 0.08] },
  { u: 0.7, two: 0, hip: [0, -0.06, -0.06], hipR: [-0.14, -0.1, 0], spine: [-0.1, 0, 0.03], chest: [-0.16, 0, 0.03], head: [0.06, 0.06, 0.1], R: [-0.3, -0.6, 0.4], dR: [0, -0.9, 0.44], L: [0.34, -0.62, -0.34], dL: [0.2, -0.4, -0.8], fR: [-0.14, 0, -0.16], fL: [0.14, 0, 0.16] },
  { u: 0.86, two: 0.6, hip: [0, -0.1, 0], hipR: [0, -0.3, 0], spine: [0.08, 0, 0], chest: [0.06, 0.06, 0], head: [-0.12, 0.2, 0], R: [-0.34, 0.0, 0.34], dR: [-0.1, 0.86, -0.5], L: [0.1, -0.2, 0.5] },
], { blend: 0.02, add: (p, t) => { for (const a of [0.47, 1.07]) { const q = t - a; if (q > 0 && q < 0.5) { const e = Math.min(1, q * 40) * Math.exp(-q * 9); p[C.chest]! += 0.05 * Math.sin(q * 60) * e; p[C.head]! += 0.08 * Math.sin(q * 66) * e; p[C.R + 1]! += 0.05 * Math.sin(q * 72) * e; } } } });
/** Die Kette zerrt ihn auf die Knie; er stemmt sie mitsamt der eigenen Last hoch und haut den Hammer in den Amboss, dass alles glüht */
const ARNULF_PHASE = scene(3.2, [
  { u: 0.08, two: 0, hip: [0.05, -0.1, 0.02], hipR: [0.05, 0.3, 0.1], spine: [0.1, 0.16, 0.1], chest: [0.1, 0.24, 0.14], head: [0, 0.2, 0.2], R: [-0.6, -0.4, 0.2], dR: [-0.3, -0.6, 0.7], L: [0.6, -0.66, 0.4], dL: [0.2, -0.95, 0.1] },
  { u: 0.24, two: 0, hip: [0.02, -0.56, 0], hipR: [0.24, 0.2, 0.06], spine: [0.38, 0.1, 0.06], chest: [0.34, 0.1, 0.08], head: [0.3, 0, 0.1], R: [-0.3, -0.5, 0.6], dR: [0, -0.8, 0.6], L: [0.36, -0.9, 0.36], dL: [0, -1, 0], fR: [-0.14, 0.02, -0.46, 1.3], fL: [0.14, 0, 0.26] },
  { u: 0.36, two: 0, hip: [0.02, -0.58, 0], hipR: [0.26, 0.1, 0], spine: [0.4, 0, 0], chest: [0.34, 0, 0], head: [0.1, 0, 0], R: [-0.3, -0.46, 0.6], dR: [0, -0.8, 0.6], L: [0.3, -0.8, 0.44], dL: [0, -1, 0], fR: [-0.14, 0.02, -0.46, 1.3], fL: [0.14, 0, 0.26] },
  { u: 0.52, two: 1, hip: [0, 0.0, -0.1], hipR: [-0.14, 0, 0], spine: [-0.16, 0, 0], chest: [-0.24, 0, 0], head: [-0.2, 0, 0], jaw: 1, R: [-0.1, 0.8, 0.3], dR: [0, 0.6, -0.8], fR: [-0.16, 0, -0.2, 0.3], fL: [0.16, 0, 0.2] },
  { u: 0.58, two: 1, hip: [0, 0.02, -0.12], hipR: [-0.16, 0, 0], spine: [-0.18, 0, 0], chest: [-0.28, 0, 0], head: [-0.24, 0, 0], jaw: 1, R: [-0.1, 0.84, 0.2], dR: [0, 0.5, -0.86] },
  { u: 0.64, two: 1, hip: [0, -0.4, 0.1], hipR: [0.32, 0, 0], spine: [0.34, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0], jaw: 0.6, R: [-0.1, -0.44, 0.78], dR: [0, -0.5, 0.86], fR: [-0.18, 0, -0.3, 0.5], fL: [0.18, 0, 0.32] },
  { u: 0.78, two: 1, hip: [0, -0.36, 0.08], hipR: [0.28, 0, 0], spine: [0.32, 0, 0], chest: [0.26, 0, 0], head: [-0.7, 0, 0], jaw: 0.3, R: [-0.1, -0.44, 0.76], dR: [0, -0.46, 0.88], fR: [-0.18, 0, -0.3, 0.5], fL: [0.18, 0, 0.32] },
], { add: also((p, t) => { const w = bell(t, 0.7, 1.1, 1.5, 1.85); p[C.chest + 2]! += 0.03 * Math.sin(t * 41) * w; p[C.R + 1]! += 0.03 * Math.sin(t * 47) * w; p[C.L + 1]! += 0.05 * Math.sin(t * 43) * w; p[C.head]! += 0.04 * Math.sin(t * 37) * w; }, (p, t) => { const q = t - 2.05; if (q < 0 || q > 0.8) return; const e = Math.min(1, q * 30) * Math.exp(-q * 6); p[C.chest]! += 0.09 * Math.sin(q * 52) * e; p[C.head]! += 0.12 * Math.sin(q * 57) * e; p[C.R + 1]! += 0.06 * Math.sin(q * 63) * e; }) });
/** Stellt den Hammer auf den Kopf, setzt sich an seinem Stiel herunter und lässt die Hände in den Schoß fallen: Feierabend */
const ARNULF_DEATH = fallen(3, [
  { u: 0.08, two: 0, hip: [0.03, -0.1, -0.16], hipR: [-0.18, 0.1, 0.04], spine: [-0.14, 0.1, 0.03], chest: [-0.2, 0.1, 0.05], head: [0.3, 0, 0], R: [-0.6, -0.2, 0.4], dR: [-0.3, 0, 0.95], L: [0.7, -0.2, 0.3], fR: [-0.12, 0, -0.34, 0.2], fL: [0.12, 0.05, 0.14, -0.2], root: [0, 0, 0, 0, 0] },
  { u: 0.24, two: 0, hip: [0, -0.16, 0], hipR: [0.16, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0], R: [-0.12, -0.3, 0.68], dR: [0, -0.97, 0.2], L: [0.2, -0.4, 0.6], fR: [-0.14, 0, -0.2, 0.1], fL: [0.14, 0, 0.2] },
  { u: 0.42, two: 0, hip: [0, -0.5, -0.06], hipR: [0.14, 0, 0], spine: [0.26, 0, 0], chest: [0.24, 0, 0], head: [0.26, 0, 0], R: [-0.12, -0.02, 0.66], dR: [0, -0.97, 0.22], L: [0.24, -0.5, 0.5], fR: [-0.16, 0.02, -0.42, 1.3], fL: [0.16, 0, 0.2, 0.2] },
  { u: 0.58, two: 0, hip: [0, -0.78, -0.14], hipR: [-0.06, 0, 0], spine: [0.18, 0, 0], chest: [0.16, 0, 0], head: [0.1, 0, 0.04], R: [-0.2, 0.14, 0.62], dR: [0, -0.97, 0.24], L: [0.3, -0.6, 0.4], fR: [-0.1, 0.02, -0.4, 1.35], fL: [0.1, 0.02, -0.34, 1.3] },
  { u: 0.74, two: 0, hip: [0, -0.8, -0.14], hipR: [-0.1, 0, 0.02], spine: [0.1, 0, 0.02], chest: [0.06, 0, 0.02], head: [-0.24, 0, 0.06], R: [-0.24, 0.1, 0.62], dR: [0, -0.97, 0.24], L: [0.16, -0.66, 0.4], fR: [-0.1, 0.02, -0.4, 1.35], fL: [0.1, 0.02, -0.34, 1.3] },
  { u: 1, two: 0, hip: [0, -0.8, -0.14], hipR: [-0.04, 0, 0.02], spine: [0.26, 0, 0.04], chest: [0.28, 0, 0.05], head: [0.5, 0, 0.1], R: [-0.26, 0.0, 0.6], dR: [0, -0.96, 0.28], L: [0.12, -0.74, 0.36], fR: [-0.1, 0.02, -0.4, 1.35], fL: [0.1, 0.02, -0.34, 1.3] },
]);
/** An der Kette: greift um, legt sie sich über den Arm, lehnt sich mit allem, was er wiegt, zurück – und reißt */
const TUG = (k: number): Key[] => seen([
  { u: 0.3, two: 0, hip: [0.02, -0.2, 0.08], hipR: [0.2, 0.3, 0], spine: [0.2, 0.14, 0], chest: [0.14, 0.2, 0], head: [-0.2, -0.3, 0], R: [-0.5, -0.6, 0.0], dR: [-0.3, -0.7, -0.5], L: [0.1, -0.4, 0.8], dL: [0, -0.2, 1], fR: [-0.14, 0, -0.16], fL: [0.14, 0, 0.26] },
  { u: 0.56, hip: [0, -0.24, 0], hipR: [0.06, 0.1, 0], spine: [0.06, 0, 0], chest: [0, -0.06, 0], head: [-0.1, 0, 0], R: [-0.02, -0.34, 0.74], dR: [-0.6, 0.6, 0.4], L: [0.16, -0.24, 0.6], dL: [0, 0, 1] },
  { u: 0.86, hip: [0, -0.28 - 0.06 * k, 0.12], hipR: [0.26, 0.1, 0], spine: [0.22, 0, 0], chest: [0.16, 0, 0], head: [-0.4, 0, 0], R: [-0.06, -0.24, 0.86], dR: [-0.6, 0.6, 0.4], L: [0.14, -0.2, 0.86], dL: [0, 0, 1], fR: [-0.16, 0, -0.1], fL: [0.16, 0, 0.36, -0.2] },
  { u: 1.06, hip: [0, -0.4, -0.3 * k], hipR: [-0.36, -0.2, 0], spine: [-0.2, -0.12, 0], chest: [-0.24, -0.16, 0], head: [0.3, 0.2, 0], jaw: 1, R: [-0.24, -0.3, 0.34], dR: [-0.7, 0.6, 0.2], L: [0.2, -0.3, 0.4], dL: [0, 0.2, 1], fR: [-0.18, 0, -0.34, 0.1], fL: [0.18, 0, 0.36, -0.4] },
  { u: 1.6, hip: [0, -0.46, -0.32 * k], hipR: [-0.4, -0.24, 0], spine: [-0.2, -0.14, 0], chest: [-0.24, -0.16, 0], head: [0.36, 0.2, 0], jaw: 0.7, R: [-0.26, -0.34, 0.3], L: [0.22, -0.34, 0.36], fR: [-0.18, 0, -0.36, 0.1], fL: [0.18, 0, 0.36, -0.4] },
  { u: 2.2, hip: [0, -0.24, -0.08], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0], jaw: 0.3, R: [-0.4, -0.66, 0.3], dR: [-0.2, -0.6, 0.7], L: [0.34, -0.7, 0.36], dL: [0, -0.6, 0.8] },
]);
/** Der Boden klingt: ein ganzes Windrad mit dem Hammer, dann fällt er mit ihm aufs Knie */
const RINGS: Key[] = seen([
  { u: 0.26, two: 1, hip: [0.02, -0.24, 0.06], hipR: [0.2, 0.2, 0], spine: [0.22, 0.1, 0], chest: [0.16, 0.12, 0], head: [-0.2, -0.1, 0], R: [-0.1, -0.7, 0.5], dR: [0.2, -0.9, 0.3] },
  { u: 0.46, hip: [-0.02, -0.2, -0.04], hipR: [0.04, -0.4, 0], spine: [0.02, -0.2, 0], chest: [0, -0.24, 0], head: [0, 0.4, 0], R: [-0.66, -0.3, 0], dR: [-0.7, -0.4, -0.6] },
  { u: 0.66, hip: [0, 0, -0.1], hipR: [-0.12, -0.2, 0], spine: [-0.14, -0.1, 0], chest: [-0.2, -0.1, 0], head: [0.2, 0.2, 0], R: [-0.24, 0.8, 0.1], dR: [-0.2, 0.6, -0.8], fR: [-0.14, 0, -0.2, 0.4], fL: [0.14, 0.06, 0.16] },
  { u: 0.86, hip: [0, 0.06, -0.12], hipR: [-0.18, 0, 0], spine: [-0.2, 0, 0], chest: [-0.28, 0, 0], head: [0.3, 0, 0], R: [-0.08, 0.86, 0.2], dR: [0, 0.4, -0.92], fR: [-0.14, 0, -0.2, 0.5], fL: [0.14, 0.16, 0.22, -0.1] },
  { u: 1.06, two: 1, hip: [0, -0.52, 0.08], hipR: [0.34, 0, 0], spine: [0.32, 0, 0], chest: [0.24, 0, 0], head: [-0.5, 0, 0], R: [-0.08, -0.34, 0.8], dR: [0, -0.5, 0.86], fR: [-0.18, 0.02, -0.46, 1.3], fL: [0.18, 0, 0.36] },
  { u: 1.5, hip: [0, -0.56, 0.06], hipR: [0.36, 0, 0], spine: [0.34, 0, 0], chest: [0.26, 0, 0], head: [-0.3, 0, 0], R: [-0.08, -0.34, 0.78], dR: [0, -0.46, 0.88], fR: [-0.18, 0.02, -0.46, 1.3], fL: [0.18, 0, 0.36] },
  { u: 2.3, hip: [0, -0.3, 0], hipR: [0.16, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.1, 0, 0], R: [-0.16, -0.5, 0.6], dR: [0.1, -0.5, 0.86], fR: [-0.16, 0, -0.3, 0.5], fL: [0.16, 0, 0.24] },
]);

// ---------------------------------------------------------------- Frauke
const TAP: Omit<Key, 'u'> = { two: 0, hip: [0, -0.14, 0.04], hipR: [0.14, 0.1, 0], spine: [0.18, 0.06, 0], chest: [0.12, 0.1, 0], head: [0.04, -0.1, 0], R: [-0.1, -0.36, 0.8], dR: [0.1, -0.34, 0.94], L: [0.36, -0.5, 0.5], fR: [-0.1, 0, -0.2], fL: [0.1, 0, 0.18] }, UP: Omit<Key, 'u'> = { two: 0, hip: [0, -0.06, 0], hipR: [0.04, -0.1, 0], spine: [0.08, -0.06, 0], chest: [0.02, -0.1, 0], head: [0.14, 0.1, 0], R: [-0.3, 0.16, 0.6], dR: [-0.1, 0.9, 0.3], L: [0.4, -0.46, 0.44] };
/** Drei schnelle Schläge im Takt, der Hammer springt ihr aus der Hand, dreht sich, landet auf der Schulter; mit dem Kinn fordert sie auf */
const FRAUKE_INTRO = scene(2.6, [
  { u: 0, ...TAP }, { u: 0.06, ...UP }, { u: 0.11, ...TAP }, { u: 0.18, ...UP }, { u: 0.23, ...TAP }, { u: 0.31, ...UP }, { u: 0.36, ...TAP, hip: [0, -0.2, 0.06] }, { u: 0.42, ...TAP, head: [-0.3, 0.1, 0.1] },
  { u: 0.52, two: 0, hip: [0.04, -0.02, -0.02], hipR: [-0.04, 0.2, 0.05], spine: [-0.04, 0.1, 0.04], chest: [-0.08, 0.14, 0.06], head: [-0.2, -0.2, 0.1], R: [-0.4, 0.5, 0.5], dR: [-0.7, 0.2, 0.6], L: [0.5, -0.2, 0.3], fR: [-0.08, 0, -0.18, 0.3], fL: [0.08, 0, 0.14] },
  { u: 0.59, R: [-0.4, 0.56, 0.46], dR: [-0.4, -0.7, -0.5] }, { u: 0.66, two: 0, hip: [0.05, -0.05, 0], hipR: [0, -0.2, 0.06], spine: [0, -0.06, 0.04], chest: [-0.04, -0.06, 0.06], head: [-0.1, 0.16, 0.14], R: [-0.4, 0.24, 0.3], dR: [-0.3, 0.6, -0.76], L: [0.44, -0.6, 0.1], dL: [0, -0.8, 0.4] },
  { u: 0.8, two: 0, hip: [0.06, -0.06, 0], hipR: [0, -0.24, 0.06], spine: [0, -0.06, 0.04], chest: [-0.06, -0.08, 0.06], head: [-0.34, 0.22, 0.1], R: [-0.4, 0.2, 0.3], dR: [-0.3, 0.6, -0.76], L: [0.42, -0.62, 0.08], dL: [0, -0.8, 0.4], fR: [-0.1, 0, -0.16], fL: [0.12, 0, 0.18] },
], { blend: 0.02 });
/** Reißt an der Fessel, bis sie glüht, wirbelt mit ihr und dem Hammer einmal herum und schlägt den Boden an */
const FRAUKE_PHASE = scene(3.2, [
  { u: 0.1, two: 0, hip: [-0.04, -0.2, -0.1], hipR: [-0.1, 0.3, 0], spine: [-0.06, 0.16, 0], chest: [-0.1, 0.2, 0], head: [0, -0.4, 0], R: [-0.5, -0.4, 0.2], dR: [-0.3, 0.6, 0.7], L: [0.34, -0.3, 0.7], dL: [0, -0.2, 1], fR: [-0.12, 0, -0.3], fL: [0.12, 0, 0.26, -0.2] },
  { u: 0.2, two: 0, hip: [0, -0.26, 0.04], hipR: [0.14, 0.4, 0], spine: [0.14, 0.2, 0], chest: [0.1, 0.3, 0], head: [-0.2, -0.5, 0], L: [0.24, -0.4, 0.86], R: [-0.5, -0.4, 0.2], dR: [-0.3, 0.6, 0.7] }, { u: 0.3, two: 0, hip: [-0.04, -0.24, -0.2], hipR: [-0.24, -0.1, 0], spine: [-0.14, -0.1, 0], chest: [-0.2, -0.1, 0], head: [0.1, 0, 0], jaw: 0.8, L: [0.5, -0.1, 0.3], R: [-0.6, -0.2, 0.2], dR: [-0.4, 0.7, 0.5], root: [0, 0, 0, 0, 0] },
  { u: 0.4, two: 0, hip: [0, -0.24, 0], hipR: [0, -0.5, 0], spine: [0, -0.2, 0], chest: [0, -0.3, 0], head: [0, 0.6, 0], R: [-0.8, -0.1, 0.2], dR: [-0.95, 0.1, -0.2], L: [0.8, -0.1, 0.2], dL: [0.9, 0, 0.2], root: [-0.4, 0, 0, 0, 0], fR: [-0.14, 0, -0.1], fL: [0.14, 0, 0.1] },
  { u: 0.48, two: 0, hip: [0, -0.18, 0], R: [-0.88, 0, 0.3], L: [0.86, 0, 0.3], root: [2.4, 0, 0, 0.04, 0], fR: [-0.1, 0.1, -0.1, 0.5], fL: [0.14, 0, 0.1] }, { u: 0.55, two: 0, hip: [0, -0.1, -0.04], hipR: [-0.1, -0.2, 0], spine: [-0.1, 0, 0], chest: [-0.2, 0, 0], head: [0.1, 0.1, 0], R: [-0.3, 0.8, 0.2], dR: [-0.1, 0.6, -0.8], L: [0.3, 0.76, 0.24], root: [5.9, 0, 0, 0.1, 0], fR: [-0.1, 0.1, -0.2, 0.7], fL: [0.12, 0.08, 0.1, 0.4] },
  { u: 0.61, two: 1, hip: [0, -0.42, 0.12], hipR: [0.3, 0.1, 0], spine: [0.3, 0, 0], chest: [0.22, 0, 0], head: [-0.5, 0, 0], jaw: 1, R: [-0.08, -0.42, 0.82], dR: [0, -0.5, 0.86], root: [6.283, 0, 0, 0, 0], fR: [-0.16, 0, -0.36, 0.7], fL: [0.16, 0, 0.36] },
  { u: 0.76, two: 1, hip: [0, -0.38, 0.1], hipR: [0.26, 0.1, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.66, 0, 0], jaw: 0.4, R: [-0.08, -0.42, 0.8], dR: [0, -0.46, 0.88], root: [6.283, 0, 0, 0, 0], fR: [-0.16, 0, -0.36, 0.7], fL: [0.16, 0, 0.36] }, { u: 1, root: [6.283, 0, 0, 0, 0] },
]);
/** Der Hammer entgleitet ihr; sie greift nach der Fessel, die nicht mehr glüht, sinkt auf die Fersen und atmet aus */
const FRAUKE_DEATH = fallen(2.7, [
  { u: 0.08, two: 0, hip: [0.04, -0.08, -0.18], hipR: [-0.2, 0.2, 0.05], spine: [-0.2, 0.1, 0.04], chest: [-0.28, 0.16, 0.06], head: [0.36, 0, 0.1], R: [-0.8, 0.1, 0.2], dR: [-0.7, 0.4, 0.5], L: [0.8, 0.2, 0.2], fR: [-0.1, 0, -0.38, 0.3], fL: [0.1, 0.08, 0.16, -0.3], root: [0, 0, 0, 0, 0] },
  { u: 0.26, two: 0, hip: [0, -0.42, -0.02], hipR: [0.16, 0.2, 0], spine: [0.28, 0.1, 0], chest: [0.22, 0.1, 0], head: [0.2, 0, 0], R: [-0.56, -0.76, 0.3], dR: [-0.5, -0.5, 0.7], L: [0.4, -0.6, 0.4], fR: [-0.12, 0.02, -0.44, 1.3], fL: [0.12, 0, 0.2] },
  { u: 0.44, two: 0, hip: [0, -0.7, -0.1], hipR: [0.02, 0.1, 0], spine: [0.24, 0.06, 0], chest: [0.2, 0.06, 0], head: [0.3, -0.2, 0], R: [-0.5, -0.86, 0.2], dR: [-0.5, -0.3, 0.8], L: [0.06, -0.44, 0.56], dL: [-0.4, 0.2, 0.9], fR: [-0.1, 0.02, -0.42, 1.4], fL: [0.1, 0.02, -0.36, 1.35] },
  { u: 0.62, two: 0, hip: [0, -0.72, -0.12], hipR: [-0.02, 0, 0], spine: [0.22, 0, 0], chest: [0.2, 0, 0], head: [0.36, -0.1, 0.04], R: [-0.1, -0.5, 0.56], dR: [-0.6, -0.5, 0.6], L: [0.06, -0.4, 0.54], dL: [-0.4, 0.2, 0.9] },
  { u: 0.78, two: 0, hip: [0, -0.7, -0.14], hipR: [-0.12, 0, 0], spine: [-0.02, 0, 0], chest: [-0.1, 0, 0], head: [-0.4, 0, 0.06], R: [-0.4, -0.8, 0.2], dR: [-0.4, -0.5, 0.76], L: [0.36, -0.8, 0.2] },
  { u: 1, two: 0, hip: [0, -0.74, -0.12], hipR: [0, 0, 0.03], spine: [0.24, 0, 0.04], chest: [0.24, 0, 0.05], head: [0.46, 0.1, 0.14], R: [-0.34, -0.84, 0.3], dR: [-0.4, -0.5, 0.76], L: [0.3, -0.84, 0.3], fR: [-0.1, 0.02, -0.42, 1.4], fL: [0.1, 0.02, -0.36, 1.35] },
]);
/** Glühende Ketten: zieht den Hammerkopf im Bogen über den Boden, zwei Bahnen, Funken voraus */
const LANES: Key[] = seen([
  { u: 0.4, two: 1, hip: [0.05, -0.2, 0], hipR: [0.06, 0.5, 0], spine: [0.1, 0.24, 0], chest: [0.06, 0.34, 0], head: [-0.1, -0.7, 0], R: [0.3, -0.5, 0.5], dR: [0.8, -0.5, 0.2], fR: [-0.12, 0, -0.1], fL: [0.12, 0, 0.16] },
  { u: 0.86, hip: [-0.06, -0.3, -0.1], hipR: [0.06, -0.6, 0], spine: [0.1, -0.3, 0], chest: [0.06, -0.44, 0], head: [-0.1, 1, 0], R: [-0.74, -0.5, 0], dR: [-0.8, -0.4, -0.4], fR: [-0.14, 0, -0.3, 0.2], fL: [0.14, 0.05, 0.14, -0.2] },
  { u: 1.06, hip: [0, -0.4, 0.14], hipR: [0.3, 0.1, 0], spine: [0.26, 0.06, 0], chest: [0.18, 0.1, 0], head: [-0.4, -0.1, 0], R: [-0.14, -0.5, 0.8], dR: [0, -0.4, 0.92], fR: [-0.14, 0, -0.44, 0.8], fL: [0.14, 0, 0.4] },
  { u: 1.4, hip: [0.06, -0.34, 0.12], hipR: [0.22, 0.6, 0], spine: [0.2, 0.3, 0], chest: [0.12, 0.44, 0], head: [-0.3, -0.8, 0], R: [0.44, -0.3, 0.6], dR: [0.9, 0, 0.4], fR: [-0.14, 0, -0.44, 0.9], fL: [0.14, 0, 0.4] },
  { u: 2.2, hip: [0.02, -0.16, 0.02], hipR: [0.06, 0.1, 0], spine: [0.1, 0.1, 0], chest: [0.06, 0.1, 0], R: [0, -0.4, 0.6], dR: [0.5, 0.6, 0.5], fR: [-0.12, 0, -0.26, 0.3], fL: [0.12, 0, 0.22] },
]);

// ---------------------------------------------------------------- Flickgeselle
/** Panzerblech anschweißen: hält die Naht mit der Linken, drückt mit dem Schlüssel, dreht den Kopf vom Licht weg; dann ein Klaps, sitzt */
const WELD: Key[] = seen([
  { u: 0.3, hip: [0, -0.2, 0.04], hipR: [0.12, 0.1, 0], spine: [0.24, 0, 0], chest: [0.18, 0, 0], head: [0, 0.1, 0.1], R: [-0.2, -0.2, 0.66], dR: [0.3, 0, 0.95], L: [0.24, -0.16, 0.7], dL: [-0.3, 0.6, 0.7], fR: [-0.1, 0, -0.2], fL: [0.1, 0, 0.24] },
  { u: 0.86, hip: [0, -0.26, 0.08], hipR: [0.16, 0.1, 0], spine: [0.28, 0, 0], chest: [0.2, 0, 0], head: [0, 0.6, 0.2], R: [-0.16, -0.14, 0.76], dR: [0.3, 0, 0.95], L: [0.26, -0.06, 0.74], dL: [-0.3, 0.6, 0.7] },
  { u: 1.06, hip: [0, -0.16, 0.14], hipR: [0.1, 0.24, 0], spine: [0.16, 0.1, 0], chest: [0.1, 0.16, 0], head: [-0.2, -0.1, 0], R: [-0.4, 0.3, 0.4], dR: [-0.2, 0.9, 0.3], L: [0.2, 0.0, 0.9], dL: [0, 0.6, 0.8], fR: [-0.1, 0, -0.3, 0.4], fL: [0.1, 0, 0.32] },
  { u: 1.7, hip: [0, -0.1, 0.06], spine: [0.06, 0, 0], chest: [0, 0, 0], head: [-0.2, 0, 0.1], R: [-0.4, 0.1, 0.4], dR: [-0.3, 0.9, 0.2], L: [0.4, -0.2, 0.6] },
]);

export const CHAIN_LIFE: Record<string, Life> = {
  // Kriecher: hat keine Beine, spannt sich wie eine Feder
  link_crawler: { tense: 0.8, wind: { dash: heft(1.6), sweep: also(swing(1.3), tow(1, 9)) } },
  link_mender: { usual: 0.8, wind: { throw: swing(1), sweep: swing(1), channel: sparks(1.3, 0.3, 2.3), mender_weld: sparks(0.8, 0.3, 0.97) }, moves: { mender_weld: { k: WELD, o: { strike: true, heft: 0.3, fullBody: true, blend: 0.18 } } } },
  chain_daughter: {
    tense: 0.7, wind: { sweep: swing(1), slam: heft(0.9), throw: swing(0.9), dash: scrape(1.1), wk_lanes: tow(0.5, 7), wk_tug: also(draw(0.4), brace(0.6, 1.15, 1.95, 7)) },
    clips: { stagger: stumble(false, 0.25), death: FRAUKE_DEATH }, moves: { intro: FRAUKE_INTRO, phase: FRAUKE_PHASE, wk_lanes: { k: LANES, o: { strike: true, heft: 0.7, fullBody: true, blend: 0.16, follow: 0.18 } }, wk_tug: { k: TUG(0.9), o: { strike: true, heft: 0.6, fullBody: true, blend: 0.18 } } },
    stagger: reelAs('shake', 1), fall: 0.8,
  },
  chain_father: {
    tense: 1, wind: { slam: heft(1.3), sweep: also(swing(1), tow(0.9, 4.6)), spin: swing(1.3), throw: also(swing(1), tow(0.6, 4.6)), roar: inhale(1), ar_rings: ring(1.2), ar_tug: brace(0.8, 1.15, 1.95, 5) },
    clips: { stagger: stumble(true, 0.15, 0.04), death: ARNULF_DEATH }, moves: { intro: ARNULF_INTRO, phase: ARNULF_PHASE, ar_rings: { k: RINGS, o: { strike: true, heft: 1, fullBody: true, blend: 0.18, swing: 0.13, follow: 0.12 } }, ar_tug: { k: TUG(1.1), o: { strike: true, heft: 0.8, fullBody: true, blend: 0.2 } } },
    stagger: reelAs('rise', 1), fall: 1.3,
  },
};
