/** Filmkamera als reine Rechnung: Schlüssel je Einstellung für quer und hoch, dazwischen weiche Fahrten. */
import { curve, slopes } from './curve';

export type P3 = [number, number, number];
/** Kameraschlüssel: Ort, Blickpunkt, senkrechter Bildwinkel in Grad, Neigung zur Seite (Bogenmaß) */
export interface CamKey { t: number; p: P3; l: P3; fov?: number; roll?: number }
/** wide: quer (16:9) · tall: Telefon hochkant. Dazwischen wird gemischt. */
export interface CamPath { wide: CamKey[]; tall: CamKey[]; /** Handkamera: Ausschlag in m */ hand?: number }
export interface CamPose { p: P3; l: P3; fov: number; roll: number }
/** Seitenverhältnisse, ab denen allein die hohe bzw. quere Fassung gilt */ const TALL = 0.72, WIDE = 1.35;
export const wideness = (aspect: number) => { const k = Math.min(1, Math.max(0, (aspect - TALL) / (WIDE - TALL))); return k * k * (3 - 2 * k); };

type Baked = { x: number[]; y: number[][]; m: number[][] };
const cache = new WeakMap<CamKey[], Baked>();
function bake(keys: CamKey[]): Baked { let b = cache.get(keys); if (b) return b; let fov = 35; const x = keys.map((k) => k.t), rows = keys.map((k) => { fov = k.fov ?? fov; return [...k.p, ...k.l, fov, k.roll ?? 0]; }), y = Array.from({ length: 8 }, (_, i) => rows.map((r) => r[i]!)); b = { x, y, m: y.map((c) => slopes(x, c)) }; cache.set(keys, b); return b; }
function read(keys: CamKey[], t: number): number[] { const b = bake(keys); return b.y.map((c, i) => curve(b.x, c, b.m[i]!, t)); }
/** Kamera zur Zeit `t` der Einstellung. `calm`: ohne Handkamera (Bewegung verringern). */
export function cameraAt(path: CamPath, t: number, aspect: number, calm = false): CamPose {
  const k = wideness(aspect), a = k < 1 ? read(path.tall, t) : null, b = k > 0 ? read(path.wide, t) : null, v = a && b ? a.map((x, i) => x + (b[i]! - x) * k) : (b ?? a)!, h = calm ? 0 : path.hand ?? 0;
  const n = (f: number, o: number) => Math.sin(t * f + o) * 0.6 + Math.sin(t * f * 1.73 + o * 2.1) * 0.4;
  return { p: [v[0]! + h * n(1.1, 0.3), v[1]! + h * 0.7 * n(1.37, 2), v[2]! + h * 0.5 * n(0.9, 4)], l: [v[3]! + h * 0.8 * n(0.83, 1), v[4]! + h * 0.6 * n(1.21, 3), v[5]!], fov: v[6]!, roll: v[7]! + h * 0.05 * n(0.7, 5) };
}
/** Stöße: jeder klingt aus; liefert Versatz in m und Drehung */
export interface Jolt { t: number; k: number; dur: number }
export function shakeAt(jolts: readonly Jolt[], t: number): [number, number, number] { let k = 0; for (const j of jolts) if (t >= j.t && t < j.t + j.dur) { const s = 1 - (t - j.t) / j.dur; k += j.k * s * s; } if (!k) return [0, 0, 0]; const n = (f: number, o: number) => Math.sin(t * f + o) + 0.6 * Math.sin(t * f * 1.61 + o * 3); return [k * n(47, 0), k * n(53, 2), k * 0.05 * n(41, 4)]; }

/** Spielkamera auf den Punkt (x, z): dieselbe Rechnung wie CameraRig in src/render/camera.ts */
export function gameView(x: number, z: number, aspect: number, zoom = 1): CamPose {
  const pitch = (55 * Math.PI) / 180, yaw = Math.PI * 1.25, d = 21 * zoom * (aspect < 1.25 ? Math.min(1.5, (1.25 / aspect) ** 0.55) : 1);
  return { p: [x - Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, z - Math.cos(yaw) * Math.cos(pitch) * d], l: [x, 0.7, z], fov: 35, roll: 0 };
}
export function mixCam(a: CamPose, b: CamPose, k: number): CamPose { const m = (x: number, y: number) => x + (y - x) * k; return { p: a.p.map((x, i) => m(x, b.p[i]!)) as P3, l: a.l.map((x, i) => m(x, b.l[i]!)) as P3, fov: m(a.fov, b.fov), roll: m(a.roll, b.roll) }; }
