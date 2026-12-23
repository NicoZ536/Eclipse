/**
 * Körper und Flächen der Jagd: Trommelkreis, Verbandstuch, Pfahlreihe, Fahnenkreis, Taktzähler und Trommelwelle, nasse Bahnen, Pulverfässer, Fesselkette, Schanzkörbe, Pelze.
 * Aufbau wie zonesDoors.ts: Alles richtet sich nach Ort, Alter und Zufall der Zone und füllt die vorhandenen Stapel; je Bild wird nichts angelegt.
 */
import type { Shape, Zone } from '../../contracts/sim';
import type { DrawForm, DrawSolid } from './forms';
import { SPR, type FxKit } from './types';
import { palIndex } from './zonesGl';
import type { DoorVis, DrawFloor } from './zonesDoors';
import { SNOW, SNOW_LO } from './zonesFrost';
import { HUNT_ART, type HuntArt } from './zonesHuntsGround';
import type { HuntForm, ZoneLook } from './zonesLooks';
import { ZONE_SOLID as S } from './zonesModels';
import { FORM } from './zonesUpright';

const TAU = Math.PI * 2, H = Math.PI / 2, sin = Math.sin, cos = Math.cos, frac = (n: number) => n - Math.floor(n), hash = (a: number, b: number) => frac(sin(a * 127.1 + b * 311.7) * 43758.5453), clamp1 = (t: number) => Math.min(1, Math.max(0, t));
const outBack = (t: number) => { t = clamp1(t) - 1; return 1 + t * t * (2.7 * t + 1.7); }, ease = (t: number) => { t = clamp1(t); return t * t * (3 - 2 * t); };
const P = { x: 0, z: 0 };
/** Punkt quer/längs in der Drehung `rot`; gilt bis zum nächsten Aufruf */
function at(o: { x: number; z: number }, rot: number, side: number, on: number) { const s = sin(rot), c = cos(rot); P.x = o.x + c * side + s * on; P.z = o.z - s * side + c * on; return P; }
const rad = (s: Shape) => (s.k === 'rect' ? s.w / 2 : s.r), len = (s: Shape) => (s.k === 'rect' ? s.l : s.r * 2), wide = (s: Shape) => (s.k === 'rect' ? s.w : s.r * 2), off = (s: Shape) => (s.k === 'rect' ? s.offset ?? 0 : 0);
/** Tempo der Trommelwelle und Takt der Trommlerin: dieselben Werte wie in data/bosses/cap_drummer und sim/ai/soldierKit */ export const FRONT_RUN = 9, DRUM_GAP = 0.75;
/** Uhrlage im Bild: 0 = oben, im Uhrzeigersinn, wie hClock im Shader */ const clock = (t: number) => (-0.375 - t) * TAU;
/** Zündkapseln um ein Fass */ export const PIPS = 8;
/** ab dieser Spannung ist die Kette straff */ export const TAUT = 0.7;
type Tone = readonly [string, string];
const DUST: Tone = ['#cfc3ac', '#7a6c58'], STONE: Tone = ['#b9b0a4', '#4c464c'], WOOD: Tone = ['#b58d5e', '#4a3220'], TIP: Tone = ['#e6cf9c', '#8a6a40'], CLOTH: Tone = ['#4a4356', '#17131f'], GLASS: Tone = ['#dfe9fb', '#6f7fb4'], WET: Tone = ['#a8def0', '#2d5f78'], IRON: Tone = ['#9a96a4', '#33313c'], RUST: Tone = ['#b8825a', '#4a2c1c'], ETHER: Tone = ['#e2d6ec', '#6c5c80'], SMOKE: Tone = ['#6a6472', '#262230'], WHITE: Tone = [SNOW, SNOW_LO];

/** Merkzettel wie bei den Orten: spin = Rollwinkel, r = Taktabstand, x/z = letzter Wert und Zeit seither */
export interface HuntVis extends DoorVis { left: number; progress: number; name: string; foe: boolean; /** Pelze, die er noch trägt */ layers: number }
/** Bodenbild je Körper; ohne Eintrag zeigt die Fläche ein vorhandenes Bild oder nur den Körper */
const ART: Partial<Record<HuntForm, HuntArt>> = { march: 'march', dressing: 'linen', sun: 'sun', count: 'count', wave: 'front', wet: 'wet', glow: 'ring', fuse: 'fuse', paws: 'paws', rack: 'rack', crank: 'crank', fur: 'fur' };
const FURS: Record<string, number> = { fur_light: 0, fur_heavy: 1, fur_ability: 2, fur_bare: 3 };
export const isHunt = (l: ZoneLook): l is ZoneLook & { hunt: HuntForm } => l.hunt !== undefined;

export class HuntZones {
  private dt = 0; private time = 0; /** zuletzt gezeichneter Pflock: Hängt die Kette an ihm, liegt ihr Ende tief */ private peg = { x: 0, z: 0, t: -9 }; private cone: Extract<Shape, { k: 'cone' }> = { k: 'cone', r: 1, arc: 1 }; private disc: Extract<Shape, { k: 'circle' }> = { k: 'circle', r: 1 };
  constructor(private kit: FxKit, private up: DrawForm, private put: DrawSolid, private ground: DrawFloor) {}
  frame(dt: number) { this.dt = dt; this.time = (this.time + dt) % 3600; }
  /** Ereignis mit mittlerer Rate `n` je Sekunde, unabhängig von der Bildrate */ private rate(n: number) { return Math.random() < n * this.dt; }
  private art(k: HuntArt, x: number, y: number, z: number, rot: number, s: Shape, pal: Parameters<DrawFloor>[6], a: number, level: number) { this.ground(x, y, z, rot, s, 'hunt', pal, a, level, false, HUNT_ART[k] + 0.5); }
  private round(r: number) { this.disc.r = r; return this.disc; }

  // ------------------------------------------------------------ Stoffe
  private bits(shape: 'rock' | 'splinter' | 'slab' | 'drop' | 'crystal', x: number, z: number, n: number, size: number, c: Tone, speed: number, up: number, dir?: number, r = 0.35, y = 0.3) { this.kit.debris({ shape, n, x, y, z, r, dir, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.4, up], ...(shape === 'slab' ? { gravity: 8 } : {}), life: [0.55, 1], size: [size * 0.5, size], color: c[0], lo: c[1] }); }
  private puff(x: number, z: number, n: number, r: number, size: number, c: Tone, speed = 2, up = 0.8, dir?: number, alpha = 0.85) { this.kit.emit({ sprite: SPR.smoke, n, x, y: 0.3, z, r, rim: true, dir, spread: 0.8, speed: [speed * 0.4, speed], up: [up * 0.3, up], drag: 2.8, life: [0.45, 0.85], size: [size * 0.55, size], grow: 1.6, color: c[0], color2: c[1], alpha, spin: 0.6 }); }
  private sparks(x: number, y: number, z: number, n: number, speed: number, up: number, dir?: number) { this.kit.emit({ sprite: SPR.streak, n, x, y, z, r: 0.1, dir, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.3, up], gravity: 11, drag: 0.8, life: [0.22, 0.5], size: [0.12, 0.26], stretch: 1.4, color: '#ffe08a', color2: '#ff9a3a', hdr: 2.2 }); }
  private star(x: number, z: number, r: number, n: number, seed: number, life: number, color = '#1d1520') { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed; this.kit.decal({ sprite: SPR.fissure, x: x + sin(a) * r * 0.5, z: z + cos(a) * r * 0.5, r: r / 2, rot: -a, form: 0.13, color, life, from: 0.7, alpha: 0.9 }); } }
  private glint(x: number, y: number, z: number, size: number, color = '#f4f8ff') { this.kit.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.2, size, grow: 0.4, spin: 0, color, hdr: 2 }); }

  // ------------------------------------------------------------ Ankündigung
  /** Vor dem Scharfwerden: Der rote Grund zeigt die Trefferfläche, hier steht nur, was fällt, zielt oder brennt. */
  pre(z: Zone, l: ZoneLook & { hunt: HuntForm }, gy: number) {
    const left = z.arm - z.t, s = z.shape, id = z.id % 97, r = rad(s), { put, time } = this, soon = clamp1(z.t * 6);
    switch (l.hunt) {
      case 'wave': this.gap(z, gy, soon); return;
      case 'fuse': this.art('fuse', z.x, gy + 0.045, z.z, z.rot, s, 'gold', soon, z.t / z.arm); { const p = at(z, z.rot, 0, (z.t / z.arm) * len(s)); if (this.rate(40)) this.sparks(p.x, 0.15, p.z, 2, 2.4, 3); if (this.rate(12)) this.puff(P.x, P.z, 1, 0.1, 0.45, SMOKE, 0.5, 1.2); } return;
      case 'charge': for (let i = 0; i < 3; i++) { const q = i * 2.094 + id, k = outBack(z.t / 0.2) * (left < 0.3 ? 1 + 0.05 * sin(time * 80) : 1); put(S.cracker, z.x + sin(q) * 0.17, gy + 0.32, z.z + cos(q) * 0.17, q, -H, 0, k, k); } return;
      case 'cracker': if (left < 0.2) { const k = left / 0.2; put(S.cracker, z.x - 1.1 * k, gy + 0.2 + 2.6 * k * (1.3 - k), z.z - 0.5 * k, id, k * 9, 0, 1, 1); if (this.rate(50)) this.sparks(z.x - 1.1 * k, 0.4 + 2 * k, z.z - 0.5 * k, 1, 1.4, 2); } return;
      case 'pennant': case 'stores': return; // fliegt in projectiles.ts
      case 'roll': if (left < 0.2) { const k = left / 0.2; put(S.mallet, z.x, gy + 0.72 + 4.5 * k * k, z.z, 0.8, H - 0.5 * k, 0, 1, 1); } return;
      case 'tread': if (left < 0.14) { const k = left / 0.14, p = at(z, z.rot, id % 2 ? 0.36 : -0.36, off(s) + 0.1); put(S.sole, p.x, gy + 0.05 + 1.5 * k * k, p.z, z.rot, -0.5 * k, 0, 1.4, 1.4); } return;
      case 'gabion': if (left < 0.26) { const k = left / 0.26; put(S.gabion, z.x, gy + 5 * k * k, z.z, z.rot, 0.12 * k, 0, 1, 1); } return;
      case 'belly': this.art('shade', z.x, gy + 0.05, z.z, 0, this.round(r * (0.35 + 0.6 * ease(z.t / z.arm))), 'soot', 0.35 + 0.65 * (z.t / z.arm), -1); return;
      case 'line': { // Zielfaden vom Lauf bis zum Ende der Bahn, zuletzt zuckt er
        const L = len(s), a = at(z, z.rot, 0, 1), ax = a.x, az = a.z, b = at(z, z.rot, 0, L), on = left > 0.45 || frac(time * 14) > 0.4; if (on) this.kit.link(ax, gy + 1.25, az, b.x, gy + 0.9, b.z, '#fff0b8', 0.028, 0.1); if (this.rate(10)) this.glint(b.x, 0.9, b.z, 0.5, '#ffe9a8'); return; }
      case 'ether': if (this.rate(8)) this.puff(z.x, z.z, 1, r * 0.3, 0.5, ETHER, 0.4, 0.5, undefined, 0.6); return;
      case 'snow': case 'rust': case 'lash': if (this.rate(14) && s.k === 'ring') { const q = Math.random() * TAU, R = (s.r + s.inner) / 2; this.puff(z.x + sin(q) * R, z.z + cos(q) * R, 1, 0.2, 0.4, l.hunt === 'snow' ? WHITE : l.hunt === 'rust' ? RUST : DUST, 0.5, 0.7); } return;
    }
  }
  /** Lücke der Trommelwelle: eigene helle Gasse, von der ersten Ansage bis die Front durch ist */
  private gap(z: { x: number; z: number; rot: number; shape: Shape }, y: number, a: number) { const s = z.shape; if (s.k !== 'cone') return; this.cone.r = s.r; this.cone.arc = TAU - s.arc; this.art('gap', z.x, y + 0.055, z.z, z.rot + Math.PI, this.cone, 'gold', a, 0); }

  // ------------------------------------------------------------ Auslösen
  fire(v: HuntVis, kind: HuntForm) {
    const s = v.shape, { x, z, rot } = v, r = rad(s), { kit } = this;
    switch (kind) {
      case 'stakes': { const L = len(s), n = Math.ceil(L / 0.6); for (let i = 0; i < n; i++) { const p = at(v, rot, 0, ((i + 0.5) / n) * L); this.bits('rock', p.x, p.z, 2, 0.16, DUST, 2.4, 4); this.puff(P.x, P.z, 1, 0.2, 0.7, DUST); } const m = at(v, rot, 0, L / 2); kit.decal({ sprite: SPR.fissure, x: m.x, z: m.z, r: L / 2, rot: -rot, form: 0.09, color: '#2a1c18', life: 6, from: 0.8, alpha: 0.85 }); break; }
      case 'pennant': this.star(x, z, r * 0.95, 6, v.seed, 1.9); this.bits('rock', x, z, 10, 0.2, STONE, r * 2, 5.4); this.puff(x, z, 7, r * 0.45, 0.8, DUST, 3); this.glint(x, 0.5, z, 1.5); kit.ctx.shake(x, z, 0.14); break;
      case 'vault': this.star(x, z, r * 0.95, 8, v.seed, 2.1); this.bits('rock', x, z, 14, 0.24, STONE, r * 2.2, 6); this.puff(x, z, 14, r * 0.5, 1.1, DUST, 5); for (let i = 0; i < 5; i++) { const q = i * 1.257 + v.seed; this.bits('slab', x + sin(q) * r * 0.5, z + cos(q) * r * 0.5, 1, 0.3, CLOTH, 2.4, 4, q); } kit.ctx.shake(x, z, 0.34); kit.ctx.shock(x, z, 0.3); break;
      case 'lash': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2, n = Math.ceil(R * 1.8); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed, px = x + sin(q) * R, pz = z + cos(q) * R; kit.emit({ sprite: SPR.smoke, n: 1, x: px, y: 0.3, z: pz, r: 0.3, delay: (i / n) * 0.2, dir: q + 1.4, spread: 0.3, speed: [2, 5], up: [0.4, 1.2], drag: 2.6, life: [0.4, 0.7], size: [0.6, 1], grow: 1.6, color: DUST[0], color2: DUST[1], alpha: 0.85 }); if (i % 3 === 0) this.bits('slab', px, pz, 1, 0.22, CLOTH, 2.6, 4, q); } break; }
      case 'cobble': { const m = at(v, rot, 0, off(s) + len(s) / 2); this.bits('rock', m.x, m.z, 6, 0.22, STONE, 3, 6, undefined, wide(s) * 0.4); this.puff(P.x, P.z, 3, 0.7, 0.8, DUST); this.star(P.x, P.z, 1, 4, v.seed, 1.7); break; }
      case 'roll': for (let i = 0; i < 2; i++) kit.decal({ sprite: SPR.ring, x, z, r: r * (1 - 0.35 * i), color: '#ffe2a8', life: 0.34 + i * 0.1, hdr: 1.3, from: 0.3, form: 0 }); this.bits('rock', x, z, 6, 0.15, STONE, r * 2, 4.4); this.puff(x, z, 6, r * 0.5, 0.7, DUST, 3); break;
      case 'tread': { const m = at(v, rot, 0, off(s) + 0.4); this.puff(m.x, m.z, 4, 0.6, 0.75, DUST, 2.6); this.bits('rock', P.x, P.z, 4, 0.15, STONE, 2.4, 3.6, undefined, 0.6); this.star(P.x, P.z, 0.9, 4, v.seed, 1.4); break; }
      case 'bow': { const m = at(v, rot, 0, off(s) + len(s) / 2); this.bits('drop', m.x, m.z, 7, 0.3, WET, 5, 6, rot, wide(s) * 0.35); this.puff(P.x, P.z, 2, 0.8, 0.8, ['#e4f2f8', '#7fa8c8'], 3, 1.2, rot); kit.decal({ sprite: SPR.splat, x: P.x, z: P.z, r: wide(s) * 0.55, color: '#4a86a8', life: 1.6, alpha: 0.45, from: 0.5 }); break; }
      case 'wet': if (v.foe || v.age < 0.12) { const L = len(s); for (let i = 0; i < 9; i++) { const p = at(v, rot, (hash(i, v.seed) - 0.5) * wide(s) * 0.7, ((i + 0.5) / 9) * L); this.bits('drop', p.x, p.z, 3, 0.24, WET, 3, 4.6); } } break;
      case 'ether': this.puff(x, z, 14, r * 0.5, 1.2, ETHER, 3, 0.7); this.bits('crystal', x, z, 8, 0.15, ['#d9f3ee', '#5f9a98'], 3.4, 4); this.glint(x, 0.6, z, 1.1); break;
      case 'cracker': this.star(x, z, r * 0.7, 5, v.seed, 1.2); kit.emit({ sprite: SPR.impact, n: 1, x, y: 0.6, z, life: 0.14, size: r * 2, grow: 1.3, color: '#ffe29a', hdr: 1.9 }); this.sparks(x, 0.4, z, 14, 8, 6); this.bits('slab', x, z, 8, 0.11, ['#8a7cc4', '#2e2852'], 4, 5); this.puff(x, z, 5, r * 0.4, 0.8, SMOKE, 3, 1.4); kit.ctx.lights.flash(x, 0.8, z, '#ffd080', 14, 6, 0.16); break;
      case 'charge': this.star(x, z, r * 1.05, 8, v.seed, 2.2); kit.emit({ sprite: SPR.flame, n: 12, x, y: 0.5, z, r: r * 0.45, speed: [1, 4], up: [2, 5], drag: 2, life: [0.28, 0.5], size: [0.9, 1.6], grow: 0.5, color: '#ff8a2a', color2: '#4a2010', hdr: 1.6 }); this.bits('rock', x, z, 14, 0.24, ['#6a5a58', '#1c1418'], r * 2.6, 8); this.puff(x, z, 14, r * 0.45, 1.3, SMOKE, 5, 2.2); this.sparks(x, 0.5, z, 18, 10, 8); kit.decal({ sprite: SPR.splat, x, z, r: r * 1.05, color: '#1c1216', life: 2.6, alpha: 0.75, from: 0.6 }); kit.ctx.lights.flash(x, 1, z, '#ff9a3a', 34, 9, 0.28); kit.ctx.shake(x, z, 0.35); break;
      case 'whip': { const L = len(s); for (let i = 0; i < 7; i++) { const p = at(v, rot, (hash(i, v.seed) - 0.5) * 0.8, ((i + 0.6) / 7) * L); if (i % 2) this.sparks(p.x, 0.2, p.z, 5, 6, 4); else this.puff(p.x, p.z, 2, 0.5, 0.8, DUST, 3); this.bits('rock', P.x, P.z, 2, 0.16, RUST, 3, 5); } const m = at(v, rot, 0, L / 2); kit.decal({ sprite: SPR.fissure, x: m.x, z: m.z, r: L / 2, rot: -rot, form: 0.1, color: '#1a1518', life: 2.2, from: 0.8 }); kit.ctx.shake(P.x, P.z, 0.22); break; }
      case 'rust': case 'snow': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2, n = Math.ceil(R * 2.6), c = kind === 'snow' ? WHITE : RUST; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed, px = x + sin(q) * R, pz = z + cos(q) * R; this.puff(px, pz, 1, 0.4, 0.9, c, 1.6, 1.8); if (i % 2) this.bits(kind === 'snow' ? 'rock' : 'slab', px, pz, 1, kind === 'snow' ? 0.18 : 0.15, c, 2, 5); } break; }
      case 'caltrops': for (let i = 0; i < 5; i++) { const q = i * 1.257 + v.seed; this.glint(x + sin(q) * r * 0.6, 0.35, z + cos(q) * r * 0.6, 0.6); } break;
      case 'shards': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2, n = Math.ceil(R * 2.2) + 3; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed; this.bits('crystal', x + sin(q) * R, z + cos(q) * R, 1, 0.2, GLASS, 4, 4.4, q); if (i % 3 === 0) this.glint(x + sin(q) * R, 0.7, z + cos(q) * R, 0.9); } break; }
      case 'cane': { const arc = s.k === 'cone' ? s.arc : 2.4; kit.slash(x, 1.1, z, rot, r, arc, '#dfe6f8', 0.26, { side: -1, tilt: -0.1, width: 0.34, hdr: 1.6 }); for (let i = 0; i < 6; i++) { const q = rot + ((i + 0.5) / 6 - 0.5) * arc; this.puff(x + sin(q) * r * 0.82, z + cos(q) * r * 0.82, 1, 0.2, 0.6, DUST, 2.4, 0.6, q); } break; }
      case 'ambush': kit.slash(x, 1, z, rot, r, TAU, '#e6eefc', 0.3, { side: 1, tilt: 0.06, width: 0.4, hdr: 1.7 }); this.bits('crystal', x, z, 14, 0.22, GLASS, 6, 5); this.glint(x, 1, z, 2); this.puff(x, z, 6, r * 0.5, 0.7, DUST, 3); break;
      case 'stores': { const k = v.id % 3; this.star(x, z, r * 0.8, 6, v.seed, 1.8); this.puff(x, z, 8, r * 0.5, 0.9, WHITE, 3.6); if (k === 0) { this.bits('splinter', x, z, 12, 0.42, WOOD, 5, 6); this.bits('slab', x, z, 5, 0.34, TIP, 4, 5); } else if (k === 1) { this.bits('rock', x, z, 12, 0.26, ['#f0c860', '#94651f'], 5, 5.4); this.bits('slab', x, z, 4, 0.24, ['#f6dc92', '#a8742a'], 3, 5); } else { this.bits('drop', x, z, 9, 0.34, ['#b8705c', '#4a201c'], 4.4, 6); this.bits('rock', x, z, 5, 0.12, STONE, 4, 5); } kit.ctx.shake(x, z, 0.16); break; }
      case 'gabion': this.puff(x, z, 8, r * 0.8, 0.7, DUST, 2.6); this.bits('rock', x, z, 5, 0.13, STONE, 2.4, 3.4, undefined, 0.7); break;
      case 'barrel': if (!v.aux) this.puff(x, z, 4, 0.4, 0.55, DUST, 1.8); break;
    }
  }

  // ------------------------------------------------------------ Dauer
  /** Je Zehntelsekunde ein Stoß */
  stream(v: HuntVis, kind: HuntForm) {
    const { kit } = this, s = v.shape, r = rad(s), q = Math.random() * TAU;
    switch (kind) {
      case 'wet': if (Math.random() < 0.7 * v.left) { const p = at(v, v.rot, (Math.random() - 0.5) * wide(s) * 0.7 * v.left, Math.random() * len(s)); kit.emit({ sprite: SPR.star, n: 1, x: p.x, y: 0.15, z: p.z, life: 0.4, size: 0.42, grow: 0.4, spin: 0, color: '#f0fbff', hdr: 1.6 }); } return;
      case 'ether': { const d = r * Math.sqrt(Math.random()) * 0.9; this.puff(v.x + sin(q) * d, v.z + cos(q) * d, 1, 0.3, 0.9, ETHER, 0.5, 0.35, undefined, 0.5); return; }
      case 'caltrops': if (Math.random() < 0.3) this.glint(v.x + sin(q) * r * 0.7, 0.3, v.z + cos(q) * r * 0.7, 0.45); return;
      case 'glow': kit.emit({ sprite: SPR.glow, n: 1, x: v.x, y: 0.7, z: v.z, r: 0.35, up: [0.5, 1.1], life: [0.5, 0.9], size: [0.08, 0.16], color: '#d8f49a', color2: '#7fc24a', hdr: 1.7 }); return;
      case 'dressing': if (Math.random() < 0.3) kit.emit({ sprite: SPR.glow, n: 1, x: v.x, y: 0.3, z: v.z, r: 0.7, up: [0.5, 1], life: [0.6, 1], size: [0.09, 0.17], color: '#bff6e6', color2: '#44e6cf', hdr: 1.7 }); return;
      case 'fur': if (v.name === 'fur_bare' && Math.random() < 0.35) this.puff(v.x, v.z, 1, 0.3, 0.45, WHITE, 0.4, 1.1, undefined, 0.6); return;
      case 'chain': if (v.progress >= 1) { const p = at(v, v.rot, 0, Math.random() * len(s)); this.sparks(p.x, 0.8, p.z, 2, 3, 3); } return;
      case 'march': if (Math.random() < 0.5) this.puff(v.x + sin(q) * (r - 0.3), v.z + cos(q) * (r - 0.3), 1, 0.1, 0.5, DUST, 0.5, 0.6, undefined, 0.6); return;
      case 'wave': { const R = v.age * FRONT_RUN - 0.4; if (s.k !== 'cone' || R > s.r) return; for (let i = 0; i < 5; i++) { const a = v.rot + (Math.random() - 0.5) * (s.arc - 0.3); this.bits('rock', v.x + sin(a) * R, v.z + cos(a) * R, 1, 0.16, STONE, 3, 5, a, 0.1); } return; }
    }
  }
  /** Fortschritt und Art des Bodenbilds in den Eintrag schreiben (Plätze wie in zonesGround.ts: 8 Deckung, 11 Fortschritt, 14 Zufall) */
  paint(v: HuntVis, kind: HuntForm, G: Float32Array, o: number) {
    const a = ART[kind]; if (!a) return; G[o + 14] = HUNT_ART[a] + 0.02 + 0.96 * frac(v.seed); let level = v.left;
    if (kind === 'march') level = frac(v.age / DRUM_GAP); else if (kind === 'dressing') level = 1 - v.left; else if (kind === 'sun') level = 0; else if (kind === 'wave') { level = v.age * FRONT_RUN; G[o + 10] = 0; }
    else if (kind === 'count') { const q = (v.aux ??= { spin: 0, r: 1.1, x: v.progress, z: 0, round: { k: 'circle', r: 1 } }); if (q.x !== v.progress) { if (q.z > 0.4 && q.z < 1.6) q.r = q.z; q.x = v.progress; q.z = 0; } else q.z += this.dt; level = q.z > q.r * 1.3 ? 0 : Math.round(v.progress * 4) + Math.min(0.99, q.z / q.r); }
    else if (kind === 'rack') level = Math.round(clamp1(v.progress) * 3); else if (kind === 'fur') level = (FURS[v.name] ?? 0) + 0.99 * clamp1(v.progress) + 4 * v.layers;
    G[o + 11] = level;
  }
  /** `env` = Ausklang 1..0, `pal` = Farbreihe */
  draw(v: HuntVis, kind: HuntForm, env: number, pal: number) {
    const s = v.shape, a = v.age, r = rad(s), rot = v.rot, { put, up, time } = this, sink = Math.min(1, env * 2.6), sd = v.seed, dying = v.out >= 0;
    switch (kind) {
      case 'wave': { // hinter der Front steht Staub auf, die Lücke bleibt frei
        if (s.k !== 'cone') return; if (!dying) this.gap(v, v.y, 1 - clamp1((a * FRONT_RUN - s.r * 0.75) / (s.r * 0.35))); const R = a * FRONT_RUN - 0.35; if (R < 0.8 || R > s.r) return; const n = Math.min(26, Math.ceil(R * 2)), w = ((R * s.arc) / n) * 1.5; for (let i = 0; i < n; i++) { const q = rot + ((i + 0.5) / n - 0.5) * (s.arc - 0.5 / R); up(FORM.crest, v.x + sin(q) * R, v.y, v.z + cos(q) * R, w, 0.85 + 0.35 * hash(i, sd), hash(i, 4), 0.92, palIndex('dust'), 0.15 + 0.2 * hash(i, 5), q, 1); } return; }
      case 'stakes': { // Pfähle abwechselnd nach vorn und hinten geneigt; mit dem Schaden splittert einer nach dem anderen
        const L = len(s), n = Math.max(3, Math.round(L / 0.46)), hurt = Math.max(0, v.progress); for (let i = 0; i < n; i++) { const o = outBack((a - Math.abs(i - (n - 1) / 2) * 0.02) / 0.12), gone = hash(i, sd) < hurt * 0.8, side = i % 2 ? 1 : -1, p = at(v, rot, side * 0.13, ((i + 0.5) / n) * L), k = (gone ? 0.42 : 1) * (0.88 + 0.2 * hash(i, sd + 2)); if (o <= 0) continue; put(S.stake, p.x, v.y - 0.1 - (1 - sink) * 1.1, p.z, rot + side * H, (0.3 + (gone ? 0.75 : 0.12 * hurt)) * o, 0.18 * (hash(i, 5) - 0.5), 0.92, 0.95 * k * o); if (i < n - 1 && !gone && hash(i + 1, sd) >= hurt * 0.8 && a > 0.1) { const q = at(v, rot, 0, ((i + 1) / n) * L); put(S.rail, q.x, v.y + 0.62 - (1 - sink) * 1.1, q.z, rot + H, 0, 0.05 * side, 0.62, 0.9); } } return; }
      case 'lash': { // die Bahn läuft einmal am Rand herum und klatscht nieder
        if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2, n = Math.min(32, Math.ceil((R * TAU) / 1.2)), k = ((R * TAU) / n / 1.2) * 1.08; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, t = a - (i / n) * 0.2; if (t <= 0 || t > 0.5) continue; const o = outBack(t / 0.09), fall = ease((t - 0.14) / 0.24); put(S.flap, v.x + sin(q) * (R - 0.7), v.y, v.z + cos(q) * (R - 0.7), q + 0.12 * sin(i * 2), -0.75 * (1 - o) + 1.25 * fall, 0, k, 1.5 * o * (1 - 0.3 * fall)); } return; }
      case 'pennant': { const w = Math.exp(-a * 7) * sin(a * 55) * 0.16; put(S.pennant, v.x, v.y - 0.02 - (1 - sink) * 1.2, v.z, 0.8 + sd * 0.1, 0.22 + w, w, 1.05, 1.05); return; }
      case 'vault': { for (let i = 0; i < 8; i++) { const q = sd + i * 0.785, o = outBack((a - 0.012 * i) / 0.1); put(S.slab, v.x + sin(q) * r * 0.42, v.y - (1 - sink) * 0.8, v.z + cos(q) * r * 0.42, q, -(0.45 + 0.35 * hash(i, sd + 1)) * o, 0.2 * (hash(i, 2) - 0.5), 0.9 + 0.35 * hash(i, sd + 4), 1); } if (a < 0.3) for (let i = 0; i < 8; i++) { const q = i * 0.785 + sd; up(FORM.crest, v.x + sin(q) * (r * 0.75 + a * 4), v.y, v.z + cos(q) * (r * 0.75 + a * 4), 2.2, 0.8 * outBack(a / 0.08), hash(i, 4), 1 - a / 0.3, palIndex('dust'), a / 0.3, q, 1); } return; }
      case 'cobble': { const w = wide(s); for (let i = 0; i < 5; i++) { const u = clamp1(a / (0.36 + 0.14 * hash(i, sd))), hop = 4 * u * (1 - u) * (0.7 + 0.6 * hash(i + 3, sd)), p = at(v, rot, ((i + 0.5) / 5 - 0.5) * w * 0.95, off(s) + len(s) * (0.25 + 0.5 * hash(i, sd + 1))); put(S.cobble, p.x, v.y - 0.12 + hop - (1 - sink) * 0.5, p.z, hash(i, 2) * 6, u * 5 * (hash(i, 7) - 0.3), 0.3 * u, 0.95, 0.95); } return; }
      case 'roll': { const u = clamp1((a - 0.05) / 0.3); if (a < 0.4) put(S.mallet, v.x, v.y + 0.72 + 2.6 * u * u, v.z, 0.8, H - 0.9 * u, 0, 1 - 0.7 * u, 1 - 0.7 * u); if (a < 0.28) for (let i = 0; i < 6; i++) { const q = i * 1.047 + sd; up(FORM.crest, v.x + sin(q) * (r * 0.6 + a * 2.4), v.y, v.z + cos(q) * (r * 0.6 + a * 2.4), 1.3, 0.6 * outBack(a / 0.07), hash(i, 4), 1 - a / 0.28, palIndex('dust'), a / 0.28, q, 1); } return; }
      case 'tread': { const side = v.id % 2 ? 0.36 : -0.36, p = at(v, rot, side, off(s) + 0.05), k = 1.4 * Math.min(1, env * 3); put(S.sole, p.x, v.y + 0.05 - (1 - sink) * 0.12, p.z, rot, 0, 0, k, 1); if (a < 0.26) for (const q of [-1, 1]) { const m = at(v, rot, side + q * (0.3 + a * 2), off(s) + 0.4); up(FORM.crest, m.x, v.y, m.z, 1.1, 0.55 * outBack(a / 0.07), hash(v.id % 97, q), 1 - a / 0.26, palIndex('dust'), a / 0.26, rot + q * H, 1); } return; }
      case 'bow': { // Keil wie vor einem Bug: Mitte vorn, die Flanken hinterher
        if (a > 0.46) return; const w = wide(s), k = outBack(a / 0.08) * (1 - 0.6 * clamp1((a - 0.18) / 0.28)), go = 1.7 * clamp1(a / 0.19); for (let i = 0; i < 5; i++) { const c = i - 2, p = at(v, rot, c * w * 0.24, go - Math.abs(c) * 0.42); up(FORM.crest, p.x, v.y, p.z, w * 0.55, (1.75 - 0.4 * Math.abs(c) + 0.2 * hash(i, sd)) * k, hash(v.id % 97, i), Math.min(1, (0.46 - a) * 7), pal, 0.1 + a * 0.8, Math.PI / 4, 1); } return; }
      case 'ether': { // schwere Schwaden kriechen flach im Kreis; wo Helden stehen, bleibt es dünn
        const n = 9; for (let i = 0; i < n; i++) { const c = time * 0.16 + hash(i, sd), ph = frac(c), q = i * 2.4 + sd + time * 0.22, d = r * 0.78 * Math.sqrt((i + 0.6) / n), x = v.x + sin(q) * d, z = v.z + cos(q) * d, thin = this.kit.forms?.crowded(x, z, 1.1) ? 0.3 : 1; up(FORM.swath, x, v.y + 0.12 + 0.2 * hash(i, 3), z, 2.5 + 0.8 * hash(i, 5), 1.15, hash(i, 9), Math.min(1, a * 4) * env * 0.95 * thin, pal, 0.05 + 0.75 * ph, 0, 1); } return; }
      case 'barrel': { this.keg(v, env, sd); return; }
      case 'chain': { this.chain(v, env); return; }
      case 'peg': { this.peg.x = v.x; this.peg.z = v.z; this.peg.t = time; const k = outBack(a / 0.14); put(S.peg, v.x, v.y - (1 - k) * 0.6 - (1 - sink) * 0.7, v.z, sd, 0.08, 0.05, 1.15, 1.15); return; }
      case 'whip': { const L = len(s), n = Math.min(18, Math.ceil(L / 0.5)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, hop = Math.abs(sin(t * 8 - a * 22)) * 0.7 * Math.exp(-a * 8), p = at(v, rot, 0.28 * sin(t * 9 + sd), t * L); put(S.ring, p.x, v.y + 0.12 + hop - (1 - sink) * 0.35, p.z, rot + 0.5 * cos(t * 9 + sd), 0.3 * sin(i * 2), i % 2 ? H : 0.2, 1.15, 1.15); } if (a < 0.3) for (let i = 0; i < 6; i++) { const q = i % 2 ? 1 : -1, p = at(v, rot, q * (0.5 + a * 2), ((i + 0.5) / 6) * L); up(FORM.crest, p.x, v.y, p.z, L / 3.4, 0.8 * outBack(a / 0.07), hash(i, sd), 1 - a / 0.3, palIndex('rust'), a / 0.3, rot + q * H, 1); } return; }
      case 'rust': case 'snow': { if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2, n = Math.min(28, Math.ceil(R * 2.8)), w = ((R * TAU) / n) * 1.6, c = palIndex(kind); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, t = a - 0.05 * hash(i, sd); if (t <= 0) continue; const d = R - 0.4 + t * 1.3; up(FORM.crest, v.x + sin(q) * d, v.y, v.z + cos(q) * d, w, (1.2 + 0.6 * hash(i + 2, sd)) * outBack(t / 0.12), hash(i, 4), Math.min(1, env * 3), c, Math.min(1, t / 0.66), q, 1); } return; }
      case 'gabion': { const q = (v.aux ??= { spin: 0, r: v.progress, x: 0, z: 9, round: { k: 'circle', r } }); q.z += this.dt; if (q.r !== v.progress) { q.r = v.progress; q.z = 0; } const w = 0.13 * Math.exp(-q.z * 7) * sin(q.z * 42), k = 1 + 0.08 * Math.exp(-a * 9) * sin(a * 40); put(v.progress > 0.75 || v.progress < 0 ? S.gabion : S.gabionhurt, v.x, v.y - (1 - sink) * 1.2, v.z, rot, w + (v.progress > 0.75 ? 0 : 0.12), w, 1.06, 1.06 * k); return; }
      case 'rack': { const n = Math.round(clamp1(v.progress) * 3); for (let i = n; i < 3; i++) { const q = clock((i + 0.5) / 3); put(S.quarrel, v.x + sin(q) * r * 0.84, v.y, v.z + cos(q) * r * 0.84, q, 0.14, 0, 0.9 * sink, 0.9 * sink); } return; }
      case 'caltrops': { const n = 14; for (let i = 0; i < n; i++) { const o = clamp1((a + 0.12 - 0.012 * i) / 0.16), q = i * 2.4 + sd, d = r * 0.92 * Math.sqrt((i + 0.5) / n) * (0.4 + 0.6 * o), k = (1.4 + 0.3 * hash(i, 2)) * sink; put(S.caltrop, v.x + sin(q) * d, v.y + 0.8 * o * (1 - o), v.z + cos(q) * d, i * 1.7, 0, 0, k, k); } return; }
      case 'shade': this.art('shade', v.x + 0.95, v.y + 0.035, v.z, 0, this.round(2), 'soot', Math.min(1, a * 5) * env, 0.95); return;
      case 'shards': { if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2, n = Math.min(20, Math.ceil(R * 2.6) + 3), k = outBack(a / 0.07) * Math.min(1, env * 1.8); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd + 0.2 * hash(i, sd), d = Math.max(0.2, R - 0.55 + a * 1.7), g = k * (0.8 + 0.5 * hash(i, sd + 1)); put(S.mirror, v.x + sin(q) * d, v.y - 0.05, v.z + cos(q) * d, q, 0.35 + a * 0.6, 0.3 * (hash(i, 6) - 0.5), g * 0.95, g); } return; }
    }
  }
  /** Fass: steht, rollt nach einem Stoß auf der Seite; Lunte, Funke und Kapseln zeigen dieselbe Restzeit */
  private keg(v: HuntVis, env: number, sd: number) {
    const { put, kit, time } = this; if (v.out >= 0) return; const q = (v.aux ??= { spin: 0, r: 0, x: v.x, z: v.z, round: { k: 'circle', r: 1 } }), go = Math.hypot(v.x - q.x, v.z - q.z); if (go > 0.004 && go < 2) q.spin += go / 0.38; q.x = v.x; q.z = v.z;
    const left = v.left, hot = left < 0.28, jit = hot ? 0.035 * sin(time * 70) : 0, lie = q.spin > 0, k = 1.22 + (hot ? 0.05 * Math.abs(sin(time * 16)) : 0), sn = sin(v.rot), cs = cos(v.rot); q.r += (Number(lie) - q.r) * Math.min(1, this.dt * 12);
    put(S.barrel, v.x + jit, v.y + 0.56 - 0.1 * q.r, v.z, lie ? v.rot : sd, lie ? q.spin : 0, H * q.r, k, k); 
    // Zündkapseln ringsum erlöschen im Uhrzeigersinn: stehen über dem roten Grund und bleiben darum lesbar
    const n = Math.ceil(PIPS * left - 1e-3); for (let i = PIPS - n; i < PIPS; i++) { const c = clock((i + 0.5) / PIPS); put(S.pip, v.x + sin(c) * 0.82, v.y + 0.05, v.z + cos(c) * 0.82, c, 0, 0, i === PIPS - n ? 1 + 0.25 * sin(time * 20) : 1, 1); } void env;
    // die Lunte sitzt am Deckel; liegt das Fass, ragt sie quer heraus
    const l = 0.1 + 0.8 * left, bx = v.x - cs * 0.56 * q.r, bz = v.z + sn * 0.56 * q.r, by = v.y + 0.5 + 0.6 * (1 - q.r); put(S.fuse, bx, by, bz, sd, 0, 0, 1, l); const ty = by + l + 0.03, S2 = 0.42 + 0.16 * sin(time * 31 + sd) + (hot ? 0.25 : 0);
    kit.hold({ sprite: SPR.star, x: bx, y: ty, z: bz, size: S2, color: '#ffe9a0', hdr: 2.2, rot: time * 9 }); if (this.rate(hot ? 60 : 26)) this.sparks(bx, ty, bz, 1, 1.8, 2.6); if (this.rate(9)) kit.emit({ sprite: SPR.smoke, n: 1, x: bx, y: ty, z: bz, up: [0.8, 1.6], life: [0.5, 0.8], size: [0.25, 0.42], grow: 2, color: '#a49cac', color2: '#4a4452', alpha: 0.6 });
  }
  /** Fesselkette: durchhängende Glieder zwischen zwei Händen. Locker schleift sie in Bögen am Boden, straff ist sie gerade und bebt */
  private chain(v: HuntVis, env: number) {
    const { put, kit, time } = this, L = len(v.shape), p = clamp1(v.progress), slack = clamp1(1 - p / TAUT), tight = clamp1((p - TAUT) / (1 - TAUT)), n = Math.max(3, Math.min(24, Math.ceil(L / 0.43) + Math.round(slack * 3))), cut = v.progress >= 1, sag = 0.7 * Math.min(1, 0.1 + slack * 2.2), wob = 0.55 * slack, shake = (tight * 0.02 + (cut ? 0.05 : 0)) * sin(time * 60), drop = env < 1 ? env * env : 1;
    const e = at(v, v.rot, 0, L), low = Math.abs(this.peg.t - time) < 0.1 && Math.hypot(e.x - this.peg.x, e.z - this.peg.z) < 0.5 ? 0.46 : 0, X = (t: number) => wob * sin(t * 9.4 + v.seed) * sin(t * Math.PI), Y = (t: number) => Math.max(0.09, (0.86 - 4 * sag * t * (1 - t) * (1.15 - 0.15 * slack) - low * t) * drop + shake * sin(t * 25)); let a = at(v, v.rot, X(0), 0), x = a.x, z = a.z, y = Y(0);
    for (let i = 0; i < n; i++) { const t = (i + 1) / n; a = at(v, v.rot, X(t), t * L); const nx = a.x, nz = a.z, ny = Y(t), dx = nx - x, dz = nz - z, dy = ny - y, d = Math.hypot(dx, dz, dy); put(S.ring, (x + nx) / 2, v.y + (y + ny) / 2, (z + nz) / 2, Math.atan2(dx, dz), -Math.asin(Math.max(-1, Math.min(1, dy / Math.max(0.01, d)))), i % 2 ? H : 0, Math.min(1.12, 0.74 + 0.36 * Math.min(1, d / 0.44)), Math.min(1.12, 0.74 + 0.36 * Math.min(1, d / 0.44))); x = nx; y = ny; z = nz; }
    a = at(v, v.rot, 0, 0); const x0 = a.x, z0 = a.z; put(S.cuff, x0, v.y + 0.84 * drop + 0.05, z0, v.rot, 0, 0, 0.8, 0.8); a = at(v, v.rot, 0, L); if (!low) put(S.cuff, a.x, v.y + 0.84 * drop + 0.05, a.z, v.rot + Math.PI, 0, 0, 0.8, 0.8);
    if (tight > 0 && env >= 1) kit.link(x0, v.y + 0.84, z0, a.x, v.y + 0.84 - low, a.z, cut ? '#ff2f14' : '#ffd36a', cut ? 0.07 : 0.03 + 0.02 * tight, 0.3); // Gold: gleich ist sie gespannt; Rot erst, wenn sie einschneidet
  }
}
