/** Ereignisse der Unterstadt: Glockenklang, Ruf der Horcherin, Erde, Scherben, Papier und die Hände der Leute. Flächen zeichnet zonesUnder.ts. */
import type { Actor, SimEvent } from '../../../contracts/sim';
import { LOUD } from '../../../sim/world/noise';
import { SPR } from '../types';
import { bits, cloud, EISEN, flakes, peal, shreds, sparks, STAUB, STEIN, surge, HOLZ, type Tone } from './doors';
import { glint } from './frost';
import { rnd, TAU, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
type Draw = (st: Stage, e: FxEv) => void;
const sin = Math.sin, cos = Math.cos, GOLD = '#ffd58a';
export const ERDE: Tone = ['#a07650', '#4a3222'], BLECH: Tone = ['#c4c2b8', '#54524c'], PAPIER: Tone = ['#f0e2bc', '#a8946a'], SIEGEL: Tone = ['#b8443a', '#4c1a18'];
/** Schallbögen in Blickrichtung oder rundum */
export const waves = (st: Stage, x: number, y: number, z: number, n: number, size: number, color: string) => { for (let i = 0; i < n; i++) st.k.emit({ sprite: SPR.ring, n: 1, x, y, z, delay: i * 0.09, life: 0.4, size: size * 0.4, grow: 2.6, color, hdr: 1.1, alpha: 0.65, keep: true }); };

export const UNDER_FX: Record<string, Draw> = {
  chime_ring(st, e) { const k = st.k; peal(k, e.x, 1.6, e.z, e.r, 4, GOLD); k.emit({ sprite: SPR.star, n: 7, x: e.x, y: 1.5, z: e.z, r: 0.5, speed: [0.6, 1.8], up: [0.2, 1.2], drag: 1.4, life: [0.5, 0.9], size: [0.14, 0.3], color: '#ffe6a8', color2: '#c98a3a', hdr: 1.9, spin: 1 }); cloud(k, e.x, e.z, 3, 0.45, STAUB, { y: 1.9, up: 0.1 }); st.light(e.x, 1.7, e.z, GOLD, 14, 7, 0.35); },
  /** Handglocke beim Laufen: kleiner Klang, ohne Licht und Staub, denn er kommt oft */
  hand_bell(st, e) { peal(st.k, e.x, 0.9, e.z, e.r, 1, GOLD); st.k.emit({ sprite: SPR.star, n: 2, x: e.x, y: 0.9, z: e.z, r: 0.3, speed: [0.4, 1], up: [0.2, 0.7], drag: 1.6, life: [0.35, 0.55], size: [0.1, 0.18], color: '#ffe6a8', color2: '#c98a3a', hdr: 1.5, spin: 1 }); },
  /** Sie schreit und zeigt auf den Helden */
  shriek(st, e) { const k = st.k; waves(st, e.x, 1.7, e.z, 4, 1.5, '#f0dfb8'); for (let i = 0; i < 3; i++) k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * (0.45 + i * 0.27), color: '#f0dfb8', life: 0.4 + i * 0.12, hdr: 1.2, from: 0.2, form: 0 }); surge(st, e.x, e.z, 1.4, 7, 0.7, 5, 'dust', 0.4); },
  dirt_spray(st, e) { const k = st.k, d = e.dir ?? 0; bits(k, e.x + sin(d) * 0.8, e.z + cos(d) * 0.8, 16, 0.2, ERDE, { dir: d, spread: 0.55, speed: 9, up: 4, y: 0.6 }); cloud(k, e.x + sin(d) * 1.2, e.z + cos(d) * 1.2, 7, 0.8, ERDE, { dir: d, spread: 0.5, speed: 6 }); },
  dirt_burst(st, e) { const k = st.k; bits(k, e.x, e.z, 18, 0.32, ERDE, { r: e.r * 0.4, speed: 5.5, up: 8 }); bits(k, e.x, e.z, 6, 0.3, STEIN, { r: e.r * 0.3, speed: 4, up: 6 }); surge(st, e.x, e.z, e.r * 0.7, 8, 1.3, 4, 'dust', 0.45); cloud(k, e.x, e.z, 8, 1, STAUB, { r: e.r * 0.5, speed: 3.4, up: 1.6 }); for (let i = 0; i < 7; i++) { const q = (i / 7) * TAU + rnd(-0.2, 0.2); k.decal({ sprite: SPR.fissure, x: e.x + sin(q) * e.r * 0.5, z: e.z + cos(q) * e.r * 0.5, r: e.r * 0.5, rot: -q, form: 0.13, color: '#2a1a12', life: 1.8, from: 0.7, alpha: 0.9 }); } k.ctx.shake(e.x, e.z, 0.16); },
  /** Viele Hände halten ihn fest: Leute springen rund um ihn auf */
  crowd_grab(st, e) { const k = st.k; for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU + 0.2, r = e.r * 0.78; k.forms.solid({ kind: i % 2 ? 'runnerA' : 'runnerB', x: e.x + sin(q) * r, z: e.z + cos(q) * r, yaw: q + Math.PI, s: rnd(0.95, 1.15), life: rnd(1.5, 2), delay: i * 0.03, rise: 0.16 }); } cloud(k, e.x, e.z, 12, 1, STAUB, { r: e.r * 0.7, rim: true, speed: 2.4 }); surge(st, e.x, e.z, e.r, 9, 1, 3, 'dust', 0.5); k.ctx.shake(e.x, e.z, 0.24); },
  /** Schloss und Ketten fallen ab, das Licht vom Gang fällt herein */
  chains_open(st, e) { const k = st.k; for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; k.forms.solid({ kind: 'link', x: e.x + sin(q) * 1.9, y: 1.2 + 0.5 * (i % 3), z: e.z + cos(q) * 1.9, yaw: q + 1.57, tilt: rnd(0.4, 1.2), s: 0.55, life: rnd(0.8, 1.3), delay: i * 0.03, rise: 0.05 }); } flakes(k, e.x, e.z, 22, 0.24, EISEN, { y: 1.6, r: 1.4, up: 5, speed: 5 }); sparks(k, e.x, 1.6, e.z, 18, 7, { up: 5 }); peal(k, e.x, 1.6, e.z, e.r, 4, GOLD); k.pillar(e.x, e.z, 6, e.r * 0.22, '#ffe0a0', 1, 1.5); st.light(e.x, 2.4, e.z, GOLD, 30, 13, 0.7); },
  door_slam(st, e) { const k = st.k; surge(st, e.x, e.z, 2, 14, 2, 9, 'dust', 0.7); cloud(k, e.x, e.z, 18, 1.4, STAUB, { r: 1.6, speed: 7, up: 1.4 }); shreds(k, e.x, e.z, 14, 0.5, HOLZ, { y: 1, speed: 8, up: 6 }); bits(k, e.x, e.z, 14, 0.36, STEIN, { r: 1.4, speed: 7, up: 7 }); k.ctx.shock(e.x, e.z, 0.7); k.ctx.shake(e.x, e.z, 0.6); },
  /** Fundstücke: Ruf des Ausrufers, Schloss am Gegner */
  crier_call(st, e) { waves(st, e.x, 1.8, e.z, 3, 1.3, GOLD); peal(st.k, e.x, 1.4, e.z, e.r, 3, GOLD); },
  key_lock(st, e) { const k = st.k; k.forms.solid({ kind: 'padlock', x: e.x, y: 0.5, z: e.z, yaw: Math.PI / 4, s: 0.7, life: 0.9, rise: 0.08 }); sparks(k, e.x, 1.2, e.z, 10, 5); flakes(k, e.x, e.z, 6, 0.16, EISEN, { y: 1 }); k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: GOLD, life: 0.5, hdr: 1.4, from: 1.3 }); },
  impact_tin_bowl(st, e) { const k = st.k, d = (e.dir ?? 0) + Math.PI; glint(k, e.x, 1, e.z, 1, '#fff6e0'); flakes(k, e.x, e.z, 4, 0.2, BLECH, { y: 1, dir: d, speed: 4 }); sparks(k, e.x, 1, e.z, 6, 5, { dir: d }); },
  impact_decree(st, e) { const k = st.k; flakes(k, e.x, e.z, 7, 0.24, PAPIER, { y: 1.1, speed: 3, up: 4 }); flakes(k, e.x, e.z, 2, 0.16, SIEGEL, { y: 1, speed: 3 }); glint(k, e.x, 1.1, e.z, 0.9, '#fff0c8'); },
  impact_sound_wave(st, e) { waves(st, e.x, 1.1, e.z, 2, 1.1, GOLD); cloud(st.k, e.x, e.z, 3, 0.5, STAUB, { y: 0.6 }); },
};
/** Wie weit man den eigenen Helden gerade hört: feiner Ring, der im Takt der Schritte nach außen läuft */
export function hearing(st: Stage, a: Actor, stacks: number) { const n = Math.min(LOUD.length, Math.max(1, stacks)) - 1, r = LOUD[n]!; st.k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r, color: n > 1 ? '#ffb45a' : n ? '#ffd58a' : '#d8ccae', life: 0.62, alpha: 0.34 + 0.12 * n, hdr: 1, from: 0.72, form: 0 }); }
