/**
 * Köpfe: verformter Schädel mit gemalten Tonflächen, Augenhöhlen, Lidern, Nase, Lippen, Kiefer und Ohren.
 * `visage` für Figuren mit eigenem Charakter (NPCs, Heldinnen), `head` ist die kurze Fassung mit Vorgaben für alles Übrige; `headShape` liefert die Gesichtsfläche für Bart, Narben und Masken.
 */
import * as THREE from 'three';
import type { V3 } from '../core/rig';
import { type Paint, type Ring, type Sculpt, washColor } from '../core/sculpt';

const PI = Math.PI;
const G = (x: number, y: number, cx: number, cy: number, w: number, h: number) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
const ca = new THREE.Color(), cb = new THREE.Color();
/** Farbmischung als Farbtext (k = 0 → a, 1 → b) */
export const blend = (a: string, b: string, k: number) => '#' + ca.set(a).lerp(cb.set(b), k).getHexString();
/** Dunkle Strichfarbe für Lid, Mund, Falten: warmes Violettschwarz */
export const INK: Paint = { c: '#33222c', noise: 0, ao: false, raw: true };

export interface FaceOpt extends Pick<HeadOpt, 'jaw' | 'cheek' | 'browRidge' | 'gaunt' | 'long' | 'ears' | 'earPoint'> {
  /** Hautton */ tone: string; /** Ton im Schatten von Augenhöhle, Schläfe und Kiefer */ deep: string; /** Wangen, Nasenspitze */ warm?: string;
  /** Regenbogenhaut, dunkel und unaufgehellt */ iris: string; irisGlow?: number;
  /** Nase: Länge nach vorn, Breite, Höcker */ nose?: [number, number, number];
  brow: Paint; /** Dicke der Braue */ browW?: number; /** + = außen hoch, − = besorgt */ browTilt?: number;
  lips?: string; /** Mundwinkel: + = lächelnd */ smile?: number; /** halb gesenkte Lider 0..1 */ lids?: number;
  /** Falten an Mund, Stirn, Auge 0..1 */ age?: number; /** Bartschatten, Ruß 0..1 */ stubble?: number;
  /** Helligkeit der Gesichtsfläche: > 1 hält Schatten flach */ lit?: number; /** Hautton unverändert übernehmen (dunkle Haut) */ raw?: boolean; /** ohne Augen und Mund: Die zeichnet parts/livevisage.ts beweglich */ bare?: boolean;
}
/** Kurzangaben für `head`; `look` verfeinert einzelne Züge */
export interface HeadOpt { look?: Partial<FaceOpt>; eyes?: Paint; brow?: Paint; jaw?: number; cheek?: number; nose?: number; browRidge?: number; age?: number; neck?: Paint; gaunt?: number; lips?: string; long?: number; ears?: boolean; earPoint?: number }
/** Kopf als verformte Kugel mit Augenhöhlen, Nase, Wangen, Kinn. Ursprung ist der Kopfknochen (Schädelbasis). */
export function headShape(s: Sculpt, o: HeadOpt = {}) {
  const H = s.rig.body.head, c = s.rig.at('head'), jaw = o.jaw ?? 1, g = (x: number, y: number, cx: number, cy: number, w: number, h: number) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
  const cy = c[1] + H * 0.46, lg = o.long ?? 1;
  return (u: number, v: number): V3 => { // u: Azimut 0..1 ab hinten über +X, v: 0 unten .. 1 oben
    const a = u * 2 * PI - PI, e = (v - 0.5) * PI, ca = Math.cos(e), x = Math.sin(a) * ca, y = Math.sin(e), z = Math.cos(a) * ca, ax = Math.abs(x), f = Math.max(0, z);
    let rx = 0.36, rz = 0.44, ry = 0.54 * lg; const low = Math.max(0, -y); rx *= 1 - 0.2 * low * low * (1.6 - jaw * 0.6); const back = z < 0 ? 1.06 : 1; rz *= back * (1 - 0.18 * low * (z < 0 ? 1.6 : 0.3));
    let px = x * rx, py = y * ry, pz = z * rz + 0.02; if (y < -0.2 && z < 0.2) py = py * 0.86;
    const fx = ax, k = f > 0.15 ? 1 : 0;
    pz += k * (0.12 * (o.nose ?? 1) * g(fx, y, 0, -0.17, 0.11, 0.1) + 0.05 * (o.nose ?? 1) * g(fx, y, 0, 0, 0.085, 0.15) + 0.05 * (o.browRidge ?? 1) * g(fx, y, 0.26, 0.2, 0.26, 0.07) - 0.085 * g(fx, y, 0.32, 0.04, 0.15, 0.1) + 0.035 * (o.cheek ?? 1) * g(fx, y, 0.5, -0.16, 0.16, 0.13) - 0.05 * (o.gaunt ?? 0) * g(fx, y, 0.46, -0.42, 0.16, 0.16) + 0.03 * g(fx, y, 0, -0.44, 0.16, 0.05) + 0.028 * g(fx, y, 0, -0.55, 0.16, 0.05) - 0.03 * g(fx, y, 0, -0.495, 0.2, 0.025) + 0.06 * jaw * g(fx, y, 0, -0.78, 0.3, 0.16));
    px *= 1 + 0.06 * (o.cheek ?? 1) * g(y, 0, -0.12, 0, 0.16, 1) - 0.08 * (o.gaunt ?? 0) * g(y, 0, -0.45, 0, 0.2, 1);
    px *= 1 + 0.07 * jaw * g(y, z, -0.52, 0.25, 0.17, 0.5) - 0.05 * g(y, z, 0.22, 0.62, 0.16, 0.3); // Kieferwinkel tritt vor, Schläfe zurück
    return [c[0] + px * H, cy + py * H, c[2] + pz * H];
  };
}
/** Formangaben für Bart, Linien und Punkte auf der Gesichtsfläche (Nase ist ein eigenes Teil). */
export const shapeOf = (o: FaceOpt): HeadOpt => ({ jaw: o.jaw ?? 1, cheek: o.cheek ?? 1, browRidge: o.browRidge ?? 1, gaunt: o.gaunt ?? 0, long: o.long ?? 1, nose: 0.25 });
/** Hautton mit kleiner Eigenhelle: Punktierung bleibt Stichelschatten und wird nicht zu Flecken. Leuchtende Farben werden nicht aufgehellt, darum hier vorab. */
/** Hautton samt der Tönung, die auch der Schädel bekommt */
export const flesh = (o: FaceOpt, c: string, own = 0.42): Paint => ({ c: o.raw ? c : '#' + washColor(c).getHexString(), noise: 0.05, stipple: true, ao: false, glow: own });
export const facePaint = (o: FaceOpt): Paint => flesh(o, o.tone);
/** Haut an Armen und Händen: weniger Eigenhelle, Muskeln bleiben sichtbar */
export const limbPaint = (o: FaceOpt, c = o.tone): Paint => flesh(o, c, 0.3);

export function visage(s: Sculpt, o: FaceOpt) {
  const shape = headShape(s, shapeOf(o)), H = s.rig.body.head, c = s.rig.at('head'), lit = o.lit ?? 1.32, skin = facePaint(o), warm = o.warm ?? blend(o.tone, '#b0705a', 0.45), sk = 'head', P = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H];
  // Schädel: Farbflächen je Vertex, vorn dichter unterteilt
  const nu = s.seg(28, 14), nv = s.seg(20, 10), part = s.begin({ skin: sk, crease: 70 }), id: number[][] = [], q8 = (k: number) => Math.round(Math.min(1, Math.max(0, k)) * 8) / 8;
  for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i <= nu; i++) {
    const a0 = (i / nu - 0.5) * 2, u = 0.5 + 0.5 * Math.sign(a0) * Math.abs(a0) ** 1.35, v = Math.min(0.995, Math.max(0.005, j / nv)), a = u * 2 * PI - PI, e = (v - 0.5) * PI, x = Math.abs(Math.sin(a) * Math.cos(e)), y = Math.sin(e), front = Math.cos(a) * Math.cos(e) > 0 ? 1 : 0;
    const socket = front * G(x, y, 0.3, 0.07, 0.2, 0.12), jaw = front * G(x, y, 0.62, -0.62, 0.3, 0.32), blush = front * G(x, y, 0.45, -0.2, 0.2, 0.13), beard = front * (o.stubble ?? 0) * Math.min(1, Math.max(0, (-0.28 - y) * 6)) * (1 - G(x, y, 0, -0.5, 0.16, 0.06));
    const col = blend(blend(o.tone, warm, q8(blush * 0.8)), o.deep, q8(Math.max(socket * 0.75, jaw * 0.35 * (1 + (o.gaunt ?? 0)), beard * 0.7)));
    row.push(s.vert(shape(u, v), flesh(o, col), sk, u, 1 - v, front ? lit * (1 - 0.32 * socket - 0.16 * jaw) : 1)); } id.push(row); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(part);
  // Nase: Rücken, Spitze, Flügel
  const [nl, nw, hump] = o.nose ?? [1, 1, 0], flat = (a: number) => lit * (1 + 0.12 * Math.sin(a)), z0 = 0.425;
  s.loft([{ p: P(0, 0.56, z0 - 0.02), r: [0.028 * nw * H, 0.03 * H] }, { p: P(0, 0.48, z0 + 0.025 + 0.025 * hump), r: [0.03 * nw * H, 0.04 * H] }, { p: P(0, 0.41, z0 + 0.055 * nl + 0.05 * hump), r: [0.036 * nw * H, 0.045 * H] }, { p: P(0, 0.335, z0 + 0.09 * nl), r: [0.05 * nw * H, 0.05 * H] }, { p: P(0, 0.292, z0 + 0.062 * nl), r: [0.05 * nw * H, 0.045 * H] }, { p: P(0, 0.272, z0 + 0.02), r: [0.03 * nw * H, 0.03 * H] }], { ...skin, c2: flesh(o, blend(o.tone, warm, 0.6)).c }, { skin: sk, seg: 8, caps: true, crease: 62, noOcc: true, shade: flat, line: false });
  s.both(() => {
    const x = 0.132, ey = 0.492, ez = 0.372, lid = o.lids ?? 0, tilt = o.browTilt ?? 0;
    s.ball(P(0.044 * nw, 0.305, z0 + 0.012), [0.03 * nw * H, 0.027 * H, 0.036 * H], flesh(o, blend(o.tone, warm, 0.5)), { skin: sk, seg: 6, rows: 4, noOcc: true, line: false });
    s.tube([P(0.02 * nw, 0.276, z0 + 0.04 * nl), P(0.056 * nw, 0.284, z0 + 0.012)], 0.0085 * H, INK, { skin: sk, seg: 4, steps: 1, noOcc: true, line: false });
    // Auge: Augapfel, Iris, Lidstrich, Oberlid, Tränensack
    if (!o.bare) {
    s.ball(P(x, ey, ez), [0.07 * H, 0.05 * H, 0.05 * H], { c: '#d8d2c2', noise: 0, ao: false }, { skin: sk, seg: 8, rows: 5, noOcc: true, line: false });
    s.ball(P(x - 0.006, ey - 0.004, ez + 0.036), [0.036 * H, 0.04 * H, 0.018 * H], o.irisGlow ? { c: o.iris, glow: o.irisGlow, noise: 0, ao: false } : { c: o.iris, noise: 0, ao: false, raw: true }, { skin: sk, seg: 7, rows: 4, noOcc: true, line: false });
    const y = ey + 0.036 - lid * 0.03, arc: V3[] = [P(x - 0.082, ey - 0.012, ez + 0.03), P(x - 0.03, y, ez + 0.058), P(x + 0.035, y - 0.002, ez + 0.046), P(x + 0.088, ey - 0.012, ez - 0.004)];
    s.tube(arc, (t) => H * (0.0085 + 0.006 * Math.sin(t * PI)), INK, { skin: sk, seg: 4, steps: 6, noOcc: true, line: false });
    s.tube(arc.map((q): V3 => [q[0], q[1] + H * (0.022 + lid * 0.012), q[2] - H * 0.002]), H * (0.02 + lid * 0.01), flesh(o, blend(o.tone, o.deep, 0.45)), { skin: sk, seg: 5, steps: 6, noOcc: true, line: false });
    }
    s.fine(() => {
      if (!o.bare) {
      if (!o.irisGlow) s.ball(P(x - 0.006, ey - 0.004, ez + 0.051), [0.017 * H, 0.02 * H, 0.008 * H], { ...INK, c: '#120d18' }, { skin: sk, seg: 6, rows: 3, noOcc: true, line: false });
      s.ball(P(x + 0.008, ey + 0.012, ez + 0.056), [0.008 * H, 0.009 * H, 0.005 * H], { c: '#fff6e4', noise: 0, ao: false, raw: true }, { skin: sk, seg: 4, rows: 3, noOcc: true, line: false });
      if (!o.bare) s.tube([P(x - 0.07, ey - 0.03, ez + 0.034), P(x + 0.005, ey - 0.05, ez + 0.05), P(x + 0.075, ey - 0.03, ez + 0.012)], 0.005 * H, { ...INK, c: blend(o.deep, INK.c as string, 0.5) }, { skin: sk, seg: 4, steps: 5, noOcc: true, line: false });
      }
      if (o.ears !== false && !o.earPoint) s.tube([P(0.4, 0.39, 0.03), P(0.425, 0.47, 0.025), P(0.42, 0.54, -0.02), P(0.415, 0.5, -0.05)], 0.0065 * H, { ...INK, c: blend(o.deep, INK.c as string, 0.45) }, { skin: sk, seg: 4, steps: 5, noOcc: true, line: false });
    });
    if ((o.age ?? 0) > 0.3) s.tube([P(x - 0.06, ey - 0.066, ez + 0.052), P(x + 0.01, ey - 0.082, ez + 0.048), P(x + 0.07, ey - 0.062, ez + 0.016)], H * 0.007, { ...INK, c: blend(o.deep, INK.c as string, 0.35) }, { skin: sk, seg: 4, steps: 4, noOcc: true, line: false });
    s.horn([P(x - 0.092, 0.578 - tilt * 0.03, 0.448), P(x - 0.02, 0.606, 0.452), P(x + 0.055, 0.6 + tilt * 0.02, 0.412), P(x + 0.115, 0.566 + tilt * 0.035, 0.345)], H * 0.026 * (o.browW ?? 1), o.brow, { skin: sk, seg: 5, steps: 5, taper: 2.4, flat: 0.8, noOcc: true, line: false });
    // Mundfalte, Stirnfalten, Ohr
    if (o.age && !o.bare) s.tube([P(0.1 * nw + 0.01, 0.3, 0.425), P(0.15, 0.22, 0.4), P(0.16, 0.14, 0.375)], (t) => H * 0.0075 * o.age! * Math.sin((t * 0.8 + 0.1) * PI), { ...INK, c: blend(o.deep, INK.c as string, 0.45) }, { skin: sk, seg: 4, steps: 5, noOcc: true, line: false });
    if (o.ears !== false) { const pt = o.earPoint ?? 0; s.loft([{ p: P(0.345, 0.35, 0), r: [0.02 * H, 0.032 * H] }, { p: P(0.385, 0.42, -0.02), r: [0.03 * H, 0.055 * H] }, { p: P(0.405 + pt * 0.1, 0.52 + pt * 0.12, -0.05 - pt * 0.07), r: [0.024 * H, 0.05 * H] }, { p: P(0.385 + pt * 0.12, 0.575 + pt * 0.2, -0.05 - pt * 0.1), r: [0.012 * H, 0.02 * H] }], flesh(o, blend(o.tone, warm, 0.5)), { skin: sk, seg: 7, caps: true, noOcc: true }); }
  });
  if ((o.age ?? 0) > 0.6) for (const y of [0.735, 0.79]) s.tube([P(-0.13, y, 0.375), P(0, y + 0.012, 0.42 - (y - 0.735)), P(0.12, y - 0.006, 0.38)], (t) => H * 0.005 * Math.sin(t * PI), { ...INK, c: blend(o.deep, INK.c as string, 0.3) }, { skin: sk, seg: 4, steps: 5, noOcc: true, line: false });
  // Mund: Strich mit Lippen darüber und darunter
  const sm = o.smile ?? 0, mz = 0.4 + 0.02 * (o.jaw ?? 1), my = 0.192, w = 0.105 + 0.02 * Math.abs(sm), mouth: V3[] = [P(-w, my + 0.03 * sm, mz - 0.045), P(-w * 0.45, my - 0.006 * sm, mz + 0.012), P(0, my - 0.012 * sm + 0.004, mz + 0.026), P(w * 0.45, my - 0.006 * sm, mz + 0.012), P(w, my + 0.036 * sm, mz - 0.045)];
  if (o.lips && !o.bare) for (const [dy, r] of [[0.017, 0.013], [-0.02, 0.018]] as const) s.tube(mouth.map(([x, y, z]): V3 => [x * 0.82, y + dy * H, z - 0.002]), (t) => H * r * Math.max(0.12, Math.sin(t * PI)), { c: o.lips, noise: 0, ao: false, stipple: true, ...(o.raw ? { raw: true } : {}) }, { skin: sk, seg: 5, steps: 6, noOcc: true, line: false });
  if (!o.bare) s.tube(mouth, (t) => H * (0.0045 + 0.0055 * Math.sin(t * PI)), INK, { skin: sk, seg: 4, steps: 8, noOcc: true, line: false });
  throat(s, flesh(o, blend(o.tone, o.deep, 0.35)));
}
/** Kopf aus Kurzangaben: dieselbe Machart wie `visage`, Fehlendes ergibt sich aus der Hautfarbe. */
export function head(s: Sculpt, p: Paint, o: HeadOpt = {}) {
  const tone = '#' + ca.set(p.c).offsetHSL(0, 0.14, -0.05).getHexString(), eye = o.eyes ?? { c: '#27303c' }, nose = o.nose ?? 1, age = o.age ?? 0;
  visage(s, { tone, deep: blend(p.c2 !== undefined ? '#' + cb.set(p.c2).offsetHSL(0, 0.1, 0).getHexString() : tone, '#5a2c32', p.c2 !== undefined ? 0.25 : 0.4), iris: '#' + new THREE.Color(eye.c).getHexString(), ...(eye.glow ? { irisGlow: eye.glow } : {}), nose: [nose, 0.8 + 0.2 * nose, 0.15 * age], brow: o.brow ?? { c: '#2b2018' }, browW: 0.75 + 0.25 * (o.browRidge ?? 1), lids: 0.25 + 0.2 * age, age,
    ...(o.jaw !== undefined ? { jaw: o.jaw } : {}), ...(o.cheek !== undefined ? { cheek: o.cheek } : {}), ...(o.browRidge !== undefined ? { browRidge: o.browRidge } : {}), ...(o.gaunt !== undefined ? { gaunt: o.gaunt } : {}), ...(o.long !== undefined ? { long: o.long } : {}), ...(o.ears !== undefined ? { ears: o.ears } : {}), ...(o.earPoint !== undefined ? { earPoint: o.earPoint } : {}), ...(o.lips ? { lips: o.lips } : {}), ...o.look });
}
/** Hals ohne Verschattung, damit er unter dem Kinn nicht zu Schwarz zuläuft. */
export function throat(s: Sculpt, p: Paint, r = 1) { const n = s.rig.at('neck'), h = s.rig.at('head'); s.loft([{ p: [0, n[1] - 0.05, n[2] - 0.008], r: 0.062 * r }, { p: [0, (n[1] + h[1]) / 2, (n[2] + h[2]) / 2 - 0.006], r: 0.05 * r }, { p: [0, h[1] + 0.035, h[2] - 0.004], r: 0.054 * r }] as Ring[], p, { skin: ['neck', 'head', 'chest'], seg: 9, flat: true, shade: () => 0.95 }); }
