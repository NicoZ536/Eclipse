/** Körper der Zonen im Nebelmeer: Anker, rollende Fässer, stürzende Masten, Geisterlauf, Kanonenkugel, Köder, Lichtinsel, Strudel, auftauchender Rücken. Aufbau wie zonesHunts.ts. */
import type { Shape, Zone } from '../../contracts/sim';
import type { DrawForm, DrawSolid } from './forms';
import { SPR, type FxKit } from './types';
import type { DrawFloor } from './zonesDoors';
import { palIndex } from './zonesGl';
import type { SeaForm, ZoneLook } from './zonesLooks';
import { ZONE_SOLID as S } from './zonesModels';
import { FORM, UPRIGHT } from './zonesUpright';

const TAU = Math.PI * 2, H = Math.PI / 2, sin = Math.sin, cos = Math.cos, clamp1 = (t: number) => Math.min(1, Math.max(0, t)), hash = (a: number, b: number) => { const n = sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
const outBack = (t: number) => { t = clamp1(t) - 1; return 1 + t * t * (2.7 * t + 1.7); };
const len = (s: Shape) => (s.k === 'rect' ? s.l : s.r * 2), wide = (s: Shape) => (s.k === 'rect' ? s.w : s.r * 2), rad = (s: Shape) => (s.k === 'rect' ? s.w / 2 : s.r);
/** Tempo der Fässer und der Mannschaft in m/s; so lange vor dem Treffer sind sie zu sehen */ const ROLL = 15, LEAD = 1.1;
export interface SeaVis { id: number; x: number; y: number; z: number; rot: number; shape: Shape; seed: number; age: number; out: number }
export const isSeaZone = (l: ZoneLook): l is ZoneLook & { sea: SeaForm } => l.sea !== undefined;

export class SeaZones {
  private time = 0; private dt = 0;
  constructor(private kit: FxKit, private up: DrawForm, private put: DrawSolid, private floor: DrawFloor) {}
  frame(dt: number) { this.dt = dt; this.time = (this.time + dt) % 3600; }
  private rate(n: number) { return Math.random() < n * this.dt; }
  private splash(x: number, z: number, n: number, size: number, speed: number, up: number, r = 0.5) { this.kit.debris({ shape: 'drop', n, x, y: 0.2, z, r, speed: [speed * 0.3, speed], up: [up * 0.4, up], life: [0.5, 0.9], size: [size * 0.5, size], color: '#cfe8ea', lo: '#3f6f78' }); this.kit.emit({ sprite: SPR.smoke, n: Math.ceil(n / 2), x, y: 0.3, z, r, rim: true, speed: [0.5, speed * 0.5], up: [0.5, up * 0.3], drag: 2.4, life: [0.5, 0.9], size: [size * 2, size * 4], grow: 1.5, color: '#eef6f4', color2: '#8fb0b2', alpha: 0.8, spin: 0.6 }); }
  private dust(x: number, z: number, n: number, r: number) { this.kit.emit({ sprite: SPR.smoke, n, x, y: 0.3, z, r, rim: true, speed: [0.6, 2.6], up: [0.3, 1], drag: 2.8, life: [0.45, 0.85], size: [0.5, 1], grow: 1.6, color: '#d8ccb4', color2: '#7a6c58', alpha: 0.85, spin: 0.6 }); }
  /** Zug über die Bahn: `t` = Zeit bis zum Treffer (negativ = danach) */
  private rush(z: { x: number; z: number; rot: number; shape: Shape; id: number }, y: number, t: number, crew: boolean) {
    const s = z.shape, L = len(s), W = wide(s), sn = sin(z.rot), cs = cos(z.rot), rows = Math.max(3, Math.round(L / 4)), cols = Math.max(2, Math.round(W / 1.5)), a = clamp1((LEAD - t) * 4) * clamp1((t + 0.55) * 5); if (a <= 0) return;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const on = ((i + 0.5 + 0.5 * hash(i, j + z.id)) / rows) * L - t * ROLL * 0.6, side = ((j + 0.5) / cols - 0.5) * W * 0.86; if (on < 0 || on > L) continue; const x = z.x + cs * side + sn * on, q = z.z - sn * side + cs * on, hop = Math.abs(sin(on * 1.3 + j)) * 0.12;
      if (crew) this.up(UPRIGHT.wisp, x, y - 0.05 + hop, q, 0.95, 2.1, hash(i, j), 0.8 * a, palIndex('gloom'), 0, 0.35 * sin(z.rot - 0.785), 1.1); else this.put(S.barrel, x, y + 0.42 + hop, q, z.rot + H, 0, H, 0.92 * a, 0.92 * a); if (crew) continue; if (i % 2 && this.rate(3)) this.dust(x, q, 1, 0.3); }
  }
  /** Mast am Anfang der Bahn: k = 0 steht, 1 liegt; lange Bahnen bekommen einen zweiten vom anderen Ende */
  private mast(z: { x: number; z: number; rot: number; shape: Shape }, y: number, k: number, sink: number) { const L = len(z.shape), sy = Math.min(1.15, L / 12), sn = sin(z.rot), cs = cos(z.rot); this.put(S.seaMast, z.x, y + 0.25 * k - sink, z.z, z.rot, H * 0.985 * k, 0, 1, sy); if (L > 15) this.put(S.seaMast, z.x + sn * L, y + 0.25 * k - sink, z.z + cs * L, z.rot + Math.PI, H * 0.985 * k, 0, 0.95, Math.min(1.1, (L - 13) / 12)); }

  /** Ankündigung: was fällt, rollt oder auftaucht. Den roten Grund zeichnet telegraphs.ts. */
  pre(z: Zone, l: ZoneLook & { sea: SeaForm }, gy: number) {
    const left = z.arm - z.t, r = rad(z.shape), soon = clamp1(z.t * 6);
    switch (l.sea) {
      case 'anchor': if (left < 0.55) { const k = left / 0.55; this.put(S.seaAnchor, z.x, gy + 5.5 * k * k, z.z, z.id, 0.35 + k * 3.4, 0, 1.15, 1.15); } return;
      case 'barrels': if (left < LEAD) this.rush(z, gy, left, false); return;
      case 'crew': if (left < LEAD) this.rush(z, gy, left, true); return;
      case 'mast': { const k = left < 0.8 ? 1 - left / 0.8 : 0; this.mast(z, gy, 0.04 * sin(this.time * 22) * soon * (k ? 0 : 1) + k * k * 0.97, 1.4 * (1 - soon)); return; }
      case 'ball': if (left < 0.5) { const k = left / 0.5; this.put(S.seaBall, z.x - 3.2 * k, gy + 0.4 + 11 * k, z.z - 1.6 * k, 0, 0, 0, 1, 1); if (this.rate(40)) this.kit.emit({ sprite: SPR.smoke, n: 1, x: z.x - 3.2 * k, y: 0.6 + 11 * k, z: z.z - 1.6 * k, life: 0.4, size: 0.6, grow: 1.6, color: '#6a6472', color2: '#1c1822', alpha: 0.7 }); } return;
      case 'back': { this.floor(z.x, gy + 0.02, z.z, z.rot, z.shape, 'shadow', 'water', 0.35 + 0.45 * (z.t / z.arm), -1, false, 0.3); if (this.rate(14)) { const q = Math.random() * TAU, d = Math.random() * r; this.kit.emit({ sprite: SPR.bubble, n: 1, x: z.x + sin(q) * d, y: 0, z: z.z + cos(q) * d, up: [0.4, 0.9], life: [0.4, 0.7], size: [0.18, 0.4], color: '#dff2f0', alpha: 0.9 }); } return; }
    }
  }
  /** Auslösen: Stoff und Stoß */
  fire(v: SeaVis, kind: SeaForm) {
    const { kit } = this, s = v.shape, r = rad(s), sn = sin(v.rot), cs = cos(v.rot);
    switch (kind) {
      case 'anchor': kit.debris({ shape: 'rock', n: 16, x: v.x, y: 0.3, z: v.z, r: 0.6, speed: [1.4, 5], up: [2, 6], life: [0.5, 1], size: [0.1, 0.26], color: '#b9b0a4', lo: '#4c464c' }); this.dust(v.x, v.z, 9, r * 0.6); for (let i = 0; i < 6; i++) { const q = i * 1.05 + v.seed; kit.decal({ sprite: SPR.fissure, x: v.x + sin(q) * r * 0.5, z: v.z + cos(q) * r * 0.5, r: r / 2, rot: -q, form: 0.13, color: '#1d1520', life: 2.6, from: 0.7, alpha: 0.9 }); } kit.ctx.shake(v.x, v.z, 0.35); return;
      case 'barrels': case 'crew': for (let i = 0; i < 5; i++) { const on = ((i + 0.5) / 5) * len(s); this.dust(v.x + sn * on, v.z + cs * on, 2, wide(s) * 0.3); } if (kind === 'barrels') kit.ctx.shake(v.x + (sn * len(s)) / 2, v.z + (cs * len(s)) / 2, 0.12); return;
      case 'mast': for (let i = 0; i < 7; i++) { const on = ((i + 0.5) / 7) * len(s), x = v.x + sn * on, z = v.z + cs * on; kit.debris({ shape: 'splinter', n: 4, x, y: 0.4, z, r: 0.5, speed: [1, 4], up: [2, 5], life: [0.5, 1], size: [0.16, 0.4], color: '#c9a878', lo: '#4e3a28' }); this.dust(x, z, 2, 0.8); } kit.ctx.shake(v.x + (sn * len(s)) / 2, v.z + (cs * len(s)) / 2, 0.42); return;
      case 'ball': kit.debris({ shape: 'splinter', n: 12, x: v.x, y: 0.3, z: v.z, r: 0.6, speed: [2, 6], up: [3, 7], life: [0.5, 1], size: [0.14, 0.36], color: '#c9a878', lo: '#4e3a28' }); return;
      case 'back': this.splash(v.x, v.z, 22, 0.32, 6, 8, r * 0.6); kit.ctx.shake(v.x, v.z, 0.3); return;
    }
  }
  stream(v: SeaVis, kind: SeaForm) {
    const { kit } = this, r = rad(v.shape), q = Math.random() * TAU;
    if (kind === 'pool') { const d = r * (0.5 + 0.5 * Math.random()); kit.emit({ sprite: SPR.streak, n: 2, x: v.x + sin(q) * d, y: 0.05, z: v.z + cos(q) * d, r: 0.3, dir: q - 1.9, spread: 0.1, speed: [2, 4], up: [0, 0.1], drag: 0.4, life: [0.5, 0.9], size: [0.12, 0.24], stretch: 2.6, color: '#e6f4f2', color2: '#6fa0a8', hdr: 1.1 }); }
    else if (kind === 'lamp') kit.emit({ sprite: SPR.glow, n: 1, x: v.x + sin(q) * r * 0.8, y: 0.2, z: v.z + cos(q) * r * 0.8, up: [0.5, 1.1], life: [0.8, 1.4], size: [0.08, 0.17], color: '#fff0c4', color2: '#ffb648', hdr: 1.7 });
    else if (kind === 'lure') kit.emit({ sprite: SPR.glow, n: 1, x: v.x, y: 0.8, z: v.z, r: 0.35, up: [0.3, 0.8], life: [0.5, 0.9], size: [0.08, 0.15], color: '#fff0c4', color2: '#ffb648', hdr: 1.7 });
    else if (kind === 'wake') { if (Math.random() < 0.6) this.splash(v.x, v.z, 2, 0.16, 1.6, 2.4, 0.5); }
    else if (kind === 'song') kit.decal({ sprite: SPR.ring, x: v.x, z: v.z, r: r * (0.3 + 0.7 * Math.random()), color: '#a8e8dc', life: 0.7, from: 1.15, hdr: 1.1, alpha: 0.5 });
  }
  /** `env` = Ausklang 1..0 */
  draw(v: SeaVis, kind: SeaForm, env: number) {
    const { put, up, time } = this, r = rad(v.shape), a = v.age, sink = Math.min(1, env * 2.4);
    switch (kind) {
      case 'anchor': put(S.seaAnchor, v.x, v.y - 0.25 - (1 - sink) * 1.6, v.z, v.id, 0.35 + 0.05 * Math.exp(-a * 8) * sin(a * 50), 0, 1.15, 1.15); return;
      case 'barrels': this.rush(v, v.y, -a, false); return;
      case 'crew': this.rush(v, v.y, -a, true); return;
      case 'mast': this.mast(v, v.y, 1 - 0.03 * Math.exp(-a * 9) * Math.abs(sin(a * 24)), (1 - sink) * 0.9); return;
      case 'lure': { const y = v.y + 0.12 + 0.12 * sin(time * 2.6 + v.seed); put(S.lantern, v.x, y, v.z, v.seed + 0.2 * sin(time * 1.7), 0.09 * sin(time * 2.1), 0.09 * sin(time * 1.5 + 1), outBack(a / 0.2) * sink, outBack(a / 0.2) * sink); return; }
      case 'lamp': { put(S.lantern, v.x, v.y, v.z, 0.6, 0, 0, 1.25 * outBack(a / 0.3) * sink, 1.25 * outBack(a / 0.3) * sink); for (let i = 0; i < 8; i++) { const q = i * 0.785 + time * 0.12; up(UPRIGHT.rays, v.x + sin(q) * r * 0.92, v.y, v.z + cos(q) * r * 0.92, 1.1, 1.5, i * 0.13, 0.5 * env, palIndex('gold'), 0, 0, 1); } return; }
      case 'pool': for (let i = 0; i < 14; i++) { const t = i / 14, q = i * 0.9 - time * (1.6 - t * 0.9), d = r * (0.22 + 0.74 * t); up(FORM.crest, v.x + sin(q) * d, v.y + 0.05, v.z + cos(q) * d, 1.2 + 1.5 * t, 0.5 + 0.3 * t, hash(i, 3), 0.8 * env, palIndex('water'), 0, q + H, 1); } return;
      case 'stream': { const L = len(v.shape), W = wide(v.shape), sn = sin(v.rot), cs = cos(v.rot), rows = Math.round(L / 2.6); for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const on = ((((i + 0.5 * j) / rows + time * (3.4 / L)) % 1) + 1) % 1, s = (j - 0.5) * W * 0.5 + (hash(i, j) - 0.5) * 0.8, f = Math.min(1, on * 6, (1 - on) * 6); up(FORM.crest, v.x + sn * on * L + cs * s, v.y + 0.03, v.z + cs * on * L - sn * s, 1.7, 0.42, hash(i, j), 0.85 * env * f, palIndex('water'), 0, v.rot, 1); } return; }
      case 'back': { const k = clamp1(a / 0.25) * clamp1((1.3 - a) * 2.4); for (let i = 0; i < 5; i++) { const o = (i - 2) * r * 0.36, x = v.x + sin(v.rot) * o, z = v.z + cos(v.rot) * o; put(S.rockA + (i % 2), x, v.y - 0.6 + k * (1.1 - Math.abs(i - 2) * 0.28), z, v.rot + i, 0.2 * (i - 2), 0, 2.3 - Math.abs(i - 2) * 0.35, 2 - Math.abs(i - 2) * 0.3); } if (k > 0.05) for (let i = 0; i < 8; i++) { const q = i * 0.785; up(FORM.crest, v.x + sin(q) * r * 0.85, v.y, v.z + cos(q) * r * 0.85, 1.9, 0.9 * k, i * 0.12, k, palIndex('water'), 0, q, 1); } return; }
      case 'wake': for (let i = 0; i < 5; i++) { const q = i * 1.257 + time * 0.8; up(FORM.crest, v.x + sin(q) * 0.75, v.y - 0.02, v.z + cos(q) * 0.75, 1, 0.42, i * 0.2, 0.9 * env, palIndex('water'), 0, q, 1); } return;
    }
  }
}
