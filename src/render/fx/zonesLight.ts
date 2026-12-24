/**
 * Körper und Flächen der Wüste: Lichtbahnen (Käfer, Spiegelträger, Kasimir, Nesrin, Handspiegel), Lichtspritzer, Scherben und Kette aus Licht, Spiegelscheiben, Linsenflecke, Öl und Ölbrand,
 * Flügelstaub, Sandwellen, aufbrechende Quader, Anzeigen. Aufbau wie zonesHunts.ts: Alles füllt die vorhandenen Stapel, je Bild wird nichts angelegt.
 * Offene Linse, Spiegelschatten und geworfenes Turmlicht zeichnet das Weltmaterial (environment/beam.ts); hier fliegen nur Funken dazu.
 */
import type { Actor, Shape, Zone } from '../../contracts/sim';
import type { DrawForm, DrawSolid } from './forms';
import { actorOf } from './pool';
import { SPR, type FxKit } from './types';
import { palIndex, type Pal } from './zonesGl';
import type { DoorVis, DrawFloor } from './zonesDoors';
import { LIGHT_ART, type LightArt } from './zonesLightGround';
import type { LightForm, ZoneLook } from './zonesLooks';
import { ZONE_SOLID as S } from './zonesModels';
import { FORM, UPRIGHT } from './zonesUpright';

const TAU = Math.PI * 2, H = Math.PI / 2, sin = Math.sin, cos = Math.cos, frac = (n: number) => n - Math.floor(n), hash = (a: number, b: number) => frac(sin(a * 127.1 + b * 311.7) * 43758.5453), clamp1 = (t: number) => Math.min(1, Math.max(0, t));
const outBack = (t: number) => { t = clamp1(t) - 1; return 1 + t * t * (2.7 * t + 1.7); };
const P = { x: 0, z: 0 };
/** Punkt quer/längs in der Drehung `rot`; gilt bis zum nächsten Aufruf */
function at(o: { x: number; z: number }, rot: number, side: number, on: number) { const s = sin(rot), c = cos(rot); P.x = o.x + c * side + s * on; P.z = o.z - s * side + c * on; return P; }
const rad = (s: Shape) => (s.k === 'rect' ? s.w / 2 : s.r), len = (s: Shape) => (s.k === 'rect' ? s.l : s.r * 2), wide = (s: Shape) => (s.k === 'rect' ? s.w : s.r * 2);
/** Zwei Töne eines Stoffs: Licht- und Schattenseite */
type Tone = readonly [string, string];
export const SAND: Tone = ['#dcc294', '#84684c'], QUADER: Tone = ['#d0b283', '#5f4c4c'], GOLD: Tone = ['#ffe2a0', '#c98a3a'], OIL: Tone = ['#4a4060', '#0f0c1a'], SCALE: Tone = ['#e6d3b0', '#7c6a86'], CLAY: Tone = ['#c9855a', '#5e3424'], GLASS: Tone = ['#ffeab0', '#a8742c'], SMOKE: Tone = ['#5a5262', '#1c1822'];
/** Farbstich je gebrochener Bahn: Mitte, dann die Seiten */ const PRISM: readonly Pal[] = ['light', 'spirit', 'arcane'];
/** Bodenbild je Körper; ohne Eintrag ein vorhandenes Bild oder nur der Körper */
const ART: Partial<Record<LightForm, LightArt>> = { prism: 'prism', glare: 'lane', wreath: 'lane', stream: 'lane', hand: 'hand', strand: 'chain', gauge: 'gauge', crank: 'crank', shell: 'shell', puddle: 'puddle', scales: 'dust', drop: 'splash', disc: 'splash', focus: 'splash', shard: 'glimmer' };
/** Lichtbahnen: Höhe der Quelle, Breite des Strahls im Verhältnis zur Bahn */
const RAY: Partial<Record<LightForm, readonly [from: number, w: number]>> = { prism: [0.8, 0.7], glare: [0.8, 0.85], wreath: [2.6, 0.8], stream: [1.7, 0.8], hand: [0.9, 0.36] };
/** So lange fliegt die Spiegelscheibe nicht mehr: Sie steckt und lädt auf */ const STUCK = 0.7;
/** Dauer, die ein Lichtstoß hell bleibt */ const FLASH = 0.3;

export interface LightVis extends DoorVis { left: number; progress: number; name: string; foe: boolean; burst: boolean }
export const isLight = (l: ZoneLook): l is ZoneLook & { sun: LightForm } => l.sun !== undefined;

export class LightZones {
  private dt = 0; private time = 0; private actors: readonly Actor[] | null = null;
  constructor(private kit: FxKit, private up: DrawForm, private put: DrawSolid, private ground: DrawFloor) {}
  frame(dt: number, actors: readonly Actor[] | null) { this.dt = dt; this.time = (this.time + dt) % 3600; this.actors = actors; }
  /** Ereignis mit mittlerer Rate `n` je Sekunde, unabhängig von der Bildrate */ private rate(n: number) { return Math.random() < n * this.dt; }

  // ------------------------------------------------------------ Stoffe
  private bits(shape: 'rock' | 'splinter' | 'slab' | 'drop' | 'crystal', x: number, z: number, n: number, size: number, c: Tone, speed: number, up: number, o: { dir?: number; r?: number; y?: number; hdr?: number } = {}) { this.kit.debris({ shape, n, x, y: o.y ?? 0.3, z, r: o.r ?? 0.35, dir: o.dir, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.4, up], ...(shape === 'slab' ? { gravity: 8 } : {}), life: [0.55, 1], size: [size * 0.5, size], color: c[0], lo: c[1], hdr: o.hdr }); }
  private puff(x: number, z: number, n: number, r: number, size: number, c: Tone, speed = 2, up = 0.8, dir?: number, alpha = 0.85, y = 0.3) { this.kit.emit({ sprite: SPR.smoke, n, x, y, z, r, rim: true, dir, spread: 0.8, speed: [speed * 0.4, speed], up: [up * 0.3, up], drag: 2.8, life: [0.45, 0.85], size: [size * 0.55, size], grow: 1.6, color: c[0], color2: c[1], alpha, spin: 0.6 }); }
  /** Lichtfunken */ private glow(x: number, y: number, z: number, n: number, speed: number, up: number, o: { dir?: number; r?: number; color?: string; g?: number } = {}) { this.kit.emit({ sprite: SPR.streak, n, x, y, z, r: o.r ?? 0.15, dir: o.dir, spread: 0.6, speed: [speed * 0.35, speed], up: [up * 0.3, up], gravity: o.g ?? 7, drag: 1, life: [0.28, 0.6], size: [0.13, 0.28], stretch: 1.4, color: o.color ?? '#fff0c0', color2: '#ffb648', hdr: 2.1 }); }
  private twinkle(x: number, y: number, z: number, size: number, color = '#fff2c8', life = 0.26) { this.kit.emit({ sprite: SPR.star, n: 1, x, y, z, life, size, grow: 0.4, spin: 0, color, hdr: 2.2 }); }
  private star(x: number, z: number, r: number, n: number, seed: number, life: number, color = '#3a2822') { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed; this.kit.decal({ sprite: SPR.fissure, x: x + sin(a) * r * 0.5, z: z + cos(a) * r * 0.5, r: r / 2, rot: -a, form: 0.13, color, life, from: 0.7, alpha: 0.9 }); } }
  private floor(k: LightArt, z: Zone, y: number, pal: Pal, a: number, level: number) { this.ground(z.x, y, z.z, z.rot, z.shape, 'light', pal, a, level, false, LIGHT_ART[k] + 0.5); }

  // ------------------------------------------------------------ Ankündigung
  /** Vor dem Scharfwerden: Der rote Grund zeigt die Trefferfläche, hier steht nur, woher das Licht kommt oder was fällt */
  pre(z: Zone, l: ZoneLook & { sun: LightForm }, gy: number) {
    const left = z.arm - z.t, u = clamp1(z.t / z.arm), s = z.shape, id = z.id % 97, r = rad(s), { put, up, time, kit } = this, kind = l.sun;
    switch (kind) {
      case 'prism': case 'glare': case 'wreath': case 'stream': { // dünner Lichtfaden wächst die Bahn entlang und wird dichter; an der Quelle sammelt es sich
        const L = len(s), h = RAY[kind]![0], go = clamp1(u * 1.6), c = palIndex(kind === 'prism' ? PRISM[z.id % 3]! : 'light'), near = left < 0.16 ? 0.75 + 0.25 * sin(time * 90) : 1; up(FORM.ray, z.x, gy + h, z.z, 0.17 + 0.2 * u * u, Math.max(0.6, L * go), hash(id, 1), near * (0.55 + 0.45 * u), c, (h - 0.12) * go, z.rot, 1);
        const p = at(z, z.rot, 0, L * go); if (go < 1 && this.rate(20)) this.glow(p.x, 0.25, p.z, 1, 1.4, 1.6); if (this.rate(12 + 26 * u)) kit.emit({ sprite: SPR.glow, n: 1, x: z.x, y: gy + h, z: z.z, r: 0.9, rim: true, speed: [-2.6, -1.8], life: 0.32, size: [0.1, 0.2], color: '#fff2c8', color2: '#ffb648', hdr: 2 }); return; }
      case 'strand': { // von beiden Scherben spannen sich Fäden aufeinander zu
        const L = len(s), g = clamp1(u * 1.5) * 0.5, y = gy + 0.5 + (u > 0.67 ? 0.04 * sin(time * 60 + id) : 0), a = at(z, z.rot, 0, 0), ax = a.x, az = a.z, b = at(z, z.rot, 0, L * g), bx = b.x, bz = b.z, c = at(z, z.rot, 0, L), cx = c.x, cz = c.z, e = at(z, z.rot, 0, L * (1 - g)); kit.link(ax, y, az, bx, y, bz, '#ffd98a', 0.05 + 0.03 * u, 0.3); kit.link(cx, y, cz, e.x, y, e.z, '#ffd98a', 0.05 + 0.03 * u, 0.6); if (this.rate(16)) { this.glow(bx, 0.5, bz, 1, 1.2, 1.4); this.glow(e.x, 0.5, e.z, 1, 1.2, 1.4); } return; }
      case 'drop': return; // fliegt in projectiles.ts
      case 'disc': if (left < STUCK) { const k = 1 - left / STUCK, w = Math.exp(-k * 7) * sin(k * 40) * 0.3; put(S.disc, z.x, gy - 0.06, z.z, 0.8 + 0.5 * (hash(id, 2) - 0.5), -0.28 + w, 0.1 + w, 1.15, 1.15); if (this.rate(10 + 50 * k)) kit.emit({ sprite: SPR.glow, n: 1, x: z.x, y: gy + 0.6, z: z.z, r: r * 0.8, rim: true, speed: [-r * 2.6, -r * 2], life: 0.35, size: [0.1, 0.22], color: '#fff2c8', hdr: 2 }); if (left < 0.22) kit.hold({ sprite: SPR.star, x: z.x, y: gy + 0.65, z: z.z, size: 1.7 * (1 - left / 0.22), color: '#fff0c0', hdr: 2.4, rot: 0 }); } return;
      case 'focus': { // von oben schließen sich Lichtfäden zu einem Punkt
        this.floor('focus', z, gy + 0.06, 'light', 0.6 + 0.4 * u, u); const n = 5; for (let i = 0; i < n; i++) { const q = i * (TAU / n) + id, d = r * 0.95 * (1 - u * u); up(FORM.ray, z.x + sin(q) * (d + 1.1), gy + 3.4, z.z + cos(q) * (d + 1.1), 0.13 + 0.09 * u, 1.1, hash(i, id), 0.4 + 0.5 * u, palIndex('light'), 3.3, q + Math.PI, 1); } return; }
      case 'splat': { // der Krug fliegt vom Träger herüber, das Öl schwappt heraus
        const o = this.actors ? actorOf(this.actors as Actor[], z.ownerId) : undefined; if (!o) return; const x = o.x + (z.x - o.x) * u, y = gy + 1.9 * (1 - u) + 0.35 + 9 * u * (1 - u), k = z.z - o.z; put(S.jug, x, y, o.z + k * u, Math.atan2(z.x - o.x, k), u * 7, 0.3, 1.1, 1.1); if (this.rate(26)) this.bits('drop', x, o.z + k * u, 1, 0.14, OIL, 0.8, 0.6, { y }); return; }
      case 'fire': { // Es züngelt erst am Rand, dann schlägt es zur Mitte
        const n = 10; for (let i = 0; i < n; i++) { const q = i * (TAU / n) + id, k = clamp1(u * 1.8 - hash(i, id) * 0.6); if (k > 0) up(UPRIGHT.flame, z.x + sin(q) * r * (0.92 - 0.2 * u), gy, z.z + cos(q) * r * (0.92 - 0.2 * u), 0.55 * k, 0.95 * k * (0.7 + 0.6 * hash(i, 3)), hash(i, 7), 1, palIndex('fire'), 0, 0, 1); } if (this.rate(16)) this.glow(z.x + sin(time * 9) * r * 0.8, 0.3, z.z + cos(time * 9) * r * 0.8, 1, 1, 3); return; }
      case 'scales': { if (this.rate(34)) { const q = Math.random() * TAU, d = r * Math.sqrt(Math.random()); kit.emit({ sprite: SPR.star, n: 1, x: z.x + sin(q) * d, y: gy + 0.3 + 2.6 * left / z.arm, z: z.z + cos(q) * d, up: [-1.4, -0.8], life: [0.4, 0.6], size: [0.12, 0.24], color: '#fff0c8', color2: '#b9a0d0', hdr: 1.7, spin: 2 }); } if (this.rate(12)) this.puff(z.x, z.z, 1, r * 0.6, 0.6, SCALE, 0.3, -0.6, undefined, 0.6, 0.6 + 2 * left / z.arm); return; }
      case 'wake': case 'swell': if (s.k === 'ring' && this.rate(22)) { const q = Math.random() * TAU, R = s.inner + (s.r - s.inner) * Math.random(); this.puff(z.x + sin(q) * R, z.z + cos(q) * R, 1, 0.2, 0.4, SAND, 0.4, 0.9); if (kind === 'wake') this.bits('rock', P.x = z.x + sin(q) * R, P.z = z.z + cos(q) * R, 1, 0.08, SAND, 0.3, 2.2); } return;
      case 'block': put(S.block, z.x, gy - 0.86 + 0.34 * u * u + (left < 0.25 ? 0.03 * sin(time * 80) : 0), z.z, hash(id, 1) * 3, 0.05, 0, 0.7, 0.7); if (this.rate(18)) this.puff(z.x, z.z, 1, r * 0.5, 0.4, SAND, 0.6, 0.8); return;
      case 'dawn': if (this.rate(70 * u + 10)) { const q = Math.random() * TAU, d = r * Math.sqrt(Math.random()), x = z.x + sin(q) * d, w = z.z + cos(q) * d; kit.emit({ sprite: SPR.streak, n: 1, x, y: 0.2, z: w, up: [2 + 3 * u, 4 + 5 * u], life: [0.4, 0.7], size: [0.14, 0.3], stretch: 1.7, color: '#fff4d0', color2: '#ffc860', hdr: 2 }); } return;
    }
  }

  // ------------------------------------------------------------ Auslösen
  fire(v: LightVis, kind: LightForm) {
    const s = v.shape, { x, z, rot } = v, r = rad(s), { kit } = this;
    switch (kind) {
      case 'prism': case 'glare': case 'wreath': case 'stream': { // Licht reißt die Bahn auf: Sand springt, am Ende steht der Fleck
        const L = len(s), n = Math.ceil(L / 1.5), c = kind === 'prism' ? ['#ffe6a0', '#8ff0dc', '#b8b0ff'][v.id % 3]! : '#fff0c0'; for (let i = 0; i < n; i++) { const p = at(v, rot, (hash(i, v.seed) - 0.5) * wide(s) * 0.7, ((i + 0.5) / n) * L); this.glow(p.x, 0.3, p.z, 2, 2.6, 4, { color: c }); if (i % 2) this.puff(P.x, P.z, 1, 0.3, 0.6, SAND, 1.6); } const e = at(v, rot, 0, L); this.twinkle(e.x, 0.5, e.z, 1.7, c); this.bits('rock', e.x, e.z, 4, 0.13, SAND, 2.4, 3.4, { dir: rot + Math.PI }); const m = at(v, rot, 0, L / 2); kit.decal({ sprite: SPR.fissure, x: m.x, z: m.z, r: L / 2, rot: -rot, form: Math.min(0.2, (wide(s) * 0.4) / L), color: '#5a3c24', life: 1.6, from: 0.9, alpha: 0.6 }); kit.ctx.lights.flash(m.x, 1.2, m.z, c, 20, 5 + L * 0.4, 0.28); if (kind === 'glare') this.twinkle(at(v, rot, 0, 0.7).x, 1.4, P.z, 2.6); break; }
      case 'hand': { const p = at(v, rot, 0, 0.8); this.twinkle(p.x, 1.2, p.z, 1.6); this.glow(p.x, 1.1, p.z, 10, 6, 2, { dir: rot }); break; }
      case 'strand': { const L = len(s), n = Math.ceil(L / 1.1); for (let i = 0; i < n; i++) { const p = at(v, rot, 0, ((i + 0.5) / n) * L); this.glow(p.x, 0.5, p.z, 3, 3.4, 4.6); if (i % 2) this.bits('rock', p.x, p.z, 1, 0.13, SAND, 2.4, 4); } const m = at(v, rot, 0, L / 2); kit.decal({ sprite: SPR.fissure, x: m.x, z: m.z, r: L / 2, rot: -rot, form: 0.06, color: '#4a3020', life: 1.8, from: 0.9 }); kit.ctx.lights.flash(m.x, 1, m.z, '#ffe2a0', 24, 5 + L * 0.4, 0.3); kit.ctx.shake(m.x, m.z, 0.16); break; }
      case 'drop': this.bits('drop', x, z, 14, 0.3, GOLD, r * 2.6, 6, { hdr: 1.5 }); this.glow(x, 0.5, z, 12, 6, 6); this.twinkle(x, 0.6, z, 2.2); kit.decal({ sprite: SPR.splat, x, z, r: r * 0.95, color: '#ffd98a', life: 0.9, alpha: 0.7, from: 0.5, hdr: 1.2 }); kit.decal({ sprite: SPR.splat, x, z, r: r * 0.7, color: '#4a3020', life: 2.4, alpha: 0.55, from: 0.8 }); kit.ctx.lights.flash(x, 1, z, '#ffd98a', 26, 7, 0.35); kit.ctx.shake(x, z, 0.14); break;
      case 'disc': for (let i = 0; i < 10; i++) { const q = (i / 10) * TAU + v.seed; kit.lance(x + sin(q) * 0.35, 0.45, z + cos(q) * 0.35, q, r * (0.62 + 0.3 * hash(i, 2)), 0.13, '#fff0c0', 0.24, 2); } this.twinkle(x, 0.7, z, 3); this.glow(x, 0.6, z, 8, 5, 4); kit.ctx.lights.flash(x, 1.2, z, '#fff0c0', 26, 7, 0.26); break;
      case 'focus': kit.pillar(x, z, 6.5, r * 0.42, '#fff0c0', 0.4, 2.1); this.star(x, z, r * 0.9, 7, v.seed, 2.2, '#2e1c14'); kit.decal({ sprite: SPR.splat, x, z, r: r * 0.8, color: '#2e1c14', life: 2.8, alpha: 0.75, from: 0.6 }); this.bits('crystal', x, z, 7, 0.14, GLASS, 3.4, 5, { hdr: 1.2 }); this.glow(x, 0.3, z, 16, 6, 7); this.puff(x, z, 5, r * 0.4, 0.7, SMOKE, 1.6, 2); kit.ctx.lights.flash(x, 1.6, z, '#fff0c0', 34, 8, 0.32); kit.ctx.shake(x, z, 0.18); break;
      case 'splat': this.bits('drop', x, z, 18, 0.34, OIL, r * 2.6, 6.4); this.bits('slab', x, z, 8, 0.26, CLAY, 4, 5.4); kit.decal({ sprite: SPR.splat, x, z, r: r * 1.05, color: '#0f0c1a', life: 1.1, alpha: 0.9, from: 0.4 }); for (let i = 0; i < 6; i++) { const q = i * 1.047 + v.seed; kit.decal({ sprite: SPR.splat, x: x + sin(q) * r * 1.02, z: z + cos(q) * r * 1.02, r: 0.24 + 0.16 * hash(i, 4), color: '#0f0c1a', life: 2.6, alpha: 0.85, from: 0.4 }); } break;
      case 'fire': kit.emit({ sprite: SPR.flame, n: 14, x, y: 0.4, z, r: r * 0.7, speed: [0.5, 2], up: [2.4, 5], drag: 1.6, life: [0.3, 0.6], size: [0.9, 1.7], grow: 0.5, color: '#ff8a2a', color2: '#4a2010', hdr: 1.6 }); this.puff(x, z, 7, r * 0.6, 1.1, SMOKE, 2, 3); this.glow(x, 0.4, z, 14, 4, 7); break;
      case 'scales': this.puff(x, z, 10, r * 0.6, 1, SCALE, 2.4, 0.6); for (let i = 0; i < 7; i++) { const q = i * 0.9 + v.seed; this.twinkle(x + sin(q) * r * 0.7, 0.4, z + cos(q) * r * 0.7, 0.55, i % 2 ? '#fff0c8' : '#d8c4f4', 0.5); } break;
      case 'wake': { if (s.k !== 'ring') break; const n = 26; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed, d = 1 + (s.r - 1.6) * hash(i, 3); this.puff(x + sin(q) * d, z + cos(q) * d, 1, 0.4, 1.1, SAND, 5, 1.8, q); if (i % 2) this.bits('rock', x + sin(q) * d, z + cos(q) * d, 1, 0.24, QUADER, 5, 6, { dir: q }); } this.star(x, z, s.r * 0.95, 9, v.seed, 2.4, '#4a342a'); kit.ctx.shock(x, z, 0.35); break; }
      case 'swell': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2, n = Math.ceil(R * 2.6); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed; this.puff(x + sin(q) * R, z + cos(q) * R, 1, 0.4, 0.9, SAND, 2.4, 1.9, q); if (i % 3 === 0) this.bits('rock', x + sin(q) * R, z + cos(q) * R, 2, 0.12, SAND, 2.4, 5, { dir: q }); } break; }
      case 'block': this.bits('rock', x, z, 7, 0.22, QUADER, 3.4, 6); this.puff(x, z, 5, r * 0.6, 0.8, SAND, 2.4, 1.2); this.star(x, z, r * 1.05, 5, v.seed, 2, '#4a342a'); kit.ctx.shake(x, z, 0.12); break;
      case 'shard': this.puff(x, z, 4, 0.4, 0.6, SAND, 1.8); this.bits('crystal', x, z, 5, 0.12, GLASS, 2.4, 3.6, { hdr: 1.2 }); this.twinkle(x, 0.9, z, 1.3); break;
      case 'shell': this.bits('crystal', x, z, 9, 0.14, ['#e6f4ea', '#6f9a98'], 2.6, 4.4, { y: 0.9 }); this.twinkle(x, 1.2, z, 1.3, '#d8fff2'); break;
      case 'puddle': this.bits('drop', x, z, 5, 0.16, OIL, 2, 2.6, { r: r * 0.5 }); break;
    }
  }

  // ------------------------------------------------------------ Dauer
  /** Je Zehntelsekunde ein Stoß */
  stream(v: LightVis, kind: LightForm) {
    const { kit } = this, s = v.shape, r = rad(s), q = Math.random() * TAU;
    switch (kind) {
      case 'stream': { const L = len(s), p = at(v, v.rot, (Math.random() - 0.5) * wide(s) * 0.8, Math.random() * L); this.glow(p.x, 0.25, p.z, 1, 1.6, 3); const e = at(v, v.rot, 0, L); this.glow(e.x, 0.6, e.z, 3, 4, 4.4, { dir: v.rot + Math.PI }); this.puff(e.x, e.z, 1, 0.3, 0.6, SAND, 1.4, 1.2); kit.decal({ sprite: SPR.splat, x: p.x, z: p.z, r: 0.45, color: '#5a3c24', life: 1.3, alpha: 0.4, from: 0.8 }); return; }
      case 'hand': case 'cast': { const L = len(s), p = at(v, v.rot, (Math.random() - 0.5) * wide(s) * 0.8, Math.random() * L); kit.emit({ sprite: SPR.glow, n: 1, x: p.x, y: 0.4 + Math.random() * 0.8, z: p.z, dir: v.rot, spread: 0.1, speed: [0.6, 1.6], up: [0, 0.4], life: [0.5, 0.9], size: [0.07, 0.15], color: '#fff4d0', color2: '#8ff0dc', hdr: 1.8 }); if (kind === 'cast' && v.progress >= 1) { const e = at(v, v.rot, 0, L * 0.98); this.glow(e.x, 1.6, e.z, 4, 4, 4, { dir: v.rot + Math.PI }); } return; }
      case 'gauge': { const f = v.progress, hot = clamp1((f - 0.55) / 0.4); if (Math.random() < 0.25 + f * 0.6) kit.emit({ sprite: SPR.glow, n: 1, x: v.x + sin(q) * r * 0.8, y: 0.15, z: v.z + cos(q) * r * 0.8, up: [0.6, 1.4], life: [0.5, 0.9], size: [0.08, 0.16], color: '#fff0c0', color2: '#ffb648', hdr: 1.8 }); if (hot > 0) { this.glow(v.x + sin(q) * r * 0.7, 1.7, v.z + cos(q) * r * 0.7, Math.ceil(4 * hot), 3 + 3 * hot, 4, { dir: q }); if (hot > 0.5) kit.ctx.shake(v.x, v.z, 0.03); } return; }
      case 'crank': this.glow(v.x + sin(q) * r * 0.8, 0.2, v.z + cos(q) * r * 0.8, 2, 1.6, 2.6); return;
      case 'shard': { const on = v.progress >= 1; if (on || Math.random() < 0.3) kit.emit({ sprite: SPR.glow, n: on ? 3 : 1, x: v.x, y: 0.7, z: v.z, r: 0.4, up: [0.6, on ? 2.4 : 1.2], life: [0.4, 0.8], size: [0.08, 0.17], color: '#fff2c8', color2: '#ffb648', hdr: 2 }); return; }
      case 'shell': kit.emit({ sprite: SPR.glow, n: 1, x: v.x, y: 0.9, z: v.z, r: 0.35, up: [0.8, 1.6], life: [0.4, 0.7], size: [0.1, 0.2], color: '#d8fff2', color2: '#5fe0cc', hdr: 1.8 }); return;
      case 'puddle': if (Math.random() < 0.12) kit.emit({ sprite: SPR.bubble, n: 1, x: v.x + sin(q) * r * 0.5, y: 0.08, z: v.z + cos(q) * r * 0.5, life: 0.7, size: [0.18, 0.32], grow: 1.3, color: '#8a7ab0', color2: '#1c1628', hdr: 1 }); return;
      case 'scales': { const d = r * Math.sqrt(Math.random()); this.twinkle(v.x + sin(q) * d, 0.3 + Math.random() * 0.7, v.z + cos(q) * d, 0.42, Math.random() < 0.5 ? '#fff0c8' : '#d8c4f4', 0.45); if (Math.random() < 0.3) this.puff(v.x, v.z, 1, r * 0.7, 0.8, SCALE, 0.4, 0.4, undefined, 0.5); return; }
      case 'fire': { const d = r * Math.sqrt(Math.random()) * 0.8; this.glow(v.x + sin(q) * d, 0.5, v.z + cos(q) * d, 2, 0.8, 4, { g: 0 }); if (Math.random() < 0.6) this.puff(v.x + sin(q) * d, v.z + cos(q) * d, 1, 0.2, 0.8, SMOKE, 0.5, 2.6, undefined, 0.6, 1.4); return; }
    }
  }
  /** Fortschritt, Farbe und Art des Bodenbilds in den Eintrag schreiben (Plätze wie in zonesGround.ts) */
  paint(v: LightVis, kind: LightForm, G: Float32Array, o: number) {
    const a = ART[kind]; if (!a) return; G[o + 14] = LIGHT_ART[a] + 0.02 + 0.96 * frac(v.seed); const lit = v.burst ? clamp1((FLASH + 0.12 - v.age) / 0.16) : v.out >= 0 ? 1 - clamp1(v.out / 0.25) : 1;
    let level = lit; if (kind === 'prism') G[o + 13] = palIndex(PRISM[v.id % 3]!); if (kind === 'gauge' || kind === 'crank') level = clamp1(v.progress); else if (kind === 'shard') level = v.progress >= 1 ? 1 : 0; else if (kind === 'shell') level = v.left; else if (kind === 'puddle') level = clamp1(v.left * 14) * clamp1(v.age * 4); else if (kind === 'scales') level = 1; G[o + 11] = level;
  }
  /** `env` = Ausklang 1..0, `pal` = Farbreihe */
  draw(v: LightVis, kind: LightForm, env: number, pal: number) {
    const s = v.shape, a = v.age, r = rad(s), rot = v.rot, { put, up, time } = this, sink = Math.min(1, env * 2.6), sd = v.seed, dying = v.out >= 0;
    switch (kind) {
      case 'prism': case 'glare': case 'wreath': case 'stream': case 'hand': { // der Strahl fällt von der Quelle auf die Bahn; am Boden liegt sein Bild
        const L = len(s), [h, w] = RAY[kind]!, k = v.burst ? clamp1((FLASH - a) / 0.14) : dying ? 1 - clamp1(v.out / 0.18) : Math.min(1, a * 8); if (k <= 0) return; const c = kind === 'prism' ? palIndex(PRISM[v.id % 3]!) : palIndex('light'), own = kind === 'hand', from = at(v, rot, 0, own ? 0.5 : 0.3); up(FORM.ray, from.x, v.y + h, from.z, wide(s) * w * (0.75 + 0.25 * k), L - 0.5, frac(sd), k * (own ? 0.42 : 0.85), c, h - 0.15, rot, own ? 1 : 1.12); return; }
      case 'strand': { const L = len(s), n = Math.min(24, Math.max(3, Math.round(L / 0.62))), k = clamp1((FLASH + 0.1 - a) / 0.12); if (k <= 0) return; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(v, rot, 0, t * L), hop = 0.12 * sin(t * 20 - a * 40); put(S.beamlink, p.x, v.y + 0.55 + hop, p.z, rot, 0, i % 2 ? H : 0, 1.05 * k, 1.05 * k); } return; }
      case 'drop': { if (a < 0.45) { up(FORM.column, v.x - r * 0.15, v.y - 0.1, v.z - r * 0.15, r * 1.5, 2.3 * outBack(a / 0.11) * (1 - a), frac(sd), clamp1((0.45 - a) * 6), pal, a / 0.5, 0, 1.15); } return; }
      case 'disc': { const f = clamp1((a - 0.3) / 0.3), id = v.id % 97; put(S.disc, v.x, v.y - 0.06 - (1 - sink) * 0.8, v.z, 0.8 + 0.5 * (hash(id, 2) - 0.5), -0.28 - 1.1 * f * f, 0.1, 1.15 * Math.min(1, env * 5), 1.15 * Math.min(1, env * 5)); if (a < 0.26) up(UPRIGHT.rays, v.x, v.y, v.z, r * 2, 2.2 * outBack(a / 0.08), frac(sd), clamp1((0.26 - a) * 9), pal, 0, 0, 1.2); return; }
      case 'focus': if (a < 0.34) for (let i = 0; i < 3; i++) { const q = i * 2.094 + sd; up(UPRIGHT.rays, v.x + sin(q) * r * 0.35, v.y, v.z + cos(q) * r * 0.35, r * 1.2, 2.9 * outBack(a / 0.07), frac(sd + i * 0.3), clamp1((0.34 - a) * 7), pal, 0, 0, 1.25); } return;
      case 'splat': if (a < 0.4) for (let i = 0; i < 7; i++) { const q = i * 0.898 + sd, d = r * (0.3 + 1.1 * a); up(FORM.crest, v.x + sin(q) * d, v.y, v.z + cos(q) * d, r * 0.95, (0.8 + 0.5 * hash(i, sd)) * outBack(a / 0.09) * (1 - a), hash(i, 4), clamp1((0.4 - a) * 7), pal, a, q, 1); } return;
      case 'scales': { const n = 7; for (let i = 0; i < n; i++) { const c = time * 0.2 + hash(i, sd), ph = frac(c), q = i * 2.4 + sd + time * 0.3, d = r * 0.7 * Math.sqrt((i + 0.6) / n), x = v.x + sin(q) * d, z = v.z + cos(q) * d, thin = this.kit.forms?.crowded(x, z, 1.1) ? 0.3 : 1; up(FORM.swath, x, v.y + 0.15 + 0.35 * hash(i, 3), z, 2 + 0.6 * hash(i, 5), 0.9, hash(i, 9), Math.min(1, a * 4) * env * 0.85 * thin, pal, 0.05 + 0.75 * ph, 0, 1); } return; }
      case 'wake': { if (s.k !== 'ring') return; for (let i = 0; i < 9; i++) { const q = sd + i * 0.698, o = outBack((a - 0.014 * i) / 0.11), d = 1.5 + (i % 2) * 1.3; put(S.tile, v.x + sin(q) * d, v.y - (1 - sink) * 0.8, v.z + cos(q) * d, q, -(0.5 + 0.4 * hash(i, sd)) * o, 0.24 * (hash(i, 2) - 0.5), 0.95 + 0.3 * hash(i, 5), 1); } this.crests(v.x, v.z, v.y, a, 1.4 + 3.2 * clamp1(a / 0.4), 14, 1.5, env, sd); return; }
      case 'swell': { if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2; this.crests(v.x, v.z, v.y, a, R - 0.3 + a * 1.1, Math.min(24, Math.ceil(R * 2.4)), 1.35, env, sd); return; }
      case 'block': { const o = outBack(a / 0.1); for (let i = 0; i < 3; i++) { const q = sd * 3 + i * 2.094, k = i ? 0.62 : 1; put(S.block, v.x + (i ? sin(q) * r * 0.5 : 0), v.y - 1.05 + 1.05 * o * k - (1 - sink) * 1.3, v.z + (i ? cos(q) * r * 0.5 : 0), q, i ? 0.35 : 0.1, 0.12 * (hash(i, 3) - 0.5), k, k); } return; }
      case 'shard': { const k = outBack(a / 0.2) * sink, on = v.progress >= 1, j = on ? 0.03 * sin(time * 50) : 0; put(S.glass, v.x + j, v.y - 0.1 - (1 - k) * 0.9, v.z, sd * 2, 0.08, 0.1, on ? 1.12 : 1, on ? 1.12 : 1); return; }
    }
  }
  /** Sandwälle auf einem Kreis */
  private crests(x: number, z: number, y: number, a: number, R: number, n: number, h: number, env: number, sd: number) { const w = ((R * TAU) / n) * 1.7, c = palIndex('sand'); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, t = a - 0.04 * hash(i, sd); if (t > 0) this.up(FORM.crest, x + sin(q) * R, y, z + cos(q) * R, w, h * (0.8 + 0.5 * hash(i + 2, sd)) * outBack(t / 0.12), hash(i, 4), Math.min(1, env * 3), c, Math.min(1, t / 0.66), q, 1); } }
}
