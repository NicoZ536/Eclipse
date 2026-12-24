/** Flächen der Unterstadt: Erdhügel des Stollengräbers, fallende Decke, zuschnappende Schlösser, Hammer des Saals und die Leute, die durch die Tür drängen. Aufbau wie zonesHunts.ts. */
import type { Shape, Zone } from '../../contracts/sim';
import type { DrawForm, DrawSolid } from './forms';
import { SPR, type FxKit } from './types';
import { palIndex } from './zonesGl';
import type { DoorVis } from './zonesDoors';
import type { UnderForm, ZoneLook } from './zonesLooks';
import { ZONE_SOLID as S } from './zonesModels';
import { FORM } from './zonesUpright';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, frac = (n: number) => n - Math.floor(n), hash = (a: number, b: number) => frac(sin(a * 127.1 + b * 311.7) * 43758.5453), clamp1 = (t: number) => Math.min(1, Math.max(0, t));
const outBack = (t: number) => { t = clamp1(t) - 1; return 1 + t * t * (2.7 * t + 1.7); }, ease = (t: number) => { t = clamp1(t); return t * t * (3 - 2 * t); };
type Tone = readonly [string, string];
const SOIL: Tone = ['#a07650', '#4a3222'], DUST: Tone = ['#cfb99a', '#7a624c'], BRICK: Tone = ['#b88e72', '#4e3830'], BRASS: Tone = ['#ecc468', '#7a5522'], WOOD: Tone = ['#b58d5e', '#4a3220'];
/** Die Leute laufen kurz vor dem Treffer los und sind so lange (s) auf der Bahn */ const LEAD = 0.42, RUN = 1.05, CROWD = 16;
const rad = (s: Shape) => (s.k === 'rect' ? s.w / 2 : s.r);
export const isUnder = (l: ZoneLook): l is ZoneLook & { under: UnderForm } => l.under !== undefined;

export class UnderZones {
  private dt = 0; private time = 0;
  constructor(private kit: FxKit, private up: DrawForm, private put: DrawSolid) {}
  frame(dt: number) { this.dt = dt; this.time = (this.time + dt) % 3600; }
  private rate(n: number) { return Math.random() < n * this.dt; }
  private bits(shape: 'rock' | 'splinter' | 'slab', x: number, z: number, n: number, size: number, c: Tone, speed: number, up: number, r = 0.35, y = 0.3) { this.kit.debris({ shape, n, x, y, z, r, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.4, up], life: [0.55, 1], size: [size * 0.5, size], color: c[0], lo: c[1] }); }
  private puff(x: number, z: number, n: number, r: number, size: number, c: Tone, speed = 2, up = 0.8) { this.kit.emit({ sprite: SPR.smoke, n, x, y: 0.3, z, r, rim: true, spread: 0.8, speed: [speed * 0.4, speed], up: [up * 0.3, up], drag: 2.8, life: [0.45, 0.85], size: [size * 0.55, size], grow: 1.6, color: c[0], color2: c[1], alpha: 0.85, spin: 0.6 }); }
  private star(x: number, z: number, r: number, n: number, seed: number, life: number) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed; this.kit.decal({ sprite: SPR.fissure, x: x + sin(a) * r * 0.5, z: z + cos(a) * r * 0.5, r: r / 2, rot: -a, form: 0.13, color: '#1d1520', life, from: 0.7, alpha: 0.9 }); } }

  /** Läufer auf der Bahn; `t` = Sekunden seit dem Aufbruch */
  private run(o: { x: number; z: number; rot: number }, s: Shape, gy: number, t: number, id: number) {
    if (s.k !== 'rect') return; const sn = sin(o.rot), cs = cos(o.rot); for (let i = 0; i < CROWD; i++) { const wait = 0.42 * hash(i, id), u = (t - wait) / (RUN - 0.42); if (u <= 0 || u >= 1) continue; const on = (s.offset ?? 0) + s.l * u, side = (hash(i + 7, id) - 0.5) * s.w * 0.86 + 0.12 * sin(t * 9 + i), k = Math.min(1, u * 10, (1 - u) * 6), hop = Math.abs(sin(t * 17 + i * 1.7)) * 0.13, size = 0.98 + 0.2 * hash(i, 3), x = o.x + cs * side + sn * on, z = o.z - sn * side + cs * on;
      this.put(Math.floor(t * 8 + i) % 2 ? S.runnerA : S.runnerB, x, gy + hop, z, o.rot + 0.1 * sin(t * 6 + i), 0.12, 0.08 * sin(t * 17 + i * 1.7), size * k, size * k); if (this.rate(5)) this.puff(x, z, 1, 0.2, 0.7, DUST, 1.2); }
  }

  pre(z: Zone, l: ZoneLook & { under: UnderForm }, gy: number) {
    const left = z.arm - z.t, id = z.id % 97, r = rad(z.shape), { put, time } = this, soon = clamp1(z.t * 5);
    switch (l.under) {
      case 'crowd': this.run(z, z.shape, gy, LEAD - left, id); if (this.rate(16)) this.puff(z.x, z.z, 1, 1.2, 0.8, DUST, 1.4); if (this.rate(9)) this.bits('splinter', z.x, z.z, 1, 0.24, WOOD, 2.4, 3, 1); return;
      case 'latch': { const k = outBack(z.t / 0.25), shake = left < 0.25 ? 0.06 * sin(time * 70) : 0; put(S.padlock, z.x, gy + 1.5 * ease(z.t / Math.max(0.3, z.arm - 0.12)) * (left < 0.12 ? left / 0.12 : 1), z.z, Math.PI / 4 + id + z.t * 1.4, shake, shake, r * 0.62 * k, r * 0.62 * k); return; }
      case 'gavel': { const q = left < 0.16 ? left / 0.16 : 1, y = 0.05 + 4.6 * (left < 0.16 ? q * q : 1), tilt = -0.5 * q; put(S.gavel, z.x, gy + y, z.z, Math.PI / 4, tilt, 0, r * 0.62 * soon, r * 0.62 * soon); return; }
      case 'rock': if (left < 0.34) { const q = left / 0.34; put(S.chunk, z.x - 0.7 * q, gy + 0.25 + 7 * q * q, z.z - 0.7 * q, id, q * 3, q * 2, r * 0.8, r * 0.8); } else if (this.rate(16)) this.kit.debris({ shape: 'rock', n: 1, x: z.x + (Math.random() - 0.5) * r, y: 5, z: z.z + (Math.random() - 0.5) * r, speed: 0.1, up: 0, gravity: 14, life: 0.8, size: [0.05, 0.13], color: BRICK[0], lo: BRICK[1] }); return;
    }
  }
  fire(v: DoorVis, kind: UnderForm) {
    const { x, z } = v, r = rad(v.shape), { kit } = this;
    switch (kind) {
      case 'soil': this.bits('rock', x, z, 6, 0.26, SOIL, 2.2, 3.4); this.puff(x, z, 4, 0.8, 0.8, DUST); break;
      case 'latch': this.star(x, z, r * 0.9, 6, v.seed, 1.5); this.puff(x, z, 5, r * 0.6, 0.7, DUST, 3); kit.emit({ sprite: SPR.streak, n: 12, x, y: 0.5, z, r: 0.3, spread: 0.8, speed: [2, 7], up: [1, 5], gravity: 11, drag: 0.8, life: [0.22, 0.5], size: [0.12, 0.26], stretch: 1.4, color: '#ffe08a', color2: '#ff9a3a', hdr: 2.2 }); kit.ctx.shake(x, z, 0.12); break;
      case 'gavel': this.star(x, z, r * 1.05, 8, v.seed, 2.2); this.bits('rock', x, z, 8, 0.22, BRICK, r * 2.2, 5.5); this.puff(x, z, 9, r * 0.7, 0.95, DUST, 4.6); kit.decal({ sprite: SPR.impact, x, z, r: r * 1.05, color: '#ffe0a8', life: 0.14, hdr: 1.6, from: 0.6 }); kit.ctx.shake(x, z, 0.3); break;
      case 'rock': this.star(x, z, r * 0.9, 6, v.seed, 1.8); this.bits('rock', x, z, 9, 0.3, BRICK, r * 2.4, 5); this.puff(x, z, 7, r * 0.6, 0.9, DUST, 3.6); kit.ctx.shake(x, z, 0.16); break;
      case 'crowd': kit.ctx.shake(x, z, 0.35); break;
    }
  }
  stream(v: DoorVis, kind: UnderForm) { if (kind !== 'soil') return; this.bits('rock', v.x, v.z, 2, 0.18, SOIL, 2, 3, 0.6); this.kit.decal({ sprite: SPR.fissure, x: v.x, z: v.z, r: 0.75, rot: this.time * 3, form: 0.24, color: '#2a1a12', life: 1.6, alpha: 0.75, from: 1 }); this.puff(v.x, v.z, 1, 0.6, 0.6, DUST, 0.8); }
  draw(v: DoorVis & { burst: boolean }, kind: UnderForm, env: number) {
    const { put, time } = this, r = rad(v.shape), a = v.age, sink = Math.min(1, env * 3), sd = v.seed;
    const crests = (n: number, w: number) => { if (a < 0.3) for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd; this.up(FORM.crest, v.x + sin(q) * (r * 0.75 + a * 5), v.y, v.z + cos(q) * (r * 0.75 + a * 5), w, w * 0.42 * outBack(a / 0.08), hash(i, 4), 1 - a / 0.3, palIndex('dust'), a / 0.3, q, 1); } };
    switch (kind) {
      case 'crowd': this.run(v, v.shape, v.y, LEAD + a, v.id % 97); return;
      case 'soil': { const k = outBack(a / 0.2) * sink; put(S.rockA, v.x, v.y - 0.3, v.z, sd, 0.08 * sin(time * 9), 0.08 * sin(time * 13), 2.4 * k, 1.5 * k); for (let i = 0; i < 5; i++) { const q = i * 1.257 + sd + time * 0.7, w = 0.85 + 0.12 * sin(time * 8 + i * 2); put(i % 2 ? S.rockA : S.rockB, v.x + sin(q) * w, v.y - 0.08 + 0.12 * Math.abs(sin(time * 10 + i * 2)), v.z + cos(q) * w, q, time * 2 + i, 0, 0.7 * k, 0.6 * k); } return; }
      case 'latch': { const k = r * 0.62 * sink, b = 1 + 0.18 * Math.exp(-a * 14) * cos(a * 46); put(S.padlock, v.x, v.y - (1 - sink) * 0.6, v.z, Math.PI / 4 + v.id % 97, 0, 0, k * (2 - b), k * b); crests(5, 1.3); return; }
      case 'gavel': { const lift = ease((a - 0.3) / 0.36), k = r * 0.62; put(S.gavel, v.x, v.y + 0.05 + 0.14 * Math.exp(-a * 12) * Math.abs(sin(a * 40)) + lift * lift * 4.6, v.z, Math.PI / 4, -0.5 * lift, 0, k * sink, k * sink); crests(7, 1.9); return; }
      case 'rock': { const k = r * 0.8 * sink; put(S.chunk, v.x, v.y + 0.12 - (1 - sink) * 0.5, v.z, v.id % 97, 0.2, 0.1, k, k); crests(6, 1.5); return; }
    }
  }
}
