/** Bewegungen Runas: Fechterin und Befehlshaberin. Der Rücken bleibt gerade, die freie Hand liegt auf dem Kreuz oder gibt das Zeichen; kein Schritt zu viel. Berührung bei u = 1,06. */
import { C, type Key } from '../anim/pose';
import type { ClipSet, MoveSet } from '../anim/clips';
import { heavyClips } from './bosses_b_clips';
import { bell, jar, ramp, seen, tremble } from './wardens_b_kit';
import { forge, harder } from './force_kit';
import { knelt } from './bosses_d_kit';

const BACK = { L: [0.1, -0.62, -0.3], dL: [-0.9, 0.1, 0.1] } as const satisfies Partial<Key>;
// Säbelhieb: Klinge steigt hinter die rechte Schulter, ein Schritt, ein langer Schnitt von rechts oben nach links unten
const CUT: Key[] = [
  { u: 0.42, two: 0, hip: [-0.02, -0.08, -0.04], hipR: [0, -0.46, 0.02], spine: [0, -0.24, 0], chest: [-0.06, -0.3, 0.03], head: [0.02, 0.75, 0], R: [-0.62, -0.02, 0.12], dR: [-0.4, 0.84, -0.3], ...BACK, fR: [-0.04, 0, -0.22, 0, -0.3], fL: [0.04, 0, 0.16] },
  { u: 0.86, hip: [-0.04, -0.12, -0.12], hipR: [-0.04, -0.72, 0.03], spine: [-0.05, -0.38, 0], chest: [-0.14, -0.48, 0.06], head: [0.04, 1.2, 0], R: [-0.64, 0.26, -0.22], dR: [-0.52, 0.56, -0.64], ...BACK, fR: [-0.04, 0, -0.3, 0, -0.5], fL: [0.05, 0.08, 0.16, -0.25] },
  { u: 0.97, R: [-0.6, -0.02, 0.44], dR: [-0.9, 0.3, 0.3], hipR: [0.04, -0.14, 0], spine: [0.02, -0.2, 0], chest: [0, -0.34, 0] },
  { u: 1.06, two: 0, hip: [0.02, -0.2, 0.2], hipR: [0.14, 0.2, 0], spine: [0.1, 0.1, 0], chest: [0.06, 0.1, 0], head: [-0.22, -0.2, 0], R: [-0.16, -0.24, 0.92], dR: [0.12, -0.08, 0.98], ...BACK, fR: [-0.05, 0, -0.36, 0.55, -0.2], fL: [0.06, 0, 0.42] },
  { u: 1.36, hip: [0.07, -0.22, 0.28], hipR: [0.12, 0.6, -0.02], spine: [0.08, 0.3, 0], chest: [0.02, 0.42, -0.05], head: [-0.14, -0.7, 0], R: [0.36, -0.42, 0.7], dR: [0.9, -0.3, 0.3], ...BACK, fR: [-0.05, 0, -0.38, 0.8, -0.1], fL: [0.06, 0, 0.42] },
  { u: 1.8, hip: [0.04, -0.16, 0.18], hipR: [0.08, 0.44, -0.02], spine: [0.05, 0.28, 0], chest: [0, 0.36, -0.05], head: [-0.08, -0.75, 0], R: [0.42, -0.46, 0.56], dR: [0.92, -0.38, 0.05], ...BACK, fR: [-0.05, 0, -0.36, 0.7, -0.1], fL: [0.06, 0, 0.4] },
  { u: 2.14, hip: [0.01, -0.03, 0.04], hipR: [-0.02, -0.06, 0], spine: [-0.02, 0, 0], chest: [-0.08, 0.02, 0], head: [0, 0.1, 0], R: [-0.12, -0.16, 0.56], dR: [0.02, 0.98, 0.14] }, // Gruß nach dem Hieb: Haltung ist alles
  { u: 2.6, two: 0, hip: [0.01, -0.04, 0.02], hipR: [0, -0.1, 0], spine: [0.01, 0.04, 0], chest: [-0.04, 0.08, 0], head: [0.02, 0.05, 0], R: [-0.2, -0.7, 0.44], dR: [0.1, -0.4, 0.9], L: [0.24, -0.72, 0.06], fR: [-0.03, 0, -0.12], fL: [0.03, 0, 0.16] },
];
// Ausfall: Klinge zum Gruß, Spitze gesenkt, dann der lange Schritt; der hintere Arm fliegt als Gegengewicht zurück
const LUNGE: Key[] = [
  { u: 0.3, two: 0, hip: [0, -0.03, -0.02], hipR: [0, -0.3, 0], spine: [0, -0.06, 0], chest: [-0.06, -0.08, 0], head: [0, 0.42, 0], R: [-0.1, -0.1, 0.5], dR: [0.02, 0.98, 0.1], L: [0.26, -0.6, -0.2], dL: [-0.5, 0, 0.5], fR: [-0.03, 0, -0.16, 0, -0.4], fL: [0.03, 0, 0.12] },
  { u: 0.86, hip: [0, -0.24, -0.22], hipR: [0.04, -0.72, 0], spine: [0.02, -0.2, 0], chest: [-0.06, -0.26, 0], head: [-0.04, 1.1, 0], R: [-0.42, -0.02, -0.1], dR: [0.16, -0.06, 0.98], L: [0.3, 0.1, 0.72], dL: [0, 0.3, 0.95], fR: [-0.05, 0, -0.36, 0, -0.9], fL: [0.05, 0.07, 0.1, -0.2] },
  { u: 1.06, two: 0, hip: [0, -0.36, 0.34], hipR: [0.2, -0.24, 0], spine: [0.12, -0.02, 0], chest: [0.04, 0.0, 0], head: [-0.3, 0.26, 0], R: [-0.06, -0.02, 0.99], dR: [0.26, -0.04, 0.96], L: [0.5, -0.1, -0.7], dL: [0.3, 0.2, -0.9], fR: [-0.06, 0, -0.66, 0.5, -0.7], fL: [0.06, 0, 0.66] },
  { u: 1.4, hip: [0, -0.38, 0.38], hipR: [0.22, -0.2, 0], spine: [0.13, 0, 0], chest: [0.04, 0.03, 0], head: [-0.32, 0.2, 0], R: [-0.06, -0.02, 1], dR: [0.2, -0.04, 0.98], L: [0.5, -0.14, -0.7], fR: [-0.06, 0, -0.68, 0.6, -0.7], fL: [0.06, 0, 0.66] },
  { u: 1.95, hip: [0, -0.3, 0.22], hipR: [0.14, -0.26, 0], spine: [0.08, 0, 0], chest: [0.02, 0, 0], head: [-0.2, 0.26, 0], R: [-0.16, -0.1, 0.86], dR: [0.2, 0.02, 0.98], L: [0.44, -0.3, -0.5], fR: [-0.05, 0, -0.56, 0.4, -0.5], fL: [0.06, 0, 0.56] },
  { u: 2.55, two: 0, hip: [0, -0.05, 0.02], hipR: [0, -0.2, 0], spine: [0, 0.02, 0], chest: [-0.05, 0.05, 0], head: [0.02, 0.1, 0], R: [-0.28, -0.66, 0.42], dR: [-0.06, -0.3, 0.95], L: [0.26, -0.7, 0.02], fR: [-0.03, 0, -0.14], fL: [0.03, 0, 0.16] },
];
// Breitseite: Säbel steigt senkrecht, fällt mit einem Schritt nach vorn; „Feuer!“ Dann stößt das Deck unter den Geschützen zurück, und sie federt es ab
const SALVO: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.02, -0.02], hipR: [0, -0.16, 0], spine: [-0.02, 0, 0], chest: [-0.1, 0, 0], head: [-0.02, 0.1, 0], R: [-0.34, 0.1, 0.4], dR: [0, 0.98, 0.1], ...BACK, fR: [-0.05, 0, -0.08], fL: [0.05, 0, 0.1] },
  { u: 0.86, hip: [0, 0.04, -0.12], hipR: [-0.06, -0.5, 0], spine: [-0.09, -0.16, 0], chest: [-0.2, -0.24, 0.03], head: [-0.12, 0.74, 0], R: [-0.4, 0.9, 0.04], dR: [-0.02, 0.99, -0.06], ...BACK, fR: [-0.05, 0, -0.16, 0.1, -0.3], fL: [0.05, 0.1, 0.12, -0.2], jaw: 0.3 },
  { u: 1.06, two: 0, hip: [0, -0.17, 0.2], hipR: [0.1, 0.12, 0], spine: [0.08, 0.06, 0], chest: [0.03, 0.08, 0], head: [-0.24, -0.1, 0], R: [-0.24, 0.12, 0.98], dR: [-0.05, 0.12, 0.99], ...BACK, jaw: 1, fR: [-0.05, 0, -0.34, 0.5], fL: [0.05, 0, 0.4] },
  { u: 1.36, hip: [0, -0.19, 0.24], hipR: [0.12, 0.22, 0], spine: [0.09, 0.1, 0], chest: [0.04, 0.14, 0], head: [-0.26, -0.24, 0], R: [-0.2, 0.08, 1], dR: [0, 0.06, 1], jaw: 1 },
  { u: 1.56, hip: [0.02, -0.12, 0.04], hipR: [-0.04, 0.1, 0.04], spine: [-0.05, 0.04, 0.03], chest: [-0.14, 0.06, 0.05], head: [-0.06, -0.04, -0.06], R: [-0.26, 0.2, 0.92], dR: [-0.05, 0.26, 0.96] },
  { u: 2.0, two: 0, hip: [0, -0.13, 0.12], hipR: [0.05, 0.05, 0], spine: [0.03, 0.04, 0], chest: [-0.04, 0.06, 0], head: [-0.16, -0.04, 0], R: [-0.24, 0.1, 0.97], dR: [-0.05, 0.1, 0.99], ...BACK, jaw: 0.6, fR: [-0.05, 0, -0.34, 0.4], fL: [0.05, 0, 0.4] },
  { u: 2.6, two: 0, hip: [0, -0.03, 0.01], hipR: [0, -0.16, 0], chest: [-0.05, 0.08, 0], R: [-0.32, -0.66, 0.4], dR: [-0.1, -0.4, 0.9], L: [0.22, -0.7, 0.0] },
];
// Mannschaft rufen: Säbel vor sich aufgesetzt, die offene Linke hebt sich langsam, als höbe sie jemanden aus dem Wasser
const CREW: Key[] = [
  { u: 0.36, two: 0, hip: [0, -0.1, 0.02], hipR: [0.06, 0, 0], spine: [0.12, 0, 0], chest: [0.08, 0, 0], head: [0.24, 0.1, 0], R: [-0.3, -0.36, 0.56], dR: [0.04, -0.98, 0.15], L: [0.34, -0.74, 0.46], dL: [0, -0.1, 1], fR: [-0.06, 0, -0.06], fL: [0.06, 0, 0.08] },
  { u: 0.9, hip: [0, 0.02, -0.02], hipR: [-0.05, 0.06, 0], spine: [-0.08, 0.04, 0], chest: [-0.16, 0.08, 0], head: [-0.22, 0.05, 0], R: [-0.32, -0.32, 0.52], dR: [0.04, -0.98, 0.12], L: [0.52, 0.66, 0.5], dL: [0.1, 0.96, 0.3] },
  { u: 1.1, two: 0, hip: [0, 0.02, 0], hipR: [-0.05, 0.06, 0], spine: [-0.08, 0.04, 0], chest: [-0.18, 0.08, 0], head: [-0.26, 0.05, 0], R: [-0.32, -0.32, 0.52], dR: [0.04, -0.98, 0.12], L: [0.5, 0.78, 0.44], dL: [0.1, 0.98, 0.2], jaw: 0.8 },
  { u: 2.0, two: 0, hip: [0, 0.01, 0], hipR: [-0.04, 0.05, 0], spine: [-0.06, 0.04, 0], chest: [-0.16, 0.08, 0], head: [-0.22, 0.05, 0], R: [-0.32, -0.32, 0.52], dR: [0.04, -0.98, 0.12], L: [0.5, 0.74, 0.46], dL: [0.1, 0.98, 0.2], jaw: 0.5, fR: [-0.06, 0, -0.06], fL: [0.06, 0, 0.08] },
];
// Das Deck kippt: breitbeinig wie im Sturm, beide Arme am unsichtbaren Steuerrad, dann reißt sie es herum und legt sich mit
const TILT: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.16, 0], hipR: [0.06, 0.1, 0], spine: [0.08, 0, 0], chest: [0.02, 0, 0], head: [-0.1, 0, 0], R: [-0.6, -0.1, 0.62], dR: [-0.2, 0.9, 0.3], L: [0.6, -0.1, 0.62], dL: [0.2, 0.9, 0.3], fR: [-0.2, 0, -0.06], fL: [0.2, 0, 0.08] },
  { u: 0.86, hip: [-0.12, -0.12, -0.02], hipR: [0, 0.16, 0.12], spine: [-0.03, 0.1, 0.1], chest: [-0.1, 0.12, 0.16], head: [-0.12, -0.2, -0.24], R: [-0.7, -0.44, 0.44], dR: [-0.5, 0.7, 0.3], L: [0.56, 0.6, 0.44], dL: [0.3, 0.9, 0.2], fR: [-0.2, 0, -0.06], fL: [0.2, 0.06, 0.08, -0.1] },
  { u: 1.06, two: 0, hip: [0.12, -0.24, 0.04], hipR: [0.1, -0.16, -0.14], spine: [0.06, -0.1, -0.12], chest: [0, -0.14, -0.18], head: [-0.24, 0.24, 0.28], R: [-0.62, 0.54, 0.44], dR: [-0.5, 0.84, 0.2], L: [0.74, -0.44, 0.36], dL: [0.5, 0.6, 0.4], jaw: 1, fR: [-0.24, 0, -0.08, 0.15], fL: [0.22, 0, 0.1] },
  { u: 1.4, hip: [0.15, -0.28, 0.04], hipR: [0.1, -0.18, -0.17], spine: [0.06, -0.12, -0.14], chest: [0, -0.16, -0.2], head: [-0.24, 0.28, 0.32], R: [-0.64, 0.6, 0.38], L: [0.76, -0.5, 0.3] },
  { u: 2.05, two: 0, hip: [0.12, -0.22, 0.03], hipR: [0.08, -0.14, -0.13], spine: [0.05, -0.1, -0.1], chest: [-0.02, -0.12, -0.15], head: [-0.2, 0.22, 0.24], R: [-0.64, 0.48, 0.4], dR: [-0.5, 0.84, 0.2], L: [0.72, -0.46, 0.34], jaw: 0.6, fR: [-0.24, 0, -0.08, 0.1], fL: [0.22, 0, 0.1] },
];
// Aus dem Nebel: Klinge in beiden Händen über dem Haupt, ein senkrechter Schlag bis auf die Planken
const FOGSTEP: Key[] = [
  { u: 0.36, two: 1, hip: [0, -0.2, 0], hipR: [0.12, -0.1, 0], spine: [0.18, 0, 0], chest: [0.12, 0, 0], head: [0.2, 0, 0], R: [-0.1, -0.5, 0.56], dR: [0, -0.4, 0.92], fR: [-0.06, 0, -0.16], fL: [0.06, 0, 0.16] },
  { u: 0.86, hip: [0, 0.07, -0.08], hipR: [-0.12, 0, 0], spine: [-0.16, 0, 0], chest: [-0.24, 0, 0], head: [0.1, 0, 0], R: [-0.05, 1.0, 0.02], dR: [0, 0.62, -0.78], fR: [-0.05, 0, -0.2, 0.7], fL: [0.05, 0.06, 0.14, 0.2] },
  { u: 0.97, R: [-0.06, 0.6, 0.7], dR: [0, 0.8, 0.6] },
  { u: 1.06, two: 1, hip: [0, -0.2, -0.02], hipR: [0.16, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.3, 0, 0], R: [-0.06, 0.02, 0.56], dR: [0, -0.76, 0.65], fR: [-0.08, 0, -0.26, 0.55], fL: [0.08, 0, 0.36] },
  { u: 1.24, hip: [0, -0.27, -0.04], hipR: [0.2, 0, 0], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.36, 0, 0], R: [-0.06, 0.02, 0.42], dR: [0, -0.92, 0.4], fR: [-0.08, 0, -0.27, 0.6], fL: [0.08, 0, 0.36] },
  { u: 1.9, two: 1, hip: [0, -0.24, -0.02], hipR: [0.22, 0, 0], spine: [0.2, 0, 0], chest: [0.12, 0, 0], head: [-0.24, 0, 0], R: [-0.08, -0.02, 0.5], dR: [0, -0.88, 0.48], fR: [-0.08, 0, -0.26, 0.55], fL: [0.08, 0, 0.34] },
  { u: 2.5, two: 0, hip: [0, -0.06, 0], spine: [0.04, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], R: [-0.28, -0.7, 0.4], dR: [-0.06, -0.5, 0.86], L: [0.26, -0.68, 0.2], fR: [-0.03, 0, -0.14], fL: [0.03, 0, 0.14] },
];
/** kniet wie beim Ritterschlag: Säbel senkrecht aufgesetzt, Rücken gerade */
const KNEEL: Omit<Key, 'u'> = { hip: [0, -0.5, 0], hipR: [0.08, 0.04, 0], spine: [0.14, 0, 0.02], chest: [0.1, 0, 0.03], head: [0.24, 0, 0.03], R: [-0.24, -0.06, 0.66], dR: [0.02, -0.97, 0.2], two: 0, L: [0.18, -0.6, 0.44], dL: [-0.3, -0.3, 0.8], fR: [-0.08, 0.01, -0.2, 0.7], fL: [0.1, 0, 0.26] };

/** „Entern!“: zieht die Klinge durch die Luft über das Deck und zeigt mit ihr und dem ganzen Leib, wohin */
const BOARD: Key[] = [
  { u: 0.4, hip: [0, -0.1, -0.06], hipR: [0, -0.3, 0], spine: [-0.02, -0.16, 0], chest: [-0.06, -0.2, 0], head: [0, 0.5, 0], R: [-0.7, -0.1, 0], dR: [-0.8, 0.2, -0.4], L: [0.4, 0, 0.6], fR: [-0.06, 0, -0.26, 0.1], fL: [0.06, 0, 0.1] },
  { u: 0.86, hip: [-0.02, 0.02, -0.12], hipR: [-0.08, -0.5, 0], spine: [-0.1, -0.24, 0], chest: [-0.18, -0.34, 0], head: [-0.1, 0.8, 0], jaw: 0.6, R: [-0.4, 0.84, -0.1], dR: [-0.2, 0.9, -0.4], L: [0.5, -0.1, 0.6], fR: [-0.06, 0, -0.28, 0.3], fL: [0.06, 0.12, 0.16, -0.2] },
  { u: 1.06, hip: [0, -0.22, 0.24], hipR: [0.12, 0.3, 0], spine: [0.1, 0.16, 0], chest: [0.04, 0.24, 0], head: [-0.3, -0.4, 0], jaw: 1, R: [-0.02, 0.1, 0.98], dR: [0, 0.1, 1], L: [0.6, -0.1, -0.5], fR: [-0.06, 0, -0.44, 0.8], fL: [0.06, 0, 0.46] },
  { u: 1.36, hip: [0, -0.24, 0.3], hipR: [0.14, 0.38, 0], spine: [0.1, 0.18, 0], chest: [0.04, 0.28, 0], head: [-0.32, -0.5, 0], R: [-0.02, 0.12, 0.99], dR: [0, 0.1, 1], L: [0.6, -0.02, -0.6] },
  { u: 1.8, hip: [0, -0.2, 0.24], hipR: [0.1, 0.3, 0], spine: [0.08, 0.16, 0], chest: [0.02, 0.24, 0], head: [-0.3, -0.4, 0], jaw: 0.6, R: [-0.02, 0.14, 0.97], dR: [0, 0.12, 1], L: [0.6, -0.06, -0.5], fR: [-0.06, 0, -0.44, 0.8], fL: [0.06, 0, 0.46] },
  { u: 2.4, hip: [0, -0.08, 0.02], fR: [-0.05, 0, -0.2, 0.2], fL: [0.05, 0, 0.2] },
];
/** Mannschaft rufen: der Pfiff mit zwei Fingern, der Säbel klopft den Takt auf die Planken, dann ein Wink über die Schulter */
const PIPE: Key[] = [
  { u: 0.4, hip: [0, -0.08, 0], hipR: [0, 0.2, 0], spine: [0.06, 0.06, 0], chest: [0.06, 0.06, 0], head: [0.1, 0, 0], R: [-0.36, -0.6, 0.4], dR: [0.1, -0.86, 0.5], L: [0.02, 0.1, 0.44], dL: [-0.6, 0.7, 0.2], fR: [-0.05, 0, -0.14], fL: [0.05, 0, 0.18] },
  { u: 0.86, hip: [0, 0, -0.06], hipR: [-0.06, 0.2, 0], spine: [-0.1, 0.06, 0], chest: [-0.2, 0.06, 0], head: [-0.1, 0, 0], R: [-0.36, -0.44, 0.44], dR: [0.1, -0.86, 0.5], L: [0, 0.16, 0.4], dL: [-0.6, 0.7, 0.2] },
  { u: 1.06, hip: [0, -0.08, 0.04], hipR: [0.06, 0.2, 0], spine: [0.08, 0.06, 0], chest: [0.06, 0.1, 0], head: [-0.24, 0, 0], R: [-0.36, -0.66, 0.42], dR: [0.1, -0.86, 0.5], L: [0, 0.18, 0.42], dL: [-0.6, 0.7, 0.2] },
  { u: 1.36, L: [0.06, 0.16, 0.44] }, { u: 1.55, hip: [0.02, -0.04, 0], hipR: [0, 0.5, 0], spine: [0, 0.2, 0], chest: [-0.06, 0.3, 0], head: [-0.1, 0.4, 0], R: [-0.4, -0.6, 0.36], dR: [0.1, -0.86, 0.5], L: [0.7, 0.44, 0], dL: [0.5, 0.8, -0.2] },
  { u: 1.95, L: [0.5, 0.1, 0.6], dL: [0, 0.4, 0.9], hipR: [0, 0.1, 0], chest: [0, 0.06, 0], head: [-0.1, 0, 0] },
];
export const CAPTAIN_STANCE = { hip: [0.012, -0.02, 0], hipR: [-0.01, -0.2, 0.01], spine: [0, 0.05, 0], chest: [-0.05, 0.09, 0], head: [0.03, 0.06, 0], R: [-0.34, -0.8, 0.26], dR: [-0.16, -0.62, 0.76], L: [0.24, -0.72, 0.1], dL: [-0.5, -0.1, 0.6], two: 0, fR: [-0.02, 0, -0.08], fL: [0.02, 0, 0.12] } satisfies Omit<Key, 'u'>;
const { blow, revise } = forge('sword', CAPTAIN_STANCE);
const cut = blow(CUT, { swing: 0.15, follow: 0.18, heft: 0.4 }), lunge = blow(LUNGE, { swing: 0.15, follow: 0.18, heft: 0.4, settle: 0.4 }), step = blow(FOGSTEP, { main: 'both', swing: 0.16, follow: 0.12, heft: 0.8, lead: 0.8, add: jar(0.045) }), shout = blow(SALVO, { swing: 0.16, follow: 0.14, heft: 0.3 }), crew = blow(CREW, { main: 'L', swing: 0.24, follow: 0.2, heft: 0, settle: 0, add: (p, t, u) => { const k = bell(u, 0.5, 0.9, 2, 2.4); p[C.L + 1]! += 0.02 * Math.sin(t * 3) * k; } }), tilt = blow(TILT, { main: 'both', swing: 0.24, follow: 0.26, gaze: 0.2, heft: 0.5, add: (p, t, u) => { const k = bell(u, 1.1, 1.36, 1.9, 2.4); p[C.hip]! += 0.03 * Math.sin(t * 2.6) * k; p[C.hipR + 2]! += 0.03 * Math.sin(t * 2.6) * k; } });
export const CAPTAIN_CLIPS: ClipSet = {
  ...heavyClips({ roarR: [-0.5, 0.6, 0.4], roarD: [-0.2, 0.96, 0.1], roarL: [0.6, 0.2, 0.4] }), sweep: cut, attack1: cut, attack2: cut, thrust: lunge, attack3: lunge, slam: step, heavy: step, castGround: step, shout, castUp: shout, cast: shout,
  summon: crew, channel: crew, roar: tilt, ...knelt(KNEEL, { fling: [-0.66, -0.2, 0.3], dFling: [-0.6, 0.3, 0.7], L: [-0.06, -0.24, 0.42], stagger: 1.1, death: 3.6, step: -0.16 }),
};
const scenes: MoveSet = {
  // Auftritt (2,6 s): späht durchs Fernrohr übers Wasser, setzt es ab, wendet sich um und zieht zum Gruß den Säbel hoch
  intro: { o: { phased: false, dur: 2.6, fullBody: true, blend: 0.01 }, k: seen([
    { u: 0, two: 0, hip: [0.02, -0.01, 0], hipR: [0, 0.5, 0], spine: [-0.02, 0.2, 0], chest: [-0.08, 0.24, 0], head: [-0.05, 0.3, 0.06], R: [-0.34, -0.82, 0.2], dR: [-0.2, -0.7, 0.66], L: [-0.02, 0.27, 0.62], dL: [0, 0.03, 1], fR: [-0.03, 0, 0.04], fL: [0.03, 0, -0.04, 0, 0.4] }, { u: 0.34, hipR: [0, 0.42, 0], spine: [-0.02, 0.16, 0], chest: [-0.08, 0.2, 0], head: [-0.05, 0.26, 0.06], L: [-0.02, 0.27, 0.62], dL: [0, 0.03, 1], hip: [0.02, -0.01, 0] },
    { u: 0.5, hip: [0, -0.03, 0], hipR: [0, 0.1, 0], spine: [0, 0.04, 0], chest: [-0.05, 0.06, 0], head: [0.02, 0.0, 0], L: [0.2, -0.36, 0.5], dL: [-0.2, -0.2, 0.9], R: [-0.34, -0.8, 0.24], dR: [-0.2, -0.66, 0.7] }, { u: 0.68, hipR: [-0.02, -0.16, 0], spine: [-0.02, 0, 0], chest: [-0.08, 0.02, 0], head: [0.06, 0.1, 0], R: [-0.06, 0.0, 0.52], dR: [0.02, 0.99, 0.08], ...BACK },
    { u: 0.8, R: [-0.06, 0.02, 0.52], dR: [0.02, 0.99, 0.08] }, { u: 0.92, two: 0, hip: [0, -0.02, 0], hipR: [0, -0.2, 0], spine: [0, 0.04, 0], chest: [-0.07, 0.08, 0], head: [-0.03, 0.08, 0], R: [-0.44, -0.5, 0.5], dR: [-0.36, -0.3, 0.88], ...BACK, jaw: 0.6 } ]) },
  // Phasenwechsel (3,2 s): senkt den Kopf, die Hand am Schlüssel, dann hebt sie ihn mit dem Licht in den Augen, und der Nebel steigt mit ihren Armen
  phase: { o: { phased: false, dur: 3.2, fullBody: true, blend: 0.2, add: (p, t) => tremble(p, t, 0.8 * bell(t, 0.5, 1.0, 1.2, 1.5)) }, k: seen([
    { u: 0.16, two: 0, hip: [0, -0.12, 0], hipR: [0.06, 0, 0], spine: [0.18, 0, 0], chest: [0.14, 0, 0], head: [0.44, 0, 0], R: [-0.36, -0.72, 0.3], dR: [-0.2, -0.7, 0.66], L: [-0.12, -0.32, 0.42], dL: [-0.8, 0.5, 0.2], fR: [-0.06, 0, -0.08], fL: [0.06, 0, 0.1] }, { u: 0.36, hip: [0, -0.18, 0], hipR: [0.1, 0, 0], spine: [0.24, 0, 0], chest: [0.18, 0, 0], head: [0.52, 0, 0], L: [-0.12, -0.3, 0.42], R: [-0.36, -0.7, 0.32] },
    { u: 0.46, two: 0, hip: [0, 0.0, 0], hipR: [-0.04, 0, 0], spine: [-0.06, 0, 0], chest: [-0.14, 0, 0], head: [-0.16, 0, 0], L: [0.5, -0.4, 0.46], dL: [0.2, 0.2, 1], R: [-0.56, -0.5, 0.36], dR: [-0.5, -0.4, 0.7] }, { u: 0.68, hip: [0, 0.05, 0], hipR: [-0.06, 0, 0], spine: [-0.1, 0, 0], chest: [-0.22, 0, 0], head: [-0.26, 0, 0], L: [0.78, 0.44, 0.3], dL: [0.4, 0.9, 0.2], R: [-0.76, 0.36, 0.3], dR: [-0.5, 0.84, 0.2], jaw: 0.7, fR: [-0.08, 0, -0.08, 0.2], fL: [0.08, 0, 0.1, 0.2] },
    { u: 0.86, two: 0, hip: [0, -0.02, 0], hipR: [0, -0.14, 0], spine: [-0.01, 0.03, 0], chest: [-0.08, 0.06, 0], head: [-0.05, 0.05, 0], L: [0.3, -0.6, 0.2], R: [-0.4, -0.5, 0.5], dR: [-0.2, 0.0, 0.98], jaw: 0.2 } ]) },
};
/** Als Tote auf ihrem Deck wird sie nicht wilder, nur schneller und kälter */
export const CAPTAIN_MOVES: MoveSet = {
  intro: revise(scenes.intro!), phase: revise(scenes.phase!), fc_board: blow(BOARD, { swing: 0.17, follow: 0.18, heft: 0.4 }), fc_crew: blow(PIPE, { main: 'both', swing: 0.13, heft: 0.2 }),
  'fc_saber@2': blow(harder(CUT, 0.04, 0.03, 0), { swing: 0.12, follow: 0.2, heft: 0.6 }), 'fc_lunge@2': blow(harder(LUNGE, 0.03, 0.02, 0), { swing: 0.12, follow: 0.2, heft: 0.6, settle: 0.4 }), 'fc_salvo@2': blow(harder(SALVO, 0.05, 0.02, 1), { swing: 0.13, follow: 0.14, heft: 0.5 }), 'fc_tilt@2': blow(harder(TILT, 0.06, 0.04, 1), { main: 'both', swing: 0.2, follow: 0.28, gaze: 0.2, heft: 0.8 }),
};
/** Fernrohr in der Linken: beim Auftritt, bis sie es wegsteckt */
export const glass = (_clip: string, act: string, u: number) => (act === 'intro' ? 1 - ramp(u, 0.52, 0.6) : 0);
