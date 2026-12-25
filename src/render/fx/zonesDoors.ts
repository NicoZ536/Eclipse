/**
 * Körper und Flächen der acht Orte hinter vereisten Türen: Mühlboden und rollender Stein, Bärenfallen, Ruß und Wachs, Gegengewichte, steigendes Wasser, Löcher im Eis,
 * Netze, Fallhämmer, Kettenglieder, Rauch und Glut. Alles richtet sich nach Ort, Alter und Zufall der Zone und füllt die vorhandenen Stapel; je Bild wird nichts angelegt.
 */
import type * as THREE from 'three';
import type { GameSession } from '../../contracts/app';
import type { Shape, WorldState, Zone } from '../../contracts/sim';
import { damp } from '../../core/math';
import type { DrawForm, DrawSolid } from './forms';
import { SPR, type FxKit } from './types';
import { palIndex, type Pal } from './zonesGl';
import type { GroundStyle } from './zonesGround';
import type { FormVis } from './zonesForms';
import { DEEP, ICE, ICE_LO, SNOW, SNOW_LO } from './zonesFrost';
import type { DoorForm, ZoneLook } from './zonesLooks';
import { ZONE_SOLID } from './zonesModels';
import { FORM, UPRIGHT } from './zonesUpright';

/** Stoffe der Orte, je mit Schattenseite: Mehl, Holz, Ruß, Wachs, Eisen, Wasser, Rauch */
export const FLOUR = '#f0e6d0', FLOUR_LO = '#a8977c', OAK = '#b58d5e', OAK_LO = '#4a3220', SOOT = '#3a3448', SOOT_LO = '#120f1a', WAX = '#f2dfae', WAX_LO = '#a07c44', IRON = '#9a96a4', IRON_LO = '#33313c', WET = '#a8def0', WET_LO = '#2d5f78', FUME = '#6a6472', FUME_LO = '#262230', SPARK = '#ffd36a', GLUT = '#ff6a14';
/** Schrittweise drehende Fläche am Boden: bis zu diesem Alter bleibt sie unverändert */
export type DrawFloor = (x: number, y: number, z: number, rot: number, s: Shape, style: GroundStyle, pal: Pal, a: number, level: number, foe: boolean, seed: number) => void;
/** Merkzettel je Fläche: Rollwinkel, geglätteter Halbmesser, letzte Lage */
export interface DoorVis extends FormVis { id: number; out: number; aux: { spin: number; r: number; x: number; z: number; round: { k: 'circle'; r: number } } | null }

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, frac = (n: number) => n - Math.floor(n), hash = (a: number, b: number) => frac(sin(a * 127.1 + b * 311.7) * 43758.5453), clamp1 = (t: number) => Math.min(1, Math.max(0, t));
const outBack = (t: number) => { t = clamp1(t) - 1; return 1 + t * t * (2.7 * t + 1.7); }, ease = (t: number) => { t = clamp1(t); return t * t * (3 - 2 * t); };
const P = { x: 0, z: 0 };
/** Punkt quer/längs in der Drehung `rot`; gilt bis zum nächsten Aufruf */
function at(o: { x: number; z: number }, rot: number, side: number, on: number) { const s = sin(rot), c = cos(rot); P.x = o.x + c * side + s * on; P.z = o.z - s * side + c * on; return P; }
const rad = (s: Shape) => (s.k === 'rect' ? s.w / 2 : s.r), len = (s: Shape) => (s.k === 'rect' ? s.l : s.r * 2), wide = (s: Shape) => (s.k === 'rect' ? s.w : s.r * 2), off = (s: Shape) => (s.k === 'rect' ? s.offset ?? 0 : 0);
/** Halbmesser des Mühlsteins, Pegel des Wassers über dem Boden, Lauf eines Kettenglieds, Flug eines Gewichts, Schlag des Hammers, Flugzeit einer geworfenen Falle */
const WHEEL = 1.2, LIFT = 0.17, RUN = 0.52, DROP = 0.32, STRIKE = 0.34, /** Maß des kleinen Hammers eines Fundstücks: Er darf niemanden verdecken */ TAP = 0.46, TOSS = 0.5, HANG = 11;
/** Trägt diese Fläche einen Körper der acht Orte? */
export const isDoor = (l: ZoneLook): l is ZoneLook & { door: DoorForm } => l.door !== undefined;

export class DoorZones {
  private dt = 0; private time = 0; /** Dunkelheit des Archivs 0..1 und Helligkeit seiner Lampen */ private dark = 0; private lamps = new Float32Array(5); private hall = { x: 0, z: 0 }; private sky: THREE.Light[] | null = null; private room: Shape = { k: 'circle', r: 17.5 };
  /** Der Mühlboden nimmt Schatten an; ohne ihn bleibt der Stapel, wie er ist */ floor = false;
  constructor(private kit: FxKit, private up: DrawForm, private put: DrawSolid, private ground: DrawFloor) {}
  /** Ereignis mit mittlerer Rate `n` je Sekunde, unabhängig von der Bildrate */ private rate(n: number) { return Math.random() < n * this.dt; }

  // ------------------------------------------------------------ Stoffe
  private chips(x: number, z: number, n: number, speed: number, up: number, size: number, c: string, lo: string, dir?: number, y = 0.25, r = 0.3) { this.kit.debris({ shape: 'rock', n, x, y, z, r, dir, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.4, up], life: [0.6, 1.05], size: [size * 0.45, size], color: c, lo }); }
  private shreds(x: number, z: number, n: number, speed: number, up: number, size: number, c: string, lo: string, y = 0.3) { this.kit.debris({ shape: 'splinter', n, x, y, z, r: 0.3, speed: [speed * 0.4, speed], up: [up * 0.4, up], life: [0.6, 1], size: [size * 0.5, size], color: c, lo }); }
  private puff(x: number, z: number, n: number, r: number, size: number, c: string, lo: string, o: { dir?: number; speed?: number; up?: number; y?: number; life?: number; alpha?: number } = {}) { const v = o.speed ?? 2, l = o.life ?? 0.7; this.kit.emit({ sprite: SPR.smoke, n, x, y: o.y ?? 0.3, z, r, rim: true, dir: o.dir, spread: 0.8, speed: [v * 0.4, v], up: [(o.up ?? 0.8) * 0.3, o.up ?? 0.8], drag: 2.8, life: [l * 0.65, l * 1.2], size: [size * 0.55, size], grow: 1.6, color: c, color2: lo, alpha: o.alpha ?? 0.85, spin: 0.6 }); }
  private drops(x: number, z: number, n: number, speed: number, up: number, size: number, dir?: number, r = 0.4) { this.kit.debris({ shape: 'drop', n, x, y: 0.3, z, r, dir, spread: 0.7, speed: [speed * 0.4, speed], up: [up * 0.4, up], life: [0.5, 0.85], size: [size * 0.5, size], color: WET, lo: WET_LO }); }
  private ice(x: number, z: number, n: number, speed: number, up: number, size: number, y = 0.3) { this.kit.debris({ shape: 'crystal', n, x, y, z, r: 0.35, speed: [speed * 0.4, speed], up: [up * 0.4, up], life: [0.6, 1.05], size: [size * 0.5, size], color: ICE, lo: ICE_LO }); }
  private sparks(x: number, y: number, z: number, n: number, speed: number, up: number, dir?: number) { this.kit.emit({ sprite: SPR.streak, n, x, y, z, r: 0.25, dir, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.3, up], gravity: 12, drag: 0.8, life: [0.3, 0.65], size: [0.14, 0.32], stretch: 1.4, color: SPARK, color2: GLUT, hdr: 2.3 }); }
  private crack(x: number, z: number, L: number, dir: number, form: number, life: number, color = '#1a1320') { this.kit.decal({ sprite: SPR.fissure, x, z, r: L / 2, rot: -dir, form, color, life, from: 0.7, alpha: 0.9 }); }
  private star(x: number, z: number, r: number, n: number, seed: number, life: number, color?: string) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed; this.crack(x + sin(a) * r * 0.5, z + cos(a) * r * 0.5, r, a, 0.13, life, color); } }
  private spot(x: number, z: number, r: number, color: string, life: number, alpha = 0.6) { this.kit.decal({ sprite: SPR.splat, x, z, r, color, life, alpha, from: 0.5 }); }

  // ------------------------------------------------------------ Ankündigung
  /** Vor dem Scharfwerden: was fällt, gespannt wird, aufreißt oder anrollt. Der rote Grund darunter bleibt frei. */
  pre(z: Zone, l: ZoneLook & { door: DoorForm }, gy: number) {
    const left = z.arm - z.t, s = z.shape, id = z.id % 97, { put, kit, time } = this, k = z.t / z.arm;
    switch (l.door) {
      case 'turn': this.ground(z.x, gy + 0.05, z.z, 0, s, 'turn', 'gold', clamp1(z.t * 3) * (0.72 + 0.28 * sin(time * 9)), z.rot > 0 ? 1 : 0, false, 0); return;
      case 'stone': { // Er liegt noch, wippt und richtet sich zum Rollen auf
        const rise = ease(1 - left / 0.4), rock = 0.12 * Math.exp(-z.t * 4) * sin(z.t * 26); put(ZONE_SOLID.wheel, z.x, gy + 0.3 + (WHEEL - 0.3) * rise, z.z, z.rot, rock, (Math.PI / 2) * (1 - rise) + 0.1 * rock, 1, 1); if (z.t < 0.12 && this.rate(30)) this.puff(z.x, z.z, 3, 1.1, 0.8, FLOUR, FLOUR_LO); return; }
      case 'trap': { if (z.t < TOSS && z.arm < 1.9) return; const t = clamp1((z.t - (z.arm < 1.9 ? TOSS : 0)) / Math.max(0.2, z.arm - TOSS - 0.05)), click = 0.05 * sin(time * 70) * (t < 1 ? 1 : 0); this.jaws(z.x, gy, z.z, z.rot, 1.42 * (1 - ease(t)) + click, 1); return; }
      case 'wax': { if (left < 0.42 && this.rate(60)) { const q = Math.random() * TAU, r = Math.sqrt(Math.random()) * rad(s) * 0.8; kit.debris({ shape: 'drop', n: 1, x: z.x + sin(q) * r, y: 7, z: z.z + cos(q) * r, speed: 0.1, up: -8, gravity: 18, life: 0.75, size: [0.16, 0.34], color: WAX, lo: WAX_LO, hdr: 1.1 }); } return; }
      case 'weight': { if (left > DROP) { if (this.rate(16)) kit.debris({ shape: 'rock', n: 1, x: z.x + (Math.random() - 0.5) * 1.6, y: 6, z: z.z + (Math.random() - 0.5) * 1.6, speed: 0.2, up: 0, gravity: 14, life: 1, size: [0.05, 0.11], color: '#b9b0a4', lo: '#4c464c' }); return; } const q = 1 - left / DROP; put(ZONE_SOLID.weight, z.x, gy + 10 * (1 - q * q), z.z, hash(id, 1) * TAU, 0.05, 0.08, 0.95, 0.95); return; }
      case 'flood': { const lv = ease(k) * 0.98; this.ground(z.x, gy + 0.05 + LIFT * lv, z.z, 0, s, 'flood', 'water', 1, lv, false, 0); if (this.rate(26)) { const q = Math.random() * TAU, r = Math.max(2, rad(s) * (1 - lv * 0.95)); this.puff(z.x + sin(q) * r, z.z + cos(q) * r, 1, 0.4, 0.8, '#e4f2f8', '#7fa8c8', { dir: q + Math.PI, speed: 2.4 }); this.drops(z.x + sin(q) * r, z.z + cos(q) * r, 1, 2, 3, 0.18, q + Math.PI); } return; }
      case 'hole': { // Das Eis hebt sich, Risse laufen, Splitter springen
        const r = rad(s); for (let i = 0; i < 5; i++) { const q = i * 1.257 + id, g = clamp1(k * 1.5 - hash(i, id) * 0.4); if (g > 0) put(ZONE_SOLID.floe, z.x + sin(q) * r * 0.18, gy - 0.12 + 0.03 * sin(time * 50 + i) * g, z.z + cos(q) * r * 0.18, q, -0.13 * g * g, 0, r * 0.82, r * 0.7); }
        if (this.rate(12 + 22 * k)) { const q = Math.random() * TAU; this.crack(z.x + sin(q) * r * 0.55, z.z + cos(q) * r * 0.55, r * 0.95, q, 0.12, 0.5, DEEP); this.ice(z.x + sin(q) * r * 0.6, z.z + cos(q) * r * 0.6, 1, 1.4, 2.6, 0.12); } return; }
      case 'hammer': case 'tap': { const S = l.door === 'tap' ? TAP : 0.86; if (left < STRIKE) { const q = 1 - left / STRIKE, y = HANG * (1 - q * q); put(ZONE_SOLID.hammer, z.x, gy + y, z.z, hash(id, 2) * 0.3 - 0.15 + Math.PI / 4, 0, 0, S, S); this.tow(z.x, gy + y + 3.37 * S, z.z); } else if (this.rate(12 + 14 * k)) kit.debris({ shape: 'rock', n: 1, x: z.x + (Math.random() - 0.5) * 2, y: 6, z: z.z + (Math.random() - 0.5) * 2, speed: 0.2, up: 0, gravity: 14, life: 0.9, size: [0.05, 0.12], color: '#8d8a94', lo: IRON_LO }); return; }
      case 'links': { const g = ease(z.t / 0.5), back = 0.5 * ease(1 - left / 0.5), p = at(z, z.rot, 0, 1.4 - back), rock = 0.16 * sin(z.t * 5) * (1 - k); put(ZONE_SOLID.link, p.x, gy + 1.5 * g - (1 - g) * 1.6, p.z, z.rot, rock - back * 0.5, 0.03 * sin(time * 30) * k, 1, 1); if (this.rate(16 * k)) this.sparks(p.x, 0.2, p.z, 2, 3, 3); return; }
      case 'fume': case 'trail': { if (this.rate(18)) this.puff(z.x, z.z, 1, rad(s) * 0.6, 0.9, FUME, FUME_LO, { up: 1.6, speed: 0.8 }); return; }
    }
  }
  /** Zugkette eines Fallhammers, dunkles Eisen */ private tow(x: number, y: number, z: number) { this.kit.link(x, y, z, x, y + 7, z, '#4a4854', 0.075, 0.2); }
  /** Falle: Grundplatte und zwei Bügel; `open` = Winkel der Bügel, 0 liegt flach, 1,4 schließt */
  private jaws(x: number, y: number, z: number, rot: number, open: number, s: number, hop = 0) { const { put } = this; put(ZONE_SOLID.trap, x, y + 0.02 + hop, z, rot, 0, 0, s, s); put(ZONE_SOLID.jawhalf, x, y + 0.05 + hop, z, rot, -open, 0, s, s); put(ZONE_SOLID.jawhalf, x, y + 0.05 + hop, z, rot + Math.PI, -open, 0, s, s); }

  // ------------------------------------------------------------ Auslösen
  fire(v: DoorVis, kind: DoorForm) {
    const s = v.shape, { x, z, rot } = v, r = rad(s), { kit } = this;
    switch (kind) {
      case 'stone': this.star(x, z, 1.7, 5, v.seed, 1.6); this.puff(x, z, 7, 1, 0.9, FLOUR, FLOUR_LO); this.shreds(x, z, 6, 3, 4, 0.26, OAK, OAK_LO); break;
      case 'plank': { const m = at(v, rot, 0, off(s) + len(s) / 2), mx = m.x, mz = m.z; this.shreds(mx, mz, 5, 3.4, 6, 0.36, OAK, OAK_LO); this.chips(mx, mz, 3, 2.4, 4, 0.16, OAK, OAK_LO); this.puff(mx, mz, 3, 0.6, 0.8, FLOUR, FLOUR_LO); this.crack(mx, mz, 1.9, rot, 0.3, 1.8, '#2a1a14'); break; }
      case 'trap': this.sparks(x, 0.3, z, 3, 1.6, 2); break;
      case 'landing': this.star(x, z, r * 0.8, 6, v.seed, 1.9); this.puff(x, z, 12, r * 0.45, 1, '#c9b79a', '#6c5a44', { speed: 4.4 }); this.shreds(x, z, 9, 5, 6, 0.36, OAK, OAK_LO); kit.ctx.shake(x, z, 0.35); kit.ctx.shock(x, z, 0.3); break;
      case 'wax': { this.spot(x, z, r * 1.02, WAX_LO, 3.4, 0.9); this.spot(x, z, r * 0.84, WAX, 3.2, 0.95); for (let i = 0; i < 4; i++) { const q = i * 1.7 + v.seed; this.spot(x + sin(q) * r * 0.8, z + cos(q) * r * 0.8, r * 0.3, WAX, 2.9, 0.95); } kit.debris({ shape: 'drop', n: 11, x, y: 0.2, z, r: r * 0.5, speed: [1.4, 4], up: [2, 5.4], life: [0.5, 0.85], size: [0.12, 0.26], color: WAX, lo: WAX_LO, hdr: 1.1 }); kit.emit({ sprite: SPR.flame, n: 6, x, y: 0.4, z, r: r * 0.6, up: [0.8, 2], life: [0.3, 0.5], size: [0.4, 0.75], grow: 0.4, color: '#ffc04a', color2: '#7a3a10', hdr: 1.6 }); this.puff(x, z, 4, r * 0.5, 0.7, '#efe4cc', '#9a8668', { up: 1.8 }); break; }
      case 'snuff': this.spot(x, z, r * 1.05, SOOT_LO, 3, 0.8); this.puff(x, z, 14, r * 0.4, 1.3, SOOT, SOOT_LO, { speed: 5, up: 1.6 }); this.puff(x, z, 6, 0.4, 1.1, SOOT, SOOT_LO, { up: 4, speed: 0.8, y: 0.9 }); this.chips(x, z, 9, r * 1.8, 5, 0.15, SOOT, SOOT_LO); kit.emit({ sprite: SPR.ash, n: 14, x, y: 1, z, r: r * 0.7, speed: [0.3, 1.6], up: [0.6, 2.4], drag: 1.4, life: [0.7, 1.3], size: [0.3, 0.6], color: SOOT, color2: SOOT_LO, spin: 2 }); break;
      case 'soot': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2, n = Math.ceil(R * 1.3); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed; this.puff(x + sin(q) * R, z + cos(q) * R, 1, 0.4, 1, SOOT, SOOT_LO, { up: 1.8, speed: 1.4 }); if (i % 2) this.chips(x + sin(q) * R, z + cos(q) * R, 1, 2, 4, 0.14, SOOT, SOOT_LO); } break; }
      case 'peal': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2, n = Math.ceil(R * 1.5); for (const q of [s.inner + 0.2, R, s.r - 0.1]) kit.decal({ sprite: SPR.ring, x, z, r: q, color: '#ffd58a', life: 0.55, hdr: 1.4, from: 0.86, form: 0 }); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed, px = x + sin(q) * R, pz = z + cos(q) * R; this.chips(px, pz, 1, 1.6, 5, 0.16, '#b9b0a4', '#4c464c'); if (i % 3 === 0) this.puff(px, pz, 1, 0.4, 0.8, '#cfc3ac', '#7a6c58', { up: 1.4 }); } break; }
      case 'weight': this.star(x, z, r * 0.95, 6, v.seed, 2); this.chips(x, z, 11, r * 2.2, 6, 0.24, '#b9b0a4', '#4c464c'); this.puff(x, z, 10, r * 0.5, 0.95, '#cfc3ac', '#7a6c58', { speed: 3.6 }); kit.ctx.shake(x, z, 0.26); break;
      case 'flood': break;
      case 'slick': for (let i = 0; i < 16; i++) { const q = i * 2.4, d = r * 0.9 * Math.sqrt((i + 0.5) / 16), px = x + sin(q) * d, pz = z + cos(q) * d; kit.emit({ sprite: SPR.star, n: 1, x: px, y: 0.3, z: pz, delay: hash(i, 5) * 0.4, life: 0.4, size: 0.7, grow: 0.4, color: '#e8f8ff', hdr: 1.8 }); if (i % 2) this.crack(px, pz, 2.4, q * 1.7, 0.08, 2.4, DEEP); } break;
      case 'plinth': kit.rise({ shape: 'crystal', n: 12, x, z, r: r * 0.92, rim: true, even: true, lean: [0.05, 0.35], time: 0.1, life: [0.8, 1.2], size: [0.7, 1.3], width: 0.22, color: ICE, lo: ICE_LO }); this.ice(x, z, 14, 4.4, 5.4, 0.24); this.puff(x, z, 7, r * 0.6, 0.8, SNOW, SNOW_LO); kit.ctx.shake(x, z, 0.14); break;
      case 'wavelet': { const m = at(v, rot, 0, off(s) + len(s) / 2), mx = m.x, mz = m.z; this.drops(mx, mz, 5, 5, 5, 0.26, rot, wide(s) * 0.3); if (hash(v.id, 2) > 0.5) this.ice(mx, mz, 2, 3, 4, 0.18); this.spot(mx, mz, wide(s) * 0.6, '#4a86a8', 1.8, 0.45); break; }
      case 'hole': this.drops(x, z, 12, 3.4, 8, 0.32); this.ice(x, z, 12, 5, 6, 0.3); this.star(x, z, r * 1.9, 7, v.seed, 3, DEEP); kit.ctx.shake(x, z, 0.24); break;
      case 'sunk': this.drops(x, z, 10, 3, 5, 0.26); break;
      case 'net': this.puff(x, z, 6, r * 0.6, 0.6, SNOW, SNOW_LO); for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU + v.seed; kit.debris({ shape: 'rock', n: 1, x: x + sin(q) * r * 0.9, y: 0.4, z: z + cos(q) * r * 0.9, speed: 0.6, up: [1.4, 2.6], life: 0.7, size: 0.13, color: '#e0843e', lo: '#6a3518' }); } break;
      case 'hammer': case 'tap': this.sparks(x, 0.3, z, 22, 12, 6); this.star(x, z, r * 1.1, 7, v.seed, 2.2); this.chips(x, z, 10, r * 2.4, 6, 0.22, '#8d8790', '#322e38'); this.puff(x, z, 10, r * 0.7, 0.95, '#a89e98', '#4c4448', { speed: 5 }); kit.decal({ sprite: SPR.impact, x, z, r: r * 1.05, color: '#ffe0a8', life: 0.14, hdr: 1.6, from: 0.6 }); kit.ctx.lights.flash(x, 0.8, z, '#ffb45a', 20, 8, 0.22); break;
      case 'links': { const L = len(s), o = off(s), n = Math.max(5, Math.round(L / 2.4)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(v, rot, 0, o + t * L), px = p.x, pz = p.z; kit.emit({ sprite: SPR.streak, n: 5, x: px, y: 0.15, z: pz, r: 0.3, delay: t * RUN, dir: rot + Math.PI, spread: 0.8, speed: [2, 7], up: [1, 5], gravity: 12, life: [0.3, 0.6], size: [0.16, 0.34], stretch: 1.4, color: SPARK, color2: GLUT, hdr: 2.2 }); kit.emit({ sprite: SPR.smoke, n: 2, x: px, y: 0.3, z: pz, r: 0.7, delay: t * RUN + 0.05, up: [0.4, 1.2], drag: 2, life: [0.45, 0.8], size: [0.6, 1.1], grow: 1.6, color: '#a89e98', color2: '#4c4448', alpha: 0.8 }); if (i % 2) kit.debris({ shape: 'rock', n: 2, x: px, y: 0.2, z: pz, r: 0.5, delay: t * RUN, speed: [2, 5], up: [2, 5], life: [0.6, 0.9], size: [0.1, 0.2], color: '#8d8790', lo: '#322e38' }); } for (const q of [-0.5, 0.5]) { const m = at(v, rot, q, o + L / 2); this.crack(m.x, m.z, L, rot, 0.012, 2.2); } const m = at(v, rot, 0, L / 2); kit.ctx.shake(m.x, m.z, 0.3); break; }
      case 'fume': case 'trail': this.puff(x, z, 9, r * 0.6, 1.2, FUME, FUME_LO, { speed: 2.4, up: 1.4 }); break;
      case 'coals': this.chips(x, z, 9, r * 2, 5, 0.17, '#5c4a4a', '#1c1418'); this.sparks(x, 0.4, z, 16, 5, 6); kit.emit({ sprite: SPR.flame, n: 9, x, y: 0.5, z, r: r * 0.5, speed: [0.6, 2.4], up: [1.6, 3.6], drag: 2, life: [0.3, 0.55], size: [0.7, 1.2], grow: 0.5, color: GLUT, color2: '#5a2a10', hdr: 1.6 }); this.spot(x, z, r * 1.05, '#1c1216', 2.6, 0.8); break;
    }
  }

  // ------------------------------------------------------------ Dauer
  /** Je Zehntelsekunde ein Stoß */
  stream(v: DoorVis, kind: DoorForm, speed: number) {
    const { kit } = this, r = rad(v.shape), q = Math.random() * TAU;
    switch (kind) {
      case 'floor': { // Mehl kriecht am Kranz entlang, je schneller, desto mehr
        const n = Math.round(speed * 5 * Math.random() + 0.2), dir = Math.sign(v.aux?.spin || 1); for (let i = 0; i < n; i++) { const a = q + i * 2.1, d = r - 0.2; kit.emit({ sprite: SPR.smoke, n: 1, x: v.x + sin(a) * d, y: 0.15, z: v.z + cos(a) * d, r: 0.15, dir: a + (dir * Math.PI) / 2, spread: 0.15, speed: [1 + 3 * speed, 2 + 4.4 * speed], up: [0.1, 0.4], drag: 1.4, life: [0.5, 0.9], size: [0.35, 0.65], grow: 1.6, color: FLOUR, color2: FLOUR_LO, alpha: 0.7 }); } return; }
      case 'stone': { const b = at(v, v.rot, 0, -0.5); this.chips(b.x, b.z, 1, 2, 3, 0.13, OAK, OAK_LO, v.rot + Math.PI); this.puff(P.x, P.z, 1, 0.3, 0.7, FLOUR, FLOUR_LO, { dir: v.rot + Math.PI }); this.crack(P.x, P.z, 1.5, v.rot, 0.2, 0.9, '#2a1a14'); return; }
      case 'trap': if (Math.random() < 0.05) kit.emit({ sprite: SPR.star, n: 1, x: v.x + sin(q) * 0.7, y: 0.4, z: v.z + cos(q) * 0.7, life: 0.24, size: 0.6, grow: 0.4, spin: 0, color: '#fff2dc', hdr: 2 }); return;
      case 'lamp': kit.emit({ sprite: SPR.streak, n: 1, x: v.x, y: 1.3, z: v.z, r: 0.3, speed: [0.1, 0.4], up: [0.9, 2], life: [0.6, 1.1], size: [0.08, 0.15], stretch: 1.1, color: SPARK, color2: '#ff8a2a', hdr: 2 }); return;
      case 'hole': if (Math.random() < 0.3) kit.emit({ sprite: SPR.smoke, n: 1, x: v.x, y: 0.2, z: v.z, r: r * 0.6, up: [0.3, 0.8], life: [0.7, 1.1], size: [0.4, 0.7], grow: 1.6, color: '#dcecf6', color2: '#8fb0cc', alpha: 0.45 }); return;
      case 'sunk': this.drops(v.x + sin(q) * 1.1, v.z + cos(q) * 1.1, 2, 1.6, 3, 0.18); if (Math.random() < 0.4) kit.decal({ sprite: SPR.ring, x: v.x, z: v.z, r: r * 1.15, color: '#9fd4ee', life: 0.8, from: 0.5, form: 0, alpha: 0.7 }); return;
      case 'plinth': if (Math.random() < 0.3) kit.emit({ sprite: SPR.star, n: 1, x: v.x, y: 0.5, z: v.z, r: r * 0.9, up: [0.1, 0.4], life: [0.4, 0.8], size: [0.2, 0.4], color: '#e8f8ff', hdr: 1.7, spin: 1 }); return;
      case 'slick': if (Math.random() < 0.7) { const d = r * 0.9 * Math.sqrt(Math.random()); kit.emit({ sprite: SPR.star, n: 1, x: v.x + sin(q) * d, y: 0.2, z: v.z + cos(q) * d, life: 0.5, size: 0.5, grow: 0.4, spin: 0, color: '#f0fbff', hdr: 1.7 }); } return;
      case 'flood': if (Math.random() < 0.6) { const d = Math.max(0, r - 1) /* der Ring bleibt im Becken */ * Math.sqrt(Math.random()); kit.decal({ sprite: SPR.ring, x: v.x + sin(q) * d, z: v.z + cos(q) * d, r: 0.9, color: '#cfeaf6', life: 0.9, from: 0.2, form: 0, alpha: 0.6 }); } return;
      case 'fume': { const d = r * Math.sqrt(Math.random()) * 0.92; this.puff(v.x + sin(q) * d, v.z + cos(q) * d, 1, 0.3, 1, FUME, FUME_LO, { speed: 0.7, up: 1.3, life: 1, alpha: 0.6 }); if (Math.random() < 0.35) kit.emit({ sprite: SPR.streak, n: 1, x: v.x, y: 0.4, z: v.z, r: Math.min(3, r), up: [0.8, 2], life: [0.7, 1.2], size: [0.07, 0.13], stretch: 1.2, color: '#ffb040', color2: GLUT, hdr: 2 }); return; }
      case 'coals': kit.emit({ sprite: SPR.streak, n: 1, x: v.x, y: 0.3, z: v.z, r: r * 0.7, speed: [0.1, 0.6], up: [1, 2.6], life: [0.5, 1], size: [0.1, 0.18], stretch: 1.2, color: SPARK, color2: GLUT, hdr: 2.2 }); return;
    }
  }
  /** Angaben für das Bodenbild: Pegel, Restlicht der Lampe, Glätte */
  level(v: DoorVis, kind: DoorForm, left: number): number { return kind === 'flood' ? (v.out < 0 ? 1 : 1 - 0.9 * ease(v.out / 1.3)) : kind === 'slick' ? 2 : kind === 'lamp' ? left : 0; }
  lift(v: DoorVis, kind: DoorForm): number { return kind === 'flood' ? LIFT * (v.out < 0 ? 1 : 1 - ease(v.out / 1.3)) : 0; }
  /** Rauch wächst in Schritten von 0,25 m; gezeichnet wird er gleitend */
  smooth(v: DoorVis, s: Shape): Shape { if (s.k !== 'circle') return s; const q = (v.aux ??= { spin: 0, r: s.r, x: v.x, z: v.z, round: { k: 'circle', r: s.r } }); q.r = Math.abs(s.r - q.r) > 4 ? s.r : damp(q.r, s.r, 2.6, this.dt); q.round.r = q.r; return q.round; }
  /** `env` = Ausklang 1..0, `pal` = Farbreihe, `speed` = Tempo laut Simulation 0..1 */
  draw(v: DoorVis, kind: DoorForm, env: number, pal: number, speed: number) {
    const s = v.shape, a = v.age, r = rad(s), rot = v.rot, { put, up, time } = this, sink = Math.min(1, env * 2.6), sd = v.seed, dying = v.out >= 0;
    switch (kind) {
      case 'floor': { const q = (v.aux ??= { spin: 0, r: rot, x: 0, z: 0, round: { k: 'circle', r } }), d = Math.atan2(sin(rot - q.r), cos(rot - q.r)); if (Math.abs(d) > 1e-5) q.spin = d; q.r = rot; if (dying) return; this.floor = true; put(ZONE_SOLID.millfloor, v.x, v.y + 0.062, v.z, rot, 0, 0, 1, 1); void speed; return; }
      case 'stone': { // rollt: Drehwinkel aus dem wahren Weg, dazu ein leichtes Wanken
        if (dying) return; const q = (v.aux ??= { spin: 0, r: 0, x: v.x, z: v.z, round: { k: 'circle', r } }), go = Math.hypot(v.x - q.x, v.z - q.z); if (go < 2) q.spin += go / WHEEL; q.x = v.x; q.z = v.z; put(ZONE_SOLID.wheel, v.x, v.y + WHEEL + 0.04 * Math.abs(sin(q.spin * 3)), v.z, rot, q.spin, 0.07 * sin(q.spin * 1.7 + sd), 1, 1); return; }
      case 'plank': { const w = wide(s), n = 3; for (let i = 0; i < n; i++) { const t = a - Math.abs(i - 1) * 0.02, o = outBack(t / 0.11), p = at(v, rot, ((i + 0.5) / n - 0.5) * w * 0.9, off(s) - 0.1 + 0.3 * hash(i, sd)); if (t > 0) put(ZONE_SOLID.plank, p.x, v.y - (1 - sink) * 0.7, p.z, rot + (hash(i + 5, sd) - 0.5) * 0.7, -(0.6 + 0.6 * hash(i, sd + 3)) * o * (0.5 + 0.5 * sink), (hash(i + 2, sd) - 0.5) * 0.5, 0.95, 0.95); } if (a < 0.24) { const p = at(v, rot, 0, 0.4 + 6 * a); up(FORM.crest, p.x, v.y, p.z, w * 1.1, 0.9 * outBack(a / 0.08), hash(1, sd), 1, palIndex('dust'), a / 0.26, rot, 1); } return; }
      case 'trap': this.jaws(v.x, v.y, v.z, rot, 0.03 + 0.02 * sin(time * 2 + sd), 1); return;
      case 'shut': { const q = (v.aux ??= { spin: a, r: 0, x: 0, z: 0, round: { k: 'circle', r } }), t = a - q.spin, k = clamp1(t / 0.055), hop = 0.45 * Math.max(0, sin(clamp1(t / 0.3) * Math.PI)); this.jaws(v.x, v.y - (1 - sink) * 0.5, v.z, rot + 0.25 * hop, 1.44 * k + 0.12 * Math.exp(-t * 14) * sin(t * 80), 0.6 + 0.4 * sink, hop); return; }
      case 'soot': { if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2, n = Math.min(30, Math.ceil(R * 2.9)), w = ((R * TAU) / n) * 1.6; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, t = a - 0.05 * hash(i, sd); if (t <= 0) continue; const d = R - 0.4 + t * 1.3; up(FORM.crest, v.x + sin(q) * d, v.y, v.z + cos(q) * d, w, (1.4 + 0.6 * hash(i + 2, sd)) * outBack(t / 0.13), hash(i, 4), Math.min(1, env * 3), pal, Math.min(1, t / 0.66), q, 1); } return; }
      case 'peal': { if (s.k !== 'ring' || a > 0.5) return; const R = (s.r + s.inner) / 2, n = Math.min(26, Math.ceil(R * 2.6)); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, o = outBack((a - 0.04 * hash(i, sd)) / 0.09) * Math.min(1, (0.5 - a) * 5); if (o > 0.02) put(ZONE_SOLID.slab, v.x + sin(q) * (R - 0.3), v.y - 0.02, v.z + cos(q) * (R - 0.3), q, -0.5 * o, 0.1, 0.85, 0.9); } return; }
      case 'weight': { const k = 1 - clamp1((a - 0.38) / 0.3), hit = 0.08 * Math.exp(-a * 8) * sin(a * 60); if (k > 0) put(ZONE_SOLID.weight, v.x, v.y - 0.22 - (1 - k) * 1.4, v.z, sd * 9, 0.12 + hit, 0.1 - hit, 0.95 * (0.7 + 0.3 * k), 0.95); for (let i = 0; i < 6; i++) { const q = sd + i * 1.047 + hash(i, sd) * 0.4, o = outBack((a - 0.012 * i) / 0.1); put(ZONE_SOLID.slab, v.x + sin(q) * 0.75, v.y - (1 - sink) * 0.8, v.z + cos(q) * 0.75, q, -(0.5 + 0.35 * hash(i, sd + 1)) * o, 0.2 * (hash(i, 2) - 0.5), 0.8 + 0.4 * hash(i, sd + 4), 0.9); } return; }
      case 'plinth': { const k = outBack(a / 0.18) * Math.min(1, env * 1.4); if (k < 0.02) return; for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU + sd, o = outBack((a - i * 0.015) / 0.15) * Math.min(1, env * 1.4), d = r * (i % 3 === 0 ? 0.62 : 0.86); put(i % 3 ? ZONE_SOLID.spire : ZONE_SOLID.spikeA, v.x + sin(q) * d, v.y, v.z + cos(q) * d, q, 0.22, 0, 0.62 + 0.3 * hash(i, sd), (0.55 + 0.45 * hash(i, sd + 2)) * o); } for (let i = 0; i < 3; i++) { const q = i * 2.1 + sd; put(ZONE_SOLID.floe, v.x + sin(q) * 0.3, v.y + 0.02, v.z + cos(q) * 0.3, q, -0.08, 0, 1.5 * k, 1.2); } return; }
      case 'wavelet': { if (a > 0.42) return; const w = wide(s), go = 1.75 * clamp1(a / 0.19), k = outBack(a / 0.07) * (1 - 0.5 * clamp1((a - 0.15) / 0.27)); for (let i = 0; i < 3; i++) { const p = at(v, rot, ((i + 0.5) / 3 - 0.5) * w * 0.86, go - 0.4 * hash(i, sd)); up(FORM.crest, p.x, v.y, p.z, w * 0.62, (0.95 + 0.35 * hash(i + 3, sd)) * k, hash(v.id % 97, i), Math.min(1, (0.42 - a) * 8), pal, 0.1 + a, Math.PI / 4, 1); } // zum Betrachter gedreht, damit der Schwall in jeder Richtung geschlossen bleibt
 return; }
      case 'hole': { // Schollen am Rand, vom Schlag nach außen gekippt; am Ende friert es zu
        const k = outBack(a / 0.14), close = dying ? env : 1; for (let i = 0; i < 7; i++) { const q = i * 0.898 + sd, d = r * (0.98 + 0.1 * hash(i, sd)); put(ZONE_SOLID.floe, v.x + sin(q) * d, v.y - 0.05 - (1 - close) * 0.3, v.z + cos(q) * d, q + 0.2 * (hash(i, 3) - 0.5), (0.18 - 0.5 * hash(i, sd + 1)) * k * close, 0.24 * (hash(i, 6) - 0.5), 0.62 + 0.3 * hash(i, sd + 4), 0.7); } if (!dying) for (let i = 0; i < 2; i++) { const q = sd * 2 + i * 2.6 + time * 0.12; put(ZONE_SOLID.floe, v.x + sin(q) * r * 0.42, v.y - 0.22 + 0.03 * sin(time * 1.8 + i), v.z + cos(q) * r * 0.42, q, 0.07, 0.05, 0.5, 0.5); } return; }
      case 'sunk': { // Eisbrocken stauen sich um seine Brust, er strampelt sie auf
        const k = outBack(a / 0.2) * sink; for (let i = 0; i < 8; i++) { const q = i * 0.785 + sd + 0.05 * sin(time * 6 + i), d = 1.28 + 0.1 * sin(time * 8 + i * 2); put(i % 2 ? ZONE_SOLID.floe : ZONE_SOLID.spikeC, v.x + sin(q) * d, v.y - 0.04 + 0.07 * Math.abs(sin(time * 7 + i * 1.3)), v.z + cos(q) * d, q, i % 2 ? -0.4 : 0.4, 0, (i % 2 ? 0.62 : 1) * k, (i % 2 ? 0.7 : 0.85) * k); } return; }
      case 'hammer': case 'tap': { const S = kind === 'tap' ? TAP : 0.86, lift = ease((a - (kind === 'tap' ? 0.12 : 0.32)) / 0.4), bounce = 0.12 * Math.exp(-a * 12) * Math.abs(sin(a * 40)); put(ZONE_SOLID.hammer, v.x, v.y - 0.06 + bounce + lift * lift * HANG, v.z, hash(v.id % 97, 2) * 0.3 - 0.15 + Math.PI / 4, 0, 0, S, S); this.tow(v.x, v.y + 3.37 * S + lift * lift * HANG, v.z); if (a < 0.3) for (let i = 0; i < 7; i++) { const q = i * 0.898 + sd, o = outBack(a / 0.08); up(FORM.crest, v.x + sin(q) * (r * 0.8 + a * 5), v.y, v.z + cos(q) * (r * 0.8 + a * 5), 2, 0.8 * o, hash(i, 4), 1 - a / 0.3, palIndex('grit'), a / 0.3, q, 1); } return; }
      case 'links': { const L = len(s), t = a / RUN; if (t > 1.12) return; const p = at(v, rot, 0.08 * sin(a * 40), off(s) + 0.9 + t * (L - 1.4)), k = 1 - clamp1((t - 1) / 0.12); put(ZONE_SOLID.link, p.x, v.y + 1.5 + 0.12 * Math.abs(sin(a * 30)), p.z, rot, (t * L) / 1.4, 0.08 * sin(a * 23), k, k); for (let i = 0; i < 4; i++) { const on = t * L - 1.2 - i * 1.5; if (on < 0) continue; const q = i & 1 ? 1 : -1, w = at(v, rot, q * 0.6, off(s) + on); up(FORM.crest, w.x, v.y, w.z, 1.7, 1.1 - i * 0.18, hash(i, sd), Math.min(1, env * 2.4) * k, palIndex('grit'), 0.2 + i * 0.18, rot + q * 1.1, 1); } return; }
      case 'fume': { // Ballen am Rand steigen und vergehen reihum, innen liegen Schwaden; wo Helden stehen, bleibt es dünn
        const n = Math.min(30, Math.ceil(r * 3)), pb = palIndex('soot'); for (let i = 0; i < n; i++) { const c = time * (0.24 + 0.06 * hash(i, 1)) + hash(i, 3), ph = frac(c), q = (i / n) * TAU + 0.5 * hash(i, Math.floor(c)), d = r - 0.5 - 0.5 * hash(i, 7), S = (1.5 + 0.8 * hash(i, 5)) * (0.65 + 0.7 * ph), x = v.x + sin(q) * d, z = v.z + cos(q) * d; if (this.kit.forms?.crowded(x, z, 1.5)) continue; up(UPRIGHT.curl, x, v.y - 0.3 + ph * 0.8, z, S * 1.25, S, hash(i, 9), Math.min(1, ph * 5) * env * 0.9, pb, ph * 0.8, 0, 0.9); } return; }
      case 'trail': { for (let i = 0; i < 6; i++) { const c = time * 0.3 + hash(i, sd), ph = frac(c), q = i * 1.05 + sd + 0.4 * hash(i, Math.floor(c)), d = r * (0.35 + 0.4 * hash(i, 5)), S = 1.6 * (0.6 + 0.7 * ph) * outBack(a / 0.3); up(UPRIGHT.curl, v.x + sin(q) * d, v.y - 0.3 + ph, v.z + cos(q) * d, S * 1.2, S, hash(i, 9), Math.min(1, ph * 5) * env * 0.9, palIndex('soot'), ph * 0.8, 0, 0.9); } return; }
      case 'coals': { const k = outBack(a / 0.12) * Math.min(1, env * 1.6); for (let i = 0; i < 7; i++) { const q = i * 2.4 + sd, d = r * 0.86 * Math.sqrt((i + 0.4) / 7), S = 0.85 + 0.5 * hash(i, sd); put(ZONE_SOLID.coal, v.x + sin(q) * d * Math.min(1, k), v.y + 0.12 + 0.5 * Math.max(0, sin(clamp1(a / 0.3) * Math.PI)) * hash(i, 4), v.z + cos(q) * d * Math.min(1, k), q * 3, 0.3 * hash(i, 2), 0, S * k, S * k); } return; }
    }
  }

  // ------------------------------------------------------------ Dunkel des Archivs
  /** Nacht über dem Boden, dazu weniger Himmelslicht: Wände und Regale sinken zurück, Figuren behalten ihre Kontur. Brennen nach dem Sieg alle Lampen, ist es hell. */
  frame(dt: number, s: GameSession | null, heightAt: (x: number, z: number) => number, hero: { x: number; z: number }) {
    this.dt = dt; this.time = (this.time + dt) % 3600; this.floor = false; let n = 0, lit = 0, x = 0, z = 0; const st: WorldState | undefined = s?.state;
    if (st?.interactables) for (const i of st.interactables) { if (i.kind !== 'firebowl' || !i.data?.lamp) continue; x += i.x; z += i.z; n++; if (i.state === 1) lit++; }
    const here = n > 0 && Math.hypot(x / n - hero.x, z / n - hero.z) < 26; if (here) { this.hall.x = x / n; this.hall.z = z / n; for (const i of st!.interactables) { if (i.kind !== 'firebowl' || !i.data?.lamp) continue; const a = Math.atan2(i.x - this.hall.x, i.z - this.hall.z) - Math.PI, k = ((Math.round((a / TAU) * 5) % 5) + 5) % 5; this.lamps[k] = damp(this.lamps[k]!, i.state === 1 ? 1 : 0, 7, dt); } }
    this.dark = here ? damp(this.dark, n > 1 && lit === n ? 0 : 1, 2.4, dt) : 0; if (this.dark < 0.01) return;
    let code = 0; for (let k = 4; k >= 0; k--) code = code * 8 + Math.round(this.lamps[k]! * 7); this.ground(this.hall.x, heightAt(this.hall.x, this.hall.z) + 0.045, this.hall.z, 0, this.room, 'gloom', 'gloom', this.dark, code, false, 0);
    this.sky ??= this.find(this.kit.ctx.scene); for (const l of this.sky) l.intensity *= 1 - (0.5 - 0.03 * lit) * this.dark; // die Umgebung setzt beide jedes Bild neu
  }
  private find(o: THREE.Object3D): THREE.Light[] { const l: THREE.Light[] = []; o?.traverse?.((q) => { const k = q as unknown as { isDirectionalLight?: boolean; isHemisphereLight?: boolean }; if (k.isDirectionalLight || k.isHemisphereLight) l.push(q as THREE.Light); }); return l; }
  reset() { this.dark = 0; this.lamps.fill(0); this.sky = null; }
}
