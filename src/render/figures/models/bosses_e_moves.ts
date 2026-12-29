/** Bewegungen von Osric und Wenzel. Zeiten nach anim/timing.ts: 0–1 Ausholen, 1–2 Wirken, 2–3 Erholen, Berührung bei u = 1,06. */
import { C, type Key, type Pose } from '../anim/pose';
import type { MoveSet } from '../anim/clips';
import { forge, harder, on } from './force_kit';

const hold = { fullBody: true, blend: 0.2, sustain: true } as const;
/**
 * Osric hat Angst und versteckt sie hinter seinem Amt: Vor jedem Schlag zögert er, holt dann viel zu weit aus, und der Lärm seines eigenen Hammers lässt ihn zusammenfahren.
 * Er ist alt und trägt einen Mantel wie eine Glocke; seine Füße machen kleine, hastige Schritte darunter. Je mehr Leute an der Tür rütteln, desto weniger Ratsherr bleibt übrig.
 */
export const OSRIC_STANCE = { hip: [0, -0.04, 0], hipR: [0, -0.18, 0], spine: [0.12, 0.05, 0], chest: [0.14, 0.05, 0], head: [-0.18, 0.12, 0], R: [-0.26, -0.5, 0.36], dR: [-0.55, 0.78, 0.25], two: 0, L: [0.18, -0.44, 0.34], dL: [-0.6, 0.2, 0.7] } satisfies Omit<Key, 'u'>;
const { blow, revise } = forge('maul', OSRIC_STANCE), REST: Omit<Key, 'u'> = { hip: [0, -0.06, 0], hipR: [0, -0.16, 0], spine: [0.14, 0.05, 0], chest: [0.16, 0.05, 0], head: [-0.16, 0.12, 0], R: [-0.28, -0.5, 0.38], dR: [-0.55, 0.78, 0.25], L: [0.18, -0.44, 0.36], dL: [-0.6, 0.2, 0.7], jaw: 0 };
/** Fährt über den eigenen Lärm zusammen */ const wince = (k = 1) => (p: Pose, _t: number, u: number) => { const w = Math.max(0, 1 - Math.abs(u - 1.72) / 0.26) * k; if (w <= 0) return; const s = w * w * (3 - 2 * w); p[C.head]! += 0.2 * s; p[C.head + 1]! += 0.34 * s; p[C.L + 1]! += 0.3 * s; p[C.L + 2]! -= 0.1 * s; p[C.spine]! += 0.08 * s; p[C.hip + 1]! -= 0.05 * s; };
// Mit dem Hammer aufs Pult: zieht ihn mit beiden Händen hinter die Schulter, bleibt oben einen Augenblick zu lang stehen und lässt sich fallen
const GAVEL: Key[] = [
  { u: 0.26, two: 0, hip: [0.03, -0.13, 0.03], hipR: [0.1, 0.04, 0], spine: [0.22, 0.06, 0], chest: [0.2, 0.08, 0], head: [-0.1, 0, 0], R: [-0.32, -0.62, 0.44], dR: [-0.5, 0.5, 0.7], L: [0.2, -0.4, 0.5] },
  { u: 0.6, two: 0.6, hip: [-0.04, -0.04, -0.09], hipR: [-0.04, -0.34, 0.03], spine: [-0.02, -0.14, 0.02], chest: [-0.1, -0.2, 0.05], head: [-0.02, 0.46, 0], R: [-0.4, 0.44, 0.3], dR: [-0.5, 0.86, -0.1], L: [0.0, 0.3, 0.5] },
  { u: 0.86, two: 0.6, hip: [-0.03, 0.01, -0.15], hipR: [-0.12, -0.36, 0.03], spine: [-0.12, -0.16, 0.03], chest: [-0.24, -0.22, 0.05], head: [0.1, 0.54, -0.04], R: [-0.3, 0.74, 0.1], dR: [-0.3, 0.7, -0.66], L: [-0.02, 0.6, 0.4], fR: [-0.1, 0, -0.26, 0, -0.2], fL: [0.1, 0, 0.14], jaw: 0.6 },
  { u: 1.06, two: 0, hip: [0.02, -0.32, 0.14], hipR: [0.3, 0.16, 0], spine: [0.32, 0.08, 0], chest: [0.26, 0.1, 0], head: [-0.36, -0.14, 0], R: [-0.08, -0.4, 0.84], dR: [0, -0.56, 0.83], L: [0.4, -0.4, 0.1], dL: [0.4, 0.2, 0.8], fR: [-0.12, 0, -0.28, 0.4], fL: [0.12, 0, 0.36], jaw: 0.3 },
  { u: 1.36, two: 0, hip: [0.02, -0.38, 0.16], hipR: [0.34, 0.2, 0], spine: [0.38, 0.1, 0], chest: [0.3, 0.12, 0], head: [-0.3, -0.2, 0], R: [-0.06, -0.38, 0.82], dR: [0.02, -0.5, 0.86], L: [0.54, -0.2, -0.1], dL: [0.5, 0.4, 0.6], fR: [-0.12, 0, -0.28, 0.5], fL: [0.12, 0, 0.36], jaw: 0 },
  { u: 1.86, two: 0, hip: [0, -0.24, 0.08], hipR: [0.2, 0.05, 0], spine: [0.3, 0.05, 0], chest: [0.26, 0.05, 0], head: [-0.1, 0.1, 0.05], R: [-0.14, -0.5, 0.74], dR: [-0.1, -0.5, 0.86], L: [0.3, -0.1, 0.4], dL: [-0.2, 0.6, 0.6], fR: [-0.12, 0, -0.26, 0.2], fL: [0.12, 0, 0.32] }, on(REST, 2.4),
];
// Schlüsselbund: windet sich so weit weg, als wollte er davonlaufen, und schleudert den Bund mit abgewandtem Gesicht herum
const KEYS: Key[] = [
  { u: 0.28, hip: [-0.04, -0.12, 0.03], hipR: [0.08, -0.06, 0], spine: [0.2, 0, 0], chest: [0.18, 0, 0.04], head: [0, 0.1, 0], R: [-0.32, -0.42, 0.36], dR: [-0.2, 0.95, 0.2], L: [0.3, -0.66, 0.3], dL: [0.2, -0.7, 0.5] },
  { u: 0.86, hip: [0.11, -0.22, -0.13], hipR: [0.02, 0.76, -0.05], spine: [0.06, 0.38, -0.04], chest: [0.0, 0.48, -0.1], head: [-0.04, -1.05, 0.04], R: [-0.36, -0.3, 0.42], dR: [-0.1, 0.95, 0.2], L: [0.74, 0.12, -0.36], dL: [0.6, 0.1, -0.8], fR: [-0.1, 0, 0.22, 0, 0], fL: [0.13, 0, -0.28, 0, 0.5], jaw: 0.5 },
  { u: 1.06, hip: [0, -0.24, 0.13], hipR: [0.14, -0.14, 0], spine: [0.18, -0.08, 0], chest: [0.16, -0.12, 0], head: [-0.16, 0.36, 0.12], R: [-0.56, -0.3, -0.1], dR: [-0.4, 0.88, -0.1], L: [0.24, -0.16, 0.84], dL: [0.1, -0.1, 1], fR: [-0.12, 0, 0.36], fL: [0.13, 0, -0.3, 0.5, 0.2] },
  { u: 1.36, hip: [-0.1, -0.21, 0.15], hipR: [0.1, -0.68, 0.04], spine: [0.16, -0.36, 0.04], chest: [0.12, -0.44, 0.1], head: [-0.1, 0.96, 0.1], R: [-0.62, -0.22, -0.24], dR: [-0.56, 0.8, -0.2], L: [-0.42, -0.1, 0.62], dL: [-0.9, 0.05, 0.3], fR: [-0.12, 0, 0.36], fL: [0.13, 0, -0.28, 0.8, 0], jaw: 0.2 },
  { u: 1.86, hip: [-0.05, -0.16, 0.12], hipR: [0.1, -0.42, 0], spine: [0.2, -0.18, 0], chest: [0.18, -0.2, 0.03], head: [-0.16, 0.6, 0], R: [-0.4, -0.4, 0.24], dR: [-0.4, 0.9, 0.1], L: [-0.1, -0.5, 0.56], dL: [-0.6, -0.4, 0.6], fR: [-0.11, 0, 0.32], fL: [0.12, 0, 0.0, 0, 0.1] }, on(REST, 2.4),
];
// Verordnungen: blättert den Packen auf, drückt ihn an die Brust, wirft ihn weg wie etwas Heißes
const DECREE: Key[] = [
  { u: 0.3, hip: [0, -0.1, -0.02], hipR: [0.04, 0.06, 0], spine: [0.22, 0.04, 0], chest: [0.24, 0.06, 0], head: [0.24, -0.1, 0.05], R: [-0.36, -0.3, 0.4], dR: [-0.3, 0.94, 0.1], L: [0.06, -0.26, 0.44], dL: [-0.7, 0.3, 0.6], jaw: 0.3 },
  { u: 0.86, hip: [0.08, -0.2, -0.14], hipR: [0.0, 0.62, -0.04], spine: [0.04, 0.32, -0.03], chest: [-0.02, 0.42, -0.08], head: [0.0, -0.9, 0.06], R: [-0.36, -0.26, 0.46], dR: [-0.1, 0.96, 0.2], L: [0.46, 0.36, -0.2], dL: [0.2, 0.7, -0.6], fR: [-0.1, 0, 0.2], fL: [0.13, 0, -0.28, 0, 0.4], jaw: 0.4 },
  { u: 1.06, hip: [0, -0.22, 0.14], hipR: [0.16, -0.16, 0], spine: [0.18, -0.1, 0], chest: [0.16, -0.14, 0], head: [-0.3, 0.26, 0], R: [-0.56, -0.34, 0], dR: [-0.44, 0.88, 0], L: [0.24, 0.0, 0.9], dL: [0, 0.1, 1], fR: [-0.12, 0, 0.38], fL: [0.13, 0, -0.3, 0.5, 0.2], jaw: 0.9 },
  { u: 1.36, hip: [-0.05, -0.23, 0.17], hipR: [0.18, -0.46, 0.02], spine: [0.22, -0.24, 0.02], chest: [0.2, -0.3, 0.06], head: [-0.3, 0.66, 0], R: [-0.6, -0.3, -0.1], dR: [-0.5, 0.84, -0.1], L: [-0.14, -0.4, 0.8], dL: [-0.6, -0.3, 0.7], fR: [-0.12, 0, 0.38], fL: [0.13, 0, -0.3, 0.7, 0.1], jaw: 0.5 },
  { u: 1.86, hip: [0, -0.14, 0.06], hipR: [0.06, -0.24, 0], spine: [0.16, -0.05, 0], chest: [0.16, -0.06, 0], head: [-0.1, 0.36, 0.06], R: [-0.36, -0.42, 0.32], dR: [-0.5, 0.84, 0.2], L: [0.3, -0.1, 0.46], dL: [-0.3, 0.7, 0.5], fR: [-0.11, 0, 0.3], fL: [0.12, 0, -0.1] }, on(REST, 2.4),
];
// Zugesperrt: dreht einen unsichtbaren Schlüssel mit dem ganzen Unterarm, stößt dann den Hammerstiel auf – zu
const LOCK: Key[] = [
  { u: 0.28, hip: [0.02, -0.12, 0.02], hipR: [0.06, 0.1, 0], spine: [0.24, 0.05, 0], chest: [0.22, 0.08, 0], head: [-0.06, -0.14, 0.04], R: [-0.4, -0.26, 0.4], dR: [-0.1, 0.98, 0.1], L: [0.12, -0.3, 0.74], dL: [0.6, 0.6, 0.6] },
  { u: 0.58, hip: [0.02, -0.12, 0.03], hipR: [0.06, 0.18, 0], spine: [0.24, 0.08, 0], chest: [0.22, 0.12, 0.04], head: [0.0, -0.26, 0.12], R: [-0.42, 0.0, 0.42], dR: [-0.05, 0.99, 0.05], L: [0.12, -0.28, 0.76], dL: [-0.7, 0.3, 0.6] },
  { u: 0.86, hip: [0.0, -0.02, -0.06], hipR: [-0.06, 0.06, 0], spine: [0.02, 0.04, 0], chest: [-0.04, 0.05, 0.03], head: [0.06, -0.1, 0.05], R: [-0.42, 0.34, 0.4], dR: [-0.04, 0.99, -0.05], L: [0.2, -0.1, 0.6], dL: [-0.9, 0.0, 0.4], fR: [-0.12, 0, -0.2], fL: [0.12, 0, 0.16], jaw: 0.3 },
  { u: 1.06, hip: [0, -0.28, 0.06], hipR: [0.18, 0, 0], spine: [0.28, 0, 0], chest: [0.24, 0, 0], head: [-0.34, 0, 0], R: [-0.4, -0.46, 0.5], dR: [0, 0.99, 0.1], L: [0.5, -0.6, 0.3], dL: [0.4, -0.7, 0.5], fR: [-0.12, 0, -0.2, 0.2], fL: [0.12, 0, 0.18], jaw: 0.6 },
  { u: 1.36, hip: [0, -0.33, 0.07], hipR: [0.22, 0, 0], spine: [0.32, 0, 0], chest: [0.28, 0, 0], head: [-0.38, 0, 0], R: [-0.4, -0.48, 0.5], dR: [0, 0.99, 0.1], L: [0.56, -0.66, 0.24], dL: [0.4, -0.7, 0.5], fR: [-0.12, 0, -0.2, 0.25], fL: [0.12, 0, 0.18], jaw: 0.1 },
  { u: 1.8, hip: [0, -0.16, 0.02], hipR: [0.08, -0.06, 0], spine: [0.2, 0, 0], chest: [0.18, 0, 0], head: [-0.2, 0.3, 0], R: [-0.36, -0.46, 0.44], dR: [-0.2, 0.96, 0.15], L: [0.34, -0.5, 0.36] }, on(REST, 2.4),
];
// „Ruhe im Saal!“: ein Schlag in die Luft, dann erstarrt er mit gehobenem Hammer und lauscht, die Hand hinter dem Ohr
const LISTEN: Key[] = [
  { u: 0.12, two: 0, hip: [0.02, -0.12, 0.02], hipR: [0.08, 0, 0], spine: [0.22, 0, 0], chest: [0.2, 0, 0], head: [0, 0, 0], R: [-0.34, -0.56, 0.4], dR: [-0.3, 0.6, 0.7], L: [0.3, -0.6, 0.3] },
  { u: 0.24, hip: [0, 0.01, -0.03], hipR: [-0.08, -0.14, 0], spine: [-0.08, -0.04, 0], chest: [-0.16, -0.06, 0], head: [-0.14, 0.14, 0], R: [-0.34, 0.6, 0.24], dR: [0, 0.98, -0.2], L: [0.6, 0.1, 0.36], dL: [0.4, 0.6, 0.6], jaw: 1, fR: [-0.12, 0, -0.18], fL: [0.12, 0, 0.18] },
  { u: 0.42, hip: [0, -0.02, 0.0], hipR: [-0.02, -0.12, 0], spine: [0.02, 0, 0], chest: [0, 0, 0], head: [-0.2, 0.1, 0], R: [-0.3, 0.54, 0.3], dR: [0, 0.98, -0.1], L: [0.6, -0.1, 0.4], dL: [0.4, 0.4, 0.7], jaw: 0.5 },
  { u: 0.62, hip: [0.04, -0.08, 0.04], hipR: [0.04, -0.2, 0.03], spine: [0.1, 0.04, 0.05], chest: [0.1, 0.05, 0.08], head: [0.04, 0.24, 0.3], R: [-0.28, 0.46, 0.24], dR: [0.1, 0.92, -0.36], L: [0.12, 0.16, 0.12], dL: [-0.2, 0.9, 0.2], jaw: 0 },
  { u: 0.86, hip: [0.05, -0.1, 0.05], hipR: [0.04, -0.2, 0.03], spine: [0.12, 0.05, 0.05], chest: [0.1, 0.05, 0.08], head: [0.06, 0.24, 0.32], R: [-0.26, 0.5, 0.2], dR: [0.12, 0.9, -0.42], L: [0.1, 0.18, 0.1], dL: [-0.2, 0.9, 0.2] },
  { u: 2, hip: [0.05, -0.1, 0.05], hipR: [0.04, -0.2, 0.03], spine: [0.12, 0.05, 0.05], chest: [0.1, 0.05, 0.08], head: [0.06, 0.24, 0.32], R: [-0.26, 0.5, 0.2], dR: [0.12, 0.9, -0.42], L: [0.1, 0.18, 0.1], dL: [-0.2, 0.9, 0.2] },
  { u: 2.3, hip: [0, -0.12, 0], hipR: [0.04, -0.1, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.1, 0, 0.05], R: [-0.3, -0.3, 0.4], dR: [-0.3, 0.9, 0.2], L: [0.2, -0.3, 0.4], dL: [-0.4, 0.4, 0.7] }, on(REST, 2.7),
];
/** Lauscht nach einer Seite, dann nach der anderen: verlagert das Gewicht, hält den Atem an, zuckt */
const hark = (p: Pose, t: number, u: number) => { if (u < 0.62 || u > 2.15) return; const w = Math.min(1, (u - 0.62) * 5) * Math.min(1, (2.15 - u) * 7), s = Math.tanh(2.4 * Math.sin(t * 1.35)), j = Math.max(0, Math.sin(t * 3.1 + 1)) ** 12; p[C.head + 1]! += (0.46 * s + 0.3 * j) * w; p[C.head + 2]! -= 0.24 * (s + 1) * 0.5 * w; p[C.hip]! -= 0.09 * (s + 1) * 0.5 * w; p[C.chest + 1]! += 0.18 * s * w; p[C.spine + 2]! -= 0.06 * s * w; p[C.R + 1]! += (0.03 * Math.sin(t * 2.2) + 0.012 * Math.sin(t * 31)) * w; p[C.L + 1]! += 0.05 * j * w; };
// Die Tür gibt nach: Er stemmt sich mit dem Rücken gegen sie, die Arme breit, jeder Stoß wirft ihn vor
const BRACE: Key[] = [
  { u: 0.1, two: 0, hip: [0, -0.12, 0.05], hipR: [0.08, 0.1, 0], spine: [0.2, 0.06, 0], chest: [0.18, 0.1, 0], head: [0, -0.5, 0], R: [-0.4, -0.3, 0.4], dR: [-0.4, 0.86, 0.3], L: [0.4, -0.2, 0.4], jaw: 0.6 },
  { u: 0.24, hip: [0, -0.2, -0.13], hipR: [-0.16, 0, 0], spine: [-0.14, 0, 0], chest: [-0.18, 0, 0], head: [0.16, 0, 0], R: [-0.7, 0.04, 0.0], dR: [-0.6, 0.66, 0.4], L: [0.76, 0.06, -0.06], dL: [0.9, 0.3, 0.1], jaw: 0.8, fR: [-0.18, 0, 0.16], fL: [0.18, 0, 0.32] },
  { u: 0.86, hip: [0, -0.3, -0.16], hipR: [-0.2, 0.04, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0, 0], head: [0.2, 0.1, 0], R: [-0.72, 0.1, -0.04], dR: [-0.6, 0.7, 0.3], L: [0.78, 0.12, -0.12], dL: [0.9, 0.3, 0], jaw: 0.5, fR: [-0.18, 0, 0.16], fL: [0.18, 0, 0.32] },
  { u: 1.06, hip: [0, -0.24, 0.16], hipR: [0.16, 0.1, 0], spine: [0.24, 0.04, 0], chest: [0.24, 0.05, 0], head: [-0.3, 0, 0], R: [-0.74, 0.1, 0.3], dR: [-0.6, 0.6, 0.5], L: [0.74, 0.2, 0.34], dL: [0.6, 0.5, 0.6], jaw: 1, fR: [-0.18, 0, 0.16, 0.4], fL: [0.17, 0, 0.42] },
  { u: 1.36, hip: [0, -0.36, 0.24], hipR: [0.3, 0.14, 0], spine: [0.34, 0.05, 0], chest: [0.32, 0.06, 0], head: [-0.4, 0, 0], R: [-0.6, -0.4, 0.5], dR: [-0.3, 0.6, 0.7], L: [0.6, -0.3, 0.6], dL: [0.4, 0, 0.9], jaw: 0.8, fR: [-0.17, 0, -0.06, 0.6], fL: [0.17, 0, 0.42] },
  { u: 1.9, hip: [0, -0.24, 0.12], hipR: [0.16, 0.05, 0], spine: [0.28, 0, 0], chest: [0.26, 0, 0], head: [-0.1, -0.5, 0], R: [-0.4, -0.5, 0.44], dR: [-0.4, 0.8, 0.4], L: [0.36, -0.4, 0.44], jaw: 0.3, fR: [-0.12, 0, 0.0], fL: [0.14, 0, 0.26] }, on(REST, 2.45),
];
const rattled = (p: Pose, t: number, u: number) => { if (u > 0.98) return; const w = Math.min(1, u * 5) * Math.min(1, (0.98 - u) * 9), q = (t * 1.55) % 1, b = Math.exp(-q * 5) * Math.min(1, q * 16) * (0.5 + 0.9 * u) * w; p[C.hip + 2]! += 0.12 * b; p[C.hipR]! += 0.16 * b; p[C.chest]! += 0.24 * b; p[C.head]! -= 0.26 * b; p[C.head + 1]! += 0.4 * Math.sin(t * 1.9) * w * (1 - b); p[C.R + 2]! += 0.16 * b; p[C.L + 2]! += 0.16 * b; p[C.chest + 2]! += 0.02 * Math.sin(t * 39) * w; p[C.hip + 1]! -= 0.04 * b; };
// Leute, die ihn hören: legt die Hand an den Mund, ruft in den Keller und weist auf die Eindringlinge
const WITNESS: Key[] = [
  { u: 0.3, hip: [0, -0.1, -0.02], hipR: [0.04, 0.2, 0], spine: [0.2, 0.1, 0], chest: [0.2, 0.14, 0], head: [0.06, -0.3, 0], R: [-0.3, -0.5, 0.4], dR: [-0.5, 0.8, 0.3], L: [0.16, -0.2, 0.44], dL: [-0.4, 0.7, 0.5] },
  { u: 0.86, hip: [0.05, 0.0, -0.09], hipR: [-0.08, 0.44, -0.02], spine: [-0.06, 0.2, 0], chest: [-0.14, 0.26, -0.04], head: [-0.14, -0.4, 0.04], R: [-0.36, -0.42, 0.42], dR: [-0.5, 0.8, 0.3], L: [0.12, 0.14, 0.36], dL: [-0.4, 0.8, 0.4], jaw: 1, fR: [-0.11, 0, 0.12], fL: [0.12, 0, -0.2, 0, 0.3] },
  { u: 1.06, hip: [0, -0.16, 0.14], hipR: [0.1, -0.16, 0], spine: [0.14, -0.08, 0], chest: [0.1, -0.1, 0], head: [-0.26, 0.24, 0], R: [-0.5, -0.4, 0.1], dR: [-0.6, 0.78, 0], L: [0.2, 0.02, 0.96], dL: [0, 0.1, 1], jaw: 0.9, fR: [-0.12, 0, 0.32], fL: [0.12, 0, -0.24, 0.3, 0.2] },
  { u: 1.36, hip: [0, -0.17, 0.16], hipR: [0.12, -0.22, 0], spine: [0.16, -0.1, 0], chest: [0.12, -0.14, 0], head: [-0.28, 0.32, 0], R: [-0.52, -0.38, 0.06], dR: [-0.6, 0.78, 0], L: [0.2, 0.06, 0.98], dL: [0, 0.14, 1], jaw: 0.7, fR: [-0.12, 0, 0.32], fL: [0.12, 0, -0.24, 0.4, 0.2] },
  { u: 1.95, hip: [0, -0.12, 0.08], hipR: [0.06, -0.2, 0], spine: [0.16, -0.05, 0], chest: [0.14, -0.06, 0], head: [-0.16, 0.6, 0], L: [0.24, -0.1, 0.84], dL: [0.1, 0.3, 0.9], R: [-0.4, -0.44, 0.24], jaw: 0.2 }, on(REST, 2.5),
];
/** Schließt sich ein: reißt die Ketten um sich, rollt sich zusammen, der Hammer liegt ihm quer im Arm; am Ende sprengt er alles auf */
const CURL: Key[] = [
  { u: 0.03, two: 0, hip: [0, -0.02, 0], hipR: [-0.06, 0, 0], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], head: [-0.1, 0, 0], R: [-0.7, 0.1, 0.36], dR: [-0.3, 0.92, 0.1], L: [0.7, 0.1, 0.36], dL: [0.4, 0.6, 0.6], jaw: 1, fR: [-0.14, 0, -0.1], fL: [0.14, 0, 0.14] },
  { u: 0.075, hip: [0, -0.3, 0], hipR: [0.16, 0, 0], spine: [0.36, 0, 0], chest: [0.34, 0, 0], head: [0.3, 0, 0], R: [-0.06, -0.5, 0.36], dR: [0.86, 0.42, 0.2], L: [-0.02, -0.34, 0.3], dL: [-0.95, 0.1, 0.2], jaw: 0 },
  { u: 0.95, hip: [0, -0.34, 0], hipR: [0.16, 0, 0], spine: [0.38, 0, 0], chest: [0.36, 0, 0], head: [0.36, 0, 0], R: [-0.06, -0.5, 0.36], dR: [0.86, 0.42, 0.2], L: [-0.02, -0.34, 0.3], dL: [-0.95, 0.1, 0.2] },
  { u: 0.985, hip: [0, -0.4, 0.02], hipR: [0.2, 0, 0], spine: [0.42, 0, 0], chest: [0.42, 0, 0], head: [0.4, 0, 0], R: [-0.1, -0.5, 0.34], dR: [0.7, 0.66, 0.2], L: [0.04, -0.36, 0.3] },
  { u: 1.06, hip: [0, 0.02, 0.04], hipR: [-0.14, 0, 0], spine: [-0.2, 0, 0], chest: [-0.32, 0, 0], head: [-0.26, 0, 0], R: [-0.8, 0.2, 0.26], dR: [-0.6, 0.76, 0.2], L: [0.86, 0.24, 0.16], dL: [0.8, 0.5, 0.1], jaw: 1 },
  { u: 1.36, hip: [0, 0.03, 0.02], hipR: [-0.16, 0, 0], spine: [-0.22, 0, 0], chest: [-0.36, 0, 0], head: [-0.3, 0, 0], R: [-0.84, 0.26, 0.1], dR: [-0.7, 0.7, 0.1], L: [0.9, 0.3, 0.0], dL: [0.8, 0.5, 0], jaw: 1 },
  { u: 2.1, hip: [0, -0.16, 0], hipR: [0.08, 0, 0], spine: [0.24, 0, 0], chest: [0.24, 0, 0], head: [0.1, 0, 0], R: [-0.44, -0.5, 0.3], dR: [-0.5, 0.8, 0.3], L: [0.44, -0.5, 0.3], jaw: 0.4, fR: [-0.12, 0, -0.12], fL: [0.12, 0, 0.14] }, on(REST, 2.6),
];
/** Siebzehn Sekunden in den Ketten: schwerer Atem, alle paar Sekunden ein Schluchzen, ein Blick über den Kragen, ein Ruck an der Kette */
const huddle = (p: Pose, t: number, u: number) => {
  if (u < 0.08 || u > 0.97) return; const w = Math.min(1, (u - 0.08) * 30) * Math.min(1, (0.97 - u) * 30), b = Math.sin(t * 2.6), q = t % 4.6, S = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); }, peek = S((q - 0.6) / 0.35) * (1 - S((q - 1.9) / 0.4)), tug = S((q - 2.9) / 0.16) * Math.exp(-Math.max(0, q - 3.06) * 5), sob = Math.max(0, Math.sin(t * 9)) * S((q - 3.4) / 0.2) * (1 - S((q - 4.2) / 0.3)), side = Math.floor(t / 4.6) % 2 ? 1 : -1;
  p[C.chest]! += (0.035 * b - 0.16 * peek + 0.05 * sob) * w; p[C.spine]! += (0.02 * b - 0.12 * peek) * w; p[C.hip + 1]! += (0.012 * b + 0.07 * peek - 0.05 * tug + 0.02 * sob) * w; p[C.head]! += (-0.62 * peek + 0.08 * sob) * w; p[C.head + 1]! += side * (0.7 * Math.sin(Math.min(1, Math.max(0, (q - 0.9) / 0.9)) * Math.PI * 2) * peek) * w; p[C.chest + 1]! += side * 0.3 * tug * w; p[C.hipR + 1]! += side * 0.16 * tug * w; p[C.L]! += 0.12 * tug * w; p[C.R]! -= 0.1 * tug * w; p[C.chest + 2]! += 0.015 * Math.sin(t * 37) * w;
};
const maul = { main: 'both', heft: 0.8 } as const, cast = { heft: 0.4, main: 'both' } as const;
export const OSRIC_MOVES: MoveSet = {
  os_gavel: blow(GAVEL, { ...maul, main: 'R', swing: 0.19, follow: 0.13, lead: 0.9, add: wince() }), os_keys: blow(KEYS, { main: 'L', swing: 0.18, follow: 0.2, heft: 0.5 }), os_decree: blow(DECREE, { main: 'L', swing: 0.17, follow: 0.2, heft: 0.4 }), os_locks: blow(LOCK, { main: 'R', swing: 0.15, follow: 0.12, heft: 0.6, lead: 0.6, add: wince(0.7) }), os_witness: blow(WITNESS, { main: 'L', swing: 0.18, heft: 0.3 }),
  os_hush: blow(LISTEN, { ...cast, sustain: true, lead: 0, settle: 0, swing: 0.2, add: hark }), os_crowd: blow(BRACE, { ...cast, swing: 0.16, follow: 0.2, lead: 0.6, add: rattled }), os_shut: blow(CURL, { ...cast, swing: 0.3, follow: 0.2, lead: 0.3, dip: 0, gaze: 0, add: huddle }),
  'os_gavel@2': blow(harder(GAVEL, 0.05, 0.1, 0.9), { ...maul, main: 'R', swing: 0.17, follow: 0.14, lead: 0.9, add: wince(1.5) }), 'os_keys@2': blow(harder(KEYS, 0.06, 0.12, 0.9), { main: 'L', swing: 0.16, follow: 0.24, heft: 0.7, add: wince(1) }), 'os_decree@2': blow(harder(DECREE, 0.05, 0.1, 1), { main: 'L', swing: 0.15, follow: 0.24, heft: 0.6 }),
};
/** Szenen Osrics aus life_under.ts mit Schritten und Verzug der Glieder */ export const osricScene = revise;
/** Stab senkrecht aufgestellt, Kopf im Nacken, die Linke am Mund: Er ruft und hört nicht auf. */
const CALL: Key[] = [
  { u: 0.4, two: 0, hip: [0, -0.02, 0], hipR: [0.04, 0, 0], spine: [0.1, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0], R: [-0.42, -0.1, 0.34], dR: [0, 1, 0.05], L: [0.24, -0.1, 0.5], dL: [-0.6, 0.2, 0.7], jaw: 0.2, fR: [-0.13, 0, -0.1], fL: [0.13, 0, 0.14] },
  { u: 0.95, hip: [0, 0.03, 0.02], hipR: [-0.08, 0, 0], spine: [-0.16, 0, 0], chest: [-0.22, 0, 0], head: [-0.26, 0, 0], R: [-0.46, 0.06, 0.3], dR: [-0.08, 0.99, 0], L: [0.2, 0.16, 0.34], dL: [-0.5, 0.7, 0.4], jaw: 1 },
  { u: 2, hip: [0, 0.03, 0.02], hipR: [-0.08, 0, 0], spine: [-0.16, 0, 0], chest: [-0.22, 0, 0], head: [-0.26, 0, 0], R: [-0.46, 0.06, 0.3], dR: [-0.08, 0.99, 0], L: [0.2, 0.16, 0.34], dL: [-0.5, 0.7, 0.4], jaw: 1 },
  { u: 2.6, two: 0, hip: [0, -0.05, 0], hipR: [0, -0.1, 0], spine: [0, 0.04, 0], chest: [0, 0.06, 0], head: [-0.06, 0.08, 0], R: [-0.34, -0.34, 0.36], dR: [-0.05, 0.98, 0.15], L: [0.2, -0.26, 0.42], dL: [-0.55, 0.1, 0.8], jaw: 0, fR: [-0.13, 0, -0.1], fL: [0.13, 0, 0.14] },
];
/** Der Mund geht im Takt der Wörter, der Stab schlägt dazu auf. */
const speak = (p: Pose, t: number, u: number) => { if (u < 0.8 || u > 2.1) return; p[C.jaw]! = 0.35 + 0.65 * Math.abs(Math.sin(t * 7.3)) * (0.6 + 0.4 * Math.sin(t * 2.1)); p[C.head + 1]! += Math.sin(t * 1.4) * 0.35; const b = Math.max(0, Math.sin(t * 4.2)); p[C.R + 1]! += b * b * 0.09; p[C.chest]! += b * 0.04; };
export const CRIER_MOVES: MoveSet = {
  wz_proclaim: { k: CALL, o: { ...hold, add: speak } },
  wz_shout: { k: CALL, o: { fullBody: true, blend: 0.16, add: (p, _t, u) => { if (u > 0.9 && u < 2) p[C.chest]! += 0.3 * Math.exp(-(u - 0.9) * 4); } } },
  wz_gather: { k: CALL, o: { fullBody: true, blend: 0.18, add: speak } },
};
