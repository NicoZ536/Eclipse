/**
 * Körper der Frostkrone-Zonen: fallender Zapfen, Eisnadeln, aufbrechendes Eis, Eisfaden, Dachlawine, Schaufelladung, Haufen, wandernder Hügel, leerer Schlitten,
 * Feuerkranz der Laterne, Linns Laterne. Alles richtet sich nach Ort, Alter und Zufall der Zone; hier wird je Bild nichts angelegt.
 */
import type { Shape, Zone } from '../../contracts/sim';
import type { DrawForm, DrawSolid } from './forms';
import { SPR, type FxKit } from './types';
import { palIndex } from './zonesGl';
import type { FormVis } from './zonesForms';
import type { FrostForm, ZoneLook } from './zonesLooks';
import { ZONE_SOLID } from './zonesModels';
import { FORM, UPRIGHT } from './zonesUpright';

/** Stoffe: Schnee und Eis je mit blauvioletter Schattenseite */
export const SNOW = '#eef4fb', SNOW_LO = '#7d8cbe', ICE = '#b4e2fa', ICE_LO = '#35659f', DEEP = '#38457c';
const TAU = Math.PI * 2, frac = (n: number) => n - Math.floor(n), hash = (a: number, b: number) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const outBack = (t: number) => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + t * t * (2.7 * t + 1.7); }, clamp1 = (t: number) => Math.min(1, Math.max(0, t));
const P = { x: 0, z: 0 };
/** Punkt quer/längs in der Drehung `rot`; gilt bis zum nächsten Aufruf */
function at(o: { x: number; z: number }, rot: number, side: number, on: number) { const s = Math.sin(rot), c = Math.cos(rot); P.x = o.x + c * side + s * on; P.z = o.z - s * side + c * on; return P; }
const len = (s: Shape) => (s.k === 'rect' ? s.l : s.r * 2), wide = (s: Shape) => (s.k === 'rect' ? s.w : s.r * 2), rad = (s: Shape) => (s.k === 'rect' ? s.w / 2 : s.r), off = (s: Shape) => (s.k === 'rect' ? s.offset ?? 0 : 0);
/** Größe des Zapfens je Halbmesser der Fläche */
const HANG = 0.6, /** Fallzeit */ DROP = 0.32, /** so lange braucht der Schlitten für die Bahn */ RUN = 0.46, /** Lauf der Lawine */ SLIDE = 0.4, /** Richtung zur Kamera, die sich nie dreht */ TO_EYE = Math.PI / 4;

/** Vor dem Scharfwerden: was fällt, gespannt wird oder anrollt. Der rote Grund darunter bleibt frei. */
export function preFrost(z: Zone, kind: FrostForm, gy: number, time: number, kit: FxKit, up: DrawForm, put: DrawSolid) {
  const left = z.arm - z.t, s = z.shape, id = z.id % 97;
  switch (kind) {
    case 'icicle': { if (left > DROP) return; const k = 1 - left / DROP, S = rad(s) * HANG; put(ZONE_SOLID.icicle, z.x, gy + 9.5 * (1 - k * k), z.z, hash(id, 1) * TAU, 0.06, 0.04, S, S * 1.1); return; }
    case 'spires': { const k = z.t / z.arm; if (k < 0.45) return; put(ZONE_SOLID.spire, z.x, gy - 0.05, z.z, hash(id, 1) * TAU, 0, 0.03 * Math.sin(time * 60), 0.3, 0.32 * (k - 0.45)); return; }
    case 'thread': { // Von beiden Enden zur Mitte gespannt, dann zittert er
      const L = len(s), g = clamp1(z.t / (z.arm * 0.4)), y = gy + 0.42 + (g >= 1 ? 0.03 * Math.sin(time * 55 + z.id) : 0), a = at(z, z.rot, 0, off(s)), x0 = a.x, z0 = a.z, b = at(z, z.rot, 0, off(s) + L), x1 = b.x, z1 = b.z, q = g * 0.5; const peg = outBack(z.t / 0.16); put(ZONE_SOLID.spikeB, x0, gy - 0.04, z0, z.rot, 0.1, 0, 0.62 * peg, 0.75 * peg); put(ZONE_SOLID.spikeB, x1, gy - 0.04, z1, z.rot + 3, 0.1, 0, 0.62 * peg, 0.75 * peg);
      if (g >= 1) kit.link(x0, y, z0, x1, y, z1, '#5aa6e0', 0.045, 0.3); else { kit.link(x0, y, z0, x0 + (x1 - x0) * q, y, z0 + (z1 - z0) * q, '#5aa6e0', 0.045, 0.3); kit.link(x1, y, z1, x1 + (x0 - x1) * q, y, z1 + (z0 - z1) * q, '#5aa6e0', 0.045, 0.6); } return; }
    case 'apple': { const k = z.t / z.arm; put(ZONE_SOLID.apple, z.x, gy + 2.6 * (1 - k * k), z.z, id, k * 3, 0.3, 1, 1); return; }
    case 'slide': { if (left > 0.6) return; // Der Schnee am First löst sich: ein Wulst schwillt am Anfang der Bahn
      const k = 1 - left / 0.6, w = wide(s); for (let i = 0; i < 2; i++) { const p = at(z, z.rot, (i - 0.5) * w * 0.48, 0.3 + 0.8 * k * k); up(FORM.crest, p.x, gy, p.z, w * 0.72, 1.7 * k, hash(id, i), 1, palIndex('snow'), 0.1, TO_EYE, 1); } return; }
    case 'sledge': { if (left > 0.75) return; const k = 1 - left / 0.75, p = at(z, z.rot, 0.03 * Math.sin(time * 40), -0.9 + 0.7 * k * k); put(ZONE_SOLID.sledge, p.x, gy - (1 - outBack(k * 1.6)) * 1.1, p.z, z.rot, -0.05 * k, 0.03 * Math.sin(time * 34), 1.3, 1.3); return; }
  }
}

/** Augenblick des Auslösens: Splitter, Brocken, Schneestaub und Spuren am Boden */
export function fireFrost(kit: FxKit, v: FormVis, kind: FrostForm) {
  const s = v.shape, { x, z, rot } = v, r = rad(s);
  const ice = (px: number, pz: number, n: number, speed: number, up: number, size: number) => kit.debris({ shape: 'crystal', n, x: px, y: 0.3, z: pz, r: 0.25, speed: [speed * 0.4, speed], up: [up * 0.4, up], life: [0.6, 1], size: [size * 0.5, size], color: ICE, lo: ICE_LO });
  const clods = (px: number, pz: number, n: number, speed: number, up: number, size: number, dir?: number, spread = 0.6) => kit.debris({ shape: 'rock', n, x: px, y: 0.3, z: pz, r: 0.4, dir, spread, speed: [speed * 0.4, speed], up: [up * 0.4, up], life: [0.6, 1.05], size: [size * 0.5, size], color: SNOW, lo: SNOW_LO });
  const puff = (px: number, pz: number, n: number, pr: number, size: number, dir?: number) => kit.emit({ sprite: SPR.smoke, n, x: px, y: 0.3, z: pz, r: pr, rim: true, dir, spread: 0.8, speed: [0.8, 2.4], up: [0.2, 0.9], drag: 3, life: [0.45, 0.8], size: [size * 0.6, size], grow: 1.6, color: SNOW, color2: SNOW_LO, alpha: 0.85 });
  const crack = (px: number, pz: number, L: number, dir: number, form: number, life: number, color = DEEP) => kit.decal({ sprite: SPR.fissure, x: px, z: pz, r: L / 2, rot: -dir, form, color, life, from: 0.7, alpha: 0.9 });
  switch (kind) {
    case 'icicle': ice(x, z, 9, 4.5, 5, 0.2); puff(x, z, 6, r * 0.4, 0.7); for (let i = 0; i < 4; i++) { const a = i * 1.6 + v.seed; crack(x + Math.sin(a) * r * 0.5, z + Math.cos(a) * r * 0.5, r * 0.95, a, 0.13, 1.5); } kit.ctx.shake(x, z, 0.12); break;
    case 'spires': ice(x, z, 4, 2.6, 4, 0.15); puff(x, z, 3, r * 0.5, 0.55); break;
    case 'thread': { const L = len(s), o = off(s); for (let i = 0; i < 4; i++) { const p = at(v, rot, 0, o + ((i + 0.5) / 4) * L); ice(p.x, p.z, 2, 2.4, 3.4, 0.14); } const m = at(v, rot, 0, o + L / 2); crack(m.x, m.z, L, rot, 0.035, 1); kit.lance(at(v, rot, 0, o).x, 0.45, P.z, rot, L, 0.14, '#7cc4f4', 0.2, 1.4); break; }
    case 'floe': { const m = at(v, rot, 0, off(s) + len(s) / 2); ice(m.x, m.z, 3, 2.2, 4.4, 0.17); crack(m.x, m.z, 2, rot, 0.26, 2.1); crack(m.x + (v.seed % 1 - 0.5) * 0.7, m.z, wide(s) * 0.95, rot + 1.3, 0.12, 1.7); if (v.seed % 1 > 0.5) puff(m.x, m.z, 2, 0.5, 0.6); break; }
    case 'slide': { const L = len(s), n = Math.max(4, Math.round(L / 3.4)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(v, rot, (hash(i, v.seed) - 0.5) * wide(s) * 0.6, off(s) + t * L), px = p.x, pz = p.z; kit.decal({ sprite: SPR.splat, x: px, z: pz, r: 1.5, color: SNOW_LO, life: 1.6 + 0.5 * hash(i, 3), alpha: 0.5, from: 0.5 }); kit.debris({ shape: 'rock', n: 3, x: px, y: 0.4, z: pz, r: 0.9, dir: rot, spread: 0.7, delay: t * SLIDE, speed: [3, 8], up: [2, 6], life: [0.6, 1], size: [0.12, 0.34], color: SNOW, lo: SNOW_LO }); kit.emit({ sprite: SPR.smoke, n: 3, x: px, y: 0.8, z: pz, r: 1.1, dir: rot, spread: 0.6, delay: t * SLIDE + 0.06, speed: [1, 4], up: [0.6, 2], drag: 2, life: [0.5, 0.9], size: [0.8, 1.5], grow: 1.5, color: SNOW, color2: SNOW_LO, alpha: 0.75 }); } const m = at(v, rot, 0, L / 2); kit.ctx.shake(m.x, m.z, 0.5); break; }
    case 'dump': clods(x, z, 12, 4.6, 5.5, 0.3); puff(x, z, 9, r * 0.5, 1); kit.decal({ sprite: SPR.splat, x, z, r: r * 1.05, color: SNOW_LO, life: 1.6, alpha: 0.6, from: 0.5 }); kit.ctx.shake(x, z, 0.2); break;
    case 'heap': puff(x, z, 3, r * 0.7, 0.6); break;
    case 'mound': clods(x, z, 6, 2.4, 3.4, 0.24); puff(x, z, 5, 0.9, 0.7); break;
    case 'sledge': { const L = len(s), o = off(s), n = Math.max(4, Math.round(L / 3)); for (const q of [-1, 1]) { const m = at(v, rot, q * 0.6, o + L / 2); crack(m.x, m.z, L, rot, 0.016, 2.6); } for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(v, rot, 0, o + t * L), px = p.x, pz = p.z; for (const q of [-1, 1]) kit.debris({ shape: 'rock', n: 2, x: px, y: 0.2, z: pz, r: 0.5, dir: rot + q * 1.1, spread: 0.4, delay: t * RUN, speed: [3, 7], up: [2, 5], life: [0.5, 0.9], size: [0.1, 0.24], color: SNOW, lo: SNOW_LO }); kit.emit({ sprite: SPR.smoke, n: 2, x: px, y: 0.35, z: pz, r: 0.8, delay: t * RUN + 0.05, up: [0.4, 1.2], drag: 2, life: [0.5, 0.9], size: [0.7, 1.2], grow: 1.6, color: SNOW, color2: SNOW_LO, alpha: 0.8 }); } const m = at(v, rot, 0, L / 2); kit.ctx.shake(m.x, m.z, 0.35); break; }
    case 'blaze': { if (s.k !== 'ring') break; const R = (s.r + s.inner) / 2; kit.emit({ sprite: SPR.streak, n: 26, x, y: 0.5, z, r: R, rim: true, speed: [1, 5], up: [2, 6], gravity: 6, drag: 1, life: [0.45, 0.9], size: [0.16, 0.34], stretch: 1.3, color: '#ffd36a', color2: '#ff6a14', hdr: 2.2 }); kit.decal({ sprite: SPR.splat, x, z, r: s.r, color: '#3a2a34', life: 1.4, alpha: 0.4, from: 0.6 }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + v.seed; kit.emit({ sprite: SPR.smoke, n: 2, x: x + Math.sin(a) * R, y: 0.5, z: z + Math.cos(a) * R, r: 0.8, delay: [0.1, 0.25], up: [1.2, 2.6], drag: 1, life: [0.6, 1], size: [0.6, 1.1], grow: 1.6, color: '#e6e8f0', color2: SNOW_LO, alpha: 0.7 }); } break; } // Schnee am Boden verdampft
    case 'lantern': kit.emit({ sprite: SPR.streak, n: 12, x, y: 0.5, z, r: 0.2, speed: [0.5, 2], up: [1.4, 3.4], gravity: 2, life: [0.5, 1], size: [0.12, 0.24], stretch: 1.2, color: '#ffd36a', color2: '#ff8a2a', hdr: 2.2 }); puff(x, z, 4, 0.4, 0.5); break;
    case 'apple': kit.emit({ sprite: SPR.leaf, n: 5, x, y: 0.2, z, r: 0.3, speed: [0.6, 1.6], up: [0.8, 2], gravity: 3, life: [0.4, 0.7], size: [0.18, 0.3], color: '#a9c47a', color2: '#4c6a34' }); break;
  }
}

/** Dauerstrom des wandernden Hügels: aufgeworfene Klumpen, Furche und Schneestaub hinter ihm */
export function streamFrost(kit: FxKit, v: FormVis, kind: FrostForm) {
  if (kind === 'mound') { const b = at(v, v.rot, 0, -0.9), bx = b.x, bz = b.z; kit.debris({ shape: 'rock', n: 2, x: v.x, y: 0.5, z: v.z, r: 0.5, dir: v.rot + Math.PI, spread: 1.2, speed: [0.8, 2.6], up: [1.4, 3.4], life: [0.5, 0.8], size: [0.09, 0.2], color: SNOW, lo: SNOW_LO }); kit.decal({ sprite: SPR.splat, x: bx, z: bz, r: 0.75, color: SNOW_LO, life: 1.8, alpha: 0.65, from: 0.8 }); kit.decal({ sprite: SPR.fissure, x: bx, z: bz, r: 0.7, rot: -v.rot, form: 0.24, color: DEEP, life: 1.5, alpha: 0.8, from: 1 }); kit.emit({ sprite: SPR.smoke, n: 1, x: bx, y: 0.3, z: bz, r: 0.6, up: [0.3, 0.8], life: [0.4, 0.7], size: [0.5, 0.8], grow: 1.5, color: SNOW, color2: SNOW_LO, alpha: 0.8 }); }
  else if (kind === 'lantern') kit.emit({ sprite: SPR.streak, n: 1, x: v.x, y: 0.7, z: v.z, r: 0.12, speed: [0.1, 0.4], up: [0.7, 1.5], life: [0.6, 1.1], size: [0.07, 0.13], stretch: 1.1, color: '#ffd36a', color2: '#ff8a2a', hdr: 2 });
}

/** Zeichnet den Körper; `env` = Ausklang 1..0, `pal` = Farbreihe, `time` = laufende Zeit */
export function drawFrost(v: FormVis, kind: FrostForm, env: number, pal: number, time: number, up: DrawForm, put: DrawSolid) {
  const s = v.shape, a = v.age, r = rad(s), rot = v.rot, sink = Math.min(1, env * 2.6), sd = v.seed;
  switch (kind) {
    case 'icicle': { // steckt schief im Boden, rundum stehen Schollen auf, dann zerfällt er
      const S = r * HANG, k = 1 - clamp1((a - 0.3) / 0.34), hit = 0.07 * Math.exp(-a * 9) * Math.sin(a * 75); if (k > 0) put(ZONE_SOLID.icicle, v.x, v.y - 0.3 * S - (1 - k) * 1.3 * S, v.z, sd * 9, 0.13 + hit, 0.1 - hit, S * (0.6 + 0.4 * k), S * 1.1);
      for (let i = 0; i < 6; i++) { const q = sd + i * 1.047 + hash(i, sd) * 0.4, o = outBack((a - 0.012 * i) / 0.1), d = r * 0.36; put(ZONE_SOLID.floe, v.x + Math.sin(q) * d, v.y - (1 - sink) * 0.7, v.z + Math.cos(q) * d, q, -(0.55 + 0.4 * hash(i, sd + 1)) * o, 0.2 * (hash(i, 2) - 0.5), r * 0.46 * (0.7 + 0.5 * hash(i, sd + 4)), r * 0.5); } return; }
    case 'spires': { const k = outBack(a / 0.11) * sink; if (k < 0.02) return; put(ZONE_SOLID.spire, v.x, v.y - 0.06, v.z, sd * 7, 0.05, 0, r * 0.95, r * 1.05 * k); for (let i = 0; i < 3; i++) { const q = sd * 3 + i * 2.094, o = outBack((a - 0.03 - i * 0.02) / 0.12) * sink; if (o > 0.02) put(ZONE_SOLID.spikeC, v.x + Math.sin(q) * r * 0.62, v.y - 0.04, v.z + Math.cos(q) * r * 0.62, q, 0.4, 0, 0.75, 0.9 * o); } return; }
    case 'floe': { // Platten kippen der Reihe nach auf, dazwischen sticht Eis
      const w = wide(s), k = sink; for (let i = 0; i < 3; i++) { const o = outBack((a - Math.abs(i - 1) * 0.02) / 0.1), p = at(v, rot, ((i + 0.5) / 3 - 0.5) * w * 0.9, off(s) + 0.05 + 0.25 * hash(i, sd)); put(ZONE_SOLID.floe, p.x, v.y - (1 - k) * 0.6, p.z, rot + (hash(i + 5, sd) - 0.5) * 0.9, -(0.5 + 0.55 * hash(i, sd + 3)) * o * (0.5 + 0.5 * k), (hash(i + 2, sd) - 0.5) * 0.5, w * 0.52, w * 0.6); }
      const p = at(v, rot, (hash(3, sd) - 0.5) * w * 0.5, off(s) + len(s) * 0.7), o = outBack((a - 0.03) / 0.12) * k; if (o > 0.02) put(ZONE_SOLID.spikeB, p.x, v.y - 0.05, p.z, sd * 5, 0.24, (hash(1, sd) - 0.5) * 0.5, 0.85, 0.95 * o); return; }
    case 'thread': { const L = len(s), n = 11; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, o = outBack((a - Math.abs(t - 0.5) * 0.14) / 0.1) * sink; if (o < 0.02) continue; const p = at(v, rot, (hash(i, sd) - 0.5) * 0.34, off(s) + t * L); put(i % 3 ? ZONE_SOLID.spikeC : ZONE_SOLID.spikeB, p.x, v.y - 0.05, p.z, i * 2.1 + sd, 0.18 * (i % 2 ? 1 : -1), 0.1, 0.72, (0.65 + 0.4 * hash(i, 7)) * o); } return; }
    case 'slide': { // drei Kämme hintereinander, davor springen Klumpen
      const L = len(s), w = wide(s), o = off(s), front = clamp1(a / SLIDE), e = Math.min(1, env * 2.4); for (let row = 3; row >= 0; row--) { const on = L * front - row * 1.9; if (on < 0.2) continue; for (let i = 0; i < 3; i++) { const p = at(v, rot, ((i + 0.5) / 3 - 0.5) * w * 0.86, o + Math.min(L - 0.6, on - 0.9 * hash(i, row + 3))); up(FORM.crest, p.x, v.y, p.z, w * 0.62, (2.5 - row * 0.4) * (0.75 + 0.4 * hash(i + row, sd)) * (0.35 + 0.65 * e), hash(i, row + sd), e, pal, front < 1 ? 0.12 : 0.2 + 0.7 * (1 - e), TO_EYE, 1); } } // zum Betrachter gedreht, damit die Wand in jeder Laufrichtung dicht steht
      for (let i = 0; i < 9; i++) { const on = L * front + 0.6 - 4 * hash(i, sd), hop = Math.abs(Math.sin(a * (7 + 3 * hash(i, 2)) + i)), S = 0.7 + 0.8 * hash(i, sd + 2); if (on < 0) continue; const p = at(v, rot, (hash(i, 5) - 0.5) * w * 0.8, o + Math.min(L - 0.3, on)); put(ZONE_SOLID.clod, p.x, v.y + S * 0.3 + hop * 1.3 * (1 - front * 0.5) * e, p.z, i, a * 13 + i, a * 4, S * (0.4 + 0.6 * e), S * (0.4 + 0.6 * e)); } return; }
    case 'dump': { const e = Math.min(1, env * 2.6), n = 7; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd, d = r * (0.3 + 0.62 * (1 - (1 - clamp1(a / 0.34)) ** 2)); up(FORM.crest, v.x + Math.sin(q) * d, v.y, v.z + Math.cos(q) * d, r * 1.05, (0.75 + 0.35 * hash(i, sd)) * outBack(a / 0.09), hash(i, 3), e, pal, clamp1(a / 0.62), q, 1); } const f = outBack(a / 0.12), S = r * 0.92; put(ZONE_SOLID.heap, v.x, v.y - (1 - e) * 0.5, v.z, sd * 9, 0, 0, S * (0.7 + 0.3 * f), S * (1.5 - 0.6 * f) * (0.3 + 0.7 * e)); return; }
    case 'heap': { const k = outBack(a / 0.22) * Math.min(1, env * 1.15), S = r * 0.98; if (k > 0.02) put(ZONE_SOLID.heap, v.x, v.y - 0.05, v.z, sd * 9, 0, 0, S * (0.75 + 0.25 * Math.min(1, k)), S * 1.12 * k); return; }
    case 'mound': { const k = outBack(a / 0.2) * sink, b = 1 + 0.06 * Math.sin(time * 11 + sd); put(ZONE_SOLID.burrow, v.x, v.y - 0.08, v.z, rot, 0.05 * Math.sin(time * 9), 0.07 * Math.sin(time * 13), 1.28 * (0.6 + 0.4 * Math.min(1, k)), 1.42 * k * b); for (let i = 0; i < 2; i++) { const p = at(v, rot, i ? 0.95 : -0.95, -0.15 + 0.2 * Math.sin(time * 8 + i * 2)); put(ZONE_SOLID.clod, p.x, v.y + 0.12 + 0.1 * Math.abs(Math.sin(time * 10 + i * 2)), p.z, time * 3 + i, time * 4, 0, 0.42, 0.42 * Math.min(1, k)); } return; }
    case 'sledge': { const L = len(s), t = a / RUN, o = off(s); if (t < 1.18) { const p = at(v, rot, 0.06 * Math.sin(a * 50), o - 0.2 + t * L), k = 1 - clamp1((t - 1) / 0.18), px = p.x, pz = p.z; put(ZONE_SOLID.sledge, px, v.y + 0.12 * Math.abs(Math.sin(a * 24)) * k - (1 - k) * 0.6, pz, rot, 0.09 * Math.sin(a * 31), 0.05 * Math.sin(a * 43), 1.3 * (0.5 + 0.5 * k), 1.3 * (0.5 + 0.5 * k)); }
      for (let i = 0; i < 6; i++) { const q = i & 1 ? 1 : -1, back = (i >> 1) * 1.7 + 0.6, on = Math.min(L, t * L) - back; if (on < 0 || env <= 0) continue; const p = at(v, rot, q * (0.85 + (i >> 1) * 0.35), o + on); up(FORM.crest, p.x, v.y, p.z, 2.2, (1.5 - (i >> 1) * 0.3) * Math.min(1, env * 2), hash(i, sd), Math.min(1, env * 2.4), pal, t < 1 ? 0.15 + (i >> 1) * 0.12 : 0.3 + 0.6 * (1 - env), rot + q * 1.1, 1); } return; }
    case 'blaze': { if (s.k !== 'ring') return; const g = 1 - (1 - clamp1(a / 0.3)) ** 2, n = 30, k = Math.max(0, 1 - Math.max(0, a - 0.2) / 0.5); if (k <= 0) return; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + sd + (hash(i, 1) - 0.5) * 0.12, d = s.inner + 0.4 + (s.r - s.inner - 0.8) * (i % 3 === 0 ? 0.25 + 0.4 * g : i % 3 === 1 ? 0.15 + 0.85 * g : 0.5 * g), h = (1.5 + 0.9 * hash(i, sd)) * k * Math.min(1, a / 0.07); up(UPRIGHT.flame, v.x + Math.sin(q) * d, v.y, v.z + Math.cos(q) * d, 1.35 * (0.6 + 0.4 * k), h, hash(i, 9), Math.min(1, k * 2.4), pal, 0, (hash(i, 6) - 0.5) * 0.3, 1.1); } return; }
    case 'lantern': { const k = outBack(a / 0.22) * Math.min(1, env * 1.6), S = 1.55; if (k < 0.02) return; put(ZONE_SOLID.lantern, v.x, v.y, v.z, 0.5 + sd, 0, 0.02 * Math.sin(time * 1.8), S * Math.min(1, k), S * k); up(UPRIGHT.flame, v.x + 0.1, v.y + 0.34, v.z + 0.1, 0.34, (0.6 + 0.05 * Math.sin(time * 9)) * k, hash(1, sd), 1, palIndex('fire'), 0, 0, 1.1); return; }
    case 'apple': { const k = Math.min(1, env * 2), hop = 0.34 * Math.abs(Math.sin(Math.min(1, a / 0.5) * TAU / 2)) * (1 - clamp1(a / 0.5)), bob = 0.05 + 0.05 * Math.sin(time * 3 + sd); if (k > 0.02) put(ZONE_SOLID.apple, v.x, v.y + hop + bob, v.z, sd * 9 + time * 0.7, 0, 0.12, 1.15 * k, 1.15 * k); return; }
    case 'spool': { const k = outBack(a / 0.18) * Math.min(1, env * 2); if (k > 0.02) put(ZONE_SOLID.spool, v.x, v.y, v.z, sd * 9, 0.1, 0.06, Math.min(1, k), k); return; }
  }
}
export const isFrost = (l: ZoneLook): l is ZoneLook & { frost: FrostForm } => l.frost !== undefined;
