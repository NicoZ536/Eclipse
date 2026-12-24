/** Effekte der Regel in der Wüste: Kurbel, Spiegel, Windsteine, Hitze am Helden und Licht auf Figuren. Den Strahl selbst zeichnet das Weltmaterial (environment/beam.ts). Rot kommt hier nicht vor. */
import type { GameSession } from '../../../contracts/app';
import type { Actor, SimEvent } from '../../../contracts/sim';
import type * as THREE from 'three';
import { litAt } from '../../environment/beam';
import { lin } from '../../core/colors';
import { SPR, type FxKit } from '../types';
import { chest, rnd, tall, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
const SAND = '#dcc294', SAND_LO = '#84684c', BRASS = '#ffd27a', TEAL = '#5fe0cc', sin = Math.sin, cos = Math.cos;
/** Sandstaub: Ballen mit Schattenseite, treiben im Wind davon */
const dust = (k: FxKit, x: number, z: number, n: number, r: number, size = 0.85, o: { y?: number; up?: number; speed?: number; delay?: number } = {}) => k.emit({ sprite: SPR.smoke, n, x, y: o.y ?? 0.3, z, r, rim: true, delay: o.delay, speed: [0.4, o.speed ?? 1.7], up: [0.3, o.up ?? 1.2], drag: 1.6, life: [0.55, 1.05], size: [size * 0.5, size], grow: 1.6, color: SAND, color2: SAND_LO, alpha: 0.8, spin: 0.5 });
const chunks = (k: FxKit, x: number, z: number, n: number, size: number, r: number, y: number, speed: number, up: number) => k.debris({ shape: 'rock', n, x, y, z, r, rim: true, speed: [speed * 0.3, speed], up: [up * 0.3, up], life: [0.7, 1.25], size: [size * 0.45, size], color: '#c9ad80', lo: '#5f4c4c' });
/** Sand rieselt in Fäden */
const trickle = (k: FxKit, x: number, y: number, z: number, n: number, r: number, delay = 0) => k.emit({ sprite: SPR.streak, n, x, y, z, r, rim: true, delay: [delay, delay + 0.25], up: [-0.4, 0], gravity: 5, life: [0.4, 0.7], size: [0.14, 0.26], stretch: 1.4, color: SAND, color2: SAND_LO });
export const LIGHT_FX: Record<string, (st: Stage, e: FxEv) => void> = {
  /** Das Rad greift: Funken an den Zähnen, die Kette ruckt durch den Sand in Richtung Turm */
  crank_turn(st, e) {
    const { k } = st, b = st.s?.state.run.beam; k.emit({ sprite: SPR.streak, n: 14, x: e.x, y: 1.2, z: e.z, r: 0.3, speed: [0.8, 2.8], up: [1, 3.2], gravity: 6, life: [0.3, 0.6], size: [0.12, 0.24], stretch: 1.3, color: BRASS, hdr: 1.9 }); k.emit({ sprite: SPR.star, n: 1, x: e.x, y: 1.42, z: e.z, life: 0.16, size: 1.3, grow: 0.5, color: BRASS, hdr: 2.2 }); dust(k, e.x, e.z, 5, 0.6);
    if (b) { const d = Math.atan2(b.x - e.x, b.z - e.z); for (let i = 1; i < 8; i++) st.later(i * 0.07, () => { const x = e.x + sin(d) * i * 0.9, z = e.z + cos(d) * i * 0.9; dust(k, x, z, 2, 0.2, 0.5, { up: 0.8 }); k.decal({ sprite: SPR.fissure, x, z, r: 0.6, rot: -d, form: 0.2, color: SAND_LO, life: 1.2, alpha: 0.6, from: 0.7 }); }); } st.light(e.x, 1.4, e.z, BRASS, 12, 6, 0.4);
  },
  /** Neue Richtung: ein heller Streif wischt über das Glas und zeigt, wohin er jetzt wirft */
  mirror_turn(st, e) { const { k } = st, d = e.dir ?? 0; k.emit({ sprite: SPR.star, n: 5, x: e.x, y: 1.45, z: e.z, r: 0.6, speed: [0, 0.3], up: [0.1, 0.5], life: [0.35, 0.7], size: [0.16, 0.34], color: BRASS, hdr: 2, spin: 1 }); k.lance(e.x + sin(d) * 0.7, 0.35, e.z + cos(d) * 0.7, d, 3.2, 0.3, TEAL, 0.45, 1.6); dust(k, e.x, e.z, 3, 0.5, 0.5); },
  stone_crack(st, e) { const { k } = st; chunks(k, e.x, e.z, 8, 0.24, e.r * 0.8, 1.7, 3.2, 3.4); dust(k, e.x, e.z, 7, e.r, 0.9); trickle(k, e.x, 2.4, e.z, 10, e.r * 0.8); k.decal({ sprite: SPR.cracks, x: e.x, z: e.z, r: e.r * 1.6, color: SAND_LO, life: 2, alpha: 0.7, from: 0.6 }); k.ctx.shake(e.x, e.z, 0.16); },
  stone_break(st, e) { const { k } = st; chunks(k, e.x, e.z, 22, 0.5, e.r * 0.7, 1.6, 5.2, 6); k.debris({ shape: 'slab', n: 7, x: e.x, y: 1.9, z: e.z, r: e.r * 0.5, speed: [1.6, 4], up: [2, 5], life: [0.9, 1.4], size: [0.24, 0.5], color: '#d8bd90', lo: '#5f4c4c' }); dust(k, e.x, e.z, 18, e.r * 1.1, 1.6, { up: 2.4, speed: 3.4, y: 0.8 }); dust(k, e.x, e.z, 8, e.r * 1.6, 1.1, { delay: 0.12 }); k.decal({ sprite: SPR.splat, x: e.x, z: e.z, r: e.r * 1.9, color: SAND_LO, life: 3, alpha: 0.6, from: 0.5 }); k.ctx.shake(e.x, e.z, 0.4); },
  /** Der Stein schiebt sich wieder aus dem Sand (das Modell hebt sich in einer Sekunde) */
  stone_rise(st, e) { const { k } = st; for (let i = 0; i < 6; i++) st.later(i * 0.15, () => { dust(k, e.x, e.z, 5, e.r * 1.1, 1, { up: 1.6 }); chunks(k, e.x, e.z, 3, 0.18, e.r, 0.3, 1.6, 2.6); trickle(k, e.x, 0.6 + i * 0.45, e.z, 5, e.r * 0.9); }); k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * 1.7, color: TEAL, life: 1.2, alpha: 0.8, from: 0.5, hdr: 1.2 }); k.ctx.shake(e.x, e.z, 0.12); },
  /** Der Standspiegel fängt das große Licht */
  mirror_catch(st, e) { const { k } = st, d = e.dir ?? 0; k.emit({ sprite: SPR.star, n: 1, x: e.x, y: 1.45, z: e.z, life: 0.3, size: 2.6, grow: 0.5, color: '#fff0c0', hdr: 2.6 }); k.lance(e.x, 0.9, e.z, d, 7, 0.7, BRASS, 0.4, 2); k.emit({ sprite: SPR.streak, n: 12, x: e.x, y: 1.4, z: e.z, r: 0.5, dir: d, spread: 0.4, speed: [2, 6], drag: 2, life: [0.3, 0.6], size: [0.16, 0.3], stretch: 1.4, color: BRASS, hdr: 2 }); st.light(e.x, 1.6, e.z, '#ffe2a0', 26, 9, 0.5); },
};

// ------------------------------------------------------------ Licht und Hitze an Figuren
interface Skin { mat?: { u: Record<'uWash' | 'uLine', THREE.IUniform<THREE.Vector4>> & { uLineW: THREE.IUniform<number> } } }
const HOT = ['', '#ffd98a', '#ffd070', '#ffc258', '#ffb84a', '#fff0c4'];
/** Jedes Bild nach dem Aufbau der Figuren: Wer im Strahl steht, bekommt warmes Licht; Hitze legt einen hellen Rand um den Helden. Nur vorhandene Werte des Figurenstoffs, kein Netz */
export function sunlit(st: Stage, s: GameSession, fx: number, fz: number) {
  const { ctx } = st.k; if (!(ctx.u.uBeamK?.value.z > 0)) return; let lamp = false; for (const a of s.state.actors) {
    if (a.dead || Math.abs(a.x - fx) > 22 || Math.abs(a.z - fz) > 22) continue; const f = ctx.figure(a.id) as Skin | undefined, u = f?.mat?.u; if (!u?.uWash) continue; let n = 0; for (const q of a.statuses) if (q.id === 'heat') n = q.stacks;
    if (litAt(ctx.u, s.map.w, a.x, a.z)) { const w = u.uWash.value, c = lin('#ffe0a2'); if (w.w < 0.2) w.set(c.r, c.g, c.b, 0.2); if (!lamp && a.id === s.localId) { lamp = true; const b = ctx.u.uBeam.value; ctx.lights.hold(a.x - b.z * 2.6, 2.6, a.z - b.w * 2.6, '#ffdc98', 15, 7); } }
    if (n) { const c = lin(HOT[Math.min(5, n)]!), l = u.uLine.value, k = (0.3 + 0.14 * n) * (n > 3 ? 0.86 + 0.14 * sin(st.time * 11) : 1); if (l.w < k) l.set(c.r, c.g, c.b, k); u.uLineW.value = Math.max(u.uLineW.value, 1.2 + 0.22 * n); }
  }
}
/** Hitzestufen: erst flimmert die Luft, ab 3 perlt Schweiß, auf 5 lodert der Saum. `beat` zählt Zehntelsekunden */
export function heatAura(st: Stage, a: Actor, n: number, beat: number) {
  const k = st.k, s = a.scale, y = chest(a), due = (every: number, salt: number) => (beat + a.id * 5 + salt) % every === 0; n = Math.min(5, n);
  if (due([9, 6, 4, 3, 2][n - 1]!, 0)) k.emit({ keep: true, sprite: SPR.streak, n: 1 + (n > 3 ? 1 : 0), x: a.x, y: y * rnd(0.3, 1.1), z: a.z, r: 0.5 * s, rim: true, up: [1.1, 2.1], drag: 0.6, life: [0.45, 0.8], size: [0.16 * s, (0.24 + 0.03 * n) * s], stretch: 1.5, color: '#fff0c8', color2: '#ffc35a', hdr: 1.4, alpha: 0.8 });
  if (n > 2 && due(7, 3)) k.debris({ shape: 'drop', n: 1, x: a.x, y: y * 1.55, z: a.z, r: 0.22 * s, rim: true, speed: [0.5, 1.1], up: [0.6, 1.4], life: 0.5, size: [0.05, 0.08], color: '#d8f0ee', lo: '#5f8f98' });
  if (n > 4 && due(3, 1)) { k.emit({ keep: true, sprite: SPR.flame, n: 1, x: a.x, y: y * rnd(0.3, 1.2), z: a.z, r: 0.42 * s, rim: true, up: [0.9, 1.8], life: [0.28, 0.45], size: [0.3 * s, 0.5 * s], grow: 0.4, color: '#ffe08a', color2: '#ffae3a', hdr: 1.7 }); k.emit({ keep: true, sprite: SPR.smoke, n: 1, x: a.x, y: tall(a) * 0.9, z: a.z, r: 0.2, up: [0.8, 1.5], life: [0.5, 0.8], size: 0.3, grow: 1.8, color: '#d8c8b0', color2: '#8a7a7c', alpha: 0.5 }); }
}
