/** Bewegungen der Soldaten, je Clip der Fähigkeit (data/enemies/soldiers.ts). Zeiten nach `strikeU`: 0,86 Spannung, 1,06 Berührung, 1,36 Ende des Durchschwungs. Alle holen knapp und gerade aus, wie eingedrillt. */
import type { V3 } from '../core/rig';
import type { ClipSet, MoveSet } from '../anim/clips';
import { KNIGHT } from '../anim/foes';
import type { Key } from '../anim/pose';
import { GREAT, join, smash, strike, type Move } from '../anim/strikes';
import { family } from '../anim/weight';
import { shoot } from './enemies_c_archer';

// ---------------------------------------------------------------- Pikenier: Pike fällen, Stich in gerader Bahn
/** Waffenrichtungen gleichen die Drehung des Rumpfs aus: Die Spitze zeigt die ganze Zeit aufs Ziel */
const STAB = { ...GREAT.greatStab, load: [[-0.16, -0.3, 0.08], [0.6, 0.06, 0.8]] as [V3, V3], via: [[-0.14, -0.28, 0.46], [0.12, 0.1, 1]] as [V3, V3], hit: [[0.0, -0.2, 0.84], [-0.3, 0.14, 0.95]] as [V3, V3], end: [[-0.06, -0.18, 0.86], [-0.6, 0.18, 0.8]] as [V3, V3], twist: 0.55, heft: 0.4 };
const LEVEL: Key = { u: 0.42, R: [-0.12, -0.42, 0.3], dR: [0.4, 0.16, 0.9], two: 1, hip: [0, -0.1, -0.05] };
export const PIKE: ClipSet = {
  thrust: { ...strike({ ...STAB, more: [LEVEL] }), more: [strike({ ...STAB, sink: 0.12, more: [{ ...LEVEL, hip: [0, -0.18, -0.05] }] })] }, attack1: strike({ ...STAB, more: [LEVEL] }),
  // Schaftstoß: die Pike quer vor der Brust, mit beiden Armen weggedrückt
  sweep: { o: { strike: true, heft: 0.4, gaze: 0.8, blend: 0.14 }, k: [
    { u: 0.5, R: [-0.04, -0.3, 0.42], dR: [0.94, 0.3, 0.1], two: 1, hip: [0, -0.08, -0.08], hipR: [0, 0, 0], spine: [-0.04, 0, 0], chest: [-0.06, 0, 0] }, { u: 0.86, R: [-0.02, -0.26, 0.34], dR: [0.96, 0.24, 0.04], two: 1, hip: [0, -0.11, -0.12], spine: [-0.06, 0, 0], chest: [-0.08, 0.05, 0], fL: [0.05, 0.08, 0.06, -0.2], fR: [-0.05, 0, -0.2] },
    { u: 1.06, R: [-0.04, -0.12, 0.78], dR: [0.96, 0.18, 0.1], two: 1, hip: [0, -0.13, 0.14], hipR: [0.08, 0, 0], spine: [0.12, 0, 0], chest: [0.1, 0, 0], head: [-0.2, 0, 0], fL: [0.05, 0, 0.36], fR: [-0.05, 0, -0.26, 0.4] }, { u: 1.36, R: [-0.04, -0.1, 0.82], dR: [0.96, 0.18, 0.1], two: 1, hip: [0, -0.14, 0.18], spine: [0.14, 0, 0], chest: [0.12, 0, 0], head: [-0.22, 0, 0] }, { u: 2.1, R: [0, -0.4, 0.5], dR: [0.7, 0.6, 0.3], two: 1, hip: [0, -0.1, 0.06], fL: [0.05, 0, 0.3], fR: [-0.05, 0, -0.24, 0.2] }] },
};
/** Ausfall: ganz tief geladen, dann bleibt die Pike im Lauf gestreckt */
export const PIKE_MOVES: MoveSet = { pike_lunge: { o: { strike: true, heft: 0.7, gaze: 0.8, blend: 0.16, run: true }, k: join(strike({ ...STAB, load: [[-0.2, -0.36, 0.02], [0.6, 0.06, 0.8]], drive: 1.7, sink: 0.12, heft: 0.7 }).k, [LEVEL, { u: 1.75, R: [-0.06, -0.18, 0.86], dR: [-0.52, 0.17, 0.84] }, { u: 2, R: [-0.04, -0.2, 0.84], dR: [-0.42, 0.16, 0.9] }]) } };

// ---------------------------------------------------------------- Schildknecht: Stoß wie der Ritter; die Schildkante fällt wie ein Fallbeil
export const SHIELD: ClipSet = {
  thrust: KNIGHT.thrust!,
  slam: { o: { strike: true, heft: 1, gaze: 0.5, blend: 0.16, follow: 0.13 }, k: [
    { u: 0.45, L: [-0.02, -0.4, 0.5], dL: [0, 0.1, 1], hip: [0, -0.16, -0.06], hipR: [0.08, 0, 0], spine: [0.1, 0, 0], R: [-0.54, -0.6, 0], dR: [-0.3, 0.3, 0.9] }, { u: 0.86, L: [-0.06, 0.56, 0.48], dL: [0, 0.34, 0.94], hip: [0, 0.02, -0.12], hipR: [-0.14, 0, 0], spine: [-0.14, 0, 0], chest: [-0.2, 0.06, 0], head: [0.1, 0, 0], R: [-0.6, -0.4, -0.2], fR: [-0.06, 0, -0.24, 0.4], fL: [0.05, 0.1, 0.14, -0.1] },
    { u: 1.06, L: [-0.04, -0.42, 0.88], dL: [0, -0.3, 0.95], hip: [0, -0.3, 0.14], hipR: [0.26, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [-0.46, 0, 0], R: [-0.66, -0.3, -0.3], dR: [-0.5, 0.5, 0.6], fR: [-0.08, 0, -0.3, 0.6], fL: [0.08, 0, 0.42] }, { u: 1.4, L: [-0.04, -0.5, 0.82], dL: [0, -0.26, 0.96], hip: [0, -0.36, 0.14], hipR: [0.3, 0, 0], spine: [0.28, 0, 0], chest: [0.22, 0, 0], head: [-0.5, 0, 0] },
    { u: 2.1, L: [-0.02, -0.5, 0.74], dL: [0.05, 0, 1], hip: [0, -0.22, 0.08], hipR: [0.16, 0, 0], spine: [0.14, 0, 0], chest: [0.1, 0, 0], head: [-0.24, 0, 0], R: [-0.5, -0.6, 0.05], fR: [-0.06, 0, -0.24, 0.3], fL: [0.06, 0, 0.32] }] },
};

// ---------------------------------------------------------------- Armbrustschütze: Schuss und Spannen sind zwei Handlungen
const shot: Move = { o: { strike: true, heft: 0.35, blend: 0.18 }, k: [...shoot.slice(0, 5), { u: 2.3, R: [-0.24, -0.5, 0.4], dR: [0.3, 0, 0.95], two: 1, hip: [0, -0.07, 0], head: [-0.04, 0.05, 0] }] };
/** Schlüssel des Spannens aus der Zinnenwache, gestreckt auf die ganze Handlung: Fuß in den Bügel, Sehne holen, hochreißen */
const cock: Move = { o: { blend: 0.2, fullBody: true }, k: shoot.slice(5).map((k) => ({ ...k, u: [0.7, 1.15, 1.72, 2.2][[1.76, 2.0, 2.38, 2.62].indexOf(k.u)]! })).flatMap((k) => (k.u === 1.15 ? [k, { ...k, u: 1.4 }] : [k])) };
/** Zeit im Spannen, in der die linke Hand die Sehne führt */ export const COCK = [1.4, 1.74] as const;
export const BOLT: ClipSet = {
  bow: shot, attack1: shot, interact: cock,
  // Tritt: die Armbrust hoch vor die Brust, der Stiefel fährt gerade vor
  thrust: { o: { strike: true, heft: 0.4, gaze: 0.8, blend: 0.12, fullBody: true }, k: [
    { u: 0.76, hip: [0.03, -0.08, -0.1], hipR: [-0.06, -0.1, 0], spine: [0.04, 0, 0], chest: [0.04, 0.05, 0], R: [-0.1, -0.4, 0.4], dR: [0.7, 0.6, 0.4], two: 1, fR: [-0.02, 0.42, 0.12, -0.2], fL: [0.03, 0, -0.04] }, { u: 0.98, hip: [0.03, -0.04, 0.06], hipR: [-0.3, -0.05, 0], spine: [-0.06, 0, 0], chest: [0.02, 0, 0], head: [0.2, 0, 0], R: [-0.14, -0.4, 0.34], dR: [0.7, 0.6, 0.4], two: 1, fR: [0.02, 0.5, 1.0, -0.7], fL: [0.03, 0, -0.06, 0.1] },
    { u: 1.36, hip: [0.02, -0.06, 0.1], hipR: [-0.24, -0.05, 0], fR: [0.02, 0.46, 0.92, -0.5], fL: [0.03, 0, -0.08, 0.2] }, { u: 1.9, hip: [0, -0.1, 0.1], hipR: [0.04, -0.1, 0], fR: [-0.02, 0, 0.3], fL: [0.03, 0, -0.14, 0.2] }, { u: 2.5, fR: [-0.04, 0.03, 0.04] }] },
};

// ---------------------------------------------------------------- Trommlerin: Wirbel im Modell (`life`), hier nur Haltung und Paukenschlag
const over = (b: V3, c: V3): Partial<Key> => ({ R: b, dR: [0.2, 0.9, 0.3], L: c, dL: [-0.2, 0.9, 0.3] });
const boom: Move = { o: { strike: true, heft: 0.8, gaze: 0.6, blend: 0.14 }, k: [
  { u: 0.5, ...over([-0.2, 0.1, 0.4], [0.2, 0.14, 0.4]), hip: [0, -0.05, -0.05], chest: [-0.06, 0, 0] }, { u: 0.86, ...over([-0.26, 0.66, 0.24], [0.26, 0.7, 0.24]), hip: [0, 0.02, -0.08], spine: [-0.08, 0, 0], chest: [-0.2, 0, 0], head: [-0.06, 0, 0], fL: [0.03, 0.06, 0.08] },
  { u: 1.06, R: [0.12, -0.46, 0.54], dR: [0.3, -0.62, 0.74], L: [0.08, -0.46, 0.58], dL: [-0.26, -0.62, 0.76], hip: [0, -0.16, 0.08], spine: [0.12, 0, 0], chest: [0.14, 0, 0], head: [0.1, 0, 0], fL: [0.04, 0, 0.26], fR: [-0.04, 0, -0.18, 0.2] }, { u: 1.3, R: [0.06, -0.2, 0.56], dR: [0.2, 0.3, 0.9], L: [-0.02, -0.2, 0.6], dL: [-0.2, 0.3, 0.9], hip: [0, -0.12, 0.06] }, { u: 1.7, R: [0.1, -0.36, 0.52], dR: [0.3, 0, 0.9], L: [0.06, -0.36, 0.56], dL: [-0.3, 0, 0.9], fL: [0.03, 0, 0.2] }] };
const march: Move = { o: { blend: 0.2 }, k: [{ u: 0.6, R: [0.06, -0.2, 0.54], dR: [0.3, 0.4, 0.84], L: [0.02, -0.2, 0.56], dL: [-0.3, 0.4, 0.84], hip: [0, -0.03, 0], chest: [-0.1, 0, 0], head: [-0.1, 0, 0] }, ...[1, 2.05].map((u): Key => ({ u, R: [0.12, -0.44, 0.52], dR: [0.32, -0.46, 0.84], L: [0.08, -0.44, 0.56], dL: [-0.28, -0.46, 0.86], hipR: [0, 0, 0], spine: [-0.03, 0, 0], chest: [-0.08, 0, 0], head: [-0.08, 0, 0], fL: [0.05, 0, 0.1], fR: [-0.05, 0, -0.08] }))] };
export const DRUM: ClipSet = { channel: march, shout: march, roar: march, castUp: march, slam: boom, attack1: boom, heavy: boom };

// ---------------------------------------------------------------- Feldhelfer: kniet nieder und drückt mit beiden Händen
const down: Partial<Key> = { hip: [0, -0.46, 0.04], hipR: [0.26, 0, 0], spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [0.06, 0, 0], fR: [-0.05, 0, -0.38, 1.15], fL: [0.07, 0, 0.24] };
const kneel: Move = { o: { blend: 0.24, fullBody: true, add: (p, t, u) => { const k = Math.min(1, Math.max(0, (u - 0.8) * 4)) * Math.min(1, Math.max(0, (2.1 - u) * 5)), q = Math.max(0, Math.sin(t * 5.2)) ** 2 * k; p[1]! -= 0.035 * q; p[6]! += 0.07 * q; p[16]! -= 0.06 * q; p[22]! -= 0.06 * q; } }, k: [{ u: 0.5, hip: [0, -0.26, 0.02], spine: [0.2, 0, 0], R: [-0.1, -0.7, 0.5], L: [0.1, -0.7, 0.5], fL: [0.06, 0.04, 0.2] }, ...[0.95, 2.1].map((u): Key => ({ u, ...down, R: [0.12, -0.72, 0.6], dR: [0.5, -0.5, 0.7], L: [-0.08, -0.72, 0.62], dL: [-0.5, -0.5, 0.7] })), { u: 2.6, hip: [0, -0.2, 0], spine: [0.1, 0, 0], fR: [-0.03, 0.05, -0.12, 0.3] }] };
export const MEND: ClipSet = {
  channel: kneel, castGround: kneel, interact: kneel,
  // Verbandsrolle zuwerfen: die Linke schwingt von unten hoch
  castUp: { o: { strike: true, heft: 0.2, gaze: 0.6, blend: 0.18 }, k: [{ u: 0.5, L: [0.3, -0.6, 0.1], hip: [0, -0.1, -0.05] }, { u: 0.86, L: [0.4, -0.66, -0.3], dL: [0, -0.4, -0.8], R: [-0.4, -0.6, 0.3], hip: [0, -0.14, -0.08], hipR: [0, 0.3, 0], spine: [0.08, 0.16, 0], chest: [0.05, 0.24, 0], fL: [0.04, 0, 0.1] }, { u: 1.06, L: [0.06, 0.24, 0.92], dL: [0, 0.8, 0.5], hip: [0, -0.06, 0.08], hipR: [0, -0.2, 0], spine: [-0.02, -0.14, 0], chest: [-0.08, -0.2, 0], head: [-0.1, 0.2, 0], fR: [-0.04, 0, -0.2, 0.3], fL: [0.05, 0, 0.26] }, { u: 1.5, L: [0.08, 0.36, 0.84], dL: [0, 0.9, 0.4] }, { u: 2.1, L: [0.12, -0.2, 0.66], hip: [0, -0.06, 0.03] }] },
};

// ---------------------------------------------------------------- Kettenwerfer: über dem Kopf schwingen, werfen, Hand über Hand einholen
export const HOOK: ClipSet = {
  throw: { o: { strike: true, heft: 0.6, gaze: 0.7, blend: 0.18, add: (p, t, u) => { if (u < 0.98) { const k = Math.min(1, u * 2, (0.98 - u) * 9), a = t * 13; p[15]! += 0.16 * Math.cos(a) * k; p[17]! += 0.16 * Math.sin(a) * k; p[18]! += 0.9 * Math.cos(a) * k; p[20]! += 0.9 * Math.sin(a) * k; } else if (u > 1.4 && u < 2.3) { const a = t * 9, r = 0.5 + 0.5 * Math.sin(a), w = Math.min(1, (u - 1.4) * 6, (2.3 - u) * 6); p[17]! -= 0.34 * r * w; p[23]! -= 0.34 * (1 - r) * w; p[9]! += 0.06 * r * w; } } }, k: [
    { u: 0.4, R: [-0.3, 0.62, 0.05], dR: [0, 0.6, 0.2], L: [0.2, -0.3, 0.6], hip: [0, -0.08, -0.05], hipR: [-0.02, -0.2, 0], chest: [-0.06, -0.12, 0] }, { u: 0.86, R: [-0.4, 0.7, -0.28], dR: [0, 0.5, -0.6], L: [0.16, -0.1, 0.74], hip: [0, -0.1, -0.14], hipR: [-0.06, -0.4, 0], spine: [-0.06, -0.24, 0], chest: [-0.12, -0.4, 0], fR: [-0.05, 0, -0.26, 0.2], fL: [0.05, 0.07, 0.1, -0.2] },
    { u: 1.06, R: [-0.06, 0.12, 0.96], dR: [0, -0.05, 1], L: [0.4, -0.4, 0.2], hip: [0, -0.14, 0.16], hipR: [0.1, 0.3, 0], spine: [0.12, 0.12, 0], chest: [0.1, 0.14, 0], head: [-0.2, 0, 0], fR: [-0.05, 0, -0.3, 0.6], fL: [0.05, 0, 0.38] }, { u: 1.36, R: [0.02, -0.08, 0.95], dR: [0, 0, 1], L: [0.1, -0.24, 0.8], hip: [0, -0.18, 0.12], hipR: [0.08, 0.2, 0] },
    { u: 1.6, R: [0.02, -0.24, 0.86], dR: [0, 0, 1], L: [-0.04, -0.24, 0.86], dL: [0, 0, 1], hip: [0, -0.2, -0.12], hipR: [-0.1, 0, 0], spine: [-0.06, 0, 0], chest: [-0.04, 0, 0] }, { u: 2.3, R: [-0.1, -0.46, 0.6], dR: [0, -0.1, 1], L: [0.06, -0.44, 0.6], hip: [0, -0.14, -0.08], hipR: [-0.04, 0, 0], fR: [-0.05, 0, -0.26, 0.2], fL: [0.05, 0, 0.3] }] },
  sweep: family([strike({ load: [[-0.66, 0.16, -0.34], [-0.5, 0.4, -0.76]], via: [[-0.82, 0, 0.4], [-0.95, 0.05, 0.2]], hit: [[-0.24, -0.16, 0.92], [-0.24, -0.06, 1]], end: [[0.62, -0.26, 0.5], [0.96, -0.1, 0.1]], twist: 1.1, sink: 0.06, heft: 0.7 })]),
};

// ---------------------------------------------------------------- Schanzgräber: zwei kurze Schläge auf den Pfahl
/** Breite Schultern: Beide Hände müssen zur Mitte, sonst reicht die linke nicht an den Stiel */
const inward = (m: Move, d: number): Move => ({ ...m, k: m.k.map((k) => (k.R ? { ...k, R: [k.R[0] + d * (k.R[1] > 0 ? 1 : 0.7), k.R[1], k.R[2]] as V3 } : k)) });
const ram: Move = join2(smash({ R: [-0.12, -0.5, 0.7], dR: [0, -0.3, 0.95], two: 1, hop: 0.04 }));
function join2(m: Move): Move { return { ...m, k: join(m.k.filter((k) => k.u < 1.5), [{ u: 1.62, R: [0, 0.1, 0.6], dR: [0, 0.8, 0.5], two: 1, hip: [0, -0.12, 0.02] }, { u: 1.86, R: [0.05, -0.46, 0.7], dR: [0, -0.26, 0.95], two: 1, hip: [0, -0.24, 0.08] }, { u: 2.3, R: [0.02, -0.5, 0.56], dR: [0.2, 0.3, 0.9], two: 1, hip: [0, -0.12, 0.04] }]) }; }
/** Rammhammer: gerade vor die eigenen Füße, ohne Drall */
export const HAMMER: ClipSet = { castGround: inward(ram, 0.36), summon: inward(ram, 0.36), slam: inward(smash({ R: [-0.04, -0.54, 0.7], dR: [0.02, -0.14, 0.98], two: 1, hop: 0.05, twist: 0.1 }), 0.36) };
