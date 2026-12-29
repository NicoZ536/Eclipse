/** Gehen mit gesetzten Schritten: Jeder Fuß steht an seinem Ort in der Welt, bis er sich hebt. Für Treppen und kurze, genau gestellte Wege, auf denen der Gang des Spiels nicht genügt. */
import type * as THREE from 'three';
import type { Body } from '../../figures/core/rig';
import { C, type Pose } from '../../figures/anim/pose';

/** Standort einer Sohle: Knöchel über (x, z), Boden y, Blickrichtung a */
export interface Spot { x: number; y: number; z: number; a: number }
/** Schritt: der Fuß löst sich bei `t`, steht `d` Sekunden später auf `to`; `lift` = Höhe des Bogens (m) */
export interface Step { f: 'R' | 'L'; t: number; d: number; to: Spot; lift?: number }
interface Now extends Spot { /** Abrollen: Ferse hoch (+), Bogenmaß */ pitch: number; /** 1 = trägt, 0 = mitten im Schritt */ load: number }
const soft = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Raster der Beckenhöhe (1/s); Stützstellen der Glättung über die Fußpunkte */ const RATE = 30, TAPS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], WEIGHT = TAPS.map((x) => Math.exp(-2.4 * x * x)), SUM = WEIGHT.reduce((a, b) => a + b, 0);

export class Tread {
  private steps: Record<'R' | 'L', Step[]> = { R: [], L: [] }; private r: Now = blank(); private l: Now = blank(); private q: Now = blank(); private at = { x: 0, y: 0, z: 0, a: 0, side: 0 };
  /** Größe der Figur, Hüftbreite und Fußstellung kommen aus ihrem Modell */
  constructor(private from: { R: Spot; L: Spot }, steps: Step[], private body: Body, private scale = 1, private wide = 0.02, /** Glättung des Leibs (s): etwa ein halber Schritt */ private span = 0.42) { for (const s of [...steps].sort((a, b) => a.t - b.t)) this.steps[s.f].push(s); this.bake(steps); }
  /** Fuß zur Zeit t */
  foot(f: 'R' | 'L', t: number, o: Now): Now {
    let was = this.from[f], on: Step | null = null; for (const s of this.steps[f]) { if (t < s.t) break; if (t >= s.t + s.d) { was = s.to; continue; } on = s; break; }
    if (!on) { o.x = was.x; o.y = was.y; o.z = was.z; o.a = was.a; o.pitch = 0; o.load = 1; return o; }
    const u = (t - on.t) / on.d, go = soft((u - 0.06) / 0.82), down = on.to.y < was.y - 0.02, y = down ? soft((u - 0.42) / 0.56) : soft(u / 0.55), arc = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 1.2 * (on.lift ?? 0.07);
    o.x = mix(was.x, on.to.x, go); o.z = mix(was.z, on.to.z, go); o.y = mix(was.y, on.to.y, y) + arc; o.a = mix(was.a, on.to.a, soft(u)); o.load = 1 - Math.sin(Math.PI * u);
    o.pitch = 0.55 * Math.sin(Math.PI * Math.min(1, u / 0.6)) + (down ? 0.32 * soft((u - 0.5) / 0.3) * soft((1 - u) / 0.14) : -0.12 * soft((u - 0.6) / 0.25) * soft((1 - u) / 0.12)); return o;
  }
  /** Ort des Leibs: Mitte der Füße, weich vorausgeahnt; `side` = Gewicht nach links (+) oder rechts (−) */
  root(t: number) {
    const o = this.at; o.x = o.y = o.z = o.a = o.side = 0;
    TAPS.forEach((k, i) => { const w = WEIGHT[i]! / SUM, r = this.foot('R', t + k * this.span, this.r), l = this.foot('L', t + k * this.span, this.q); o.x += ((r.x + l.x) / 2) * w; o.y += ((r.y + l.y) / 2) * w; o.z += ((r.z + l.z) / 2) * w; o.a += ((r.a + l.a) / 2) * w; o.side += (l.load - r.load) * w; }); return o;
  }
  /** Boden unter dem tieferen Fuß und Höhe des Beckens (Welt), gebacken: So tief, dass beide Beine reichen, und über den Schritt hinweg ruhig. Ohne das sackte der Leib bei jeder Stufe ab. */
  private base = new Float32Array(0); private pelvis = new Float32Array(0); private t0 = 0;
  private bake(steps: Step[]) {
    const b = this.body, k = this.scale, top = (b.legU + b.legL) * 0.985, from = Math.min(0, ...steps.map((s) => s.t)) - 1, to = Math.max(0, ...steps.map((s) => s.t + s.d)) + 1, n = Math.ceil((to - from) * RATE) + 1, high = new Float32Array(n), low = new Float32Array(n); this.t0 = from;
    for (let i = 0; i < n; i++) { const t = from + i / RATE, { x, z } = this.root(t); let m = 1e3, g = 1e3; for (const f of ['R', 'L'] as const) { const q = this.foot(f, t, this.r); g = Math.min(g, q.y); if (q.load < 0.55) continue; const d = Math.max(0, Math.hypot(q.x - x, q.z - z) / k - b.hipW); m = Math.min(m, q.y + k * (Math.max(0, Math.sin(q.pitch)) * b.foot * 0.75 + b.ankle + Math.sqrt(Math.max(top * top * 0.4, top * top - d * d)))); } high[i] = m; low[i] = g; }
    const at = (a: Float32Array, i: number) => a[Math.min(n - 1, Math.max(0, i))]!, calm = (a: Float32Array, wide: number) => { const r = Math.max(1, Math.round(wide * RATE)), least = a.map((_, i) => { let v = 1e3; for (let j = -r; j <= r; j++) v = Math.min(v, at(a, i + j)); return v; }); return least.map((_, i) => { let v = 0, w = 0; for (let j = -r; j <= r; j++) { const g = Math.exp(-3 * (j / r) ** 2); v += at(least, i + j) * g; w += g; } return v / w; }); };
    this.pelvis = calm(high, this.span * 0.8); this.base = calm(low, 0.12);
  }
  private read(a: Float32Array, t: number) { const f = Math.min(a.length - 1.001, Math.max(0, (t - this.t0) * RATE)), i = Math.floor(f); return mix(a[i]!, a[i + 1]!, f - i); }
  /** Stellt die Figur an ihren Platz */
  place(root: THREE.Object3D, t: number, floor?: number) { const o = this.root(t); root.position.set(o.x, floor ?? this.read(this.base, t), o.z); root.rotation.y = o.a; }
  /** Schreibt beide Füße in die Haltung: Sie bleiben, wo sie stehen, was der Leib auch tut. `sway` verlagert das Gewicht auf das Standbein. */
  plant(P: Pose, root: THREE.Object3D, t: number, sway = 1) {
    const { body: b, scale: k } = this, LL = b.legU + b.legL, { x, y, z } = root.position, yaw = root.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
    for (const [f, ch, g] of [['R', C.fR, -1], ['L', C.fL, 1]] as const) { const o = this.foot(f, t, this.l), dx = (o.x - x) / k, dz = (o.z - z) / k; P[ch] = (dx * c - dz * s - g * b.hipW) / LL - g * this.wide; P[ch + 1] = (o.y - y) / k / LL; P[ch + 2] = (dx * s + dz * c) / LL; P[ch + 3] = o.pitch; P[ch + 4] = o.a - yaw; }
    if (this.steps.R.length + this.steps.L.length) P[C.hip + 1]! += Math.min(0, (this.read(this.pelvis, t) - y) / k - b.hipH) / LL;
    if (sway) { const w = this.root(t).side * sway; P[C.hip]! += 0.045 * w; P[C.hipR + 2]! -= 0.05 * w; P[C.chest + 2]! += 0.04 * w; P[C.hipR + 1]! += 0; P[C.hip + 1]! -= 0.012 * Math.abs(w); }
  }
}
function blank(): Now { return { x: 0, y: 0, z: 0, a: 0, pitch: 0, load: 1 }; }
