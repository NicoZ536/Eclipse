/**
 * Leben der Unterstadt. Die Leute hier unten sehen nichts mehr: Sie tasten, lauschen, erschrecken und fahren dann auf das Geräusch los. Wenzel ruft, damit ihm jemand zuhört; Osric hält eine Tür zu, vor der er sich fürchtet.
 */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { bell, cast, draw, fallen, flit, heft, inhale, reelAs, scene, stumble, swing, tow, type Life } from './life_kit';
import { seen } from './wardens_a_kit';

/** Tasten: beide Hände suchen getrennt in der Luft, der Kopf horcht, statt zu blicken */
const grope = (k: number): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.04, 0.2, 0.6, 0.82) * k, s = Math.sin(u * 15), c = Math.sin(u * 11 + 1); p[C.R]! += 0.24 * s * w; p[C.R + 1]! += 0.16 * c * w; p[C.L]! += 0.22 * c * w; p[C.L + 1]! -= 0.16 * s * w; p[C.head + 2]! += 0.24 * Math.sin(u * 9) * w; p[C.head + 1]! += 0.2 * c * w; p[C.chest + 1]! += 0.1 * s * w; p[C.hip]! += 0.03 * c * w; };
/** Glocken am Joch: das Schwingen baut sich von selbst auf, der Träger hängt daran */
const peal = (k: number): Add => (p, _t, u) => { if (u > 1) return; const w = bell(u, 0.05, 0.7, 0.9, 0.985) * (0.3 + 0.8 * u) * k, s = Math.sin(u * 19); p[C.hip]! += 0.08 * s * w; p[C.hipR + 2]! += 0.1 * s * w; p[C.chest + 2]! += 0.22 * Math.sin(u * 19 - 0.5) * w; p[C.chest + 1]! += 0.18 * s * w; p[C.head + 2]! -= 0.16 * Math.sin(u * 19 - 0.8) * w; p[C.hip + 1]! -= 0.05 * Math.abs(s) * w; };

/** „Da sind sie!“: drückt das Ohr an die Wand, hebt die Hand – still! –, erstarrt; dann fährt er herum und zeigt schreiend auf euch */
const SHRIEK: Key[] = seen([
  { u: 0.2, hip: [0.1, -0.1, 0], hipR: [0.04, 0.5, 0.12], spine: [0.1, 0.2, 0.14], chest: [0.1, 0.2, 0.16], head: [0.06, -0.2, 0.44], R: [-0.3, -0.5, 0.36], L: [0.24, 0.2, 0.16], dL: [0.95, 0.3, 0.2], fR: [-0.06, 0, -0.1], fL: [0.1, 0, 0.1] },
  { u: 0.42, hip: [0.12, -0.14, 0.02], hipR: [0.06, 0.56, 0.14], spine: [0.12, 0.2, 0.16], chest: [0.12, 0.22, 0.18], head: [0.1, -0.3, 0.5], R: [-0.34, 0.1, 0.5], dR: [0, 1, 0.1], L: [0.24, 0.24, 0.14], dL: [0.95, 0.3, 0.2] },
  { u: 0.78, hip: [0.12, -0.15, 0.02], hipR: [0.06, 0.56, 0.14], spine: [0.12, 0.2, 0.16], chest: [0.12, 0.22, 0.18], head: [0.1, -0.34, 0.5], R: [-0.34, 0.14, 0.5], dR: [0, 1, 0.1], L: [0.24, 0.24, 0.14], dL: [0.95, 0.3, 0.2] },
  { u: 0.92, hip: [0, -0.24, -0.08], hipR: [0.1, 0.1, 0], spine: [0.16, 0, 0], chest: [0.1, 0, 0], head: [-0.1, 0, 0.1], jaw: 0.4, R: [-0.6, 0, 0], L: [0.5, 0, 0.2] },
  { u: 1.06, hip: [0, 0.0, 0.14], hipR: [-0.04, 0.24, 0], spine: [-0.1, 0.14, 0], chest: [-0.2, 0.2, 0], head: [-0.3, -0.2, 0], jaw: 1, R: [-0.02, 0.12, 0.98], dR: [0, 0.1, 1], L: [0.5, 0.36, 0.3], dL: [0.4, 0.8, 0.4], fR: [-0.06, 0, -0.26, 0.5], fL: [0.06, 0, 0.3] },
  { u: 1.8, hip: [0, 0.0, 0.12], hipR: [-0.06, 0.2, 0], spine: [-0.12, 0.12, 0], chest: [-0.24, 0.18, 0], head: [-0.36, -0.16, 0], jaw: 1, R: [-0.04, 0.16, 0.96], dR: [0, 0.1, 1], L: [0.5, 0.4, 0.26], fR: [-0.06, 0, -0.26, 0.5], fL: [0.06, 0, 0.3] },
  { u: 2.4, hip: [0, -0.08, 0.02], head: [0, 0, 0.2], jaw: 0.2 },
]);
/** Festklammern: die Arme schließen sich, er zieht sich mit dem ganzen Gewicht heran und lässt nicht los */
const CLUTCH: Key[] = seen([
  { u: 0.4, hip: [0, -0.2, -0.06], hipR: [0.2, 0.1, 0], spine: [0.24, 0, 0], chest: [0.16, 0, 0], head: [-0.2, 0.2, 0.2], R: [-0.4, -0.1, 0.7], dR: [0.2, 0.2, 1], L: [0.4, 0.0, 0.7], dL: [-0.2, 0.2, 1] },
  { u: 0.86, hip: [0, -0.32, -0.2], hipR: [0.12, 0, 0], spine: [0.16, 0, 0], chest: [0.02, 0, 0], head: [-0.1, 0, 0.16], R: [-0.86, 0.3, 0.1], dR: [-0.2, 0.5, 0.8], L: [0.88, 0.34, 0.1], dL: [0.2, 0.5, 0.8], fR: [-0.08, 0, -0.32, 0.3], fL: [0.08, 0.05, 0.1, -0.2] },
  { u: 1.06, hip: [0, -0.24, 0.26], hipR: [0.34, 0, 0], spine: [0.3, 0, 0], chest: [0.22, 0, 0], head: [-0.5, 0.2, 0], jaw: 0.6, R: [-0.1, -0.2, 0.94], dR: [0.7, -0.2, 0.7], L: [0.12, -0.14, 0.94], dL: [-0.7, -0.2, 0.7], fR: [-0.08, 0, -0.46, 0.8], fL: [0.08, 0, 0.44] },
  { u: 1.4, hip: [0, -0.42, 0.2], hipR: [0.3, 0.06, 0], spine: [0.4, 0, 0], chest: [0.36, 0, 0], head: [-0.3, 0.5, 0.2], R: [0.1, -0.34, 0.5], dR: [0.9, 0, 0.4], L: [-0.08, -0.3, 0.52], dL: [-0.9, 0, 0.4], fR: [-0.1, 0.02, -0.46, 1.1], fL: [0.08, 0, 0.36] },
  { u: 1.9, hip: [0, -0.44, 0.14], hipR: [0.3, -0.06, 0], spine: [0.42, 0, 0], chest: [0.38, 0, 0], head: [-0.2, 0.44, 0.24], R: [0.12, -0.36, 0.46], dR: [0.9, 0, 0.4], L: [-0.08, -0.32, 0.48], dL: [-0.9, 0, 0.4], fR: [-0.1, 0.02, -0.46, 1.1], fL: [0.08, 0, 0.34] },
  { u: 2.5, hip: [0, -0.16, 0], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0] },
]);

// ---------------------------------------------------------------- Wenzel
/** Pflanzt den Stab auf, verneigt sich mit weitem Schwung vor einem Publikum, das keiner mehr sieht, liest vor und horcht auf Applaus */
const WENZEL_INTRO = scene(2.6, [
  { u: 0, two: 0, hip: [0, -0.02, -0.02], hipR: [-0.06, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [-0.2, 0.3, 0], R: [-0.44, 0.1, 0.36], dR: [0, 1, 0.1], L: [0.4, -0.5, 0.3], dL: [-0.4, 0.2, 0.8], fR: [-0.13, 0, -0.1], fL: [0.13, 0, 0.14] },
  { u: 0.12, hip: [0, -0.1, 0.02], R: [-0.44, -0.3, 0.44], dR: [0, 1, 0.1], chest: [0.04, 0, 0], spine: [0.04, 0, 0], head: [-0.1, 0.1, 0] },
  { u: 0.24, two: 0, hip: [0.02, 0, -0.02], hipR: [-0.04, 0.2, 0], spine: [-0.06, 0.1, 0], chest: [-0.1, 0.14, 0], head: [-0.2, -0.1, 0], R: [-0.44, -0.24, 0.42], dR: [0, 1, 0.1], L: [0.7, 0.4, 0.2], dL: [0.4, 0.8, 0.3] },
  { u: 0.4, two: 0, hip: [0, -0.2, -0.14], hipR: [0.4, -0.1, 0], spine: [0.4, -0.06, 0], chest: [0.3, -0.1, 0], head: [0.2, 0, 0], R: [-0.44, -0.14, 0.5], dR: [0, 1, 0.1], L: [0.1, -0.6, 0.4], dL: [-0.9, -0.2, 0.3], fR: [-0.13, 0, -0.3, 0.2], fL: [0.13, 0, 0.26, -0.1] },
  { u: 0.56, two: 0, hip: [0, 0.02, 0.02], hipR: [-0.06, 0, 0], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [0.1, 0.1, 0], jaw: 0.4, R: [-0.46, -0.2, 0.4], dR: [0, 1, 0.1], L: [0.1, 0.02, 0.6], dL: [-0.8, 0.4, 0.4] },
  { u: 0.78, two: 0, hip: [0, 0.03, 0.02], hipR: [-0.08, 0, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0, 0], head: [-0.1, -0.2, 0], jaw: 1, R: [-0.46, -0.1, 0.4], dR: [0, 1, 0.1], L: [0.16, 0.1, 0.58], dL: [-0.8, 0.4, 0.4] },
  { u: 0.9, two: 0, hip: [0.03, 0, 0], hipR: [0, 0.2, 0.04], spine: [0, 0.1, 0.06], chest: [0, 0.14, 0.08], head: [0, 0.2, 0.34], jaw: 0, L: [0.24, 0.26, 0.2], dL: [0.3, 0.9, 0.2], R: [-0.44, -0.3, 0.4], dR: [0, 1, 0.1] },
], { blend: 0.02, add: (p, t) => { const w = bell(t, 1.4, 1.6, 2, 2.2); p[C.jaw]! -= 0.5 * w * (0.5 + 0.5 * Math.sin(t * 22)); p[C.head]! += 0.05 * Math.sin(t * 11) * w; } });
/** Niemand antwortet. Er rüttelt an seiner Glocke, immer schneller, und schreit sie in den Keller hinaus, bis der Putz fällt */
const WENZEL_PHASE = scene(3.2, [
  { u: 0.1, two: 0, hip: [0.03, -0.06, -0.04], hipR: [0, 0.3, 0.05], spine: [0.04, 0.14, 0.06], chest: [0.04, 0.2, 0.1], head: [0, 0.3, 0.4], jaw: 0, R: [-0.44, -0.3, 0.4], dR: [0, 1, 0.1], L: [0.26, 0.3, 0.16], dL: [0.3, 0.9, 0.2] },
  { u: 0.24, two: 0, hip: [0, -0.16, 0], hipR: [0.14, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.36, 0, 0], L: [0.2, -0.7, 0.3], dL: [0, -0.8, 0.6], R: [-0.4, -0.5, 0.4], dR: [-0.1, 0.96, 0.25] },
  { u: 0.36, two: 1, hip: [0, -0.2, -0.04], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [-0.06, 0, 0], head: [-0.1, 0, 0], jaw: 0.4, R: [-0.1, 0.2, 0.6], dR: [0, 0.98, 0.2], fR: [-0.16, 0, -0.16], fL: [0.16, 0, 0.18] },
  { u: 0.7, two: 1, hip: [0, 0.03, 0], hipR: [-0.1, 0, 0], spine: [-0.18, 0, 0], chest: [-0.28, 0, 0], head: [-0.4, 0, 0], jaw: 1, R: [-0.1, 0.6, 0.46], dR: [0, 0.98, 0], fR: [-0.18, 0, -0.16, 0.3], fL: [0.18, 0, 0.18, 0.3] },
  { u: 0.8, two: 1, hip: [0, -0.3, 0.08], hipR: [0.26, 0, 0], spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [-0.4, 0, 0], jaw: 0.8, R: [-0.1, -0.3, 0.76], dR: [0, 0.6, 0.8], fR: [-0.18, 0, -0.26, 0.4], fL: [0.18, 0, 0.3] },
], { add: (p, t) => { const w = bell(t, 1.05, 1.4, 2.2, 2.4), f = 14 + 5 * Math.max(0, t - 1.1), s = Math.sin(t * f * 0.9); p[C.R]! += 0.16 * s * w; p[C.dR]! += 0.4 * s * w; p[C.chest + 1]! += 0.12 * s * w; p[C.hip]! += 0.04 * s * w; p[C.head + 2]! += 0.08 * Math.sin(t * 17) * w; } });
/** Lässt die Glocke sinken, hält sie am Klöppel fest, damit sie nicht mehr läutet, und wird zum ersten Mal still */
const WENZEL_DEATH = fallen(3, [
  { u: 0.08, two: 0, hip: [0.03, -0.08, -0.18], hipR: [-0.2, 0.1, 0.05], spine: [-0.18, 0.1, 0.04], chest: [-0.26, 0.1, 0.06], head: [0.3, 0, 0], jaw: 1, R: [-0.7, 0.2, 0.2], dR: [-0.5, 0.8, 0.3], L: [0.8, 0.3, 0.2], fR: [-0.12, 0, -0.36, 0.3], fL: [0.12, 0.08, 0.16, -0.3] },
  { u: 0.26, two: 0, hip: [0, -0.4, 0], hipR: [0.16, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0, 0, 0], jaw: 0.5, R: [-0.3, -0.16, 0.6], dR: [0, 0.96, 0.28], L: [0.3, -0.5, 0.5], fR: [-0.14, 0.02, -0.44, 1.3], fL: [0.14, 0, 0.22] },
  { u: 0.42, two: 0, hip: [0, -0.46, 0], hipR: [0.1, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [-0.3, 0.1, 0], jaw: 0.6, R: [-0.3, -0.1, 0.6], dR: [0, 0.96, 0.28], L: [0.4, 0.2, 0.5], dL: [0.2, 0.8, 0.5] },
  { u: 0.56, two: 0, hip: [0, -0.5, 0], hipR: [0.16, 0, 0], spine: [0.26, 0, 0], chest: [0.24, 0, 0], head: [0.1, 0, 0], jaw: 0.1, R: [-0.24, -0.2, 0.6], dR: [0.3, 0.7, 0.64], L: [0.02, 0.0, 0.7], dL: [-0.6, 0.6, 0.5] },
  { u: 0.74, two: 0, hip: [0, -0.74, -0.08], hipR: [0.08, 0, 0], spine: [0.32, 0, 0], chest: [0.3, 0, 0], head: [0.34, 0, 0.06], jaw: 0, R: [-0.24, -0.4, 0.56], dR: [0.4, 0.3, 0.86], L: [0.0, -0.3, 0.6], dL: [-0.7, 0, 0.7], fR: [-0.1, 0.02, -0.42, 1.4], fL: [0.1, 0.02, -0.36, 1.35] },
  { u: 1, two: 0, hip: [0, -0.76, -0.08], hipR: [0.1, 0, 0.02], spine: [0.38, 0, 0.03], chest: [0.36, 0, 0.04], head: [0.56, 0, 0.12], jaw: 0, R: [-0.24, -0.46, 0.5], dR: [0.4, 0.2, 0.9], L: [-0.02, -0.38, 0.54], dL: [-0.7, 0, 0.7], fR: [-0.1, 0.02, -0.42, 1.4], fL: [0.1, 0.02, -0.36, 1.35] },
]);
/** Der Putz fällt: stößt den Stab dreimal gegen die Decke, beim dritten Mal mit ganzer Kraft, und zieht den Kopf ein */
const PLASTER: Key[] = seen([
  { u: 0.2, two: 1, hip: [0, -0.2, 0], hipR: [0, 0, 0], spine: [0.04, 0, 0], chest: [-0.04, 0, 0], head: [-0.3, 0, 0], R: [-0.1, 0.0, 0.56], dR: [0, 0.99, 0.1], fR: [-0.14, 0, -0.1], fL: [0.14, 0, 0.12] },
  { u: 0.32, hip: [0, 0, 0], R: [-0.1, 0.44, 0.5] }, { u: 0.44, hip: [0, -0.18, 0], R: [-0.1, 0.02, 0.56] }, { u: 0.56, hip: [0, 0.02, 0], R: [-0.1, 0.5, 0.48] },
  { u: 0.86, hip: [0, -0.38, 0], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.02, 0, 0], head: [-0.4, 0, 0], R: [-0.1, -0.16, 0.6], dR: [0, 0.99, 0.1], fR: [-0.16, 0, -0.1, 0.2], fL: [0.16, 0, 0.12] },
  { u: 1.06, hip: [0, 0.08, 0], hipR: [-0.06, 0, 0], spine: [-0.12, 0, 0], chest: [-0.2, 0, 0], head: [-0.4, 0, 0], jaw: 1, R: [-0.08, 0.86, 0.36], dR: [0, 1, 0], fR: [-0.14, 0, -0.1, 0.6], fL: [0.14, 0, 0.12, 0.6] },
  { u: 1.5, two: 0.4, hip: [0, -0.3, -0.06], hipR: [0.14, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.2, 0, 0], jaw: 0, R: [-0.3, 0.1, 0.46], dR: [-0.2, 0.96, 0.1], L: [0.1, 0.5, 0.3], dL: [-0.7, 0.6, 0.2], fR: [-0.14, 0, -0.1], fL: [0.14, 0, 0.14] },
  { u: 2.2, two: 0, hip: [0, -0.1, 0], spine: [0.06, 0, 0], chest: [0.04, 0, 0], R: [-0.34, -0.3, 0.4], L: [0.24, -0.1, 0.4] },
]);

// ---------------------------------------------------------------- Osric
const LOCK: Omit<Key, 'u'> = { two: 0, hip: [0, -0.2, 0.06], hipR: [0.2, -0.1, 0], spine: [0.26, 0, 0], chest: [0.24, 0, 0], head: [0, 0.1, 0.16], R: [-0.3, -0.5, 0.36], dR: [-0.3, 0.9, 0.2], L: [0.06, -0.24, 0.74], dL: [-0.2, 0, 1], fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.18] };
/** Mit dem Rücken zu euch prüft er Schloss um Schloss, erschrickt, fährt herum und stellt sich mit ausgebreiteten Armen vor die Tür */
const OSRIC_INTRO = scene(2.6, [
  { u: 0, ...LOCK, root: [2.9, 0, 0, 0, 0] }, { u: 0.14, ...LOCK, L: [0.02, -0.2, 0.76], dL: [-0.9, 0.1, 0.4], root: [2.9, 0, 0, 0, 0] }, { u: 0.24, ...LOCK, hip: [0.04, -0.34, 0.06], L: [0.08, -0.36, 0.74], root: [2.9, 0, 0, 0, 0] }, { u: 0.36, ...LOCK, hip: [0.04, -0.34, 0.06], L: [0.04, -0.32, 0.76], dL: [-0.9, 0.1, 0.4], root: [2.9, 0, 0, 0, 0] },
  { u: 0.46, ...LOCK, hip: [0, -0.16, -0.04], spine: [0.08, 0.1, 0], chest: [0, 0.16, 0], head: [-0.2, 0.6, 0], L: [0.2, -0.4, 0.5], root: [2.8, 0, 0, 0, 0] },
  { u: 0.62, two: 0, hip: [0, -0.18, -0.12], hipR: [-0.12, 0, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0, 0], head: [0.1, 0, 0], jaw: 1, R: [-0.6, -0.1, 0.2], dR: [-0.4, 0.8, 0.4], L: [0.7, 0, 0.1], dL: [0.8, 0.3, 0.3], root: [0.2, 0, 0, 0, 0], fR: [-0.16, 0, -0.2, 0.1], fL: [0.16, 0, 0.16, -0.2] },
  { u: 0.82, two: 0, hip: [0, -0.14, -0.1], hipR: [-0.08, 0, 0], spine: [-0.08, 0, 0], chest: [-0.12, 0, 0], head: [-0.1, 0.1, 0.1], jaw: 0.4, R: [-0.6, -0.12, 0.24], dR: [-0.3, 0.86, 0.3], L: [0.74, -0.04, 0.1], dL: [0.8, 0.3, 0.3], root: [0, 0, 0, 0, 0], fR: [-0.16, 0, -0.2], fL: [0.16, 0, 0.16] },
], { blend: 0.02, add: (p, t) => { const w = bell(t, 0.1, 0.3, 0.9, 1.1); p[C.L]! += 0.03 * Math.sin(t * 29) * w; p[C.L + 2]! += 0.03 * Math.sin(t * 23) * w; p[C.head + 1]! += 0.04 * Math.sin(t * 13) * w; } });
/** Es klopft von innen. Er zuckt bei jedem Schlag zusammen, presst sich dagegen, hält sich die Ohren zu und reißt dann den Hammer hoch: Ruhe! */
const OSRIC_PHASE = scene(3.2, [
  { u: 0.08, two: 0, hip: [0, -0.16, 0.12], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.14, 0, 0], head: [-0.2, 0, 0], jaw: 0.8, R: [-0.6, -0.2, 0.3], dR: [-0.4, 0.8, 0.4], L: [0.7, -0.1, 0.3], fR: [-0.14, 0, -0.24, 0.3], fL: [0.14, 0, 0.26] },
  { u: 0.18, two: 0, hip: [0, -0.24, -0.14], hipR: [-0.14, 0, 0], spine: [-0.14, 0, 0], chest: [-0.18, 0, 0], head: [0.14, 0.3, 0], jaw: 0.3, R: [-0.7, 0, -0.1], dR: [-0.5, 0.8, 0], L: [0.8, 0, -0.14], dL: [0.8, 0.3, -0.3], fR: [-0.18, 0, 0.06], fL: [0.18, 0, 0.26] },
  { u: 0.42, two: 0, hip: [0, -0.4, -0.04], hipR: [0.16, 0, 0], spine: [0.34, 0, 0], chest: [0.32, 0, 0], head: [0.36, 0, 0], jaw: 0.2, R: [-0.02, 0.24, 0.3], dR: [-0.3, 0.9, -0.3], L: [0.06, 0.26, 0.26], dL: [0.2, 0.96, 0], fR: [-0.14, 0, -0.1], fL: [0.14, 0, 0.12] },
  { u: 0.56, two: 0, hip: [0, -0.42, -0.04], hipR: [0.18, 0, 0], spine: [0.36, 0, 0], chest: [0.34, 0, 0], head: [0.42, 0, 0], jaw: 0.2, R: [-0.02, 0.24, 0.3], dR: [-0.3, 0.9, -0.3], L: [0.06, 0.26, 0.26], dL: [0.2, 0.96, 0] },
  { u: 0.68, two: 1, hip: [0, 0.04, -0.08], hipR: [-0.14, 0, 0], spine: [-0.2, 0, 0], chest: [-0.3, 0, 0], head: [-0.2, 0, 0], jaw: 1, R: [-0.1, 0.84, 0.24], dR: [0, 0.7, -0.7], fR: [-0.16, 0, -0.2, 0.4], fL: [0.16, 0, 0.2] },
  { u: 0.75, two: 1, hip: [0, -0.34, 0.08], hipR: [0.28, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.5, 0, 0], jaw: 1, R: [-0.1, -0.44, 0.76], dR: [0, -0.5, 0.86], fR: [-0.16, 0, -0.3, 0.5], fL: [0.16, 0, 0.3] },
  { u: 0.86, two: 0.8, hip: [0, -0.26, 0.04], hipR: [0.2, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.4, 0.2, 0.1], jaw: 0.3, R: [-0.12, -0.46, 0.7], dR: [0, -0.4, 0.9] },
], { add: (p, t) => { let e = 0; for (const a of [0.05, 0.62, 1.02, 1.34, 1.58, 1.76]) { const q = t - a; if (q > 0 && q < 0.4) e += Math.min(1, q * 25) * Math.exp(-q * 11); } p[C.hip + 2]! += 0.09 * e; p[C.chest]! += 0.12 * e; p[C.head]! -= 0.18 * e; p[C.hip + 1]! += 0.04 * e; } });
/** Lässt den Hammer fallen, löst den Schlüsselbund und hält ihn mit beiden Händen hin; dann sinkt der Kopf */
const OSRIC_DEATH = fallen(3.2, [
  { u: 0.08, two: 0, hip: [0.03, -0.1, -0.18], hipR: [-0.18, 0.1, 0.04], spine: [-0.16, 0.1, 0.04], chest: [-0.22, 0.1, 0.05], head: [0.3, 0, 0], jaw: 0.8, R: [-0.7, 0, 0.2], dR: [-0.6, 0.5, 0.5], L: [0.7, 0.1, 0.2], fR: [-0.12, 0, -0.36, 0.3], fL: [0.12, 0.06, 0.16, -0.3] },
  { u: 0.24, two: 0, hip: [0, -0.42, -0.02], hipR: [0.14, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.1, 0, 0], jaw: 0.3, R: [-0.6, -0.8, 0.2], dR: [-0.6, -0.3, 0.7], L: [0.3, -0.6, 0.3], fR: [-0.12, 0.02, -0.44, 1.3], fL: [0.12, 0, 0.22] },
  { u: 0.4, two: 0, hip: [0, -0.7, -0.08], hipR: [0.06, 0, 0], spine: [0.26, 0, 0], chest: [0.24, 0, 0], head: [0.3, 0.1, 0], jaw: 0, R: [-0.56, -0.84, 0.24], dR: [-0.6, -0.3, 0.7], L: [0.14, -0.7, 0.24], dL: [-0.5, -0.5, 0.6], fR: [-0.1, 0.02, -0.42, 1.4], fL: [0.1, 0.02, -0.36, 1.35] },
  { u: 0.56, two: 0, hip: [0, -0.68, -0.04], hipR: [0.1, 0, 0], spine: [0.2, 0, 0], chest: [0.12, 0, 0], head: [-0.3, 0, 0.05], jaw: 0.3, R: [-0.5, -0.86, 0.26], dR: [-0.6, -0.3, 0.7], L: [0.08, -0.12, 0.84], dL: [0, 0.3, 0.95] },
  { u: 0.76, two: 0, hip: [0, -0.68, -0.04], hipR: [0.1, 0, 0], spine: [0.22, 0, 0], chest: [0.14, 0, 0], head: [-0.24, 0, 0.05], jaw: 0.15, R: [-0.5, -0.86, 0.26], dR: [-0.6, -0.3, 0.7], L: [0.08, -0.16, 0.84], dL: [0, 0.3, 0.95] },
  { u: 1, two: 0, hip: [0, -0.74, -0.04], hipR: [0.12, 0, 0.02], spine: [0.4, 0, 0.03], chest: [0.38, 0, 0.03], head: [0.5, 0, 0.1], jaw: 0, R: [-0.46, -0.88, 0.26], dR: [-0.6, -0.3, 0.7], L: [0.1, -0.52, 0.72], dL: [0, -0.1, 1], fR: [-0.1, 0.02, -0.42, 1.4], fL: [0.1, 0.02, -0.36, 1.35] },
], { add: (p, t) => { const w = bell(t, 1.6, 1.9, 2.5, 2.8); p[C.L + 1]! += 0.022 * Math.sin(t * 31) * w; p[C.L]! += 0.015 * Math.sin(t * 27) * w; } });
/** Zugesperrt: dreht mit der Linken einen Schlüssel in der Luft um, zweimal, und schlägt den Riegel mit dem Hammerkopf zu */
const LOCKS: Key[] = seen([
  { u: 0.24, two: 0, hip: [0, -0.12, 0.06], hipR: [0.1, -0.16, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.1, 0.1, 0.1], R: [-0.44, -0.2, 0.2], dR: [-0.2, 0.96, 0.1], L: [0.1, -0.1, 0.8], dL: [0, 0.2, 1], fR: [-0.1, 0, -0.16], fL: [0.1, 0, 0.2] },
  { u: 0.42, L: [0.02, -0.06, 0.82], dL: [-0.9, 0.2, 0.4] }, { u: 0.54, L: [0.12, -0.12, 0.8], dL: [0.2, 0.2, 1] },
  { u: 0.86, hip: [0, -0.06, -0.1], hipR: [0, -0.3, 0], spine: [0, -0.14, 0], chest: [-0.06, -0.2, 0], head: [0, 0.5, 0], R: [-0.6, 0.4, 0], dR: [-0.3, 0.8, -0.5], L: [0.16, -0.06, 0.78], dL: [-0.9, 0.2, 0.4] },
  { u: 1.06, hip: [0, -0.24, 0.12], hipR: [0.2, 0.14, 0], spine: [0.2, 0.08, 0], chest: [0.16, 0.1, 0], head: [-0.3, -0.1, 0], R: [-0.16, -0.26, 0.82], dR: [0.1, -0.2, 0.97], L: [0.36, -0.3, 0.4], dL: [-0.3, 0.2, 0.9], fR: [-0.1, 0, -0.32, 0.5], fL: [0.1, 0, 0.32] },
  { u: 1.6, hip: [0, -0.22, 0.1], hipR: [0.18, 0.14, 0], spine: [0.2, 0.08, 0], chest: [0.16, 0.1, 0], head: [-0.3, 0.2, 0.1], R: [-0.16, -0.3, 0.78], dR: [0.1, -0.2, 0.97], L: [0.36, -0.34, 0.4], fR: [-0.1, 0, -0.32, 0.5], fL: [0.1, 0, 0.32] },
]);
/** Mund und Stab im Takt der Wörter; setzt weich ein und aus */
const speak: Add = (p, t, u) => { const w = bell(u, 0.7, 0.95, 1.95, 2.2); if (w <= 0) return; p[C.jaw]! += (0.35 + 0.65 * Math.abs(Math.sin(t * 7.3)) * (0.6 + 0.4 * Math.sin(t * 2.1)) - p[C.jaw]!) * w; p[C.head + 1]! += 0.35 * Math.sin(t * 1.4) * w; const b = Math.max(0, Math.sin(t * 4.2)); p[C.R + 1]! += 0.13 * b * b * w; p[C.chest]! += 0.06 * b * w; p[C.hip]! += 0.04 * Math.sin(t * 1.4 - 0.6) * w; p[C.L]! += 0.12 * Math.sin(t * 2.1) * w; p[C.L + 1]! += 0.1 * Math.max(0, Math.sin(t * 2.1 + 1)) * w; };
/** Der Ruf wirft ihn selbst zurück */
const shout: Add = (p, t, u) => { const w = bell(u, 0.96, 1.08, 1.12, 1.8), q = bell(u, 1.02, 1.12, 1.7, 2.1); p[C.chest]! += 0.24 * w; p[C.hip + 2]! -= 0.06 * w; p[C.chest + 2]! += 0.02 * Math.sin(t * 41) * q; p[C.head]! += 0.03 * Math.sin(t * 45) * q; };
/** Lauscht in den Saal: der Kopf wandert, hält an, wandert weiter */
const hark: Add = (p, t, u) => { const w = bell(u, 0.8, 1.05, 1.95, 2.2), s = Math.sin(t * 1.3); p[C.head + 1]! += 0.45 * Math.tanh(2.2 * s) * w; p[C.head]! += 0.05 * Math.sin(t * 2.9) * w; p[C.chest + 1]! += 0.16 * s * w; p[C.hip]! += 0.03 * s * w; };
const flat = { strike: true, fullBody: true, blend: 0.18 } as const;

export const UNDER_LIFE: Record<string, Life> = {
  cellar_dweller: { tense: 0.6, wind: { attack1: grope(1), cd_clutch: grope(1) }, moves: { cd_clutch: { k: CLUTCH, o: { ...flat, heft: 0.7 } } } },
  wall_listener: { tense: 0.5, wind: { throw: swing(1), thrust: draw(0.9), wl_shriek: (p, t, u) => { const w = bell(u, 1.06, 1.14, 1.8, 2.2); p[C.chest]! += 0.03 * Math.sin(t * 43) * w; p[C.head]! += 0.05 * Math.sin(t * 47) * w; p[C.R + 1]! += 0.04 * Math.sin(t * 13) * w; } }, moves: { wl_shriek: { k: SHRIEK, o: { ...flat, heft: 0.5 } } } },
  tunnel_digger: { tense: 0.8, wind: { slam: heft(1.1), sweep: swing(1) } },
  bell_bearer: { tense: 0.6, wind: { castGround: peal(1.2), cast: peal(0.9), thrust: also(draw(1), peal(0.5)) } },
  beam_carrier: { wind: { slam: heft(1.4), sweep: also(swing(1), tow(0.8, 4)), throw: also(swing(0.9), heft(0.5)) } },
  cave_bat: { tense: 0, wind: { leap: flit(1.2), attack1: flit(0.7) } },
  town_crier: {
    usual: 0.9, wind: { castUp: also(cast(0.6, 1.5), peal(0.7)), sweep: also(swing(1), tow(0.8, 7)), thrust: draw(1), wz_shout: inhale(1.2), wz_gather: inhale(1), wz_plaster: () => {} },
    clips: { stagger: stumble(false, 0.2), death: WENZEL_DEATH }, moves: { intro: WENZEL_INTRO, phase: WENZEL_PHASE, wz_proclaim: { o: { add: speak } }, wz_shout: { o: { add: shout } }, wz_gather: { o: { add: speak } }, wz_plaster: { k: PLASTER, o: { ...flat, heft: 0.4 } } }, stagger: reelAs('dizzy', 0.9), fall: 0.9,
  },
  // Osric fürchtet sich: Er holt weit aus und zögert, jeder Schlag erschreckt ihn selbst
  councilman: {
    usual: 0.9, wind: { slam: heft(1.1), throw: swing(1), summon: inhale(1), os_locks: () => {} },
    clips: { stagger: stumble(true, 0.12), death: OSRIC_DEATH }, moves: { intro: OSRIC_INTRO, phase: OSRIC_PHASE, os_hush: { o: { add: hark } }, os_locks: { k: LOCKS, o: { ...flat, heft: 0.5 } } }, stagger: reelAs('grope', 0.9), fall: 0.8,
  },
};
