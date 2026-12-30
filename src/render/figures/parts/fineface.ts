/**
 * Feines Gesicht mit Mimik für Figuren, die im Film und im Gespräch ganz nah zu sehen sind.
 * Der Kopf ist eine Höhenfläche `front(x, y)` in Kopfmaßen (1 = Kopfhöhe, Ursprung Schädelbasis); Augen, Lider, Brauen, Lippen und Zähne sind dünne Auflagen darauf.
 * Lid, Blick, Brauen, Mundwinkel und Kiefer hängen an eigenen Knochen; der Blick dreht sich, alles andere wird verschoben: `faceBones` vor dem Zeichnen, `setMien` je Bild.
 */
import { Quaternion, Vector3 } from 'three';
import type { Rig, V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { blend, INK } from './face';

const PI = Math.PI, clamp = (x: number) => Math.min(1, Math.max(0, x)), soft = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); }, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const G = (x: number, y: number, cx: number, cy: number, w: number, h: number) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);

export interface FineFace {
  /** Bartschatten 0..1: tönt Kinn, Kiefer und Wangenrand mit der Brauenfarbe */ stubble?: number;
  /** Hautton, Schattenton, Wangenton */ tone: string; deep: string; warm: string; /** Regenbogenhaut innen, Rand */ iris: string; rim: string; brow: string; lips: string; lipLow: string;
  /** 0 = erwachsen, 1 = Kind von sieben Jahren: große Augen, kleine Nase, runde Wangen, kurzes Kinn */ child?: number; /** Haarfarbe der Kopfhaut unter dem Haar, damit am Scheitel nie Haut durchblitzt */ scalp?: string; /** Eigenhelle der Haut */ own?: number; lit?: number; /** Charakter: Abweichungen vom Grundgesicht; ohne Angabe bleibt es unverändert */ build?: FaceBuild; /** Kopf ohne freie Kopfhaut (Haar, Hut, Haube): hinten und oben gröber */ lean?: boolean;
}
/** Formangaben eines eigenen Gesichts; 0 bzw. 1 = Grundgesicht */
export interface FaceBuild {
  /** Schädelbreite ± */ wide?: number; /** Kieferbreite ± */ jaw?: number; /** Kinn vor (+) oder zurück (−) */ chin?: number; /** Nase: Länge, Breite (1 = Grundform), Höcker */ nose?: [number, number, number]; /** Brauenwulst */ ridge?: number; /** Wangenknochen */ cheek?: number; /** eingefallene Wangen */ gaunt?: number;
  /** Öffnung der Augen, 1 = Grundform */ open?: number; /** Braue: Dicke (1 = Grundform), Neigung (+ = außen hoch, streng), Höhe */ browW?: number; browTilt?: number; browUp?: number; /** Fülle der Lippen, 1 = Grundform */ lip?: number; eye?: EyeBuild; mouth?: MouthBuild; brow?: BrowBuild;
  /** Neigung der Lidspalte (+ = außen höher), 0 = Grundform */ eyeTilt?: number; /** ohne Wimpern am äußeren Winkel */ bare?: boolean; /** Lid liegt um so viel weiter vor der Iris (Kopfmaße) */ lidOut?: number;
}
/** Eigene Augen. Maße in Kopfhöhen, Faktoren mit 1 = Grundform; was fehlt, bleibt wie im Grundgesicht */
export interface EyeBuild {
  /** Breite */ w?: number; /** Augen auseinander (+) oder zusammen (−) */ gap?: number; /** Höhe im Gesicht */ y?: number; /** äußerer Winkel höher (+) oder tiefer (−) */ slant?: number; /** Öffnung oben, unten. Zusammen mit `open` höchstens 1, sonst schließt das Lid nicht mehr */ up?: number; low?: number;
  /** höchste Stelle des Oberlids: über 1 außen, unter 1 innen */ peak?: number; /** Bogen des Oberlids: unter 1 kantig, über 1 spitz zulaufend */ arc?: number; /** Schlupflid 0..1: Haut hängt über dem äußeren Winkel */ hood?: number;
  /** Abstand der Lidfalte, 0 = keine */ fold?: number; /** Tränensack 0..1 */ bag?: number; /** Dicke der Wimpernkante, Länge der Wimpern (0 = keine), Ton */ line?: number; lash?: number; ink?: string; /** zwei Wimpern mehr */ rich?: boolean; /** Strich am Unterlid 0..1 */ under?: number;
  /** Größe von Iris und Pupille */ iris?: number; pupil?: number; /** Kranz um die Pupille: Ton und Anteil 0..1 */ core?: string; coreMix?: number; /** Breite des hellen Teils der Iris (0,82): kleiner = kräftiger dunkler Rand */ ring?: number;
}
/** Eigener Mund: Breite, Fülle oben und unten, Amorbogen (1 = Grundform), `smile` hebt die Winkel (+) oder senkt sie (−), `skew` hebt den linken gegen den rechten; `round` über 1 = Fülle sitzt in der Mitte */
export interface MouthBuild { w?: number; up?: number; low?: number; bow?: number; smile?: number; skew?: number; round?: number }
/** Eigene Brauen: Bogen und Abfall außen (1 = Grundform), Anfang und Ende verschoben, `blunt` 0..1 = außen stumpf statt spitz */
export interface BrowBuild { arch?: number; end?: number; from?: number; to?: number; blunt?: number; /** Anteil der Hautfarbe an den Enden, 1 = Grundform; 0 bei dunkler Braue, sonst steht dort ein rötliches Endstück */ fade?: number; /** Abstand des äußeren Endes von der Haut, 1 = Grundform; kleiner, wo es im Halbprofil über die Schläfe ragt */ lift?: number }
/** Breite, Vorder- und Rückkante des Schädels je Höhe */
const PROFILE: [y: number, w: number, zf: number, zb: number][] = [
  [0.006, 0.03, 0.352, 0.29], [0.014, 0.076, 0.384, 0.22], [0.032, 0.121, 0.404, 0.13], [0.061, 0.165, 0.414, 0.05], [0.105, 0.209, 0.419, -0.06], [0.157, 0.247, 0.422, -0.17], [0.217, 0.28, 0.425, -0.28], [0.3, 0.312, 0.428, -0.38], [0.42, 0.329, 0.43, -0.45], [0.53, 0.334, 0.432, -0.48],
  [0.64, 0.332, 0.424, -0.48], [0.75, 0.316, 0.396, -0.455], [0.84, 0.28, 0.348, -0.4], [0.92, 0.21, 0.262, -0.3], [0.97, 0.125, 0.155, -0.19], [1, 0.004, 0.01, -0.03]];
/** Schädelfläche in Kopfmaßen, gemeinsam für Gesicht und Haar */
export function skull(child = 0, b: FaceBuild = {}) {
  const { wide: bw = 0, jaw = 0, chin = 0, nose: [nLen, nWide, hump] = [1, 1, 0], ridge = 0, cheek = 0, gaunt = 0 } = b;
  const at = (y: number): [number, number, number] => { let i = 0; while (i < PROFILE.length - 2 && y > PROFILE[i + 1]![0]) i++; const a = PROFILE[Math.max(0, i - 1)]!, b = PROFILE[i]!, c = PROFILE[i + 1]!, d = PROFILE[Math.min(PROFILE.length - 1, i + 2)]!, k = clamp((y - b[0]) / (c[0] - b[0])); return [1, 2, 3].map((j) => { const m0 = ((c[j]! - a[j]!) / (c[0] - a[0] || 1)) * (c[0] - b[0]), m1 = ((d[j]! - b[j]!) / (d[0] - b[0] || 1)) * (c[0] - b[0]), k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * b[j]! + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * c[j]! + (k3 - k2) * m1; }) as [number, number, number]; };
  const wide = (y: number) => Math.max(0.002, at(y)[0] * (1 + child * (0.07 * G(y, 0, 0.24, 0, 0.17, 1) + 0.03)) * (1 + bw) * (1 + jaw * G(y, 0, 0.12, 0, 0.15, 1)));
  const front = (x: number, y: number): number => {
    const [, zf, zb] = at(y), W = wide(y), a = Math.min(1, Math.abs(x) / W), zc = (zf + zb) / 2, d = (zf - zb) / 2, n = 2.2, f = 1 - a ** 4, X = Math.abs(x), nose = 1 - 0.4 * child;
    let z = zc + d * (1 - a ** n) ** (1 / n);
    const ny = y > 0.344 ? soft((0.585 - y) / 0.241) ** 1.25 : 1 - soft((0.344 - y) / 0.06), nw = lerp(0.029, 0.04, soft((0.47 - y) / 0.13));
    z += f * (0.014 * G(X, y, 0.15, 0.6, 0.13, 0.045) - 0.044 * G(X, y, 0.16, 0.49, 0.092, 0.07) - 0.012 * G(X, y, 0.3, 0.56, 0.07, 0.1) + nose * (0.1 * ny * Math.exp(-((x / (nw * nWide)) ** 2)) * nLen + 0.026 * G(X, y, 0.045 * nWide, 0.314, 0.017 * nWide, 0.027))
      + (0.03 + 0.012 * child) * G(X, y, 0.185, 0.31, 0.095, 0.095) - 0.014 * G(X, y, 0.13, 0.238, 0.03, 0.05) + 0.02 * G(X, y, 0, 0.203, 0.12, 0.07) + 0.012 * G(X, y, 0, 0.224, 0.08, 0.02) + 0.014 * G(X, y, 0, 0.177, 0.075, 0.022) - 0.008 * G(X, y, 0, 0.136, 0.09, 0.026) + 0.012 * G(X, y, 0, 0.074, 0.08, 0.045)
      + 0.03 * hump * G(X, y, 0, 0.455, 0.032, 0.05) + 0.02 * ridge * G(X, y, 0.13, 0.575, 0.13, 0.034) + 0.024 * cheek * G(X, y, 0.215, 0.345, 0.07, 0.05) - 0.036 * gaunt * G(X, y, 0.2, 0.2, 0.075, 0.075) + 0.034 * chin * G(X, y, 0, 0.07, 0.1, 0.055));
    return z;
  };
  /** Punkt auf dem Schädel: Azimut ab vorn Richtung +X, Höhe, Abstand nach außen */
  const around = (az: number, y: number, g = 0): V3 => { const [, zf, zb] = at(Math.min(1, y)), W = wide(Math.min(1, y)), zc = (zf + zb) / 2, d = (zf - zb) / 2; return [Math.sin(az) * (W + g), y + g * soft((y - 0.72) / 0.28), zc + Math.cos(az) * (d + g)]; };
  return { at, wide, front, around };
}

const BONES = ['x_lid', 'x_gaze', 'x_squint', 'x_mouthL', 'x_mouthR', 'x_jaw', 'x_teeth', 'x_browL', 'x_browR'] as const;
/** Mimikknochen anlegen, soweit es sie noch nicht gibt; alle sitzen im Kopf und werden nur verschoben */
export function faceBones(rig: Rig) { const c = rig.at('head'), H = rig.body.head; for (const b of BONES) if (!rig.has(b)) rig.bone(b, 'head', [c[0] + (b.endsWith('L') ? 0.12 : b.endsWith('R') ? -0.12 : 0) * H, c[1] + (b.startsWith('x_mouth') || b === 'x_jaw' || b === 'x_teeth' ? 0.18 : 0.5) * H, c[2] + 0.4 * H]); }

/** Lidspalte: Höhe der oberen und unteren Kante über der Achse, t = 0 innen … 1 außen */
const lidUp = (t: number, c: number, peak = 1, arc = 1) => (0.066 + 0.006 * c) * Math.sin(PI * clamp(t) ** (0.88 * peak)) ** (0.66 * arc), lidLow = (t: number, c: number) => (0.042 + 0.006 * c) * Math.sin(PI * clamp(t) ** 1.12) ** 0.78;
const EYE = { x0: 0.068, x1: 0.257, y: 0.484, tilt: 0.016 }, OPEN = 0.11, MOUTH = 0.21;

/** Kopf mit Augen, Brauen, Nase und Mund. Hals und Haar kommen getrennt dazu. */
export function fineFace(s: Sculpt, o: FineFace) {
  const c = s.rig.at('head'), H = s.rig.body.head, ch = o.child ?? 0, own = o.own ?? 0.6, lit = o.lit ?? 1.2, b = o.build ?? {}, open = b.open ?? 1, e = b.eye ?? {}, fold = e.fold ?? 1, hood = e.hood ?? 0, /** schwere Lider wölben sich weiter vor, sonst stäche die Iris beim Seitenblick durch */ full = 1 + 2.5 * hood + 2 * Math.max(0, fold - 1), above = (t: number) => lidUp(t, ch, e.peak, e.arc) * open * (e.up ?? 1) * (1 - 0.55 * hood * soft((t - 0.45) / 0.5)), below = (t: number) => lidLow(t, ch) * open * (e.low ?? 1), { front, wide, around } = skull(ch, b), tones = new Map<string, Paint>();
  const P = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H], skin = (col: string): Paint => { let p = tones.get(col); if (!p) tones.set(col, (p = { c: col, raw: true, noise: 0.03, stipple: true, ao: false, glow: own })); return p; }, flat = (col: string, g = 0.3): Paint => ({ c: col, raw: true, noise: 0, ao: false, glow: g });
  /** Gewichte der Mundpartie; `low` = Unterlippe und Kinn */
  const mimic = (x: number, y: number, low: boolean, lip = 0): (string | number)[] => {
    const X = Math.abs(x), side = x < 0 ? 'x_mouthR' : 'x_mouthL', k = Math.min(1, (0.95 * G(X, y, 0.122, 0.217, 0.05, 0.06) + 0.6 * G(X, y, 0.185, 0.31, 0.095, 0.08)) * soft(X / 0.05)), j = low ? soft((MOUTH + 0.004 - y) / 0.012) * Math.exp(-((X / 0.235) ** 4)) * (1 - k) : 0, u = lip * (1 - k) * 0.5, out: (string | number)[] = [];
    if (k > 0.01) out.push(side, k); if (j > 0.01) out.push('x_jaw', j); if (u > 0.01) out.push('x_mouthL', u, 'x_mouthR', u); const w = k + j + u * 2; if (w < 0.995) out.push('head', 1 - w); return out;
  };
  /** Auflage auf dem Gesicht: (u, v) → [x, y, Abstand, Tiefe statt Höhenfläche?] */
  type Bind = (u: number, v: number, x: number, y: number) => (string | number)[];
  const patch = (nu: number, nv: number, fn: (u: number, v: number) => [number, number, number, number?], paint: Paint | ((u: number, v: number) => Paint), bind: Bind | string, shade: (u: number, v: number) => number = () => 1) => s.later(() => {
    const here: (string | number)[][] = [], sk: Skin = typeof bind === 'string' ? bind : (_x, _y, _z, u, v) => here[Math.round(v * nv) * (nu + 1) + Math.round(u * nu)]!, part = s.begin({ skin: sk, crease: 80, noOcc: true, line: false }), id: number[] = [], q: [number, number][] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, [x, y, up, z] = fn(u, v); q.push([x, y]); if (typeof bind !== 'string') here.push(bind(u, v, x, y)); id.push(s.vert(P(x, y, (z ?? front(x, y)) + up), typeof paint === 'function' ? paint(u, v) : paint, sk, u, v, shade(u, v), [u * 0.1, v * 0.1, 0])); } // Winkel 0: keine Koronakante auf Auge und Lippen
    let area = 0; const N = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = q[j * N + i]!, b = q[j * N + i + 1]!, d = q[(j + 1) * N + i]!; area += (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id[j * N + i]!, b = id[j * N + i + 1]!, e = id[(j + 1) * N + i + 1]!, d = id[(j + 1) * N + i]!; if (area > 0) s.quad(a, b, e, d); else s.quad(a, d, e, b); } s.end(part);
  });

  // Schädel und Gesichtsfläche
  s.later(() => {
    const near = s.close, F = [0, 0.055, 0.11, 0.17, 0.235, 0.31, 0.4, 0.5, 0.61, 0.72, 0.83, 0.92, 0.975].filter((f, i) => (near ? !o.lean || (f !== 0.055 && f !== 0.92) : i % 2 === 0)), back = near && !o.lean ? [PI / 2, 1.85, 2.2, 2.65, PI] : [PI / 2, 2.1, PI], half: [number, boolean][] = [...F.map((f): [number, boolean] => [f, false]), ...back.map((a): [number, boolean] => [a, true])], cols: [number, boolean, number][] = [...half.slice(1).reverse().map(([a, b]): [number, boolean, number] => [a, b, -1]), ...half.map(([a, b]): [number, boolean, number] => [a, b, 1])];
    const Y = [0.006, 0.014, 0.03, 0.05, 0.074, 0.1, 0.124, 0.145, 0.166, 0.188, 0.207, 0.214, 0.233, 0.253, 0.274, 0.29, 0.304, 0.322, 0.342, 0.368, 0.4, 0.44, 0.475, 0.51, 0.545, 0.585, 0.63, 0.69, 0.76, 0.84, 0.92, 0.97, 1].filter((y, i) => (near ? !o.lean || ![0.014, 0.05, 0.4, 0.545, 0.63, 0.76, 0.92].includes(y) : i % 2 === 0 || y === 1)), q8 = (k: number) => Math.round(clamp(k) * 16) / 16;
    const sk: Skin = (x, y, z) => { const X = (x - c[0]) / H, yy = (y - c[1]) / H, zz = (z - c[2]) / H; return zz > 0.08 && yy < 0.42 ? mimic(X, yy, yy < MOUTH) : ['head', 1]; }, part = s.begin({ skin: sk, crease: 80 }), id: number[][] = [];
    const stubbled = (tone: string, k: number) => (k > 0 ? blend(tone, o.brow, q8(k) * 0.42) : tone);
    Y.forEach((y, j) => { const W = wide(y); id.push(cols.map(([a, b, g], i) => {
      const x = b ? 0 : g * W * a, p: V3 = b ? around(g * a, y) : [x, y, front(x, y) - 0.04 * Math.max(0, 1 - (x / 0.125) ** 2) * Math.exp(-(((y - 0.203) / 0.018) ** 2))], X = Math.abs(p[0]), f = b ? 0 : 1, socket = f * G(X, y, 0.155, 0.535, 0.1, 0.045), blush = f * (0.62 * G(X, y, 0.2, 0.32, 0.1, 0.07) + 0.12 * G(X, y, 0, 0.32, 0.03, 0.03)), jaw = f * soft((X / W - 0.72) / 0.28) * soft((0.34 - y) / 0.2), beard = f * (o.stubble ?? 0) * soft((0.18 + 0.17 * (X / W) ** 1.5 - y) / 0.07), wing = f * Math.max(0.42 * G(X, y, 0.058, 0.312, 0.012, 0.024), 0.24 * G(X, y, 0.048, 0.41, 0.016, 0.085), 0.24 * G(X, y, 0, 0.283, 0.03, 0.01));
      return s.vert(P(...p), o.scalp && (b ? y > 0.3 : y > 0.88) ? { ...flat(o.scalp, 0.3), stipple: true } : skin(stubbled(blend(blend(o.tone, o.warm, q8(blush * 0.85)), o.deep, q8(Math.max(socket * 0.2, jaw * 0.2, wing))), beard)), sk, i / (cols.length - 1), j / (Y.length - 1), f ? lit * (1 - 0.1 * socket + 0.07 * G(X, y, 0, 0.38, 0.014, 0.1)) : 1); })); });
    for (let j = 0; j + 1 < id.length; j++) for (let i = 0; i + 1 < cols.length; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!);
    const m = s.vert(P(0, 0.003, 0.33), skin(o.tone), sk, 0.5, 0); for (let i = 0; i + 1 < cols.length; i++) s.tri(m, id[0]![i + 1]!, id[0]![i]!); s.end(part); // Kinn unten schließen
  });
  const line = blend(o.deep, INK.c as string, 0.5), slim = ((1 - (e.w ?? 1)) * (EYE.x1 - EYE.x0)) / 2, E = { x0: EYE.x0 + slim + (e.gap ?? 0), x1: EYE.x1 - slim + (e.gap ?? 0), y: EYE.y + (e.y ?? 0), tilt: EYE.tilt + (e.slant ?? 0) }, ink = flat(e.ink ?? '#1f1517', 0.05), ring = e.ring ?? 0.82;
  for (const g of [1, -1] as const) {
    // Auge: Weiß, Iris, Pupille, Glanz auf gemeinsamer Wölbung
    const ex = (t: number) => lerp(E.x0, E.x1 + 0.012 * ch, t), ey = (t: number) => E.y + (E.tilt + (b.eyeTilt ?? 0)) * (t - 0.35), za = front(ex(0), ey(0)) - 0.004, zb = front(ex(1), ey(1)) + 0.004, ball = (x: number, y: number) => { const t = (x - E.x0) / (E.x1 - E.x0); return Math.max(front(x, y), lerp(za, zb, t) + 0.027 * Math.max(0, 1 - (2 * t - 1) ** 2) * (1 - ((y - E.y) / 0.16) ** 2)); }, on = (x: number, y: number, up: number): [number, number, number, number] => [g * x, y, up, ball(x, y)];
    const white = flat('#e8dfcf', 0.27); patch(s.seg(10, 6), 3, (u, v) => on(ex(u), ey(u) + lerp(-below(u), above(u), v), 0.004), (_u, v) => (v > 0.9 ? flat('#c3b5aa', 0.3) : white), 'head');
    const ix = lerp(E.x0, E.x1, 0.49), iy = E.y + 0.008 + 0.14 * (b.eyeTilt ?? 0), R = (0.0605 + 0.008 * ch) * (e.iris ?? 1), disc = (r: number, up: number, p: Paint | ((u: number, v: number) => Paint), n: number, dx = 0, dy = 0, sy = 1.04, rows = 1) => patch(n, rows, (u, v) => { const x = ix + dx + Math.cos(u * 2 * PI) * r * (1 - v), t = (x - E.x0) / (E.x1 - E.x0); return on(x, Math.min(ey(t) + above(t) + 0.006, Math.max(ey(t) - below(t) - 0.001, iy + dy + Math.sin(u * 2 * PI) * r * sy * (1 - v))), up); }, p, 'x_gaze');
    disc(R, 0.0095, flat(o.rim, 0.25), s.seg(14, 8), 0, 0, 1.04, 2); disc(R * ring, 0.011, (_u, v) => flat(v ? blend(o.iris, e.core ?? '#b98f55', e.coreMix ?? 0.4) : o.iris, 0.27), s.seg(14, 8), 0, 0, 1.04, 2); disc(R * 0.42 * (e.pupil ?? 1), 0.0125, flat('#17110f', 0), s.seg(10, 6)); s.fine(() => { disc(0.0135, 0.015, flat('#fff8ea', 0.8), 6, 0.018, 0.021); disc(0.006, 0.015, flat('#e9dcc0', 0.5), 5, -0.016, -0.016); });
    // Oberlid: Haut von der Falte bis zur Wimpernkante. Je Punkt so viel Gewicht am Lidknochen, wie die Spalte dort hoch ist: Es schließt überall zugleich
    const fall = (t: number) => (above(t) + below(t)) / OPEN, edge = (t: number) => ey(t) + above(t), follow = (k: number): (string | number)[] => (k < 0.01 ? ['head', 1] : k > 0.995 ? ['x_lid', 1] : ['x_lid', Math.min(1, k), 'head', 1 - k]);
    patch(s.seg(10, 6), 4, (u, v) => { const t = lerp(-0.03, 1.04, u), y = edge(t) + v ** 1.2 * 0.029 * Math.max(1, fold); return on(ex(t), y, (0.018 + 0.004 * hood) * (1 - v ** full * 0.7) + (b.lidOut ?? 0)); }, (_u, v) => skin(blend(o.tone, o.deep, v < 0.3 ? 0.26 : 0.16)), (u, v) => follow(fall(clamp(lerp(-0.03, 1.04, u))) * (1 - v) ** 0.8), () => lit * 1.25); // heller als die Haut gerechnet: Sonst liegt beim Lidschlag ein Schattenfleck in der Mitte
    patch(s.seg(10, 6), 1, (u, v) => { const t = lerp(-0.03, 1.1, u), k = Math.sin(PI * clamp(u * 0.9 + 0.08)) ** 0.7; return on(ex(t), (t > 1 ? edge(1) + (t - 1) * 0.06 : edge(t)) + (v - 0.35) * (0.004 + 0.0145 * k * (0.55 + 0.45 * u)) * (e.line ?? 1), 0.021 + 0.004 * hood + (b.lidOut ?? 0)); }, ink, (u) => follow(fall(clamp(lerp(-0.03, 1.1, u)))));
    s.fine(() => { for (const [t, l0] of [...(e.rich ? [[0.5, 0.011], [0.65, 0.012]] as const : []), [0.78, 0.013], [0.9, 0.017], [1, 0.018]] as const) { const l = b.bare ? 0 : l0 * (e.lash ?? 1); if (l) patch(1, 1, (u, v) => { const w = (u - 0.5) * 0.013 * (1 - v); return on(ex(t) + w + v * l * (0.35 + t * 0.6), edge(t) + 0.006 + v * l * 0.8 - w * 0.4, 0.022 + v * 0.012); }, ink, () => follow(fall(t))); } // Wimpern
      if (fold) patch(8, 1, (u, v) => { const t = lerp(0.04, 1.02, u); return on(ex(t), edge(t) + 0.02 * fold * Math.sin(PI * clamp(u * 0.92 + 0.06)) ** 0.5 + 0.004 + (v - 0.5) * 0.006 * Math.sin(PI * u), 0.0105); }, flat(blend(o.deep, line, 0.45), 0.25), 'head'); });
    // Unterlid: hebt sich beim Lächeln, feiner Strich darunter
    patch(s.seg(8, 5), 3, (u, v) => { const t = lerp(0, 1.02, u); return on(ex(t), ey(t) - below(t) - v * 0.026, 0.018 * (1 - v * 0.7)); }, (_u, v) => skin(blend(blend(o.tone, o.warm, 0.14), o.deep, v < 0.2 ? 0.3 : 0.03)), (u, v) => { const k = Math.sin(PI * clamp(u)) * (1 - v); return k < 0.01 ? ['head', 1] : ['x_squint', k, 'head', 1 - k]; }, () => lit);
    if (e.under) patch(s.seg(8, 5), 1, (u, v) => { const t = lerp(0.12, 1.02, u); return on(ex(t), ey(t) - below(t) - 0.001 - v * (0.002 + 0.008 * e.under! * u ** 0.7), 0.0195 - v * 0.002); }, flat(blend(line, e.ink ?? '#1f1517', 0.4 + 0.6 * e.under), 0.1), (u) => { const k = Math.sin(PI * clamp(lerp(0.12, 1, u))); return k < 0.01 ? ['head', 1] : ['x_squint', k, 'head', 1 - k]; });
    if (e.bag) patch(s.seg(8, 5), 2, (u, v) => { const t = lerp(0.06, 0.94, u), k = Math.sin(PI * u) ** 0.7; return on(ex(t), ey(t) - below(t) - 0.022 - v * (0.004 + 0.02 * e.bag! * k), 0.0072 - v * 0.002); }, (_u, v) => skin(blend(o.tone, o.deep, v > 0.9 ? 0.3 + 0.35 * e.bag! : 0.12 + 0.2 * e.bag!)), 'head', () => lit);
    // Braue: kräftig, fast gerade, außen spitz auslaufend
    const w0 = b.brow ?? {}, bx = (t: number) => lerp(0.064 + (w0.from ?? 0), 0.284 + (w0.to ?? 0), t), by = (t: number) => 0.598 + 0.021 * (w0.arch ?? 1) * soft(t / 0.66) - 0.024 * (w0.end ?? 1) * soft((t - 0.6) / 0.4) ** 1.3 + (b.browUp ?? 0) + 0.05 * (b.browTilt ?? 0) * (t - 0.45), bh = (t: number) => (0.041 - 0.012 * ch) * (b.browW ?? 1) * Math.min(1, 0.34 + t * 3.4) * (1 - 0.94 * (1 - 0.45 * (w0.blunt ?? 0)) * soft((t - 0.35) / 0.67)) + 0.002;
    patch(s.seg(14, 7), 2, (u, v) => [g * bx(u), by(u) + (v - 0.5) * bh(u), 0.0085 * lerp(1, w0.lift ?? 1, soft((u - 0.4) / 0.5))], (u) => flat(u < 0.07 ? blend(o.brow, o.tone, 0.35 * (w0.fade ?? 1)) : u > 0.75 ? blend(o.brow, o.tone, 0.16 * (w0.fade ?? 1)) : o.brow, 0.12), g > 0 ? 'x_browL' : 'x_browR');
    // Nasenloch und Schattenkante des Flügels
    patch(4, 1, (u, v) => { const k = Math.sin(PI * u); return [g * lerp(0.014, 0.04, u) * (b.nose?.[1] ?? 1), 0.291 + 0.005 * k * (1 - ch * 0.3) + (v - 0.5) * 0.0075 * k, 0.005]; }, flat(blend(o.deep, line, 0.6), 0.2), 'head');
  }
  // Mund: dunkler Grund, Zahnreihe, Lippen. Geschlossen liegen Grund und Zähne hinter den Lippen
  const lip = b.lip ?? 1, m = b.mouth ?? {}, w = (0.119 - 0.02 * ch) * (m.w ?? 1), round = m.round ?? 1, mx = (u: number) => (u * 2 - 1) * w, ml = (u: number) => MOUTH + (0.017 + (m.smile ?? 0)) * (u * 2 - 1) ** 2 - 0.004 + (m.skew ?? 0) * (u * 2 - 1), hu = (u: number) => { const t = Math.abs(u * 2 - 1); return 0.036 * lip * (m.up ?? 1) * (1 - 0.2 * ch) * (1 - t ** 2.1) ** (0.85 * round) * (1 - 0.2 * (m.bow ?? 1) * Math.exp(-((t / 0.13) ** 2))); }, hl = (u: number) => 0.047 * lip * (m.low ?? 1) * (1 - 0.15 * ch) * (1 - (u * 2 - 1) ** 2) ** (0.72 * round), n = s.seg(12, 6), inside = (u: number) => lerp(0.05, 0.95, u);
  patch(n, 1, (u, v) => [mx(inside(u)), ml(inside(u)) + lerp(-0.006, 0.005, v), 0.0012], flat('#4d1f24', 0.12), (_u, v, x) => mimic(x, v ? MOUTH + 0.02 : MOUTH - 0.03, !v, v));
  patch(n, 1, (u, v) => [mx(inside(u)), ml(inside(u)) + lerp(-0.004, 0.007, v), 0.0028], (u) => flat(Math.abs(u - 0.5) > 0.42 ? '#d9cbb8' : '#f3ecdf', 0.42), (_u, v, x) => { if (v) return mimic(x, MOUTH + 0.02, false, 1); const a = mimic(x, MOUTH - 0.03, true), out: (string | number)[] = []; for (let i = 0; i < a.length; i += 2) if (a[i] === 'x_jaw') { out.push('x_teeth', a[i + 1]!); } else out.push(a[i]!, a[i + 1]!); return out; });
  patch(n, 3, (u, v) => [mx(u), ml(u) + v * hu(u), 0.005 + 0.013 * Math.sin(PI * (v * 0.8 + 0.1)) * Math.sin(PI * u)], (_u, v) => flat(v < 0.2 ? blend(o.lips, INK.c as string, 0.2) : o.lips, 0.32), (_u, _v, x) => mimic(x, MOUTH + 0.02, false, 1));
  patch(n, 3, (u, v) => [mx(u), ml(u) - (1 - v) * hl(u), 0.005 + 0.018 * Math.sin(PI * (v * 0.8 + 0.1)) * Math.sin(PI * u)], (_u, v) => flat(v > 0.3 && v < 0.7 ? blend(o.lipLow, '#ffd9c8', 0.16) : o.lipLow, 0.36), (_u, _v, x) => mimic(x, MOUTH - 0.03, true));
  patch(n, 1, (u, v) => [mx(u) * 1.05, ml(u) + (v - 0.45) * (0.003 + 0.006 * Math.sin(PI * u)), 0.0195 * Math.sin(PI * u) ** 0.6 + 0.004], flat(blend(o.lips, INK.c as string, 0.5), 0.16), (_u, _v, x) => mimic(x, MOUTH + 0.02, false, 1));
}
/** Punkt auf dem Gesicht in Modellmaßen, `up` = Abstand in Kopfmaßen */
export const onFace = (s: Sculpt, child = 0, b?: FaceBuild) => { const f = skull(child, b).front, c = s.rig.at('head'), H = s.rig.body.head; return (x: number, y: number, up = 0): V3 => [c[0] + x * H, c[1] + y * H, c[2] + (f(x, y) + up) * H]; };

/** Ausdruck eines Bildes, alle Werte 0..1, Blick und Brauen −1..1 */
export interface Mien { lids?: number; smile?: number; /** ein Mundwinkel höher */ smirk?: number; /** Mund offen */ talk?: number; look?: [number, number]; brows?: number; /** innere Brauenenden: 1 = hoch (sanft, bang), −1 = tief */ tilt?: number; /** nur eine Braue */ arch?: number }
const TILT = new Quaternion(), TURN = new Quaternion(), ARM = new Vector3();
/** Drehpunkt des Blicks in Kopfmaßen (Höhe, Tiefe): So folgt die Iris der Rundung beider Augen, siehe tests/figures.blick.test.ts */ const PIVOT = [0.53, 0.1] as const;
/** Mimik über die Knochen aus `faceBones`; in `extra` des Modells aufrufen. Knochen, die es nicht gibt, bleiben aus (parts/eyes.ts hat nur Lid und Blick). */
export function setMien(c: ExtraCtx, m: Mien) {
  const { S, rig } = c, H = rig.body.head, q = S.q[rig.id('head')]!, sm = m.smile ?? 0, tk = m.talk ?? 0, k = clamp((m.lids ?? 0) + 0.15 * soft(sm)), rest = 1 - k * k /* hinter dem Lid kehrt der Blick zur Mitte zurück */, lx = (m.look?.[0] ?? 0) * rest, ly = (m.look?.[1] ?? 0) * rest, br = m.brows ?? 0;
  const put = (n: string, x: number, y: number, z: number) => { if (!rig.has(n)) return; const p = S.p[rig.id(n)]!, X = x * H, Y = y * H, Z = z * H, tx = 2 * (q.y * Z - q.z * Y), ty = 2 * (q.z * X - q.x * Z), tz = 2 * (q.x * Y - q.y * X); p.x += X + q.w * tx + q.y * tz - q.z * ty; p.y += Y + q.w * ty + q.z * tx - q.x * tz; p.z += Z + q.w * tz + q.x * ty - q.y * tx; };
  const [lean, tuck] = rig.lidWay ?? [rig.lidLean ?? 0, 0], drop = OPEN * (k + 0.1 * ly * -1 * (1 - k)); put('x_lid', 0, -drop, 0.012 * k + lean * drop - tuck * k * k); put('x_squint', 0, 0.014 * sm + 0.004 * k, 0.003 * sm);
  if (rig.has('x_gaze')) { // Der Blick dreht sich um einen Punkt im Kopf: Gerade verschoben tauchte die Iris seitlich unter das gewölbte Weiß
    TURN.set(-0.02 * ly, 0.0267 * lx, 0, 1).normalize(); ARM.set(0, 0.5 - PIVOT[0], 0.4 - PIVOT[1]); const y = ARM.y, z = ARM.z; ARM.applyQuaternion(TURN); put('x_gaze', ARM.x, ARM.y - y, ARM.z - z); S.q[rig.id('x_gaze')]!.multiply(TURN);
  }
  const wide = sm * (1 - 0.35 * tk), up = m.smirk ?? 0; put('x_mouthL', 0.042 * wide - 0.012 * tk, 0.04 * wide + 0.014 * up, -0.008 * wide); put('x_mouthR', -0.042 * wide + 0.012 * tk, 0.04 * wide - 0.004 * up, -0.008 * wide);
  const grin = 0.015 * soft((sm - 0.4) / 0.6); put('x_jaw', 0, -grin - 0.045 * tk, -0.006 * tk); put('x_teeth', 0, -Math.min(0.026, grin + 0.03 * tk), 0); // höchstens ein schmaler Streifen Zähne
  put('x_browL', 0, 0.016 * br + 0.022 * (m.arch ?? 0) + 0.004 * sm, 0); put('x_browR', 0, 0.016 * br + 0.004 * sm, 0);
  if (m.tilt && rig.has('x_browL')) for (const [n, g] of [['x_browL', -1], ['x_browR', 1]] as const) S.q[rig.id(n)]!.multiply(TILT.set(0, 0, Math.sin(0.12 * m.tilt * g), Math.cos(0.12 * m.tilt)));
}
/** Unregelmäßiger Lidschlag aus der Zeit, ohne Zustand: alle 2,4 bis 5,5 s, manchmal doppelt */
export function blinkAt(t: number, seed = 0): number {
  const n = Math.floor((t + seed) / 3.9), r = (i: number) => { const x = Math.sin((n + i) * 12.9898 + seed) * 43758.5453; return x - Math.floor(x); }, at = n * 3.9 + 0.4 + r(1) * 2.9, one = (d: number) => (d < -0.07 || d > 0.17 ? 0 : d < 0 ? 1 + d / 0.07 : d < 0.05 ? 1 : 1 - (d - 0.05) / 0.12), d = t + seed - at; return Math.max(one(d), r(2) > 0.78 ? one(d - 0.27) : 0);
}
