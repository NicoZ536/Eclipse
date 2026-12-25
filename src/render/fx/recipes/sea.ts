/** Ereignisse im Nebelmeer: Boot, Gezeiten, Signalfeuer, die sieben Gegner und vier Bosse. Stoffe kommen aus doors.ts; Flächen zeichnet zonesSea.ts. */
import type { SimEvent } from '../../../contracts/sim';
import { SPR, type FxKit } from '../types';
import { bits, cloud, drops, fire, flakes, HOLZ, peal, rift, shreds, sparks, stain, STAUB, surge, type Tone } from './doors';
import { glint } from './frost';
import { TAU, tall, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
type Draw = (st: Stage, e: FxEv) => void;
const sin = Math.sin, cos = Math.cos, GOLD = '#ffd58a';
export const GISCHT: Tone = ['#eef6f4', '#7fa4a8'], NEBEL: Tone = ['#dfe6e0', '#8a979a'], SCHLICK: Tone = ['#8d7f68', '#3f382f'], MUSCHEL: Tone = ['#f0e2ca', '#a08a70'], TANG: Tone = ['#9cb060', '#3c5232'];
const ex = (e: FxEv) => e.x2 ?? e.x, ez = (e: FxEv) => e.z2 ?? e.z, to = (e: FxEv) => Math.atan2(ex(e) - e.x, ez(e) - e.z), far = (e: FxEv) => Math.hypot(ex(e) - e.x, ez(e) - e.z);
const topOf = (st: Stage, x: number, z: number) => { for (const a of st.s?.state.actors ?? []) if (Math.hypot(a.x - x, a.z - z) < 1.6) return tall(a); return 2; };
/** Wasser spritzt rundum, dazu Gischt */
export const splash = (k: FxKit, x: number, z: number, n: number, p = 1, r = 0.6) => { drops(k, x, z, n, 0.26 * p, { speed: 4 * p, up: 5.5 * p, r }); cloud(k, x, z, Math.ceil(n / 3), 0.7 * p, GISCHT, { r, speed: 2.4 * p }); k.decal({ sprite: SPR.ring, x, z, r: r + 1.3 * p, color: '#d6ecea', life: 0.7, from: 0.3, alpha: 0.8 }); };
/** Nebelschwaden, die sich lösen */
export const mist = (k: FxKit, x: number, z: number, n: number, r: number, size = 1.1, c: Tone = NEBEL) => cloud(k, x, z, n, size, c, { r, speed: 1.4, up: 0.8, life: 1.1, alpha: 0.75 });
/** Schall: Ringe in der Luft, je größer `r`, desto weiter */
export const ring = (k: FxKit, x: number, y: number, z: number, r: number, n: number, color = GOLD) => { for (let i = 0; i < n; i++) k.emit({ sprite: SPR.ring, n: 1, x, y, z, delay: i * 0.12, life: 0.55, size: r * 0.3, grow: 4.6, color, hdr: 1.3, alpha: 0.7, keep: true }); };
/** Bogenwurf mit einer Leine dahinter */
const line = (st: Stage, e: FxEv, c: string) => { const k = st.k, d = to(e), y = topOf(st, e.x, e.z) * 0.8, L = far(e); let x = e.x, z = e.z, h = y; for (let i = 1; i <= 7; i++) { const t = i / 7, X = e.x + sin(d) * L * t, Z = e.z + cos(d) * L * t, Y = y * (1 - t) + sin(t * Math.PI) * 1.6 + 0.2; k.beam(x, h, z, X, Y, Z, c, 0.03, 0.4, 0); x = X; z = Z; h = Y; } };
/** Horn über dem Wasser: Wellen laufen durchs ganze Bild; steigend hell, fallend dunkel */
const horn = (up: boolean): Draw => (st) => { const k = st.k, p = st.s?.state.actors.find((a) => a.id === st.s!.localId); if (!p) return; for (let i = 0; i < 3; i++) k.decal({ sprite: SPR.ring, x: p.x, z: p.z, r: up ? 12 : 5, from: up ? 0.15 : 2.4, color: up ? '#cfe8ea' : '#e8d8a8', life: 1.2 + i * 0.3, hdr: 1.1, alpha: 0.6 }); };

export const SEA_FX: Record<string, Draw> = {
  // --- Boot
  boat_push(st, e) { splash(st.k, e.x, e.z, 14, 0.8, 1.4); },
  boat_lands(st, e) { splash(st.k, e.x, e.z, 12, 0.7, 1.4); st.k.ctx.shake(e.x, e.z, 0.12); },
  boat_hit(st, e) { const k = st.k; splash(k, e.x, e.z, 16, 1, 1.2); shreds(k, e.x, e.z, 9, 0.34, HOLZ, { y: 0.6, speed: 4, up: 5 }); glint(k, e.x, 0.8, e.z, 1.6, '#fff2d8'); },
  boat_sinks(st, e) { const k = st.k; splash(k, e.x, e.z, 34, 1.6, 2); shreds(k, e.x, e.z, 16, 0.5, HOLZ, { y: 0.6, speed: 5, up: 7 }); for (let i = 1; i < 6; i++) st.later(i * 0.12, () => { k.emit({ sprite: SPR.bubble, n: 6, x: e.x, y: 0, z: e.z, r: 1.6, up: [0.6, 1.6], life: [0.5, 0.9], size: [0.2, 0.5], color: '#dff2f0' }); }); k.ctx.shake(e.x, e.z, 0.5); },
  salvage(st, e) { const k = st.k; splash(k, e.x, e.z, 8, 0.6, 0.6); k.emit({ sprite: SPR.star, n: 9, x: e.x, y: 0.4, z: e.z, r: 0.5, up: [1, 2.6], drag: 0.6, life: [0.6, 1.1], size: [0.18, 0.36], color: '#ffe6a8', color2: '#c98a3a', hdr: 1.7 }); k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: 1.6, color: GOLD, life: 0.7, hdr: 1.4, from: 0.3 }); },
  sea_back(st, e) { splash(st.k, e.x, e.z, 26, 1.4, e.r * 0.6); surge(st, e.x, e.z, e.r * 0.5, 9, 1.4, 3, 'water', 0.6); },
  ebb_horn: horn(false), flood_horn: horn(true),
  washed(st, e) { splash(st.k, e.x, e.z, 12, 0.7, 0.7); flakes(st.k, e.x, e.z, 3, 0.16, TANG, { up: 3 }); },
  signal_lit(st, e) { const k = st.k; fire(k, e.x, 2.2, e.z, 14, 1.6, { r: 0.7, up: 4 }); k.pillar(e.x, e.z, 9, 1.1, '#ffb648', 1.4, 1.7); sparks(k, e.x, 2.4, e.z, 26, 6, { up: 9 }); for (let i = 0; i < 3; i++) k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * (0.6 + i * 0.35), color: '#ffc873', life: 0.9 + i * 0.3, hdr: 1.5, from: 0.1 }); k.ctx.lights.flash(e.x, 3, e.z, '#ffb648', 60, 20, 0.9); },
  // --- Gegner
  shell_clang(st, e) { const k = st.k, d = e.dir ?? 0; k.slash(e.x - sin(d) * 0.5, 0.9, e.z - cos(d) * 0.5, d, 1.1, 1.5, '#f0e2ca', 0.18, { side: 1, tilt: 0, width: 0.14, hdr: 1.4 }); flakes(k, e.x, e.z, 3, 0.1, MUSCHEL, { y: 0.9, dir: d, speed: 3 }); glint(k, e.x, 1, e.z, 0.8, '#fff6e2'); },
  gull_cry(st, e) { const y = topOf(st, e.x, e.z); ring(st.k, e.x, y, e.z, 1.2, 4, '#eef2ea'); flakes(st.k, e.x, e.z, 6, 0.16, ['#f2f2ea', '#a9b0b0'], { y, speed: 2, up: 2 }); },
  anchor_throw(st, e) { const k = st.k, d = to(e); cloud(k, e.x + sin(d), e.z + cos(d), 5, 0.6, STAUB, { y: 1.4, dir: d, speed: 3 }); line(st, e, '#9aa3a8'); },
  /** Glühwürmchen: ein Schwarm warmer Lichter, der kurz um die Stelle tanzt */
  fireflies(st, e) { const k = st.k; for (let i = 0; i < 3; i++) k.emit({ sprite: SPR.star, n: 12, x: e.x, y: 1.5, z: e.z, r: e.r, delay: i * 0.35, speed: [0.5, 1.6], up: [-0.3, 0.7], drag: 0.4, life: [1.4, 2.4], size: [0.5, 0.85], color: '#ffe066', color2: '#ff9a2e', hdr: 2.4 }); },
  fog_beam(st, e) { const k = st.k; k.beam(e.x, 1.4, e.z, ex(e), 1.2, ez(e), '#cfe0da', 0.16, 0.6, 0.1); mist(k, ex(e), ez(e), 6, 0.7); st.later(0.2, () => k.emit({ sprite: SPR.shield, n: 1, x: ex(e), y: 1.2, z: ez(e), life: 0.5, size: 2, grow: 1.2, spin: 0, color: '#dfeee8', hdr: 1.2, alpha: 0.8 })); },
  lure_throw(st, e) { line(st, e, '#e8dcb8'); },
  lure_flare(st, e) { const k = st.k; glint(k, e.x, 0.6, e.z, 2, '#ffe9b0'); sparks(k, e.x, 0.5, e.z, 12, 5, {}); k.ctx.lights.flash(e.x, 0.8, e.z, '#ffc870', 16, 6, 0.2); },
  eel_burst(st, e) { const k = st.k; splash(k, e.x, e.z, 24, 1.3, e.r * 0.4); bits(k, e.x, e.z, 8, 0.18, SCHLICK, { up: 6 }); rift(k, e.x, e.z, e.r, 1.8, 6); k.ctx.shake(e.x, e.z, 0.2); },
  // --- Sönke
  mud_stuck(st, e) { const k = st.k; bits(k, e.x, e.z, 16, 0.24, SCHLICK, { up: 5, speed: 3.4 }); stain(k, e.x, e.z, e.r, '#4a4034', 4, 0.75); flakes(k, e.x, e.z, 6, 0.2, TANG, { up: 4 }); cloud(k, e.x, e.z, 7, 0.8, SCHLICK); k.ctx.shake(e.x, e.z, 0.3); },
  // --- Gesche
  bell_ring(st, e) { const y = topOf(st, e.x, e.z) * 0.8; ring(st.k, e.x, y, e.z, 1.6, 3); peal(st.k, e.x, y, e.z, e.r, 2); },
  bell_swing(st, e) { const y = topOf(st, e.x, e.z); st.k.pillar(e.x, e.z, y + 1.4, 0.8, GOLD, 1.4, 1.2); for (let i = 0; i < 4; i++) st.later(i * 0.55, () => ring(st.k, e.x, y, e.z, 1.2 + i * 0.5, 1)); },
  bell_toll(st, e) { const k = st.k, y = topOf(st, e.x, e.z) * 0.8; glint(k, e.x, y, e.z, 3.2, '#fff6dc'); ring(k, e.x, y, e.z, 3.4, 4); for (let i = 0; i < 4; i++) k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * (0.55 + i * 0.15), color: GOLD, life: 0.55 + i * 0.12, hdr: 1.6, from: 0.05 }); surge(st, e.x, e.z, 2, 14, 1.8, e.r * 0.8, 'dust', 0.6); k.ctx.shake(e.x, e.z, 0.4); },
  // --- Harm
  hull_break(st, e) { const k = st.k; shreds(k, e.x, e.z, 26, 0.6, HOLZ, { y: 0.8, speed: 6, up: 7 }); flakes(k, e.x, e.z, 10, 0.34, HOLZ, { y: 0.8, up: 6 }); cloud(k, e.x, e.z, 9, 1, STAUB, { r: 1 }); k.ctx.shake(e.x, e.z, 0.34); },
  hull_wash(st, e) { const k = st.k; splash(k, e.x, e.z, 20, 1.1, 1.2); surge(st, e.x, e.z, 1.2, 7, 1, 2.4, 'water', 0.5); flakes(k, e.x, e.z, 4, 0.18, TANG, { up: 3 }); },
  splinter_hail(st, e) { const k = st.k, d = e.dir ?? 0; for (let i = 0; i < 9; i++) { const q = d + ((i + 0.5) / 9 - 0.5) * 1.7; k.lance(e.x + sin(q) * 1.4, 1.1, e.z + cos(q) * 1.4, q, e.r - 2, 0.1, '#e8d2a4', 0.22, 1.2); shreds(k, e.x + sin(q) * e.r * 0.6, e.z + cos(q) * e.r * 0.6, 3, 0.4, HOLZ, { y: 0.9, dir: q, speed: 9, up: 2 }); } cloud(k, e.x + sin(d) * 1.4, e.z + cos(d) * 1.4, 6, 0.8, STAUB, { dir: d, speed: 4 }); k.ctx.shake(e.x, e.z, 0.26); },
  // --- Runa
  broadside(st, e) { const k = st.k; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) st.later(i * 0.09, () => { const x = e.x + s * 7 + i, z = e.z - s * 7 + i; glint(k, x, 1.6, z, 1.8, '#ffe2a0'); cloud(k, x, z, 5, 1.1, ['#cfc8c0', '#4a4450'], { y: 1.4, speed: 2.4, up: 1.4 }); }); k.ctx.shake(e.x, e.z, 0.24); },
  deck_tilt(st, e) { const k = st.k, d = e.dir ?? 0; for (let i = 0; i < 10; i++) { const o = (i - 4.5) * (e.r / 5.5), x = e.x + cos(d) * o - sin(d) * e.r * 0.8, z = e.z - sin(d) * o - cos(d) * e.r * 0.8; k.lance(x, 0.15, z, d, e.r * 0.9, 0.08, '#e8d8b4', 0.6, 1); drops(k, x, z, 3, 0.26, { dir: d, speed: 6, up: 5 }); } surge(st, e.x - sin(d) * e.r * 0.8, e.z - cos(d) * e.r * 0.8, 1, 9, 1.6, 6, 'water', 0.8, d, 1.8); },
  fog_step(st, e) { const k = st.k; for (const [x, z] of [[e.x, e.z], [ex(e), ez(e)]] as const) { mist(k, x, z, 12, 0.9, 1.4); for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU; k.emit({ sprite: SPR.whirl, n: 1, x: x + sin(q) * 0.6, y: 0.9, z: z + cos(q) * 0.6, life: 0.5, size: 1.5, grow: 1.4, color: '#e6ece6', alpha: 0.6, spin: 3 }); } } },
};
export const seaFx = (st: Stage, e: FxEv): boolean => { const own = SEA_FX[e.fx]; if (!own) return false; own(st, e); return true; };
