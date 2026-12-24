/** Ereignisse der Kette hinauf: Zug, Ruck, Bolzen, Nieten, Hammerschläge. Stoffe kommen aus doors.ts und frost.ts. Rot steht nur am Boden, hier glüht Eisen in Bernstein. */
import type { Actor, SimEvent } from '../../../contracts/sim';
import { SPR } from '../types';
import { bits, cloud, EISEN, GRUS, rift, sparks, STAUB, STEIN, surge, upheave } from './doors';
import { glint } from './frost';
import { TAU, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
const sin = Math.sin, cos = Math.cos, EMBER = '#ffb45a';
/** Fester Streuwert je Ereignis, damit jedes Gerät dasselbe zeigt */ const near = (i: number, k: number) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Lichtstreifen in Zugrichtung, über den ganzen Platz verteilt */
function streaks(st: Stage, e: FxEv, n: number, len: number, life: number, wide: number, delay: number) {
  const d = e.dir ?? 0, k = st.k; for (let i = 0; i < n; i++) { const side = (near(i, 1) * 2 - 1) * e.r * 0.92, reach = Math.sqrt(Math.max(0, e.r * e.r - side * side)), on = (near(i, 2) * 2 - 1) * reach * 0.8 - len / 2, x = e.x + cos(d) * side + sin(d) * on, z = e.z - sin(d) * side + cos(d) * on; st.later(delay * near(i, 3), () => k.lance(x, 0.12, z, d, len, wide, '#ffd58a', life, 1.2)); }
}
export const CHAIN_FX: Record<string, (st: Stage, e: FxEv) => void> = {
  /** Ankündigung: Staub zittert, helle Striche laufen in Zugrichtung, am Rand springen Funken */
  chain_rattle(st, e) { const k = st.k; streaks(st, e, 64, 3.8, 0.75, 0.17, 1.7); for (let j = 0; j < 4; j++) st.later(j * 0.5, () => { for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU + j, x = e.x + sin(q) * e.r * 0.9, z = e.z + cos(q) * e.r * 0.9; bits(k, x, z, 1, 0.1, STAUB, { speed: 0.5, up: 2.6, r: 0.3 }); if (i % 3 === 0) sparks(k, x, 0.3, z, 3, 3); } }); },
  /** Ruck: alles wischt in eine Richtung */
  chain_yank(st, e) { const d = e.dir ?? 0, k = st.k; streaks(st, e, 34, 6, 0.32, 0.17, 0.08); for (let i = 0; i < 16; i++) { const q = near(i, 5) * TAU, r = Math.sqrt(near(i, 6)) * e.r * 0.9, x = e.x + sin(q) * r, z = e.z + cos(q) * r; cloud(k, x, z, 2, 0.9, STAUB, { dir: d, speed: 7 }); if (i % 3 === 0) sparks(k, x, 0.2, z, 5, 8, { dir: d }); } k.ctx.kick(d, 0.3); },
  /** Das Glied ist gelöst: Es springt auf, Bruchstücke fliegen, ein goldener Ring läuft bis zum Rand */
  link_break(st, e) { const k = st.k; k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: '#ffd58a', life: 1, hdr: 1.5, from: 0.1 }); k.pillar(e.x, e.z, 5, 0.8, '#ffc870', 1, 1.3); sparks(k, e.x, 1, e.z, 26, 9, { up: 8 }); for (let i = 0; i < 7; i++) { const q = (i / 7) * TAU; k.forms.solid({ kind: 'link', x: e.x + sin(q) * 2.4, z: e.z + cos(q) * 2.4, y: 0.9 + near(i, 7), yaw: q, s: 0.5, life: 1.5, rise: 0.4 }); } upheave(st, 'slab', e.x, e.z, 2.6, 9, 0.9, 1); st.light(e.x, 2, e.z, '#ffc870', 34, 14, 0.9); },
  bolt_loose(st, e) { const k = st.k; sparks(k, e.x, 0.7, e.z, 14, 6, { up: 6 }); glint(k, e.x, 0.9, e.z, 1.2, '#fff0d0'); bits(k, e.x, e.z, 5, 0.14, EISEN, { y: 0.8, up: 5 }); k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: '#ffd58a', life: 0.6, hdr: 1.4, from: 0.3 }); },
  bolt_tight(st, e) { const k = st.k; sparks(k, e.x, 0.5, e.z, 10, 4, { up: 4 }); k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r, color: '#ff9a3c', life: 0.5, hdr: 1.3, from: 1 }); st.light(e.x, 0.8, e.z, '#ff9a3c', 12, 5, 0.4); },
  fix_spark(st, e) { sparks(st.k, e.x, 0.5, e.z, 6, 4, { up: 4 }); glint(st.k, e.x, 0.5, e.z, 0.6, '#ffe0a0'); },
  /** Bogenwurf: glühender Punkt mit Schweif */
  rivet_arc(st, e) { const k = st.k, x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z, L = Math.hypot(x2 - e.x, z2 - e.z), d = Math.atan2(x2 - e.x, z2 - e.z), T = 0.85, big = e.r > 0.7 ? 1.7 : 1; for (let i = 0; i < 7; i++) k.emit({ sprite: SPR.glow, n: 1, x: e.x, y: 1.7, z: e.z, dir: d, spread: 0.01, speed: L / T, up: 9.8 * T * 0.5 - 1.7 / T, gravity: 9.8, delay: i * 0.018, life: T - i * 0.02, size: (0.42 - i * 0.045) * big, color: i ? '#ff9a3c' : '#ffe9b8', color2: '#ff7a1c', hdr: 2.2 }); },
  weld_beam(st, e) { const k = st.k, x = e.x2 ?? e.x, z = e.z2 ?? e.z; k.beam(e.x, 1.2, e.z, x, 1.1, z, '#ffc878', 0.09, 0.5, 0.25); for (let i = 0; i < 4; i++) st.later(0.1 + i * 0.12, () => { sparks(k, x, 1.1, z, 6, 4, { up: 3 }); glint(k, x, 1.1, z, 0.8, '#fff2d0'); }); st.light(x, 1.2, z, EMBER, 16, 6, 0.6); },
  /** Hammer auf Eisen: Funkenkranz und glühender Riss */
  anvil_strike(st, e) { const k = st.k; glint(k, e.x, 0.5, e.z, 1.9, '#fff0c8'); sparks(k, e.x, 0.3, e.z, 24, 11, { up: 7 }); rift(k, e.x, e.z, e.r, 1.6, 7); surge(st, e.x, e.z, e.r * 0.6, 8, 1.2, 4, 'dust', 0.4); bits(k, e.x, e.z, 7, 0.2, STEIN, { speed: 5, up: 5 }); st.light(e.x, 1, e.z, EMBER, 26, 9, 0.4); k.ctx.shake(e.x, e.z, 0.25); },
  /** Den Schmied reißt es um: Sterne kreisen, wie bei jedem Gegner, der offen liegt */
  smith_fall(st, e) { const k = st.k; cloud(k, e.x, e.z, 14, 1.4, GRUS, { speed: 4 }); upheave(st, 'slab', e.x, e.z, 1.6, 8, 0.9, 1); for (let i = 0; i < 8; i++) { const q = (i / 8) * TAU; k.emit({ sprite: SPR.star, n: 1, x: e.x + sin(q) * 0.7, y: 2.3, z: e.z + cos(q) * 0.7, dir: q + 1.57, spread: 0.05, speed: 1.6, drag: 0.5, delay: i * 0.05, life: 1, size: 0.44, grow: 0.5, color: '#ffe6a0', hdr: 2, keep: true }); } k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * 1.2, color: '#ffe6a0', life: 0.8, hdr: 1.4, from: 0.3 }); k.ctx.shake(e.x, e.z, 0.4); },
};
/** Neue Phase eines Schmieds: Der Hammer fährt in den Boden, Glut läuft durch die Fugen, Kettenglieder springen auf */
export function smithPhase(st: Stage, a: Actor): boolean {
  if (a.defId !== 'chain_daughter' && a.defId !== 'chain_father') return false; const k = st.k; glint(k, a.x, 1.2, a.z, 2.6, '#fff0c8'); surge(st, a.x, a.z, 7, 12, 1.6, 6, 'dust', 0.6); k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 8, color: '#ffb45a', life: 0.9, hdr: 1.5, from: 0.1 });
  for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU + 0.3, x = a.x + sin(q) * 4.6, z = a.z + cos(q) * 4.6; st.later(0.1 + near(i, 8) * 0.25, () => { rift(k, x, z, 1.5, 1.8, 4); sparks(k, x, 0.3, z, 9, 7, { up: 8 }); k.forms.solid({ kind: 'link', x, z, y: 0.7, yaw: q, s: 0.46, life: 1.3, rise: 0.35 }); }); }
  st.light(a.x, 1.6, a.z, EMBER, 44, 15, 1); k.ctx.shake(a.x, a.z, 0.6); return true;
}
export const chainFx = (st: Stage, e: FxEv): boolean => { const own = CHAIN_FX[e.fx]; if (!own) return false; own(st, e); return true; };
