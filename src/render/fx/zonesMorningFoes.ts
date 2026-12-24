/**
 * Körper und Flächen im Land im Morgen: Stoffschatten und Tücher, schwarze Kerzen, Falterstaub, Wachs, Klangringe, Stroh, Stoffbahnen, gespannte Fäden, Teppiche, Schlüssel, Vorhang.
 * Aufbau wie zonesHunts.ts: Alles richtet sich nach Ort, Alter und Zufall der Zone und füllt die vorhandenen Stapel; je Bild wird nichts angelegt.
 */
import type { GameSession } from '../../contracts/app';
import type { Shape, Zone } from '../../contracts/sim';
import type { DrawForm, DrawSolid } from './forms';
import { SPR, type FxKit } from './types';
import { palIndex } from './zonesGl';
import type { DrawFloor } from './zonesDoors';
import type { HuntVis } from './zonesHunts';
import { DAWN_ART, type DawnArt } from './zonesMorningFoesGround';
import type { DawnForm, ZoneLook } from './zonesLooks';
import { ZONE_SOLID as S } from './zonesModels';
import { FORM, UPRIGHT } from './zonesUpright';

/** Licht- und Schattenseite der Stoffe */
export type Tone = readonly [string, string];
export const LINEN: Tone = ['#efe6d2', '#8188a6'], PLUM: Tone = ['#6a3a76', '#1c0c24'], WAXY: Tone = ['#3a2246', '#0c0610'], STRAW: Tone = ['#ecc870', '#8a6426'], BRASS: Tone = ['#f0c464', '#6a4414'], OLD: Tone = ['#a9825a', '#4a3322'], EARTH: Tone = ['#8d7a66', '#3a2e2a'], LOFT: Tone = ['#cfc3ac', '#7a6c58'], SORROW: Tone = ['#dfe9fa', '#6f86b8'], FEATHER: Tone = ['#4a4358', '#141019'];

const TAU = Math.PI * 2, H = Math.PI / 2, sin = Math.sin, cos = Math.cos, frac = (n: number) => n - Math.floor(n), hash = (a: number, b: number) => frac(sin(a * 127.1 + b * 311.7) * 43758.5453), clamp1 = (t: number) => Math.min(1, Math.max(0, t));
const outBack = (t: number) => { t = clamp1(t) - 1; return 1 + t * t * (2.7 * t + 1.7); }, ease = (t: number) => { t = clamp1(t); return t * t * (3 - 2 * t); };
const P = { x: 0, z: 0 };
/** Punkt quer/längs in der Drehung `rot`; gilt bis zum nächsten Aufruf */
function at(o: { x: number; z: number }, rot: number, side: number, on: number) { const s = sin(rot), c = cos(rot); P.x = o.x + c * side + s * on; P.z = o.z - s * side + c * on; return P; }
const rad = (s: Shape) => (s.k === 'rect' ? s.w / 2 : s.r), len = (s: Shape) => (s.k === 'rect' ? s.l : s.r * 2), off = (s: Shape) => (s.k === 'rect' ? s.offset ?? 0 : 0);
/** Takt des Glockendieners und Zahl der Kerzen am Leuchter, wie in data/enemies/morningland */ export const RING_GAP = 0.75, CANDLES = 6;
/** Fallzeit von Garbe, Tropfen und Tuch; so lange läuft die Rolle vor dem Einschlag */ const DROP = 0.34, SAIL = 0.72, ROLL = 0.34, /** Tuch fliegt vom Gegner herüber, erst dann liegt es (projectiles.ts, cover_closed) */ THROWN = 0.34, /** Länge eines Fadenstücks */ PIECE = 3;
const FURL = 0.34, RUG = 0.55;

/** Bodenbild je Körper; ohne Eintrag zeigt die Fläche ein vorhandenes Bild */
const ART: Partial<Record<DawnForm, DawnArt>> = { shade: 'shade', cloth: 'pall', candles: 'dim', dust: 'dust', pool: 'wax', bell: 'bell', tone: 'tone', lane: 'strip', thread: 'line', snap: 'snap', fall: 'pall', carpet: 'carpet', pull: 'pull', grief: 'grief' };
export const isDawn = (l: ZoneLook): l is ZoneLook & { dawn: DawnForm } => l.dawn !== undefined;

export class DawnZones {
  private dt = 0; private time = 0; /** helle Plätze dieses Bildes: Dort hängen gespannte Fäden schlaff */ private day: Zone[] = []; private arena: { x: number; z: number; r: number } | null = null;
  constructor(private kit: FxKit, private up: DrawForm, private put: DrawSolid, private ground: DrawFloor) {}
  frame(dt: number, s: GameSession | null) { this.dt = dt; this.time = (this.time + dt) % 3600; this.day.length = 0; this.arena = s?.map?.arena ?? null; if (s) for (const z of s.state.zones) if (z.look === 'daylight_pool' || z.look === 'daylight_beam') this.day.push(z); }
  /** Ereignis mit mittlerer Rate `n` je Sekunde, unabhängig von der Bildrate */ private rate(n: number) { return Math.random() < n * this.dt; }
  /** Liegt dieser Punkt im Tageslicht? Dieselbe Regel wie `isLit` in sim/world/light */
  private lit(x: number, z: number) { for (const q of this.day) { const s = q.shape, dx = x - q.x, dz = z - q.z; if (s.k === 'circle' ? dx * dx + dz * dz < s.r * s.r : s.k === 'rect' && Math.abs(dx * cos(q.rot) - dz * sin(q.rot)) < s.w / 2 && dx * sin(q.rot) + dz * cos(q.rot) > (s.offset ?? 0) && dx * sin(q.rot) + dz * cos(q.rot) < (s.offset ?? 0) + s.l) return true; } return false; }

  // ------------------------------------------------------------ Stoffe
  private bits(shape: 'rock' | 'splinter' | 'slab' | 'drop', x: number, z: number, n: number, size: number, c: Tone, speed: number, up: number, dir?: number, r = 0.35, y = 0.3) { this.kit.debris({ shape, n, x, y, z, r, dir, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.4, up], ...(shape === 'slab' ? { gravity: 7 } : {}), life: [0.55, 1], size: [size * 0.5, size], color: c[0], lo: c[1] }); }
  private puff(x: number, z: number, n: number, r: number, size: number, c: Tone, speed = 2, up = 0.8, dir?: number, alpha = 0.85, y = 0.3) { this.kit.emit({ sprite: SPR.smoke, n, x, y, z, r, rim: true, dir, spread: 0.8, speed: [speed * 0.4, speed], up: [up * 0.3, up], drag: 2.8, life: [0.45, 0.85], size: [size * 0.55, size], grow: 1.6, color: c[0], color2: c[1], alpha, spin: 0.6 }); }
  private sparks(x: number, y: number, z: number, n: number, speed: number, up: number, dir?: number, r = 0.1) { this.kit.emit({ sprite: SPR.streak, n, x, y, z, r, dir, spread: 0.7, speed: [speed * 0.35, speed], up: [up * 0.3, up], gravity: 11, drag: 0.8, life: [0.22, 0.5], size: [0.12, 0.26], stretch: 1.4, color: '#ffe08a', color2: '#d98a2a', hdr: 2.1 }); }
  /** Fusseln und Halme, leicht, taumeln */ private lint(x: number, z: number, n: number, r: number, c: Tone, speed = 1.4, up = 1.6, y = 0.6, dir?: number) { this.kit.emit({ sprite: SPR.leaf, n, x, y, z, r, dir, spread: 0.8, speed: [speed * 0.3, speed], up: [up * 0.2, up], gravity: 2.4, drag: 1.4, life: [0.6, 1.1], size: [0.12, 0.26], color: c[0], color2: c[1], spin: 3 }); }
  private star(x: number, z: number, r: number, n: number, seed: number, life: number, color = '#1d1520') { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + seed; this.kit.decal({ sprite: SPR.fissure, x: x + sin(a) * r * 0.5, z: z + cos(a) * r * 0.5, r: r / 2, rot: -a, form: 0.13, color, life, from: 0.7, alpha: 0.9 }); } }
  private spot(x: number, z: number, r: number, color: string, life: number, alpha = 0.7) { this.kit.decal({ sprite: SPR.splat, x, z, r, color, life, alpha, from: 0.5 }); }
  private ring(x: number, z: number, r: number, color: string, life: number, from = 0.3) { this.kit.decal({ sprite: SPR.ring, x, z, r, color, life, hdr: 1.4, from, form: 0 }); }

  // ------------------------------------------------------------ Ankündigung
  /** Vor dem Scharfwerden: Der rote Grund zeigt die Trefferfläche, hier steht nur, was fällt, heranrollt oder sich spannt. */
  pre(z: Zone, kind: DawnForm, gy: number) {
    const left = z.arm - z.t, k = z.t / z.arm, s = z.shape, id = z.id % 97, r = rad(s), { put, time } = this;
    switch (kind) {
      case 'dust': if (this.rate(46)) { const q = Math.random() * TAU, d = r * Math.sqrt(Math.random()) * 0.9; this.kit.emit({ sprite: SPR.ash, n: 1, x: z.x + sin(q) * d, y: 2.6, z: z.z + cos(q) * d, up: [-3.4, -2.2], speed: [0, 0.4], life: [0.5, 0.8], size: [0.1, 0.22], color: '#f4ead0', color2: '#a89c84', hdr: 1.2, spin: 2 }); } return;
      case 'pool': if (left < 0.6 && this.rate(44)) { const q = Math.random() * TAU, d = r * Math.sqrt(Math.random()) * 0.8; this.kit.debris({ shape: 'drop', n: 1, x: z.x + sin(q) * d, y: 6, z: z.z + cos(q) * d, speed: 0.1, up: -7, gravity: 16, life: 0.75, size: [0.2, 0.42], color: WAXY[0], lo: WAXY[1] }); } return;
      case 'tone': { // Ringe laufen von außen zusammen und stauchen sich über der Mitte
        for (let i = 0; i < 3; i++) { const u = clamp1(k * 1.5 - i * 0.25), d = r * (1 - 0.86 * ease(u)); if (u <= 0) continue; const w = 0.05 * u * sin(time * 70 + i * 2); put(S.hoop, z.x, gy + 0.12 + (0.34 + i * 0.3) * u, z.z, i, w, w, d, d * 0.6 + 0.4); } if (left < 0.2 && this.rate(60)) this.sparks(z.x, 0.8, z.z, 1, 2, 2); return; }
      case 'straw': if (left < DROP) { const q = left / DROP; put(S.sheaf, z.x - 1.2 * q, gy + 0.35 + 8 * q * (1.4 - 0.4 * q), z.z - 0.7 * q, id, 0.9 + 2.4 * q, 0.2, 1.25, 1.25); } else if (this.rate(14)) this.lint(z.x, z.z, 1, r * 0.7, STRAW, 0.4, 0, 4); return;
      case 'lane': { // die Rolle liegt bereit und rast dann die Bahn entlang; hinter ihr liegt schon der Stoff
        const run = clamp1(1 - left / ROLL), L = len(s), d = 0.5 + (L - 0.9) * run * run, g = outBack((z.t - 0.05) / 0.25), p = at(z, z.rot, 0, d), q = FURL * (1 - 0.35 * run); if (g > 0.02) put(S.roll, p.x, gy + q, p.z, z.rot, d / FURL, 0, 0.98 * g * (1 - 0.35 * run), (1 - 0.35 * run) * g); if (run > 0) { this.art('strip', z.x, gy + 0.05, z.z, z.rot, s, 'linen', 0.9, d / L); if (this.rate(40)) this.puff(P.x, P.z, 1, 0.5, 0.6, LOFT, 1.4); } return; }
      case 'thread': this.span(z, gy, clamp1(k * 1.15), 0, 0, id); return;
      case 'snap': if (left < 0.5) { const q = 1 - left / 0.5, L = len(s); if (this.rate(30 + 50 * q)) { const p = at(z, z.rot, 0, Math.random() * L); this.lint(p.x, p.z, 1, 0.15, LINEN, 0.8, 2.4 * q + 0.6, 0.6); } const n = Math.ceil(L / PIECE); for (let i = 0; i < n; i++) { const p = at(z, z.rot, 0.05 * sin(time * 80 + i), (i / n) * L); put(S.thread, p.x, gy + 0.5 + 0.5 * q * q + 0.05 * q * sin(time * 95 + i * 2), p.z, z.rot, 0, 0, 1, 1 + q); } } return;
      case 'fall': { if (left > SAIL) return; const q = left / SAIL, w = sin(q * 9 + id); put(S.sail, z.x + 1.3 * q * w, gy + 0.3 + 7 * Math.sqrt(q), z.z + 0.6 * q * cos(q * 7 + id), id + q * 1.2, 0.35 * q * w, 0.3 * q * cos(q * 8), r * (0.62 + 0.26 * (1 - q)), r * (1.05 - 0.4 * (1 - q))); return; }
      case 'drop': { if (left < DROP) { const q = left / DROP; put(S.waxdrop, z.x, gy + 0.7 + 9 * q * (1.3 - 0.3 * q), z.z, id, 0, 0, 1.35 - 0.2 * q, 1.35 + 0.6 * q); } else if (this.rate(9)) this.kit.debris({ shape: 'drop', n: 1, x: z.x + (Math.random() - 0.5) * 1.2, y: 6, z: z.z + (Math.random() - 0.5) * 1.2, speed: 0.1, up: -4, gravity: 16, life: 0.8, size: [0.08, 0.16], color: WAXY[0], lo: WAXY[1] }); return; }
      case 'carpet': { // aufgerollt am Rand; erst kurz vor dem Schlag rollt er los
        const L = len(s), run = clamp1(1 - left / 0.42), a0 = this.enter(z, L), d = a0 + (L - 2 * a0) * run * run, g = outBack(z.t / 0.35), p = at(z, z.rot, 0, d), q = 1 - 0.4 * run, jit = left < 0.8 && !run ? 0.03 * sin(time * 60) : 0; put(S.carpet, p.x, gy + RUG * q * g, p.z, z.rot, d / RUG + jit, 0, q * g * ((r * 2) / 5.3), q * g); if (run > 0) { this.art('carpet', z.x, gy + 0.05, z.z, z.rot, s, 'plum', 0.92, d / L); for (let i = 0; i < 2; i++) if (this.rate(30)) { const o = at(z, z.rot, (Math.random() - 0.5) * r * 2, d); this.puff(o.x, o.z, 1, 0.4, 0.8, LOFT, 2, 1, z.rot); } } return; }
      case 'whip': { // der Stoff wickelt sich eng um ihn und bläht sich kurz vor dem Schlag
        const g = ease(z.t / 0.35), R = 2.6 - 1.1 * k + (left < 0.18 ? 0.3 * (1 - left / 0.18) : 0); for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU + time * 1.4 + k * 3.4; put(S.curtain, z.x + sin(q) * R, gy + 2.15 * (0.75 + 0.35 * k) * g, z.z + cos(q) * R, q + 0.9, 0.1 * sin(time * 9 + i), Math.PI, 1.1 * g, (0.75 + 0.35 * k) * g); } return; }
      case 'blind': if (left < 0.3 && this.rate(40)) { const a = z.rot + (Math.random() - 0.5) * 1.3; this.kit.debris({ shape: 'drop', n: 1, x: z.x + sin(a) * 1.6, y: 3, z: z.z + cos(a) * 1.6, dir: a, spread: 0.2, speed: [1, 3], up: [0, 2], life: 0.6, size: [0.1, 0.2], color: WAXY[0], lo: WAXY[1] }); } return;
      case 'grief': case 'gust': if (s.k === 'ring' && this.rate(22)) { const q = Math.random() * TAU, R = (s.r + s.inner) / 2; if (kind === 'grief') this.puff(z.x + sin(q) * R, z.z + cos(q) * R, 1, 0.3, 0.45, SORROW, 1, 0.8, q + H, 0.7); else this.lint(z.x + sin(q) * R, z.z + cos(q) * R, 1, 0.3, LINEN, 1.6, 0.8, 0.2, q); } return;
    }
  }
  private art(k: DawnArt, x: number, y: number, z: number, rot: number, s: Shape, pal: Parameters<DrawFloor>[6], a: number, level: number) { this.ground(x, y, z, rot, s, 'hunt', pal, a, level, false, DAWN_ART[k] + 0.5); }
  /** So weit hinter dem Anfang der Bahn beginnt die runde Arena; die Rolle liegt an ihrem Rand, nicht in der Wand */
  private enter(z: { x: number; z: number; rot: number }, L: number) { const c = this.arena; if (!c) return 0.6; const side = (c.x - z.x) * cos(z.rot) - (c.z - z.z) * sin(z.rot), h = c.r * c.r - side * side; return h <= 0 ? 0.6 : Math.min(L * 0.35, Math.max(0.6, L / 2 - Math.sqrt(h) + 0.4)); }
  /** Faden zwischen zwei Spulen: `g` = gespannt 0..1 von beiden Enden her, `drop` = fällt herab, `a` = Alter */
  private span(z: { x: number; z: number; rot: number; shape: Shape }, y: number, g: number, drop: number, a: number, id: number) {
    const { put, time } = this, L = len(z.shape), n = Math.max(1, Math.ceil(L / PIECE)), peg = outBack(g * 4) * (1 - drop); if (peg > 0.02) for (const e of [0.15, L - 0.15]) { const p = at(z, z.rot, 0, e); put(S.bobbin, p.x, y - 0.6 * drop, p.z, id, 0.12, 0, 1.05 * peg, 1.05 * peg); }
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, e = Math.min(t, 1 - t) * 2; if (e > g + 0.02) continue; const o = (i / n) * L, m = at(z, z.rot, 0, t * L), slack = this.lit(m.x, m.z), q = at(z, z.rot, slack ? 0 : 0.02 * sin(time * 40 + i * 1.7) * (0.4 + Math.exp(-a * 5) * 3), o); put(slack ? S.slack : S.thread, q.x, y + (slack ? /* nie tiefer: Das Bild des hellen Platzes deckt flache Körper zu */ 0.64 : 0.5 + 0.012 * sin(time * 47 + i)) * (1 - drop * drop), q.z, z.rot, 0, 0, 1, slack ? 0.5 : 1); }
  }

  /** Höhe und seitlicher Ausschlag des hochgerissenen Fadens an der Stelle t (0..1) */
  private lash(t: number, u: number, sd: number) { return 1.9 * sin(u * Math.PI) * (0.55 + 0.45 * sin(t * 19 + sd * 3 - u * 7)) * Math.min(1, Math.min(t, 1 - t) * 12); }
  private sway(t: number, u: number, a: number) { return 0.4 * sin(t * 23 + a * 16) * (1 - u) * Math.min(1, Math.min(t, 1 - t) * 12); }
  // ------------------------------------------------------------ Auslösen
  fire(v: HuntVis, kind: DawnForm) {
    const s = v.shape, { x, z, rot } = v, r = rad(s), { kit } = this;
    switch (kind) {
      case 'cloth': if (v.age < 0.12) { const m = s.k === 'rect' ? at(v, rot, 0, off(s) + s.l / 2) : at(v, rot, 0, 0); kit.emit({ sprite: SPR.smoke, n: 7, x: m.x, y: 0.25, z: m.z, r: s.k === 'rect' ? 1.6 : r, rim: true, speed: [0.8, 2.4], up: [0.2, 0.8], drag: 3, delay: [THROWN, THROWN + 0.05], life: [0.4, 0.7], size: [0.4, 0.75], grow: 1.5, color: LOFT[0], color2: PLUM[1], alpha: 0.8 }); } break;
      case 'dust': if (v.age < 0.12) this.puff(x, z, 8, r * 0.6, 0.75, ['#ece2ca', '#8f8574'], 2.2, 0.6); break;
      case 'pool': if (v.age < 0.12) { this.spot(x, z, r * 1.04, '#120a16', 3.6, 0.8); this.bits('drop', x, z, 14, 0.3, WAXY, 4.4, 5.4, undefined, r * 0.4); this.puff(x, z, 5, r * 0.5, 0.75, ['#b9a8c0', '#4a3a50'], 1.4, 2); } break;
      case 'tone': this.sparks(x, 0.8, z, 12, 7, 5); this.ring(x, z, r, '#ffd77a', 0.34, 0.2); this.ring(x, z, r * 0.62, '#fff0c0', 0.28, 0.2); kit.emit({ sprite: SPR.star, n: 1, x, y: 0.8, z, life: 0.16, size: 1.7, grow: 0.5, spin: 0, color: '#fff0c0', hdr: 2.1 }); break;
      case 'straw': this.star(x, z, r * 0.8, 6, v.seed, 1.6); this.bits('splinter', x, z, 18, 0.42, STRAW, 5.4, 6.4); this.lint(x, z, 16, r * 0.5, STRAW, 3.4, 3.4); this.puff(x, z, 7, r * 0.45, 0.8, ['#dcc58e', '#7a6238'], 3); this.bits('rock', x, z, 5, 0.16, EARTH, 3.4, 4); break;
      case 'lane': { const L = len(s); for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8, p = at(v, rot, (i % 2 ? 1 : -1) * r * 0.8, t * L); this.puff(p.x, p.z, 1, 0.3, 0.75, LOFT, 2.4, 0.8, rot + (i % 2 ? H : -H)); if (i % 2) this.lint(P.x, P.z, 2, 0.3, LINEN, 2, 2.4); } const m = at(v, rot, 0, L * 0.6); kit.ctx.shake(m.x, m.z, 0.14); break; }
      case 'snap': { const L = len(s), n = Math.min(12, Math.ceil(L / 2)); for (let i = 0; i < n; i++) { const p = at(v, rot, (hash(i, v.seed) - 0.5) * 0.7, ((i + 0.5) / n) * L); this.lint(p.x, p.z, 2, 0.3, LINEN, 2.2, 4, 0.5); if (i % 2) this.puff(P.x, P.z, 1, 0.3, 0.6, LOFT, 2.6); } break; }
      case 'fall': this.puff(x, z, 12, r * 0.85, 0.95, LOFT, 3.4, 0.7); this.lint(x, z, 7, r * 0.8, LINEN, 2.4, 2); this.spot(x, z, r, '#1c0c24', 1.1, 0.5); break;
      case 'gust': case 'grief': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2, n = Math.ceil(R * 2.2), g = kind === 'grief'; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + v.seed, px = x + sin(q) * R, pz = z + cos(q) * R; if (g) { this.puff(px, pz, 1, 0.4, 0.95, SORROW, 2, 2, q + 0.8); if (i % 2) kit.emit({ sprite: SPR.star, n: 1, x: px, y: 0.6, z: pz, r: 0.5, dir: q, spread: 0.5, speed: [0.6, 2.4], up: [1, 3], gravity: 3, life: [0.6, 1], size: [0.14, 0.32], color: '#eaf2ff', color2: '#6f86b8', hdr: 1.5, spin: 2 }); } else { this.puff(px, pz, 1, 0.3, 0.75, LOFT, 2.4, 0.7, q); if (i % 3 === 0) this.lint(px, pz, 2, 0.4, LINEN, 3, 2, 0.6, q); } } break; }
      case 'run': { const p = at(v, rot, 0, off(s) + len(s) / 2); this.bits('drop', p.x, p.z, 6, 0.28, WAXY, 3.4, 6, undefined, r * 0.7); this.spot(P.x, P.z, r * 0.95, '#120a16', 1.7, 0.85); if (v.id % 2) this.puff(P.x, P.z, 1, 0.5, 0.65, ['#a896b0', '#3a2a40'], 1.2, 2); break; }
      case 'drop': this.spot(x, z, r, '#120a16', 2.2, 0.9); for (let i = 0; i < 5; i++) { const q = i * 1.257 + v.seed; this.spot(x + sin(q) * r * 0.82, z + cos(q) * r * 0.82, r * 0.24, '#120a16', 2, 0.9); } this.bits('drop', x, z, 16, 0.32, WAXY, 5, 7); this.puff(x, z, 5, r * 0.5, 0.8, ['#a896b0', '#3a2a40'], 1.8, 2.4); kit.ctx.shake(x, z, 0.16); break;
      case 'carpet': { const L = len(s), a0 = this.enter(v, L), n = 10; for (let i = 0; i < n; i++) { const t = a0 + ((i + 0.5) / n) * (L - 2 * a0), e = i % 2 ? 1 : -1, p = at(v, rot, e * r * 0.9, t); this.puff(p.x, p.z, 2, 0.6, 1.1, LOFT, 3, 1.2, rot + e * H); if (i % 3 === 0) this.lint(P.x, P.z, 2, 0.5, BRASS, 2, 2.4); } const m = at(v, rot, 0, L / 2); kit.ctx.shake(m.x, m.z, 0.2); break; }
      case 'keys': this.star(x, z, r * 0.8, 7, v.seed, 1.8); this.sparks(x, 0.3, z, 18, 9, 6); this.puff(x, z, 9, r * 0.5, 0.85, LOFT, 4); this.bits('rock', x, z, 7, 0.18, EARTH, r * 2, 5); this.ring(x, z, r, '#ffd77a', 0.36, 0.3); kit.emit({ sprite: SPR.impact, n: 1, x, y: 0.4, z, life: 0.14, size: r * 1.2, grow: 1.3, color: '#ffe9b0', hdr: 1.7 }); kit.ctx.shake(x, z, 0.22); break;
      case 'pull': break;
      case 'whip': for (let i = 0; i < 14; i++) { const q = (i / 14) * TAU + v.seed; this.puff(x + sin(q) * r * 0.7, z + cos(q) * r * 0.7, 1, 0.3, 1, ['#8a6a92', '#2a1630'], 5, 0.8, q); if (i % 2) this.bits('slab', x + sin(q) * r * 0.5, z + cos(q) * r * 0.5, 1, 0.26, PLUM, 5, 4, q, 0.3, 1); else this.lint(x + sin(q) * r * 0.6, z + cos(q) * r * 0.6, 2, 0.4, BRASS, 4, 2.4, 0.8, q); } kit.ctx.shake(x, z, 0.3); kit.ctx.shock(x, z, 0.35); break;
      case 'blind': { const arc = s.k === 'cone' ? s.arc : 1.5, side = v.id % 2 ? 1 : -1; kit.slash(x, 1, z, rot, r * 0.94, arc, '#ffd58a', 0.24, { side, tilt: 0.1 * side, width: 0.34, hdr: 1.6 }); kit.slash(x, 0.8, z, rot, r * 0.78, arc * 0.95, '#4a3054', 0.28, { side, tilt: 0.1 * side, width: 0.2, hdr: 1 }); for (let i = 0; i < 6; i++) { const q = rot + ((i + 0.5) / 6 - 0.5) * arc, d = r * (0.62 + 0.3 * hash(i, v.seed)); this.puff(x + sin(q) * d, z + cos(q) * d, 1, 0.2, 0.7, LOFT, 2.6, 0.6, q); this.bits('drop', x + sin(q) * d * 0.7, z + cos(q) * d * 0.7, 2, 0.26, WAXY, 6, 3, q, 0.2, 1.2); this.spot(x + sin(q) * d, z + cos(q) * d, 0.42, '#120a16', 1.4, 0.85); } this.sparks(x + sin(rot) * r * 0.7, 1.4, z + cos(rot) * r * 0.7, 9, 7, 3, rot); break; }
    }
  }

  // ------------------------------------------------------------ Dauer
  /** Je Zehntelsekunde ein Stoß */
  stream(v: HuntVis, kind: DawnForm) {
    const { kit } = this, s = v.shape, r = rad(s), q = Math.random() * TAU, d = r * Math.sqrt(Math.random()) * 0.92;
    switch (kind) {
      case 'shade': this.puff(v.x + sin(q) * r * 0.95, v.z + cos(q) * r * 0.95, 1, 0.1, 0.45, ['#6a4a76', '#1c0c24'], 1.6, 0.5, q + Math.PI, 0.7); return;
      case 'dust': kit.emit({ sprite: SPR.ash, n: 1, x: v.x + sin(q) * d, y: 1.7, z: v.z + cos(q) * d, up: [-1.2, -0.6], speed: [0.1, 0.5], life: [0.8, 1.3], size: [0.08, 0.17], color: '#f4ead0', color2: '#a89c84', hdr: 1.2, spin: 2 }); if (Math.random() < 0.5) kit.emit({ sprite: SPR.star, n: 1, x: v.x + sin(q) * d, y: 0.3 + Math.random() * 0.9, z: v.z + cos(q) * d, life: 0.3, size: 0.32, grow: 0.4, spin: 0, color: '#fff4d4', hdr: 1.8 }); return;
      case 'pool': if (v.left > 0.35 && Math.random() < 0.6) kit.emit({ sprite: SPR.bubble, n: 1, x: v.x + sin(q) * d * 0.8, y: 0.12, z: v.z + cos(q) * d * 0.8, up: [0.1, 0.3], life: [0.3, 0.5], size: [0.2, 0.42], grow: 1.5, color: '#8d6a9c', color2: '#1d1222' }); if (Math.random() < 0.25) this.puff(v.x + sin(q) * d, v.z + cos(q) * d, 1, 0.2, 0.5, ['#a896b0', '#3a2a40'], 0.4, 1.4, undefined, 0.55); return;
      case 'thread': if (Math.random() < 0.2) { const p = at(v, v.rot, 0, Math.random() * len(s)); if (this.lit(p.x, p.z)) this.lint(P.x, P.z, 1, 0.1, ['#ffe3a0', '#c08a3a'], 0.4, 0.6, 0.5); } return;
      case 'pull': for (let i = 0; i < 2; i++) { const a = q + i * 3; kit.emit({ sprite: SPR.leaf, n: 1, x: v.x + sin(a) * r * 0.9, y: 0.5, z: v.z + cos(a) * r * 0.9, dir: a + Math.PI, spread: 0.1, speed: [6, 9], up: [0, 0.8], life: [0.6, 0.9], size: [0.16, 0.3], color: i ? BRASS[0] : PLUM[0], color2: PLUM[1], spin: 3 }); } return;
    }
  }
  /** Fortschritt und Art des Bodenbilds in den Eintrag schreiben (Plätze wie in zonesGround.ts: 8 Deckung, 11 Fortschritt, 14 Zufall) */
  paint(v: HuntVis, kind: DawnForm, G: Float32Array, o: number) {
    const a = ART[kind]; if (!a) return; G[o + 14] = DAWN_ART[a] + 0.02 + 0.96 * frac(v.seed); if (kind === 'cloth') G[o + 8] = G[o + 8]! * clamp1((v.age - THROWN + 0.08) * 8);
    G[o + 11] = kind === 'shade' ? 1 - v.left : kind === 'candles' ? clamp1(v.progress) : kind === 'bell' ? (v.age % RING_GAP) / RING_GAP : kind === 'lane' || kind === 'carpet' ? 1 : v.left;
  }
  /** `env` = Ausklang 1..0 */
  draw(v: HuntVis, kind: DawnForm, env: number) {
    const s = v.shape, a = v.age, r = rad(s), rot = v.rot, { put, up, time } = this, sink = Math.min(1, env * 2.6), sd = v.seed, dying = v.out >= 0;
    switch (kind) {
      case 'shade': { // Stoffzungen kriechen vom Rand zur Mitte; wird er gestört, schnellen sie zurück
        const p = 1 - v.left, back = dying && p < 0.96 ? 1 - env : 0, n = 9; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, g = outBack((a - i * 0.012) / 0.2) * Math.min(1, env * 3), d = r * (1.02 - 0.42 * p) + back * 1.6; put(S.drape, v.x + sin(q) * d, v.y + 0.02 + back * 0.5, v.z + cos(q) * d, q + Math.PI + 0.12 * sin(time * 5 + i), 0.06 * sin(time * 9 + i * 2), 0, (0.62 + 0.38 * p) * g, (0.7 + 0.25 * sin(time * 8 + i * 1.7)) * g); } return; }
      case 'cloth': { // fällt aus der Luft auf den Boden und legt sich in Falten
        const t = a - THROWN; if (t < 0) return; const g = outBack(t / 0.18), h = 1 + 1.6 * Math.exp(-t * 9) * cos(t * 26), k = Math.min(1, env * 4); if (s.k === 'rect') put(S.pall, v.x + sin(rot) * off(s), v.y + 0.02, v.z + cos(rot) * off(s), rot, 0, 0, g * ((s.w / 4) * k), h * k); else put(S.spread, v.x, v.y + 0.02, v.z, sd, 0, 0, r * g * k, r * h * k); return; }
      case 'candles': { // sechs Kerzen schweben um ihn; je heller der Raum, desto mehr sind aus
        const lit = Math.ceil(clamp1(v.progress) * CANDLES - 1e-3), k = Math.min(1, a * 4) * sink; if (k < 0.02) return; for (let i = 0; i < CANDLES; i++) { const q = (i / CANDLES) * TAU + time * 0.35, x = v.x + sin(q) * r * 0.92, z = v.z + cos(q) * r * 0.92, y = v.y + 0.35 + 0.1 * sin(time * 1.7 + i * 2.1), on = i < lit; put(S.candle, x, y, z, i * 2, on ? 0 : 0.22, 0.05 * sin(time * 1.3 + i), 1.25 * k, 1.25 * k); if (on) { up(UPRIGHT.flame, x, y + 0.86, z, 0.6, 0.95 * k, hash(i, 3), 0.95 * k, palIndex('gloom'), 0, 0, 1.2); } else if (this.rate(2.4)) this.kit.emit({ sprite: SPR.smoke, n: 1, x, y: y + 1, z, up: [0.6, 1.2], life: [0.6, 1], size: [0.18, 0.32], grow: 2, color: '#b9b0c0', color2: '#4a4252', alpha: 0.6 }); } return; }
      case 'dust': { for (let i = 0; i < 5; i++) { const ph = frac(time * 0.3 + hash(i, sd)), q = i * 1.257 + sd + time * 0.3, d = r * 0.55, x = v.x + sin(q) * d, z = v.z + cos(q) * d, thin = this.kit.forms?.crowded(x, z, 1) ? 0.3 : 1; up(FORM.swath, x, v.y + 1.1 - 0.9 * ph, z, 1.7, 0.7, hash(i, 9), Math.min(1, a * 4) * env * 0.85 * thin, palIndex('linen'), 0.05 + 0.75 * ph, 0, 1); } return; }
      case 'pool': { // Blasen heben sich zäh; gegen Ende bleiben sie als Buckel stehen
        const hard = clamp1((0.5 - v.left) * 3); for (let i = 0; i < 6; i++) { const q = i * 2.4 + sd, d = r * 0.74 * Math.sqrt((i + 0.5) / 6), ph = hard > 0 ? 0.5 : frac(time * 0.45 + hash(i, sd)), b = sin(ph * Math.PI) * (0.35 + 0.3 * hash(i, 4)) * outBack(a / 0.2) * sink; if (b > 0.03) put(S.waxclump, v.x + sin(q) * d, v.y - 0.12, v.z + cos(q) * d, q, 0, 0, 0.55 + 0.25 * hash(i, 5), b); } return; }
      case 'bell': { // zwei enge Klangringe springen am Brett auf; bis zum Rand läuft der Ring aus dem Ereignis `house_bell`
        const ph = (a % RING_GAP) / RING_GAP, k = Math.min(1, a * 5) * sink; if (ph < 0.45) for (let i = 0; i < 2; i++) { const d = (0.7 + 2.2 * ph - i * 0.25) * k; put(S.hoop, v.x, v.y + 0.7 + 0.5 * i + 0.4 * ph, v.z, i, 0.05 * sin(time * 60 + i), 0.04, d, 0.7); } return; }
      case 'tone': { const n = 9, k = Math.min(1, env * 2); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, d = 0.3 + (r - 0.35) * clamp1(a / 0.24) * (0.72 + 0.28 * hash(i, sd)), h = 1.5 * clamp1(a / 0.24) * (1 - clamp1(a / 0.55)) * hash(i, 6); put(S.chime, v.x + sin(q) * d, v.y + 0.1 + h, v.z + cos(q) * d, q, a * 9 * (hash(i, 2) - 0.4), a * 5 * (hash(i, 8) - 0.5), (0.65 + 0.5 * hash(i, 5)) * k, 1.4 * k); } return; }
      case 'straw': { const g = outBack(a / 0.13), hop = 0.4 * Math.max(0, sin(clamp1(a / 0.3) * Math.PI)); put(S.litter, v.x, v.y - (1 - sink) * 0.4, v.z, sd * 3, 0, 0, r * 0.95 * g, (1.5 - 0.6 * clamp1(a * 3)) * g); put(S.sheaf, v.x, v.y + 0.22 + hop - (1 - sink) * 0.8, v.z, sd * 2, 0.12, 0.3 * a, 1.1, 1.25); if (a < 0.28) for (let i = 0; i < 6; i++) { const q = i * 1.047 + sd; up(FORM.crest, v.x + sin(q) * (r * 0.6 + a * 2), v.y, v.z + cos(q) * (r * 0.6 + a * 2), 1.4, 0.65 * outBack(a / 0.07), hash(i, 4), 1 - a / 0.28, palIndex('dust'), a / 0.28, q, 1); } return; }
      case 'lane': { // der Schlag läuft als Falte die Bahn entlang
        const L = len(s), n = 7; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = (a - t * 0.16) / 0.34; if (u <= 0 || u >= 1) continue; const h = sin(u * Math.PI), p = at(v, rot, 0, t * L - 0.3); put(S.billow, p.x, v.y, p.z, rot, -0.35 + 1.5 * u, 0, (r * 2) / 1.24, 1.25 * h); } return; }
      case 'thread': this.span(v, v.y, 1, dying ? 1 - env : 0, a, v.id % 97); return;
      case 'snap': { // ein einziger Faden schlägt als Welle hoch: Jedes Stück beginnt, wo das vorige endet
        const L = len(s), n = Math.ceil(L / PIECE), u = clamp1(a / 0.46); if (u >= 1) return; let y0 = this.lash(0, u, sd), x0 = this.sway(0, u, a); for (let i = 0; i < n; i++) { const t = (i + 1) / n, y1 = this.lash(t, u, sd), x1 = this.sway(t, u, a), l = L / n, p = at(v, rot, x0, (i / n) * L); put(S.thread, p.x, v.y + 0.2 + y0, p.z, rot + Math.atan2(x1 - x0, l), -Math.atan2(y1 - y0, l), 0, Math.hypot(l, y1 - y0) / PIECE, 1.5); y0 = y1; x0 = x1; } return; }
      case 'fall': { const h = 1 + 2.2 * Math.exp(-a * 8) * Math.max(0, cos(a * 14)), k = Math.min(1, env * 3.4); put(S.spread, v.x, v.y + 0.03, v.z, sd, 0.02 * sin(a * 30), 0, r * 0.98 * (0.86 + 0.14 * outBack(a / 0.12)), r * 1.25 * h * k); return; }
      case 'gust': { if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2, n = Math.min(34, Math.ceil((R * TAU) / 1.35)), k = ((R * TAU) / n / 1.24) * 1.12; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, t = a - 0.04 * hash(i, sd), o = outBack(t / 0.1), f = ease((t - 0.12) / 0.34); if (t <= 0 || f >= 1) continue; put(S.billow, v.x + sin(q) * (R - 0.75 + 0.5 * f), v.y, v.z + cos(q) * (R - 0.75 + 0.5 * f), q + 0.1 * sin(i * 2), -0.5 * (1 - o) + 1.35 * f, 0, k, 1.45 * o * (1 - 0.35 * f)); } return; }
      case 'run': { const o = off(s) + len(s) / 2; for (let i = 0; i < 2; i++) { const g = outBack((a - i * 0.03) / 0.12) * Math.min(1, env * 2), p = at(v, rot, (i - 0.5) * r * 1.05, o + 0.2 * (hash(i, sd) - 0.5)); if (g > 0.02) put(S.waxclump, p.x, v.y - 0.05, p.z, rot + (hash(i + 3, sd) - 0.5) * 1.4, 0, 0, 0.95 + 0.2 * hash(i, sd + 1), (1 + 0.5 * hash(i, sd + 2)) * g); } return; }
      case 'drop': { const g = outBack(a / 0.12), f = ease((a - 0.22) / 0.42); put(S.waxcrown, v.x, v.y - 0.05, v.z, sd * 5, 0, 0, r * (0.62 + 0.34 * clamp1(a / 0.2)), r * 0.92 * g * (1 - 0.92 * f)); if (a < 0.4) put(S.waxdrop, v.x, v.y + 0.2 + 1.5 * sin(clamp1(a / 0.4) * Math.PI), v.z, sd, 0, 0, 0.55, 0.7); return; }
      case 'carpet': { const L = len(s), a0 = this.enter(v, L), n = 6, l = (L - 2 * a0) / n, w = (r * 2) / 5.3; for (let i = 0; i < n; i++) { const u = (a - i * 0.03) / 0.36; if (u <= 0 || u >= 1) continue; const p = at(v, rot, 0, a0 + (i + 0.3 + 0.7 * u) * l); put(S.hump, p.x, v.y + 0.02, p.z, rot, 0, 0, w, 1.5 * sin(u * Math.PI)); } return; }
      case 'keys': { const h = 0.55 * Math.max(0, sin(clamp1(a / 0.26) * Math.PI)); put(S.keys, v.x, v.y + 0.04 + h - (1 - sink) * 0.4, v.z, sd * 3 + a * 2, 0.5 * h, 0.4 * h, 1.35 * (0.6 + 0.4 * outBack(a / 0.1)), 1.35); for (let i = 0; i < 7; i++) { const q = sd + i * 0.898, o = outBack((a - 0.012 * i) / 0.1); put(S.slab, v.x + sin(q) * r * 0.55, v.y - (1 - sink) * 0.8, v.z + cos(q) * r * 0.55, q, -(0.4 + 0.3 * hash(i, sd)) * o, 0.2 * (hash(i, 2) - 0.5), 0.75 + 0.25 * hash(i, 4), 0.9); } return; }
      case 'pull': { // Bahnen gleiten zu ihm hin, die Spitzen voran
        const n = 16, k = Math.min(1, a * 6) * Math.min(1, env * 2); for (let i = 0; i < n; i++) { const ph = frac(time * 0.95 + hash(i, 3)), q = (i / n) * TAU + 0.14 * sin(i * 5), d = r - 0.8 - (r - 3) * ph, g = k * Math.min(1, ph * 6) * Math.min(1, (1 - ph) * 5); if (g > 0.02) put(S.drape, v.x + sin(q) * d, v.y + 0.03, v.z + cos(q) * d, q + Math.PI + 0.2 * sin(time * 6 + i), 0, 0, 1.35 * g, (1.2 + 0.5 * sin(time * 11 + i * 2)) * g); } return; }
      case 'whip': { const go = 1 - (1 - clamp1(a / 0.2)) ** 2, f = ease((a - 0.1) / 0.35), k = Math.min(1, env * 2.2); for (let i = 0; i < 13; i++) { const q = (i / 13) * TAU + sd, d = 1.2 + (r - 2.5) * go; put(S.curtain, v.x + sin(q) * d, v.y + 0.35 * (1 - f), v.z + cos(q) * d, q + 0.5 * (1 - go), 0.25 + 1.2 * f, 0, 1.15 * k, 1.1 * k); } return; }
      case 'blind': { const arc = s.k === 'cone' ? s.arc : 1.5; for (let i = 0; i < 5; i++) { const q = rot + ((i + 0.5) / 5 - 0.5) * arc * 0.9, d = r * (0.6 + 0.28 * hash(i, sd)), g = outBack((a - i * 0.02) / 0.12) * Math.min(1, env * 2); if (g > 0.02) put(S.waxclump, v.x + sin(q) * d, v.y - 0.05, v.z + cos(q) * d, q, 0.2, 0, 0.75, 0.75 * g); } return; }
      case 'grief': { // Schneewehen stäuben auf, alle zum Betrachter gedreht, damit der Ring rundum geschlossen bleibt
        if (s.k !== 'ring') return; const R = (s.r + s.inner) / 2, n = Math.min(32, Math.ceil(R * 2.8)), w = ((R * TAU) / n) * 1.6, c = palIndex('sorrow'); for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, t = a - 0.07 * hash(i, sd); if (t <= 0) continue; const d = R - 0.45 + t * 1.2; up(FORM.crest, v.x + sin(q) * d, v.y, v.z + cos(q) * d, w, (1 + 0.8 * hash(i + 2, sd)) * outBack(t / 0.11), hash(i, 4), Math.min(1, env * 3), c, Math.min(1, t / 0.66), Math.PI / 4, 1); if (i % 3 === 0) up(FORM.swath, v.x + sin(q) * (d + 0.3), v.y + 0.9 + t * 1.6, v.z + cos(q) * (d + 0.3), 2.4, 0.8, hash(i, 7), Math.min(1, env * 2) * 0.8, c, 0.1 + t, 0, 1); } return; }
    }
  }
}
