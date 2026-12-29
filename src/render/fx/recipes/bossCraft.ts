/**
 * Gemeinsames Handwerk der Bosse: Ausholen, Schwung, Stoß, Schlag und Anlauf in ihrem eigenen Stoff.
 * Alles hängt an der laufenden Aktion (st.at, st.beats): Kälte verlangsamt es mit, ein Abbruch streicht es.
 */
import type { Actor } from '../../../contracts/sim';
import type { BossShapes } from '../bossShapes';
import type { Pal } from '../zonesGl';
import { SPR, type FxKit } from '../types';
import { bits, cloud, drops, flakes, rift, shreds, sparks, surge, type Tone } from './doors';
import { glint } from './frost';
import { tall, TAU, type Grip, type Stage } from './util';

const sin = Math.sin, cos = Math.cos;
export const STEEL = '#e6e9f2', GOLD = '#ffd58a';
export interface Cx { st: Stage; k: FxKit; f: BossShapes; a: Actor; aim: number; /** laufende Aktion */ on: Grip; /** ihre Zeit in diesem Augenblick */ t: number; /** hat schon Ringe (`closing`) */ rung?: boolean }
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

/** Laufrichtung eines Rundschlags: 1 = wie üblich, −1 = Rückhand. Ab Kampfphase `from` kommt der Hieb von der anderen Seite; 0 = nie */
export const handOf = (a: Actor, from: number) => (from && (a.boss?.phase ?? a.midboss?.phase ?? 1) >= from ? -1 : 1);
/** Flacher Rundschlag: zwei Schwungbögen, entlang der Kante fliegt der Stoff, der Boden behält den Fächer. `back`: ab dieser Kampfphase Rückhand */
export const sweep = (R: number, arc: number, pal: Pal, low: Pal, stuff: Stuff, mark: string, back = 0): CastFx['active'] => (c) => {
  const { a, f, k, aim } = c, s = handOf(a, back), h = (arc / 2) * s; f.add({ form: 'arc', x: a.x, y: 1.25, z: a.z, w: R * 1.03, life: 0.42, pal, on: 'flat', dir: aim, a: -h, b: h }); f.add({ form: 'arc', x: a.x, y: 0.55, z: a.z, w: R * 0.8, life: 0.4, delay: 0.03, pal: low, on: 'flat', dir: aim, a: -h * 0.9, b: h * 0.9, alpha: 0.7 });
  for (let i = 0; i < 8; i++) { const q = aim - h * 0.92 + (i / 7) * arc * 0.92 * s; when(c, 0.01 + i * 0.013, (b) => { const p = fwd(b, q, R * 0.84); stuff(c, p.x, p.z, q + 0.9 * s, i); }); }
  k.decal({ sprite: SPR.fan, x: a.x, z: a.z, r: R, rot: -aim, form: (arc / 2) * 0.94, color: mark, life: 0.9, from: 0.9, alpha: 0.6 }); k.ctx.shake(a.x, a.z, 0.24); k.ctx.kick(aim + 0.8 * s, 0.14); weigh(c, 0.03);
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

// ------------------------------------------------------------ Bausteine der Etappenbosse
/** Stoff entlang einer Bahn: Stücke nach außen, dazu Luft (Staub, Gischt) */
export const strew = (kind: 'bits' | 'shreds' | 'flakes' | 'drops', tone: Tone, size: number, air: Tone, n = 2): Stuff => (c, x, z, q, i) => { const o = { dir: q, speed: 5.5, up: 4, y: 0.8 }; if (kind === 'drops') drops(c.k, x, z, n, size, o, tone); else (kind === 'bits' ? bits : kind === 'shreds' ? shreds : flakes)(c.k, x, z, n, size, tone, o); if (i % 2 === 0) cloud(c.k, x, z, 1, 0.85, air, { dir: q, speed: 4 }); };
/** Zwei Stoffe zugleich */
export const both = (a: Stuff, b: Stuff): Stuff => (c, x, z, q, i) => { a(c, x, z, q, i); b(c, x, z, q, i); };
/** Metall klirrt an der Spitze: Schlüssel, Kette, Klinge */
export const clink = (c: Cx, w: number, u0 = 0.1, u1 = 0.9, gap = 0.12, n = 2) => beats(c, w, u0, u1, gap, (b) => { const p = tip(c.st, b); sparks(c.k, p.x, p.y, p.z, n, 2.6); });
/** Ton schwillt an: Ringe an der Spitze, am Ende dichter */
export const resound = (c: Cx, w: number, color = GOLD, u0 = 0.15, gap = 0.16) => beats(c, w, u0, 0.94, gap, (b, i) => { const p = tip(c.st, b); c.k.emit({ sprite: SPR.ring, n: 1, ...p, life: 0.34, size: 0.5 + i * 0.06, grow: 2.6, color, hdr: 1.25, alpha: 0.8, keep: true }); });
/** Etwas Schweres kreist über dem Kopf: Bögen werden schneller, Stoff fliegt ab */
export const whirl = (c: Cx, w: number, R: number, pal: Pal, off: (b: Actor, x: number, z: number, q: number, y: number) => void, u0 = 0.05) => beats(c, w, u0, 0.95, 0.09, (b, i) => { const q = i * (0.9 + i * 0.03), y = tall(b) * 1.02; if (i % 2 === 0) c.f.add({ form: 'arc', x: b.x, y, z: b.z, w: R, life: 0.28, pal, on: 'flat', dir: q, a: -1.3, b: 1.3, alpha: 0.85 }); off(b, b.x + sin(q) * R * 0.8, b.z + cos(q) * R * 0.8, q + 1.6, y); });
/** Er holt Luft: Stoff strömt zum Mund */
export const inhale = (c: Cx, w: number, tone: Tone, u0 = 0.15) => beats(c, w, u0, 0.92, 0.08, (b, i) => { const q = b.facing + sin(i * 2.1) * 0.9, p = fwd(b, q, 2.6), h = c.st.socket(b, 'head'); c.k.emit({ sprite: SPR.streak, n: 1, x: p.x, y: h.y * 0.8, z: p.z, r: 0.3, dir: q + Math.PI, spread: 0.06, speed: [6, 9], life: [0.2, 0.32], size: [0.3, 0.5], stretch: 1.4, color: tone[0], hdr: 1.1 }); if (i % 3 === 0) cloud(c.k, p.x, p.z, 1, 0.6, tone, { dir: q + Math.PI, speed: 4 }); });
/** Fähigkeit ohne feste Fläche: dünne Ringe laufen auf ihn zu, damit man das Ausholen auch aus der Ferne sieht */
export const closing = (c: Cx, w: number, R: number, color: string, n = 3) => { c.rung = true; for (let i = 0; i < n; i++) when(c, w * (0.08 + i * (0.8 / n)), (b) => { c.k.decal({ sprite: SPR.ring, x: b.x, z: b.z, r: R * 0.37, color: '#1d1520', life: 0.6, from: 2.8, form: 0, alpha: 0.5 }); c.k.decal({ sprite: SPR.ring, x: b.x, z: b.z, r: R * 0.34, color, life: 0.6, from: 2.9, form: 0, alpha: 1, hdr: 1.3 }); }); };
/** Absprung: Stoff bleibt zurück, Luftstriche ziehen nach, am Ende setzt er auf. `land` nur, wenn kein eigenes Ereignis den Aufprall zeichnet */
export const hop = (tone: Tone, pal: 'dust' | 'grit' | 'soot' | 'snow' | 'water', land = true): CastFx['active'] => (c, t) => {
  const { k, a, st } = c; cloud(k, a.x, a.z, 9, 1, tone, { speed: 4 }); surge(st, a.x, a.z, 0.8, 6, 0.8, 3, pal, 0.4); bits(k, a.x, a.z, 6, 0.16, tone, { up: 5 }); k.ctx.kick(c.aim, 0.12);
  st.beats(c.on, c.t + 0.04, c.t + t * 0.92, 0.05, (b) => { const p = st.socket(b, 'chest'); k.emit({ sprite: SPR.streak, n: 2, x: p.x, y: p.y, z: p.z, r: 0.5, speed: 0.5, life: 0.25, size: [0.4, 0.65], stretch: 1.3, color: tone[0], color2: tone[1], hdr: 1.1 }); });
  if (land) when(c, t - 0.02, (b) => { surge(st, b.x, b.z, 0.8, 7, 0.9, 3.4, pal, 0.45); cloud(k, b.x, b.z, 7, 0.9, tone, { speed: 4 }); rift(k, b.x, b.z, 1.3, 1.5, 4); k.ctx.shake(b.x, b.z, 0.2); });
};
/** Mehrere Hiebe kurz nacheinander: je Hieb ein Bogen, der Boden behält nur den letzten Fächer */
export const flurry = (R: number, arc: number, ats: readonly number[], pal: Pal, stuff: Stuff, mark: string): CastFx['active'] => (c) => ats.forEach((t, j) => when(c, t, (b) => {
  const d = b.action?.aim ?? c.aim, h = arc / 2, s = j % 2 ? -1 : 1; c.f.add({ form: 'arc', x: b.x, y: 1.1 + j * 0.25, z: b.z, w: R * 1.03, life: 0.3, pal, on: 'flat', dir: d, a: -h * s, b: h * s }); for (let i = 0; i < 4; i++) { const q = d + s * (-h * 0.8 + (i / 3) * arc * 0.8), p = fwd(b, q, R * 0.84); stuff(c, p.x, p.z, q + s * 0.9, i); }
  if (j === ats.length - 1) c.k.decal({ sprite: SPR.fan, x: b.x, z: b.z, r: R, rot: -d, form: h * 0.94, color: mark, life: 0.7, from: 0.9, alpha: 0.5 }); c.k.ctx.kick(d + s * 0.7, 0.1); c.k.ctx.shake(b.x, b.z, 0.14); weigh(c, 0.02);
}));
