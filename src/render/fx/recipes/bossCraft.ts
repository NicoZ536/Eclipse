/**
 * Gemeinsames Handwerk der Bosse: Ausholen, Schwung, Stoß, Schlag und Anlauf in ihrem eigenen Stoff.
 * Alles hängt an der laufenden Aktion (st.at, st.beats): Kälte verlangsamt es mit, ein Abbruch streicht es.
 */
import type { Actor } from '../../../contracts/sim';
import type { BossShapes } from '../bossShapes';
import type { Pal } from '../zonesGl';
import { SPR, type FxKit } from '../types';
import { bits, cloud, surge, type Tone } from './doors';
import { glint } from './frost';
import { TAU, type Grip, type Stage } from './util';

const sin = Math.sin, cos = Math.cos;
export const STEEL = '#e6e9f2', GOLD = '#ffd58a';
export interface Cx { st: Stage; k: FxKit; f: BossShapes; a: Actor; aim: number; /** laufende Aktion */ on: Grip; /** ihre Zeit in diesem Augenblick */ t: number }
export interface CastFx { /** ab Beginn des Ausholens, w = Dauer */ windup: (c: Cx, w: number) => void; /** im Augenblick des Auslösens, t = Wirkdauer */ active: (c: Cx, t: number) => void }

// ------------------------------------------------------------ Handwerk
/** Punkt vor (on) und neben (side) dem Akteur */
export const fwd = (a: { x: number; z: number }, dir: number, on: number, side = 0) => ({ x: a.x + sin(dir) * on + cos(dir) * side, z: a.z + cos(dir) * on - sin(dir) * side });
export const tip = (st: Stage, a: Actor) => { const p = st.socket(a, 'weaponTip'); return { x: p.x, y: p.y, z: p.z }; };
/** Takte über einen Teil des Ausholens, u0 und u1 als Anteile */
export const beats = (c: Cx, w: number, u0: number, u1: number, gap: number, fn: (b: Actor, i: number) => void) => c.st.beats(c.on, c.t + w * u0, c.t + w * u1, gap, fn);
export const when = (c: Cx, t: number, fn: (b: Actor) => void) => c.st.at(c.on, c.t + t, fn);
/** kleiner Trefferstopp: der Schlag wiegt */
export const weigh = (c: Cx, s: number) => c.k.ctx.hitstop([c.a.id], s);
/** Die Waffe blitzt kurz vor dem Schlag auf */
export const flash = (c: Cx, w: number, color = STEEL) => when(c, w - 0.2, (b) => { const p = tip(c.st, b); c.k.emit({ sprite: SPR.star, n: 1, ...p, life: 0.22, size: 2.2, grow: 0.35, spin: 0, color, hdr: 2.4, keep: true }); });
/** Füße stemmen sich ein */
export const brace = (c: Cx, t: number, m: Tone, n = 5) => when(c, t, (b) => { const p = fwd(b, b.facing, -0.7); cloud(c.k, p.x, p.z, n, 0.8, m, { dir: b.facing + Math.PI, speed: 2.6 }); bits(c.k, p.x, p.z, 3, 0.12, m, { dir: b.facing + Math.PI, speed: 3, up: 3 }); });
/** Stoff rieselt von der erhobenen Waffe */
export const shed = (c: Cx, w: number, m: Tone, u0 = 0.35, u1 = 0.9, size = 0.12) => beats(c, w, u0, u1, 0.09, (b) => { const p = tip(c.st, b); c.k.debris({ shape: 'rock', n: 2, ...p, r: 0.3, speed: 0.4, up: 0, gravity: 12, life: 0.8, size: [size * 0.5, size], color: m[0], lo: m[1] }); });
/** Schall aus dem Mund: Bögen am Boden nach vorn */
export const shout = (c: Cx, r: number, arc: number, color: string, n = 3) => { for (let i = 0; i < n; i++) when(c, i * 0.13, (b) => { c.k.decal({ sprite: SPR.fan, x: b.x, z: b.z, r: r * (0.75 + i * 0.16), rot: -b.facing, form: arc, color, life: 0.5, from: 0.25, alpha: 0.9 }); const h = c.st.socket(b, 'head'); c.k.emit({ sprite: SPR.ring, n: 1, x: h.x, y: h.y, z: h.z, life: 0.4, size: 0.5, grow: 3, color, hdr: 1.05, alpha: 0.6, keep: true }); }); };
/** Bogen eines Schlags von oben nach vorn */
export const downArc = (c: Cx, w: number, R: number, pal: Pal) => when(c, w - 0.09, (b) => c.f.add({ form: 'arc', x: b.x, y: b.y + b.scale * 1.15, z: b.z, w: R, h: R, life: 0.32, pal, on: 'swing', dir: b.action?.aim ?? c.aim, a: -0.8, b: 2.1 }));
/** Was an einer Stelle der Schlagbahn auffliegt: Ort, Richtung nach außen, laufende Nummer */
export type Stuff = (c: Cx, x: number, z: number, q: number, i: number) => void;

/** Flacher Rundschlag: zwei Schwungbögen, entlang der Kante fliegt der Stoff, der Boden behält den Fächer */
export const sweep = (R: number, arc: number, pal: Pal, low: Pal, stuff: Stuff, mark: string): CastFx['active'] => (c) => {
  const { a, f, k, aim } = c, h = arc / 2; f.add({ form: 'arc', x: a.x, y: 1.25, z: a.z, w: R * 1.03, life: 0.42, pal, on: 'flat', dir: aim, a: -h, b: h }); f.add({ form: 'arc', x: a.x, y: 0.55, z: a.z, w: R * 0.8, life: 0.4, delay: 0.03, pal: low, on: 'flat', dir: aim, a: -h * 0.9, b: h * 0.9, alpha: 0.7 });
  for (let i = 0; i < 8; i++) { const q = aim - h * 0.92 + (i / 7) * arc * 0.92; when(c, 0.01 + i * 0.013, (b) => { const p = fwd(b, q, R * 0.84); stuff(c, p.x, p.z, q + 0.9, i); }); }
  k.decal({ sprite: SPR.fan, x: a.x, z: a.z, r: R, rot: -aim, form: h * 0.94, color: mark, life: 0.9, from: 0.9, alpha: 0.6 }); k.ctx.shake(a.x, a.z, 0.24); k.ctx.kick(aim + 0.8, 0.14); weigh(c, 0.03);
};
/** Stoß geradeaus: Lanze, Stern an der Spitze, Keile zur Seite, Riss entlang der Bahn */
export const poke = (L: number, W: number, color: string, stuff: Stuff, mark = '#1d1520'): CastFx['active'] => (c) => {
  const { a, k, aim } = c, r0 = a.radius + 0.4, p = fwd(a, aim, r0), e = fwd(a, aim, L * 0.96), y = a.scale * 1.0; k.lance(p.x, y, p.z, aim, L - r0, W * 0.42, color, 0.26, 1.8); k.lance(p.x, y * 0.7, p.z, aim, L - r0 - 0.5, W * 0.2, '#ffffff', 0.18, 1.7); glint(k, e.x, y, e.z, 1.3, '#fff6e6');
  for (let i = 0; i < 4; i++) when(c, 0.01 + i * 0.014, () => { const q = fwd(a, aim, r0 + ((i + 1) / 4) * (L - r0), (i % 2 ? 0.35 : -0.35) * W); stuff(c, q.x, q.z, aim + (i % 2 ? 0.5 : -0.5), i); });
  const m = fwd(a, aim, L / 2); k.decal({ sprite: SPR.fissure, x: m.x, z: m.z, r: L * 0.48, rot: -aim, form: (W / L) * 0.3, color: mark, life: 1.7, from: 0.7 }); for (const q of [-1, 1]) k.decal({ sprite: SPR.wedge, x: a.x + sin(aim) * L * 0.35, z: a.z + cos(aim) * L * 0.35, r: L * 0.6, rot: -aim - q * 0.12, form: 0.16, color: '#cfc3ac', life: 0.4, from: 1, alpha: 0.7 }); k.ctx.kick(aim, 0.2); k.ctx.shake(e.x, e.z, 0.16); weigh(c, 0.03);
};
/** Schlag nach unten: Druckwelle und Gewicht; den Stoff wirft das Ereignis der Fähigkeit auf (doors.ts) */
export const smash = (on: number, r: number, pal: Pal): CastFx['active'] => (c) => { const p = fwd(c.a, c.aim, on); c.f.add({ form: 'wave', x: p.x, z: p.z, w: r * 1.45, life: 0.46, pal, over: true }); c.f.add({ form: 'wave', x: p.x, z: p.z, w: r * 0.95, life: 0.36, delay: 0.05, pal, over: true }); c.k.decal({ sprite: SPR.impact, x: p.x, z: p.z, r, color: '#fff0d8', life: 0.14, hdr: 1.6, from: 0.55 }); c.k.ctx.kick(c.aim, 0.24); weigh(c, 0.09); };
/** Lauf durch die Halle: zu beiden Seiten wirft es den Stoff auf, hinter ihm bleibt die Furche, am Ende ein Halt */
export const rush = (pal: 'dust' | 'grit' | 'soot' | 'snow' | 'water', stuff: Stuff, end: (c: Cx, x: number, z: number) => void, mark: string): CastFx['active'] => (c, t) => {
  const { k, aim } = c, p = fwd(c.a, aim, -1); surge(c.st, p.x, p.z, 0.8, 5, 1.3, 4, pal, 0.5, aim + Math.PI, 2); k.ctx.kick(aim, 0.24);
  c.st.beats(c.on, c.t, c.t + t, 0.05, (b, i) => { const d = b.action?.aim ?? aim; for (const s of [-1, 1]) { const q = fwd(b, d, 0.9, s * 0.8); if (i % 2 === 0) k.forms.add({ kind: 'crest', x: q.x, z: q.z, w: 2.6, h: 1.7, yaw: d + s * 1, pal, life: 0.4, rise: 0.05, vx: cos(d) * s * 4.6 + sin(d) * 2.4, vz: -sin(d) * s * 4.6 + cos(d) * 2.4, grow: 1.3 }); stuff(c, q.x, q.z, d + s * 1.2, i); } const m = fwd(b, d, -0.8); if (i % 2) k.decal({ sprite: SPR.fissure, x: m.x, z: m.z, r: 1.2, rot: -d, form: 0.3, color: mark, life: 1.8, from: 0.9, alpha: 0.8 }); if (i % 3 === 0) k.ctx.shake(b.x, b.z, 0.12); });
  when(c, t - 0.02, (b) => { const q = fwd(b, aim, 1.4); end(c, q.x, q.z); k.ctx.shake(q.x, q.z, 0.3); });
};
/** Anlauf: dreimal scharren, dann blitzt die Waffe */
export const scrape = (m: Tone, n = 6): CastFx['windup'] => (c, w) => { for (const u of [0.24, 0.48, 0.7]) when(c, w * u, (b) => { const p = fwd(b, b.facing, -0.9, u > 0.6 ? 0 : u > 0.4 ? 0.6 : -0.6), d = b.facing + Math.PI; bits(c.k, p.x, p.z, n, 0.18, m, { dir: d, spread: 0.45, speed: 5, up: 4 }); cloud(c.k, p.x, p.z, 4, 0.8, m, { dir: d, speed: 3 }); c.k.ctx.shake(b.x, b.z, 0.08); }); flash(c, w); };
/** Stoff kreist um ihn und wird dichter */
export const swirl = (c: Cx, w: number, R: number, stuff: (b: Actor, x: number, z: number, q: number, i: number) => void, gap = 0.08) => beats(c, w, 0, 0.94, gap, (b, i) => { const q = i * 1.9, r = R * (1 - 0.5 * (i / (w / gap))); stuff(b, b.x + sin(q) * r, b.z + cos(q) * r, q + 1.9, i); });
/** Griff nach oben oder hinten: Die Hand leuchtet nicht, sie wirft */
export const hurl = (c: Cx, m: Tone, y = 1.4) => { const p = tip(c.st, c.a); cloud(c.k, p.x, p.z, 6, 0.8, m, { y: Math.max(y, p.y), dir: c.aim, speed: 5, up: 1.6 }); bits(c.k, p.x, p.z, 5, 0.12, m, { y: Math.max(y, p.y), dir: c.aim, speed: 6, up: 3 }); c.f.add({ form: 'arc', x: c.a.x, y: c.a.scale * 1.25, z: c.a.z, w: 3.7, h: 3.7, life: 0.3, pal: 'dust', on: 'swing', dir: c.aim, a: -1.2, b: 1.2, alpha: 0.8 }); c.k.ctx.kick(c.aim, 0.1); };
