/** Effektrezepte der beiden letzten Bosse: Karhaz der Aschefürst und das Herz der Eclipse. Ersetzen dort die allgemeinen Rezepte, je Aktion eine eigene Form. */
import { Vector3 } from 'three';
import type { GameSession } from '../../../contracts/app';
import type { Actor, SimEvent, Zone } from '../../../contracts/sim';
import { BossShapes, SHADES, type FormSpec } from '../bossShapes';
import { ELEM, TINT } from '../palette';
import { SPR, type FxKit } from '../types';
import type { Pal } from '../zonesGl';
import { chips, dust, embers, gather, impactHeavy, motes } from './elements';
import { chest, Pace, rnd, tall, TAU, type Grip, type Stage } from './util';

const FIRE = ELEM.fire, VIO = '#a23cff', PALE = '#f2dcff', SOOT = '#3a3038', NIGHT = '#1c0736';
type Cx = { st: Stage; k: FxKit; f: BossShapes; a: Actor; aim: number; /** laufende Aktion */ on: Grip };
interface CastFx { /** ab Beginn des Ausholens */ windup?: (c: Cx, w: number) => void; /** im Augenblick des Auslösens */ active?: (c: Cx, t: number) => void }
const fwd = (a: { x: number; z: number }, dir: number, d: number) => ({ x: a.x + Math.sin(dir) * d, z: a.z + Math.cos(dir) * d });

// ------------------------------------------------------------ Bausteine Glut
/** Lädt an dieser Stelle gerade eine Gefahrenfläche? Dann bleibt der Boden frei: kein Krater, keine Krone */
const armed = (st: Stage, x: number, z: number, r: number) => { for (const q of st.s?.state.zones ?? []) { if (q.t >= q.arm) continue; const s = q.shape, d = Math.hypot(q.x - x, q.z - z); if (s.k === 'rect' ? d < r + s.l : s.k === 'ring' ? d + r > s.inner && d < s.r + r : d < r + s.r) return true; } return false; };
/** Schwerer Einschlag: Platten, Brocken und Staub des Stoffs, dazu Krater und Krone, solange dort nichts lädt. p: 0.5 klein … 1.6 Landung */
function impact(st: Stage, f: BossShapes, x: number, z: number, r: number, p: number, pal: Pal = 'fire') {
  const hot = pal === 'fire', S = Math.sqrt(p), free = !armed(st, x, z, r); impactHeavy(st, hot ? 'fire' : 'shadow', x, z, free ? r : r * 0.8, Math.min(1.25, p), { quiet: true });
  if (free) { f.add({ form: 'crater', x, z, w: r * 0.9, life: 1.5 + 0.5 * p, pal, dir: rnd(0, TAU) }); f.add({ form: hot ? 'crown' : 'spikes', x, z, w: r * 0.95 * S, h: r * 0.66 * S, life: 0.44 + 0.1 * p, pal, on: 'bill' }); }
  st.k.ctx.shake(x, z, Math.min(0.75, 0.34 * p + 0.12)); if (p >= 0.9) st.k.ctx.shock(x, z, Math.min(0.55, 0.32 * p));
}
/** Hammerkopf im Raum: hinter der Spitze des Schafts */
const hammer = (st: Stage, a: Actor) => st.socket(a, 'weaponTip');
/** kleiner Trefferstopp des Bosses: der Schlag wiegt */
const weigh = (c: Cx, s: number) => c.k.ctx.hitstop([c.a.id], s);
/** Glut sammelt sich im Hammer: Funken fliegen aus dem Boden in den Kopf, kurz vor dem Schlag blitzt er */
function heatUp(c: Cx, w: number, n = 7) {
  const { st, k } = c; st.beats(c.on, 0, w - 0.13, 0.13, (b, i) => { const p = hammer(st, b); gather(k, 'fire', p.x, p.y, p.z, 1.6, 0.24, n); st.light(p.x, p.y, p.z, FIRE.main, 5 + (i * 14) / (w / 0.13), 5, 0.2); });
  st.at(c.on, w - 0.24, (b) => { const p = hammer(st, b); k.emit({ sprite: SPR.star, n: 1, x: p.x, y: p.y, z: p.z, life: 0.24, size: 3.2, grow: 0.3, spin: 0, color: FIRE.core, hdr: 2.6, keep: true }); });
}
/** Spur des Hammers beim Überkopfschlag, senkrecht in Schlagrichtung */
const downArc = (c: Cx, w: number, R = 4.5, pal: Pal = 'fire') => c.st.at(c.on, w - 0.09, (b) => c.f.add({ form: 'arc', x: b.x, y: b.y + 2.4, z: b.z, w: R, h: R, life: 0.32, pal, on: 'swing', dir: b.action?.aim ?? c.aim, a: -0.75, b: 2.15 }));
/** Schlacke stiebt aus dem Ofen in Richtung `dir` */
function spit(c: Cx, dir: number, n: number, v = 9, spread = 0.35) { const p = c.st.socket(c.a, 'chest'), x = p.x + Math.sin(dir) * 0.8, z = p.z + Math.cos(dir) * 0.8, y = p.y; c.k.emit({ sprite: SPR.flame, n: n * 0.5, x, y, z, r: 0.35, dir, spread, speed: [v * 0.5, v], up: [1, 4], gravity: 9, drag: 0.6, life: [0.45, 0.8], size: [0.7, 1.3], grow: 0.5, color: FIRE.main, color2: FIRE.dark, hdr: 1.7 }); c.k.emit({ sprite: SPR.splat, n: n * 0.5, x, y, z, r: 0.3, dir, spread, speed: [v * 0.6, v * 1.2], up: [2, 5.5], gravity: 14, life: [0.5, 0.85], size: [0.55, 1.1], color: '#ff8a24', color2: FIRE.dark, hdr: 1.8 }); }

/** Stelle, an der der Hammerkopf den Boden trifft; ohne brauchbare Haltung `d` Meter voraus */
const struck = (c: Cx, d: number) => { const h = hammer(c.st, c.a), q = Math.hypot(h.x - c.a.x, h.z - c.a.z); return h.y < c.a.scale * 0.9 && q > 1.2 && q < d + 2.4 ? { x: h.x, z: h.z } : fwd(c.a, c.aim, d); };
/** Zeitpunkt des Auslösens in der Aktion */
const w0 = (c: Cx) => c.a.action?.t ?? 0;

const TYRANT: Record<string, CastFx> = {
  at_hammer: { windup: (c, w) => { heatUp(c, w); downArc(c, w); dust(c.k, c.a.x, c.a.z, 1.4, 6, 0.7); }, active: (c) => weigh(c, 0.09) },
  at_hammer_chain: { windup: (c, w) => { heatUp(c, w, 5); downArc(c, w, 4.1); }, active: (c) => weigh(c, 0.05) },
  at_sweep: { windup: (c, w) => { // der Kopf schleift im Kreis und zieht Funken
    c.st.beats(c.on, 0, w * 0.9, w / 6, (b) => { const p = hammer(c.st, b), x = p.x, z = p.z; c.k.emit({ sprite: SPR.streak, n: 6, x, y: 0.2, z, r: 0.3, speed: [1, 4], up: [2, 5], gravity: 14, life: [0.25, 0.5], size: [0.2, 0.4], stretch: 1.3, color: FIRE.core, color2: FIRE.main, hdr: 2.3 }); dust(c.k, x, z, 0.6, 3, 0.7); }); },
  active: (c) => { const { a, f, st, k, aim } = c, y = 1.15; f.add({ form: 'arc', x: a.x, y, z: a.z, w: 6.5, life: 0.4, pal: 'fire', on: 'flat', dir: aim, a: -1.42, b: 1.42 }); f.add({ form: 'arc', x: a.x, y: 0.4, z: a.z, w: 4.9, life: 0.4, delay: 0.03, pal: 'fire', on: 'flat', dir: aim, a: -1.3, b: 1.3, alpha: 0.6 });
    for (let i = 0; i < 9; i++) st.later(0.01 + i * 0.012, () => { const p = fwd(a, aim - 1.3 + (i / 8) * 2.6, 5.4); dust(k, p.x, p.z, 0.8, 2, 0.9, '#a8948a', aim - 1.3 + (i / 8) * 2.6 + 1.2, 0.6); k.emit({ sprite: SPR.streak, n: 4, x: p.x, y: 0.7, z: p.z, r: 0.4, dir: aim - 1.3 + (i / 8) * 2.6 + 1.3, spread: 0.4, speed: [5, 12], up: [1, 4], gravity: 10, drag: 2, life: [0.25, 0.5], size: [0.3, 0.6], stretch: 1.4, color: FIRE.core, color2: FIRE.main, hdr: 2.3 }); }); k.ctx.shake(a.x, a.z, 0.3); k.ctx.kick(aim + 0.8, 0.14); weigh(c, 0.03); } },
  at_sparks: { windup: (c, w) => heatUp(c, w, 6), active: (c, t) => { // Ambossschlag: zwei Funkengarben aus dem Aufschlagpunkt des Hammers
    const go = (first: boolean) => { const b = c.st.actor(c.a.id); if (!b || b.dead) return; const p = fwd(b, c.aim, 2.7), k = c.k; c.f.add({ form: 'crown', x: p.x, z: p.z, w: 1.7, h: 1.15, life: 0.34, pal: 'fire', on: 'bill' }); c.f.add({ form: 'crater', x: p.x, z: p.z, w: 1.5, life: 1.3, pal: 'fire' }); c.f.add({ form: 'arc', x: b.x, y: 1.6, z: b.z, w: 3.6, h: 3.6, life: 0.3, pal: 'fire', on: 'flat', dir: c.aim, a: first ? -1.9 : 1.6, b: first ? 0.9 : -1.4 });
      k.emit({ sprite: SPR.streak, n: 34, x: p.x, y: 0.5, z: p.z, r: 0.3, dir: c.aim, spread: 0.75, speed: [6, 17], up: [1, 6], gravity: 12, drag: 1.4, life: [0.35, 0.75], size: [0.3, 0.7], stretch: 1.5, color: FIRE.core, color2: FIRE.main, hdr: 2.6 }); k.emit({ sprite: SPR.shard, n: 6, x: p.x, y: 0.4, z: p.z, dir: c.aim, spread: 0.8, speed: [3, 8], up: [2, 5], gravity: 15, life: [0.5, 0.8], size: [0.2, 0.42], color: '#ff9a3a', color2: SOOT, hdr: 1.6, spin: 7 }); c.st.light(p.x, 1, p.z, FIRE.main, 30, 9, 0.28); k.ctx.shake(p.x, p.z, 0.3); weigh(c, 0.05); };
    go(true); c.st.later(t, () => go(false)); } },
  at_fissures: { windup: (c, w) => { heatUp(c, w, 6); }, active: (c) => { const p = struck(c, 2.4); impact(c.st, c.f, p.x, p.z, 1.9, 0.75); weigh(c, 0.07); c.st.beats(c.on, w0(c), w0(c) + 0.46, 0.12, () => { chips(c.k, p.x, p.z, 1.3, 5, 6, '#5a4a46'); c.k.ctx.shake(p.x, p.z, 0.16); embers(c.k, p.x, p.z, 0.8, 8); }); } },
  at_leap: { windup: (c, w) => { c.st.beats(c.on, 0, w * 0.75, w / 5, (b) => c.k.emit({ sprite: SPR.smoke, n: 5, x: b.x, y: 0.3, z: b.z, r: 2.4, rim: true, speed: [-3, -1.6], up: [0.1, 0.4], drag: 2, life: [0.35, 0.55], size: [0.5, 0.9], color: TINT.dust, color2: TINT.dustLo, alpha: 0.8 })); }, active: (c, t) => {
    const { a, f, k, st } = c; f.add({ form: 'crater', x: a.x, z: a.z, w: 1.9, life: 1.8, pal: 'smoke', a: 1 }); dust(k, a.x, a.z, 2.2, 18, 1.2, '#a8948a'); chips(k, a.x, a.z, 1.6, 12, 8, '#5a4a46'); k.ctx.shake(a.x, a.z, 0.3);
    const w = w0(c); st.beats(c.on, w, w + t, 0.06, (b) => { const p = hammer(st, b); k.emit({ sprite: SPR.flame, n: 2, x: p.x, y: p.y, z: p.z, r: 0.4, life: [0.25, 0.4], size: [0.7, 1.3], grow: 0.4, color: FIRE.main, color2: FIRE.dark, hdr: 1.8, keep: true }); }); st.at(c.on, w + t - 0.12, (b) => f.add({ form: 'arc', x: b.x, y: 2.6, z: b.z, w: 4.8, h: 4.8, life: 0.34, pal: 'fire', on: 'swing', dir: c.aim, a: -0.4, b: 2.2 })); } },
  at_ashrain: { windup: (c, w) => gatherFurnace(c, w), active: (c) => { // die Esse speit senkrecht in den Himmel
    c.st.repeat(12, 0.07, () => { const b = c.st.actor(c.a.id); if (!b || b.dead) return; const p = c.st.socket(b, 'chest'), x = p.x, y = p.y, z = p.z; c.k.emit({ sprite: SPR.flame, n: 4, x, y, z, r: 0.45, speed: [0.2, 1.4], up: [10, 17], drag: 0.6, life: [0.4, 0.75], size: [0.9, 1.7], grow: 0.45, color: FIRE.main, color2: FIRE.dark, hdr: 1.7, keep: true }); c.k.emit({ sprite: SPR.streak, n: 5, x, y, z, r: 0.5, speed: [0.5, 3], up: [11, 20], drag: 0.4, life: [0.5, 0.9], size: [0.3, 0.6], stretch: 1.5, color: FIRE.core, color2: FIRE.main, hdr: 2.5 }); c.k.emit({ sprite: SPR.smoke, n: 2, x, y: y + 1, z, r: 0.6, speed: [0.3, 1.6], up: [6, 11], drag: 0.9, life: [0.8, 1.3], size: [1, 1.8], grow: 1.8, color: SOOT, color2: TINT.ink, alpha: 0.75 }); c.st.light(x, y + 1, z, FIRE.main, 22, 11, 0.16); });
    c.f.add({ form: 'crown', x: c.a.x, y: tall(c.a) * 0.55, z: c.a.z, w: 2.3, h: 2.3, life: 0.5, pal: 'fire', on: 'bill' }); c.k.ctx.shake(c.a.x, c.a.z, 0.35); } },
  at_call: { windup: (c, w) => gatherFurnace(c, w), active: (c) => { spit(c, c.aim + 0.7, 26, 12, 0.6); spit(c, c.aim - 0.4, 14, 10, 0.5); c.st.light(c.a.x, chest(c.a), c.a.z, FIRE.main, 28, 9, 0.35); } },
  at_forge: { windup: () => {}, active: (c) => { weigh(c, 0.1); } },
  at_hunt: { windup: (c, w) => heatUp(c, w, 4), active: (c) => { // Stielende in den Boden, die Linke weist: eine Funkenlinie läuft voraus
    const { a, k, f, aim, st } = c, b = fwd(a, aim - 0.5, 1.7); f.add({ form: 'crater', x: b.x, z: b.z, w: 1.2, life: 1.6, pal: 'fire' }); f.add({ form: 'wave', x: b.x, z: b.z, w: 1.8, life: 0.4, pal: 'grit', over: true }); chips(k, b.x, b.z, 0.9, 8, 6, '#5a4a46'); k.ctx.shake(b.x, b.z, 0.26); const h = st.socket(a, 'offhand'), x = h.x, y = h.y, z = h.z;
    k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.26, size: 2, grow: 0.4, spin: 0, color: FIRE.core, hdr: 2.6 }); k.emit({ sprite: SPR.streak, n: 18, x, y, z, r: 0.2, dir: aim, spread: 0.07, speed: [9, 20], up: [-2.6, -0.6], drag: 0.9, life: [0.3, 0.5], size: [0.35, 0.7], stretch: 1.6, color: FIRE.core, color2: FIRE.main, hdr: 2.6 }); weigh(c, 0.04); } },
  at_flood: { windup: (c, w) => gatherFurnace(c, w), active: (c) => { // Lavaschwall aus dem Ofenmaul, dahinter läuft die Front bis an den Rand
    const { a, f, st, k } = c; st.repeat(7, 0.07, (i) => { spit({ ...c, a: c.on() ?? a }, c.aim + Math.sin(i * 2.1) * 0.35, 12, 11, 0.5); }); f.add({ form: 'crown', x: fwd(a, c.aim, 2).x, z: fwd(a, c.aim, 2).z, w: 3.2, h: 1.7, life: 0.6, pal: 'fire', on: 'bill' }); f.add({ form: 'crater', x: fwd(a, c.aim, 2.2).x, z: fwd(a, c.aim, 2.2).z, w: 2.8, life: 2.4, pal: 'fire' }); k.ctx.shake(a.x, a.z, 0.5); } },
};
/** Luft wird in den Ofen gesogen, die Glut schwillt an */
function gatherFurnace(c: Cx, w: number) { c.st.beats(c.on, 0, w, 0.12, (b, i) => { const p = c.st.socket(b, 'chest'), x = p.x, y = p.y, z = p.z; gather(c.k, 'fire', x, y, z, 2.6, 0.3, 6); c.st.light(x, y, z, FIRE.main, 6 + i * 2.5, 7, 0.2); if (i % 2) c.k.emit({ sprite: SPR.flame, n: 2, x, y: y + 0.3, z, r: 0.4, up: [1.6, 3.2], life: [0.3, 0.5], size: [0.6, 1.1], grow: 0.4, color: FIRE.main, color2: FIRE.dark, hdr: 1.8, keep: true }); }); }

// ------------------------------------------------------------ Bausteine Schatten
/** Halbmesser des Strahlenkranzes: ragt nur wenig über die Scheibe hinaus */
const SUN_R = 2.7, SUN = new Vector3();
const heartAt = (st: Stage, a: Actor) => st.socket(a, 'chest');
/** Dunkel strömt ins Herz, das Licht darin schwillt an */
function drawDark(c: Cx, w: number, n = 7, r = 3) { c.st.beats(c.on, 0, w, 0.13, (b, i) => { const p = heartAt(c.st, b), x = p.x, y = p.y, z = p.z; gather(c.k, 'shadow', x, y, z, r, 0.3, n); c.st.light(x, y, z, VIO, 4 + i * 2, 7, 0.2); }); }
/** Glassplitter und Tuschefetzen stieben auf */
function splinter(k: FxKit, x: number, y: number, z: number, n: number, v = 6, dir?: number, spread?: number) {
  k.emit({ sprite: SPR.shard, n: n * 0.6, x, y, z, r: 0.5, dir, spread, speed: [v * 0.4, v], up: [1, 5], gravity: 12, life: [0.5, 0.9], size: [0.22, 0.55], color: '#c08aff', color2: NIGHT, hdr: 1.6, spin: 8 }); k.emit({ sprite: SPR.ash, n: n * 0.6, x, y, z, r: 0.6, dir, spread, speed: [v * 0.3, v * 0.8], up: [0.5, 3], drag: 2.4, life: [0.4, 0.8], size: [0.6, 1.1], color: '#2a0d4c', color2: TINT.ink });
}
const HEART: Record<string, CastFx> = {
  eh_lash: { windup: (c, w) => drawDark(c, w, 5, 2.4), active: (c) => { const { a, f, k, aim } = c; for (const [y, r, d, h] of [[1.9, 5.5, 0, 1], [1.3, 5.0, 0.03, 0.9], [0.7, 4.4, 0.06, 0.8]] as const) f.add({ form: 'arc', x: a.x, y, z: a.z, w: r, life: 0.36 * h + 0.08, delay: d, pal: 'eclipse', on: 'flat', dir: aim, a: -1.3, b: 1.3 }); k.ctx.shake(a.x, a.z, 0.24); k.ctx.kick(aim + 0.8, 0.1); const p = fwd(a, aim, 3.6); splinter(k, p.x, 1, p.z, 16, 8, aim + 1.2, 0.8); c.st.light(p.x, 1.4, p.z, VIO, 22, 8, 0.28); } },
  eh_thorns: { windup: (c, w) => { drawDark(c, w, 5, 2.6); c.st.beats(c.on, 0, w * 0.75, w / 5, (b) => c.k.emit({ sprite: SPR.ash, n: 5, x: b.x, y: 0.3, z: b.z, r: 2.6, rim: true, speed: [-2.4, -1], up: [0.2, 0.8], life: [0.3, 0.5], size: [0.5, 0.9], color: '#2a0d4c', color2: TINT.ink })); } },
  eh_nova: { windup: (c, w) => drawDark(c, w, 9, 3.6), active: (c) => { const { a, f, k } = c, p = heartAt(c.st, a), x = p.x, y = p.y, z = p.z; k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.3, size: 4.4, grow: 0.3, color: PALE, hdr: 2.6, spin: 0, keep: true }); splinter(k, x, y, z, 22, 7); c.st.light(x, y, z, VIO, 40, 14, 0.5); k.ctx.shock(a.x, a.z, 0.35); k.ctx.shake(a.x, a.z, 0.3); } },
  eh_spiral: { windup: (c, w) => drawDark(c, w, 8, 3.2), active: (c) => { splinter(c.k, c.a.x, chest(c.a), c.a.z, 14, 6); } },
  eh_rifts: { windup: (c, w) => drawDark(c, w, 5, 2.6), active: (c) => { const p = fwd(c.a, c.aim, 1.9); c.f.add({ form: 'spikes', x: p.x, z: p.z, w: 2.2, h: 1.4, life: 0.55, pal: 'eclipse', on: 'bill' }); c.f.add({ form: 'crater', x: p.x, z: p.z, w: 2, life: 1.8, pal: 'eclipse' }); splinter(c.k, p.x, 0.6, p.z, 16, 7); c.k.ctx.shake(p.x, p.z, 0.34); c.st.light(p.x, 1, p.z, VIO, 24, 8, 0.3); } },
  eh_fold: { windup: (c, w) => { drawDark(c, w, 8, 2.8); c.st.at(c.on, w - 0.2, (b) => c.k.pillar(b.x, b.z, 7, 0.3, PALE, 0.4, 2.2)); } },
  eh_echo_stag: { windup: (c, w) => drawDark(c, w, 5) }, eh_echo_oracle: { windup: (c, w) => drawDark(c, w, 5), active: (c) => shadeNear(c, 'drowned_oracle', 1.9, 0.62) }, eh_echo_tyrant: { windup: (c, w) => drawDark(c, w, 5) },
  // der Wächter steht vor dem Herzen und schlägt genau dann zu, wenn die Wellen starten
  eh_echo_guardian: { windup: (c, w) => { drawDark(c, w, 5); shadeNear(c, 'fallen_guardian', w + 0.7, w / (w + 0.7), -4.2, 2); }, active: (c) => { const p = fwd(c.a, c.aim, 3); impact(c.st, c.f, p.x, p.z, 1.9, 0.8, 'eclipse'); } },
  eh_dusk: { windup: (c, w) => { drawDark(c, w, 12, 5); }, active: (c) => { const p = heartAt(c.st, c.a); splinter(c.k, p.x, p.y, p.z, 24, 9); c.k.ctx.shock(c.a.x, c.a.z, 0.5); c.k.ctx.shake(c.a.x, c.a.z, 0.4); } },
  eh_beams: { windup: (c, w) => drawDark(c, w, 10, 3.4), active: (c) => { splinter(c.k, c.a.x, chest(c.a), c.a.z, 14, 7); c.k.ctx.shake(c.a.x, c.a.z, 0.3); } },
  eh_sealed: { windup: () => {}, active: () => {} },
};
const SHADE_H: Record<keyof typeof SHADES, number> = { hollow_stag: 2.6, fallen_guardian: 2.8, drowned_oracle: 2.9, ash_tyrant: 3 };
/** Breite und Höhe der Zeichenfläche je Figur (Vielfaches ihrer halben Höhe): ausgeholte Waffen passen ganz hinein */
const SHADE_W: Record<keyof typeof SHADES, number> = { hollow_stag: 1.3, fallen_guardian: 1.55, drowned_oracle: 1.3, ash_tyrant: 1.85 }, SHADE_T: Record<keyof typeof SHADES, number> = { hollow_stag: 1, fallen_guardian: 1.1, drowned_oracle: 1, ash_tyrant: 1.25 };
const shade = (id: keyof typeof SHADES, x: number, z: number, life: number, strike: number, flip = false): FormSpec => ({ form: 'shade', x, z, w: SHADE_H[id] * SHADE_W[id], h: SHADE_H[id] * SHADE_T[id], life, pal: 'eclipse', on: 'bill', a: SHADES[id], b: strike, flip });
/** Stelle neben dem Boss in Bildrichtungen: `r` nach rechts, `b` nach hinten (Kamera steht fest auf +x/+z) */
const beside = (o: { x: number; z: number }, r: number, b: number) => ({ x: o.x + 0.707 * (r - b), z: o.z - 0.707 * (r + b) }), side = (aim: number) => (Math.sin(aim) - Math.cos(aim) > 0 ? -1 : 1);
function shadeNear(c: Cx, id: keyof typeof SHADES, life: number, strike: number, r = 3.6, b = 2) { const s = side(c.aim), p = beside(c.a, s * r, b); c.f.add(shade(id, p.x, p.z, life, strike, s > 0)); splinter(c.k, p.x, 1, p.z, 10, 3); }

export const CAST_FX: Record<string, CastFx> = { ...TYRANT, ...HEART };
export const BOSSES_B = new Set(['ash_tyrant', 'eclipse_heart']);

/** Leerenriss: die Felder einer Bahn zeichnen Stücke desselben Spalts, über die Fugen hinweg. `alpha` über 1 trägt die Lage auf der Bahn */
const RIFT_HALF = 1.24, riftSeed = (z: Zone) => Math.abs(Math.round((z.x * Math.cos(z.rot) - z.z * Math.sin(z.rot)) * 3)) % 13, riftAlong = (x: number, z: number, r: number) => 65 - RIFT_HALF + x * Math.sin(r) + z * Math.cos(r);
/** Augenblick, in dem eine Zone zündet (nach der Vorwarnzeit) */
const ERUPT: Record<string, (st: Stage, f: BossShapes, z: Zone) => void> = {
  hunting_fissure: (st, f, z) => { f.add({ form: 'crown', x: z.x, z: z.z, w: 1.35, h: 1.15, life: 0.44, pal: 'fire', on: 'bill' }); f.add({ form: 'crater', x: z.x, z: z.z, w: 1.5, life: 1.6, pal: 'fire' }); embers(st.k, z.x, z.z, 0.8, 8); chips(st.k, z.x, z.z, 0.8, 5, 6, '#5a4a46'); st.k.ctx.shake(z.x, z.z, 0.12); },
  ash_meteor: (st, f, z) => impact(st, f, z.x, z.z, 1.7, 0.6), leap_landing: () => {}, forge_embers: (st, f, z) => { f.add({ form: 'crown', x: z.x, z: z.z, w: 1.3, h: 1, life: 0.4, pal: 'fire', on: 'bill' }); embers(st.k, z.x, z.z, 0.9, 6); },
  lava_fissure: (st, f, z) => { const l = z.shape.k === 'rect' ? z.shape.l : 4, o = z.shape.k === 'rect' ? z.shape.offset ?? 0 : 0, n = Math.max(2, Math.round(l / 3.6)); for (let i = 0; i < n; i++) st.later(i * 0.05, () => { const p = fwd(z, z.rot, o + ((i + 0.5) / n) * l); f.add({ form: 'crown', x: p.x, z: p.z, w: 1.05, h: 1 + 0.3 * (i % 2), life: 0.38, pal: 'fire', on: 'bill' }); chips(st.k, p.x, p.z, 0.8, 4, 7, '#5a4a46'); embers(st.k, p.x, p.z, 0.6, 5); }); const m = fwd(z, z.rot, o + l / 2); st.light(m.x, 1, m.z, FIRE.main, 26, l, 0.35); st.k.ctx.shake(m.x, m.z, 0.24); },
  void_rift_line: (st, f, z) => { const o = z.shape.k === 'rect' ? (z.shape.offset ?? 0) + z.shape.l / 2 : 0, p = fwd(z, z.rot, o); f.add({ form: 'crack', x: p.x, z: p.z, w: 0.95, h: RIFT_HALF, life: 0.95, pal: 'eclipse', dir: z.rot, seed: riftSeed(z), a: 0.95, b: 2, alpha: riftAlong(p.x, p.z, z.rot), over: true }); if (z.id % 3 === 0) { f.add({ form: 'spikes', x: p.x, z: p.z, w: 1.3, h: 1.05, life: 0.5, pal: 'eclipse', on: 'bill' }); splinter(st.k, p.x, 0.5, p.z, 7, 5); st.light(p.x, 1, p.z, VIO, 12, 5, 0.22); } else chips(st.k, p.x, p.z, 0.6, 3, 5, '#3a2456'); },
  void_thorn: (st, f, z) => { f.add({ form: 'spikes', x: z.x, z: z.z, w: 1.05, h: 1, life: 0.62, pal: 'eclipse', on: 'bill' }); splinter(st.k, z.x, 0.4, z.z, 3, 4); },
  heart_ring: (st, f, z) => { if (z.shape.k !== 'ring') return; const r = (z.shape.r + z.shape.inner) / 2, n = Math.round(5 + r * 1.1), h = Math.min(1.25, (z.shape.r - z.shape.inner) * 0.42); for (let i = 0; i < n; i++) { const p = fwd(z, (i / n) * TAU + r, r); f.add({ form: 'spikes', x: p.x, z: p.z, w: h, h, life: 0.5, delay: (i % 3) * 0.02, pal: 'eclipse', on: 'bill' }); if (i % 2) splinter(st.k, p.x, 0.5, p.z, 4, 4); } st.k.ctx.shake(z.x, z.z, 0.2); },
  fold_exit: (st, f, z) => { impact(st, f, z.x, z.z, 2.5, 1, 'eclipse'); st.k.pillar(z.x, z.z, 7, 0.4, PALE, 0.4, 2.2); },
  echo_hammer: (st, f, z) => impact(st, f, z.x, z.z, 2.7, 1, 'eclipse'), echo_flood: (st, f, z) => { if (z.shape.k === 'rect') { const n = Math.round(z.shape.l / 2.6), o = z.shape.offset ?? 0; for (let i = 0; i < n; i++) { const p = fwd(z, z.rot, o + ((i + 0.5) / n) * z.shape.l); f.add({ form: 'spikes', x: p.x, z: p.z, w: 1.4, h: 0.95, life: 0.5, delay: i * 0.02, pal: 'eclipse', on: 'bill' }); } } },
  echo_wave: (st, f, z) => { const o = z.shape.k === 'rect' ? (z.shape.offset ?? 0) + z.shape.l / 2 : 0, p = fwd(z, z.rot, o); f.add({ form: 'spikes', x: p.x, z: p.z, w: 1.5, h: 1.05, life: 0.48, pal: 'eclipse', on: 'bill' }); chips(st.k, p.x, p.z, 0.9, 5, 6, '#3a2456'); if (z.id % 3 === 0) { st.light(p.x, 1, p.z, VIO, 12, 5, 0.2); st.k.ctx.shake(p.x, p.z, 0.08); } },
  echo_embers: (_, f, z) => { f.add({ form: 'spikes', x: z.x, z: z.z, w: 1.2, h: 0.9, life: 0.45, pal: 'eclipse', on: 'bill' }); }, heart_counter_ring: () => {},
};

/** Blickt auf ein Ereignis und sagt, ob es hier vollständig gezeichnet wurde */
export function createBossesB(st: Stage) {
  const k = st.k, f = new BossShapes(k.ctx, { value: 0 }), seen = new Map<number, number>(), orbs = new Set<number>(); let boss: Actor | null = null, down = 0, dx = 0, dz = 0, tick = 0, strokes = 0, pulse = 0, was: string = ''; const pace = new Pace();
  const cx = (a: Actor): Cx => ({ st, k, f, a, aim: a.action?.aim ?? a.facing, on: st.during(a) });
  /** Mitte der schwarzen Scheibe (nicht der Leib davor); gilt bis zum nächsten Aufruf */
  const sunAt = (a: Actor) => k.ctx.figure(a.id)?.bone?.('x_sonnenherz', SUN) ?? SUN.copy(heartAt(st, a));
  /** Strahlenkranz hinter der Scheibe */
  const corona = (a: Actor, w: number, life: number, pal: Pal) => { const p = sunAt(a); f.add({ form: 'corona', x: p.x, y: p.y, z: p.z, w, life, pal, on: 'face', a: 1 }); };

  /** Auftritt des Fürsten: der Ofen zündet, er stampft den Hammer auf. Beginn = Beginn der Bewegung `intro` */
  const introTyrant = (a: Actor) => {
    st.repeat(4, 0.14, () => { const p = heartAt(st, a); k.emit({ sprite: SPR.smoke, n: 2, x: p.x, y: p.y, z: p.z, r: 0.4, up: [0.5, 1.2], life: [0.5, 0.9], size: [0.5, 0.9], color: SOOT, color2: TINT.ink, alpha: 0.7 }); });
    st.later(0.62, () => { const b = st.actor(a.id); if (!b) return; const p = heartAt(st, b), x = p.x, y = p.y, z = p.z; k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.3, size: 4, grow: 0.4, spin: 0, color: FIRE.core, hdr: 2.8, keep: true }); f.add({ form: 'crown', x: b.x, y: 1.4, z: b.z, w: 2.4, h: 2.1, life: 0.6, pal: 'fire', on: 'bill' }); k.emit({ sprite: SPR.streak, n: 30, x, y, z, r: 0.4, speed: [2, 7], up: [3, 10], gravity: 9, life: [0.5, 1], size: [0.3, 0.6], stretch: 1.4, color: FIRE.core, color2: FIRE.main, hdr: 2.6 }); st.light(x, y, z, FIRE.main, 46, 14, 0.9); k.ctx.shake(b.x, b.z, 0.3); });
    st.repeat(6, 0.2, (i) => { if (i < 4) return; dust(k, a.x, a.z, 1.4, 4, 0.8); });
    st.later(2.06, () => { const b = st.actor(a.id); if (!b) return; const p = fwd(b, b.facing - 0.6, 1.8); f.add({ form: 'crater', x: p.x, z: p.z, w: 3, life: 3, pal: 'fire' }); f.add({ form: 'wave', x: b.x, z: b.z, w: 5, life: 0.5, pal: 'grit', over: true }); f.add({ form: 'crown', x: p.x, z: p.z, w: 2.4, h: 1.5, life: 0.5, pal: 'fire', on: 'bill' }); dust(k, b.x, b.z, 3, 22, 1.3, '#a8948a'); chips(k, p.x, p.z, 2.2, 14, 9, '#5a4a46'); embers(k, b.x, b.z, 3, 26); k.ctx.shake(b.x, b.z, 0.7); k.ctx.shock(b.x, b.z, 0.5); });
  };
  const phaseTyrant = (a: Actor, phase: number) => {
    st.repeat(10, 0.13, (i) => { const b = st.actor(a.id); if (!b) return; const p = heartAt(st, b), x = p.x, y = p.y, z = p.z; gather(k, 'fire', x, y, z, 3.2, 0.32, 6 + i); st.light(x, y, z, FIRE.main, 6 + i * 4, 9, 0.2); if (i > 4) { chips(k, b.x, b.z, 1.6, 3, 4, '#5a4a46'); k.ctx.shake(b.x, b.z, 0.08 + i * 0.012); } });
    st.later(1.52, () => { const b = st.actor(a.id); if (!b) return; impact(st, f, b.x, b.z, 2.5 + phase * 0.25, 1.5); f.add({ form: 'wave', x: b.x, z: b.z, w: 6.5, life: 0.55, pal: 'grit' }); k.emit({ sprite: SPR.shard, n: 26, x: b.x, y: 3, z: b.z, r: 1.4, speed: [4, 12], up: [4, 11], gravity: 17, life: [0.8, 1.4], size: [0.4, 1], color: '#6a5a54', color2: TINT.ink, spin: 8 }); k.ctx.shock(b.x, b.z, 0.7); st.light(b.x, 3, b.z, FIRE.main, 70, 20, 0.9); });
    for (let i = 0; i < 12; i++) st.later(1.6 + i * 0.09, () => { const b = st.actor(a.id); if (!b) return; const p = heartAt(st, b); k.emit({ sprite: SPR.flame, n: 4, x: p.x, y: p.y + 0.6, z: p.z, r: 0.9, speed: [0.3, 2], up: [5, 11], drag: 0.8, life: [0.4, 0.8], size: [0.8, 1.6], grow: 0.5, color: FIRE.main, color2: FIRE.dark, hdr: 1.6, keep: true }); });
  };
  /** Tod: letztes Auflodern, dann erlischt die Esse, schwarzer Rauch, zuletzt zerfällt die Schlacke */
  const downTyrant = (x: number, z: number) => {
    impact(st, f, x, z, 3, 1.1); st.repeat(9, 0.17, (i) => { const n = 9 - i; k.emit({ sprite: SPR.flame, n: n * 0.8, x, y: 3, z, r: 0.8, up: [3, 8 - i * 0.6], speed: [0.2, 2], drag: 0.8, life: [0.4, 0.7], size: [0.6, 1.4 - i * 0.08], grow: 0.4, color: i < 5 ? FIRE.main : '#b8301a', color2: FIRE.dark, hdr: 1.8 - i * 0.12 }); st.light(x, 2.6, z, i < 5 ? FIRE.main : '#a02a10', 34 - i * 3.6, 11, 0.24); });
    st.repeat(16, 0.15, (i) => k.emit({ sprite: SPR.smoke, n: 2, x: x + rnd(-0.6, 0.6), y: 2.4, z: z - 0.4, r: 0.6, speed: [0.1, 0.8], up: [2, 4.4], drag: 0.7, life: [1.2, 2], size: [0.9 + i * 0.03, 1.9], grow: 1.9, color: i < 6 ? '#574a4c' : SOOT, color2: TINT.ink, alpha: 0.8 }));
    st.later(1.05, () => { f.add({ form: 'wave', x, z, w: 4.5, life: 0.5, pal: 'grit' }); dust(k, x, z, 2.4, 14, 1.2, '#8d807c'); k.ctx.shake(x, z, 0.35); });
    st.later(2.5, () => { f.add({ form: 'crater', x, z, w: 3.4, life: 3.4, pal: 'smoke', a: 1 }); f.add({ form: 'wave', x, z, w: 6, life: 0.6, pal: 'gold' }); k.emit({ sprite: SPR.ash, n: 34, x, y: 1.6, z, r: 1.6, speed: [0.6, 3.4], up: [1.6, 5], drag: 1, life: [1, 1.9], size: [0.6, 1.4], color: '#6a6266', color2: TINT.ink }); k.pillar(x, z, 11, 1.6, TINT.soul, 1.5, 1.8); motes(k, x, z, 2, 26, TINT.soul); st.light(x, 2, z, TINT.soul, 30, 14, 1); k.ctx.shake(x, z, 0.3); });
  };

  const introHeart = (a: Actor) => { // Ketten aus Schatten spannen sich, reißen nacheinander, dann entzündet sich die Scheibe
    const n = 5; for (let i = 0; i < n; i++) { const an = (i / n) * TAU + 0.5, e = fwd(a, an, 7); st.later(0.02, () => { for (let j = 0; j < 2 + i; j++) st.later(j * 0.2, () => { const p = heartAt(st, st.actor(a.id) ?? a); k.beam(p.x, p.y, p.z, e.x, 0.2, e.z, j % 2 ? '#7a3ad0' : '#c9a4ff', 0.14, 0.3, 0.12); }); }); st.later(0.45 + i * 0.22, () => { const p = heartAt(st, st.actor(a.id) ?? a); splinter(k, (p.x + e.x) / 2, 1.8, (p.z + e.z) / 2, 12, 6); f.add({ form: 'crater', x: e.x, z: e.z, w: 1.2, life: 1.8, pal: 'eclipse' }); k.ctx.shake(e.x, e.z, 0.24); }); }
    st.later(1.75, () => { const b = st.actor(a.id) ?? a, p = heartAt(st, b), x = p.x, y = p.y, z = p.z; corona(b, SUN_R, 1.1, 'eclipse'); f.add({ form: 'wave', x: b.x, z: b.z, w: 6, life: 0.55, pal: 'eclipse' }); splinter(k, x, y, z, 34, 11); st.light(x, y, z, VIO, 70, 20, 0.9); k.ctx.shock(b.x, b.z, 0.7); k.ctx.shake(b.x, b.z, 0.6); });
  };
  const phaseHeart = (a: Actor, phase: number) => {
    st.repeat(10, 0.13, (i) => { const b = st.actor(a.id); if (!b) return; const p = heartAt(st, b); gather(k, 'shadow', p.x, p.y, p.z, 4.4, 0.34, 8 + i); st.light(p.x, p.y, p.z, VIO, 6 + i * 4, 10, 0.2); if (i > 4) k.ctx.shake(b.x, b.z, 0.07 + i * 0.01); });
    st.later(1.42, () => { const b = st.actor(a.id) ?? a, p = heartAt(st, b), x = p.x, y = p.y, z = p.z; corona(b, SUN_R, 0.9, 'eclipse'); f.add({ form: 'spikes', x: b.x, z: b.z, w: 5, h: 3.4, life: 0.8, pal: 'eclipse', on: 'bill' }); f.add({ form: 'crater', x: b.x, z: b.z, w: 3, life: 2.4, pal: 'eclipse' }); f.add({ form: 'wave', x: b.x, z: b.z, w: 6.5, life: 0.55, pal: 'eclipse' });
      k.emit({ sprite: SPR.shard, n: 16 + phase * 10, x, y: y + 0.6, z, r: 1.6, speed: [5, 14], up: [2, 10], gravity: 12, life: [0.8, 1.5], size: [0.5, 1.2], color: '#3b1a66', color2: TINT.ink, spin: 9 }); k.emit({ sprite: SPR.shard, n: 14, x, y: y + 0.6, z, r: 1.4, speed: [4, 11], up: [3, 9], gravity: 12, life: [0.7, 1.2], size: [0.2, 0.45], color: TINT.gold, hdr: 2, spin: 9 }); k.ctx.shock(b.x, b.z, 0.8); k.ctx.shake(b.x, b.z, 0.65); st.light(x, y, z, VIO, 80, 22, 0.9); });
  };
  /** Ende der Sonnenfinsternis: die Scheibe birst in Stücke, eine einzige Welle geht hinaus, dann kehrt das Licht zurück */
  const downHeart = (x: number, z: number) => {
    st.repeat(6, 0.18, (i) => { const an = i * 2.4; k.lance(x, 3, z, an, 6 + i, 0.6, '#ffe0a8', 0.42, 2.2); splinter(k, x, 3, z, 9, 7); k.ctx.shake(x, z, 0.18 + i * 0.05); st.light(x, 3, z, i % 2 ? VIO : '#ffe0a8', 26 + i * 6, 14, 0.24); });
    st.later(1.15, () => { f.add({ form: 'crater', x, z, w: 3, life: 4, pal: 'gold', a: 1 }); f.add({ form: 'wave', x, z, w: 9, life: 0.8, pal: 'gold' }); // eine Welle, die Scheibe geht als Stoff zu Bruch
      k.debris({ shape: 'slab', n: 16, x, y: 3.2, z, r: 1.3, speed: [2.5, 8], up: [3, 9], gravity: 12, life: [1.5, 2.3], size: [0.28, 0.72], color: '#3a2460', lo: '#160f24' }); k.debris({ shape: 'splinter', n: 14, x, y: 3.2, z, r: 1.5, speed: [3, 9], up: [4, 10], gravity: 13, life: [1.2, 1.9], size: [0.2, 0.45], color: '#d8a850', lo: '#6a4a24' }); st.later(0.25, () => k.pillar(x, z, 15, 2.4, '#ffe2a0', 2.4, 2.2)); k.ctx.shock(x, z, 1); k.ctx.shake(x, z, 0.8); st.light(x, 4, z, '#ffe0a8', 90, 26, 1.4); });
    st.repeat(6, 0.3, (i) => { if (i < 1) return; st.later(1.1, () => { motes(k, x, z, 4 + i * 2.4, 16, i % 2 ? '#ffd58a' : TINT.soul); k.emit({ sprite: SPR.leaf, n: 8, x, y: 3, z, r: 3 + i * 1.6, speed: [0.4, 1.8], up: [0.2, 1.4], gravity: 1.2, life: [1.2, 2.2], size: [0.2, 0.4], color: '#e4d8ba', spin: 3 }); }); });
  };
  const FX: Record<string, (e: Extract<SimEvent, { type: 'fx' }>) => void> = {
    forge_slam: (e) => impact(st, f, e.x, e.z, e.r, boss?.action?.id === 'at_leap' ? 1.5 : boss?.action?.id === 'at_hammer_chain' ? 0.85 : 1.1),
    forge_strike: () => { const a = boss; if (!a) return; strokes++; const p = struck(cx(a), 2.7), w = Math.min(1, strokes / 6), hot = w > 0.6 ? '#fff6e0' : FIRE.core, n = 22 + w * 26;
      f.add({ form: 'crown', x: p.x, z: p.z, w: 1.6 + w, h: 1.1 + w * 0.7, life: 0.38, pal: w > 0.6 ? 'gold' : 'fire', on: 'bill' }); f.add({ form: 'wave', x: p.x, z: p.z, w: 1.8 + w * 0.8, life: 0.4, pal: 'grit' }); k.emit({ sprite: SPR.streak, n, x: p.x, y: 0.6, z: p.z, r: 0.25, speed: [3, 12], up: [3, 10 + w * 4], gravity: 17, drag: 0.6, life: [0.4, 0.9], size: [0.3, 0.65], stretch: 1.5, color: hot, color2: FIRE.main, hdr: 2.7 }); k.emit({ sprite: SPR.star, n: 1, x: p.x, y: 0.8, z: p.z, life: 0.18, size: 2.4 + w * 1.6, grow: 0.4, color: hot, hdr: 2.6 }); st.light(p.x, 1.2, p.z, w > 0.6 ? '#ffe0b0' : FIRE.main, 26 + w * 30, 10, 0.32); k.ctx.hitstop([a.id], 0.06); if (strokes === 1) f.add({ form: 'crater', x: p.x, z: p.z, w: 1.8, life: 8, pal: 'fire', a: 2 }); }, // Glutfleck genau unter dem Hammerkopf
    white_heat_nova: (e) => { impact(st, f, e.x, e.z, 5, 1.6); f.add({ form: 'wave', x: e.x, z: e.z, w: e.r, life: 0.7, pal: 'grit', over: true }); for (let i = 0; i < 10; i++) { const p = fwd(e, (i / 10) * TAU + 0.2, e.r * 0.42); f.add({ form: 'crown', x: p.x, z: p.z, w: 2.4, h: 2, life: 0.6, delay: 0.12 + (i % 2) * 0.05, pal: 'fire', on: 'bill' }); } embers(k, e.x, e.z, 8, 40); k.ctx.shock(e.x, e.z, 0.9); st.flash('#fff0d8', 0.08, 0.12); st.light(e.x, 2, e.z, '#ffd0a0', 90, 24, 0.7); },
    shield_break: (e) => { const y = 2.6; k.emit({ sprite: SPR.shard, n: 34, x: e.x, y, z: e.z, r: 1.8, speed: [4, 12], up: [2, 9], gravity: 15, life: [0.6, 1.1], size: [0.35, 0.95], color: '#ff9a3a', color2: SOOT, hdr: 1.7, spin: 8 }); f.add({ form: 'crown', x: e.x, z: e.z, w: 3.4, h: 2.4, life: 0.6, pal: 'gold', on: 'bill' }); f.add({ form: 'wave', x: e.x, z: e.z, w: 4.5, life: 0.5, pal: 'gold' }); k.ctx.shock(e.x, e.z, 0.6); st.light(e.x, 2, e.z, '#ffd0a0', 60, 14, 0.5); k.emit({ sprite: SPR.smoke, n: 12, x: e.x, y: 2.6, z: e.z, r: 1, up: [1.6, 3.6], speed: [0.3, 1.6], life: [0.9, 1.5], size: [0.9, 1.7], grow: 1.6, color: '#8d807c', color2: SOOT, alpha: 0.8 }); },
    void_sweep: () => {}, thorn_burst: (e) => { f.add({ form: 'crater', x: e.x, z: e.z, w: e.r, life: 1.8, pal: 'eclipse' }); f.add({ form: 'wave', x: e.x, z: e.z, w: e.r, life: 0.42, pal: 'eclipse' }); for (let i = 0; i < 9; i++) { const p = fwd(e, (i / 9) * TAU + 0.3, e.r * 0.72); f.add({ form: 'spikes', x: p.x, z: p.z, w: 1.35, h: 1.35 + 0.35 * (i % 2), life: 0.62, delay: (i % 3) * 0.025, pal: 'eclipse', on: 'bill' }); } splinter(k, e.x, 0.6, e.z, 24, 8); k.ctx.shake(e.x, e.z, 0.42); k.ctx.shock(e.x, e.z, 0.35); st.light(e.x, 1.2, e.z, VIO, 34, 10, 0.35); },
    heart_fold: (e) => { k.pillar(e.x, e.z, 8, 0.34, PALE, 0.5, 2.4); splinter(k, e.x, 2.4, e.z, 20, 6); if (e.x2 !== undefined && e.z2 !== undefined) { const L = Math.hypot(e.x2 - e.x, e.z2 - e.z), d = Math.atan2(e.x2 - e.x, e.z2 - e.z), n = Math.min(7, Math.ceil(L / 1.4)); k.lance(e.x, 1.6, e.z, d, L, 0.5, VIO, 0.34, 1.8); for (let i = 1; i < n; i++) st.later(i * 0.02, () => { const p = fwd(e, d, (i / n) * L); k.emit({ sprite: SPR.ash, n: 4, x: p.x, y: 1.6, z: p.z, r: 0.5, up: [0.2, 1.4], life: [0.4, 0.7], size: [0.6, 1.1], color: '#2a0d4c', color2: TINT.ink }); }); } },
    eclipse_dusk: () => {}, heart_collapse: (e) => { const p = boss ? heartAt(st, boss) : { x: e.x, y: 3, z: e.z }, x = p.x, y = p.y, z = p.z; gather(k, 'shadow', x, y, z, 6, 0.12, 30); st.later(0.1, () => { f.add({ form: 'wave', x: e.x, z: e.z, w: e.r, life: 0.8, pal: 'eclipse', over: true }); for (let i = 0; i < 12; i++) { const q = fwd(e, (i / 12) * TAU, e.r * (0.3 + 0.24 * (i % 2))); f.add({ form: 'spikes', x: q.x, z: q.z, w: 2.4, h: 2.4, life: 0.75, delay: 0.05 + (i % 2) * 0.1, pal: 'eclipse', on: 'bill' }); } f.add({ form: 'crater', x: e.x, z: e.z, w: 6, life: 3, pal: 'eclipse' }); if (boss) corona(boss, SUN_R, 0.7, 'eclipse'); splinter(k, x, y, z, 40, 14); k.ctx.shock(e.x, e.z, 1); st.light(x, y, z, VIO, 90, 26, 0.8); }); },
  };

  // ------------------------------------------------------------ laufend, je Bild
  const zones = (s: GameSession, a: Actor) => {
    const beam = pace.due(0, 1 / 12), dark = pace.due(1, 1 / 15); for (const z of s.state.zones) {
      const sh = z.shape, prev = seen.get(z.id); if (prev === undefined) { seen.set(z.id, z.t); born(z, a); }
      if (z.arm > 0 && z.t >= z.arm && (prev === undefined ? z.t < z.arm + 0.1 : prev < z.arm)) ERUPT[z.look]?.(st, f, z); if (prev !== undefined) seen.set(z.id, z.t);
      const sn = Math.sin(z.rot), cs = Math.cos(z.rot);
      if (sh.k === 'rect' && (z.look === 'lava_fissure' || z.look === 'void_rift_line')) { // Der Boden reißt vom Boss weg auf, klafft beim Zünden und schließt sich am Ende
        const fire = z.look === 'lava_fissure', q = z.t / Math.max(0.01, z.arm), left = z.arm + z.life - z.t, m = (sh.offset ?? 0) + sh.l / 2, x = z.x + sn * m, zz = z.z + cs * m, open = z.t < z.arm ? 0.1 + 0.12 * q : Math.min(1, 0.3 + (z.t - z.arm) * 9) * Math.min(1, left * 2.2 + 0.1);
        if (fire || (q > 0.12 && z.t < z.arm)) { const i = f.hold('crack', fire ? 'fire' : 'eclipse', 'ground', x, f.floor(x, zz), zz, fire ? sh.w * 0.46 : 0.8, fire ? sh.l / 2 : RIFT_HALF); i.seed = fire ? z.id % 17 : riftSeed(z); i.dir = z.rot; i.a = fire ? open : 0.1 + 0.3 * q; i.b = fire ? Math.min(1, z.t / 0.26) : 2; i.over = true; if (!fire) i.alpha = riftAlong(x, zz, z.rot); }
      } else if (z.look === 'void_beam' && sh.k === 'rect') { // Lichtband vom Herzen aus, dreht mit der Zone
        const p = heartAt(st, a), on = z.t < z.arm ? 0.12 : Math.min(1, 0.4 + (z.t - z.arm) * 5) * Math.min(1, Math.max(0.05, (z.arm + z.life - z.t) * 4)), l = (sh.offset ?? 0) + sh.l, i = f.hold('beam', 'eclipse', 'flat', z.x + (sn * l) / 2, p.y * 0.5, z.z + (cs * l) / 2, sh.w * 0.62, l / 2); i.seed = z.id % 7; i.dir = z.rot; i.a = on; i.b = 1;
        if (z.t >= z.arm && beam) { const e = rnd(2, l * 0.8), x = z.x + sn * e, zz = z.z + cs * e; k.emit({ sprite: SPR.streak, n: 3, x, y: 0.2, z: zz, r: 0.3, speed: [1, 3], up: [1.5, 4], gravity: 9, life: [0.25, 0.45], size: [0.25, 0.5], stretch: 1.3, color: PALE, color2: VIO, hdr: 2.2 }); }
      } else if (z.look === 'eclipse_dark') { const p = sunAt(a), on = Math.min(1, z.t / Math.max(0.1, z.arm)) * Math.min(1, Math.max(0, z.arm + z.life - z.t) * 1.5), i = f.hold('corona', 'eclipse', 'face', p.x, p.y, p.z, SUN_R, SUN_R); i.a = on; if (dark) k.ctx.lights.flash(p.x, p.y, p.z, '#8a5cff', 16 * on, 12, 0.2); }
    }
    if (pace.due(2, 2)) { for (const id of orbs) if (!s.state.projectiles.some((p) => p.id === id)) orbs.delete(id); for (const id of seen.keys()) if (!s.state.zones.some((z) => z.id === id)) seen.delete(id); }
    for (const p of s.state.projectiles) { if (orbs.has(p.id)) { if (p.look === 'echo_stag') { const h = SHADE_H.hollow_stag, i = f.hold('shade', 'eclipse', 'bill', p.x, f.floor(p.x, p.z), p.z, h * SHADE_W.hollow_stag, h, 0.6); i.a = SHADES.hollow_stag; i.b = 0.72; i.seed = 1; i.flip = Math.sin(p.dir) < 0; } continue; } orbs.add(p.id); if (p.look === 'heart_orb' && pulse !== tick) { pulse = tick; const q = heartAt(st, a), d = p.dir, x = q.x + Math.sin(d) * 1.4, z = q.z + Math.cos(d) * 1.4; k.emit({ sprite: SPR.star, n: 1, x, y: q.y, z, life: 0.16, size: 1.9, grow: 0.4, color: PALE, hdr: 2.4 }); st.light(q.x, q.y, q.z, VIO, 13, 8, 0.16); } }
  };
  /** Zone erscheint: Schatten der anderen Bosse treten auf, passend zu ihrer Vorwarnzeit */
  const born = (z: Zone, a: Actor) => {
    if (z.look === 'echo_stag_lane') { let d = 0.6; for (; d < 6; d += 0.9) { const q = fwd(z, z.rot, d), dx = q.x - a.x, dz = q.z - a.z; if (Math.abs(dx - dz) > 5 || dx + dz > 1.5) break; } const e = fwd(z, z.rot, d); f.add(shade('hollow_stag', e.x, e.z, z.arm + 0.02, 0.98, Math.sin(z.rot) < 0)); splinter(k, e.x, 1, e.z, 9, 3); }
    else if (z.look === 'echo_hammer') { const d = Math.atan2(z.x - a.x, z.z - a.z), side = Math.sin(d) < 0; const wait = Math.max(0, z.arm - 1.2), x = z.x + (side ? 2.4 : -2.4); st.later(wait, () => { f.add(shade('ash_tyrant', x, z.z - 0.4, z.arm - wait + 0.55, (z.arm - wait) / (z.arm - wait + 0.55), side)); splinter(k, x, 1, z.z, 9, 3); }); } // der zweite Schlag bekommt seinen Schatten erst nach dem ersten
  };
  const live = (s: GameSession, a: Actor) => {
    const act = a.action?.id ?? ''; if (act !== was) { was = act; if (act === 'at_forge') strokes = 0; } const slow = pace.due(3, 0.15);
    if (a.defId === 'ash_tyrant') {
      if (slow) { const p = heartAt(st, a), bx = p.x - Math.sin(a.facing) * 1.2, bz = p.z - Math.cos(a.facing) * 1.2, ph = a.boss?.phase ?? 1; k.emit({ sprite: SPR.smoke, n: 1, x: bx, y: p.y + 1.3, z: bz, r: 0.6, speed: [0.1, 0.5], up: [1.4, 2.4], drag: 0.6, life: [0.9, 1.5], size: [0.5, 0.95], grow: 1.8, color: '#584c50', color2: TINT.ink, alpha: 0.6 }); k.emit({ sprite: SPR.streak, n: ph, x: bx, y: p.y + 1, z: bz, r: 0.8, speed: [0.2, 1], up: [1.6, 4], drag: 0.7, life: [0.6, 1.2], size: [0.14, 0.28], stretch: 1.2, color: FIRE.core, color2: FIRE.main, hdr: 2.4 }); }
      if (!act && pace.due(4, 1 / 12) && Math.abs(a.vx) + Math.abs(a.vz) > 0.6) { const h = hammer(st, a), x = h.x, z = h.z; k.emit({ sprite: SPR.streak, n: 3, x, y: 0.15, z, r: 0.3, speed: [0.6, 2.4], up: [1, 3], gravity: 12, life: [0.2, 0.4], size: [0.16, 0.32], stretch: 1.3, color: FIRE.core, color2: FIRE.main, hdr: 2.2 }); dust(k, x, z, 0.5, 1, 0.6); } // der Hammer schleift
      const p = heartAt(st, a), br = 0.5 + 0.5 * Math.sin(s.state.time * 1.9); k.ctx.lights.hold(p.x + Math.sin(a.facing) * 1.3, p.y, p.z + Math.cos(a.facing) * 1.3, FIRE.main, act === 'intro' ? 0 : 5 + 5 * br + (a.boss?.phase ?? 1) * 1.5, 7);
      if (act === 'at_forge') { const h = hammer(st, a), w = Math.min(1, (a.action!.t) / 8); if (pace.due(5, 1 / 15)) k.emit({ sprite: SPR.flame, n: 1 + w * 2, x: h.x, y: h.y, z: h.z, r: 0.3, up: [0.6, 1.8], life: [0.2, 0.4], size: [0.5 + w * 0.5, 0.9 + w * 0.8], grow: 0.4, color: w > 0.65 ? '#ffe8c0' : FIRE.main, color2: FIRE.main, hdr: 1.6 + w, keep: true }); if (a.action!.t > 8.4 && a.action!.t < 9 && pace.due(6, 0.1)) gather(k, 'fire', h.x, h.y, h.z, 3, 0.26, 12); }
    } else {
      const ph = a.boss?.phase ?? 1, rate = 0.85 + (ph >= 2 ? 0.3 : 0) + (ph >= 3 ? 0.45 : 0), q = (s.state.time * rate) % 1, b = Math.exp(-(((q - 0.08) / 0.06) ** 2)) + 0.65 * Math.exp(-(((q - 0.3) / 0.07) ** 2)), p = heartAt(st, a), sealed = act === 'eh_sealed' ? a.action!.t / a.action!.windup : 0; k.ctx.lights.hold(p.x + Math.sin(a.facing) * 0.9, p.y, p.z + Math.cos(a.facing) * 0.9, VIO, act === 'intro' && a.action!.t < 1.7 ? 0 : (4 + 13 * b) * (1 - 0.5 * sealed), 8);
      if (slow) k.emit({ sprite: SPR.ash, n: 1, x: a.x, y: 0.6, z: a.z, r: 0.7, speed: [0.1, 0.5], up: [-0.3, 0.3], life: [0.6, 1], size: [0.4, 0.8], color: '#2a0d4c', color2: TINT.ink });
      if (sealed > 0 && sealed < 1) { // Versiegelung: einzelne kurze Tuschestriche werden flach über den Boden zur Mitte gezogen, immer dichter
const c = sunAt(a), j = f.hold('corona', 'eclipse', 'face', c.x, c.y, c.z, SUN_R, SUN_R); j.a = 0.35 + 0.65 * sealed; if (pace.due(7, 0.24 - sealed * 0.15)) gather(k, 'shadow', p.x, p.y, p.z, 5, 0.4, 8); if (pace.due(8, 0.13 - sealed * 0.07)) { const q = rnd(0, TAU), r = rnd(4, 9); k.emit({ sprite: SPR.streak, n: 1, x: a.x + Math.sin(q) * r, y: 0.08, z: a.z + Math.cos(q) * r, dir: q + Math.PI, spread: 0.02, speed: [r * 1.1, r * 1.3], life: [0.5, 0.7], size: [0.2, 0.34], stretch: 1.5, color: TINT.ink, color2: NIGHT, alpha: 0.55 }); } }
    }
  };
  return {
    shapes: f,
    handle(e: SimEvent, s: GameSession): boolean {
      st.s = s; const id = s.state.run.bossId; boss = id ? st.actor(id) ?? null : null;
      switch (e.type) {
        case 'status': { const a = e.on && e.status === 'invulnerable' ? st.actor(e.actorId) : undefined; return !!a && BOSSES_B.has(a.defId); } // heller Umriss genügt, keine Kugel vor der Gestalt
        case 'hit': { if (!e.shielded || e.dot) return false; const a = st.actor(e.dstId); if (a?.defId !== 'ash_tyrant') return false; // Glutpanzer: Funken und Schlackesplitter statt blauer Blase
          const y = chest(a), x = a.x - Math.sin(e.dir) * a.radius * 0.7, z = a.z - Math.cos(e.dir) * a.radius * 0.7, back = e.dir + Math.PI; k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.16, size: e.heavy ? 2.2 : 1.5, grow: 1.5, color: '#ffb040', hdr: 2.2 }); k.emit({ sprite: SPR.streak, n: e.heavy ? 16 : 9, x, y, z, dir: back, spread: 1.2, speed: [3, 9], up: [0.5, 4], gravity: 12, drag: 1.4, life: [0.25, 0.5], size: [0.22, 0.45], stretch: 1.3, color: FIRE.core, color2: FIRE.main, hdr: 2.5 }); k.emit({ sprite: SPR.shard, n: e.heavy ? 7 : 3, x, y, z, dir: back, spread: 1, speed: [2, 5], up: [1, 3], gravity: 13, life: [0.4, 0.7], size: [0.2, 0.42], color: '#ff8a24', color2: SOOT, hdr: 1.5, spin: 7 }); st.light(x, y, z, FIRE.main, e.heavy ? 18 : 10, 6, 0.2); if (st.local(e.dstId) && e.heavy) k.ctx.kick(e.dir, 0.12); return true; }
        case 'cast': { const a = st.actor(e.actorId), r = a && BOSSES_B.has(a.defId) ? CAST_FX[e.ability] : undefined; if (!a || !r) return false; if (e.phase === 'windup') r.windup?.(cx(a), a.action?.windup ?? 0.8); else r.active?.(cx(a), a.action?.active ?? 0.2); return true; }
        case 'fx': { const r = boss && BOSSES_B.has(boss.defId) ? FX[e.fx] : undefined; if (!r) return false; r(e); return true; }
        case 'spawn': { const a = st.actor(e.actorId); if (!a || a.boss || boss?.defId !== 'ash_tyrant' || a.team !== 'foes' || e.look === 'none') return false; f.add({ form: 'crater', x: a.x, z: a.z, w: 1.6, life: 1.8, pal: 'fire' }); f.add({ form: 'crown', x: a.x, z: a.z, w: 1.5, h: 1.3, life: 0.5, pal: 'fire', on: 'bill' }); embers(k, a.x, a.z, 1, 12); st.light(a.x, 1, a.z, FIRE.main, 16, 7, 0.35); return true; }
        case 'bossIntro': case 'bossPhase': case 'stagger': case 'step': {
          const a = st.actor(e.actorId); if (!a || !BOSSES_B.has(a.defId)) return false; const T = a.defId === 'ash_tyrant'; if (e.type === 'bossIntro') { (T ? introTyrant : introHeart)(a); return true; } if (e.type === 'bossPhase') { (T ? phaseTyrant : phaseHeart)(a, e.phase); return true; }
          if (e.type === 'step') { if (T) { const p = fwd(a, a.facing + (tick % 2 ? 1.2 : -1.2), 0.7); k.emit({ sprite: SPR.streak, n: 5, x: p.x, y: 0.15, z: p.z, r: 0.3, speed: [0.8, 2.6], up: [1.4, 3.4], gravity: 10, life: [0.3, 0.55], size: [0.16, 0.3], stretch: 1.3, color: FIRE.core, color2: FIRE.main, hdr: 2.3 }); dust(k, p.x, p.z, 0.8, 4, 0.7, '#a8948a'); k.decal({ sprite: SPR.cracks, x: p.x, z: p.z, r: 0.8, color: FIRE.main, life: 0.9, hdr: 1.4, from: 1, alpha: 0.8 }); k.ctx.shake(p.x, p.z, 0.07); } return true; }
          if (T) { st.later(0.42, () => { const b = st.actor(a.id) ?? a, p = hammer(st, b); f.add({ form: 'crater', x: p.x, z: p.z, w: 1.25, life: 2, pal: 'smoke', a: 1 }); dust(k, p.x, p.z, 1.6, 12, 1); chips(k, p.x, p.z, 1.2, 8, 6, '#5a4a46'); k.ctx.shake(p.x, p.z, 0.4); }); st.repeat(9, 0.42, (i) => { const b = st.actor(a.id); if (i && b?.action?.id === 'stagger') { const p = heartAt(st, b); k.emit({ sprite: SPR.smoke, n: 4, x: p.x, y: p.y, z: p.z, r: 0.5, dir: b.facing, spread: 0.7, speed: [0.6, 2], up: [0.6, 1.8], life: [0.6, 1], size: [0.6, 1.1], grow: 1.5, color: '#8d807c', color2: SOOT, alpha: 0.75 }); } }); }
          else { const p = heartAt(st, a), x = p.x, y = p.y, z = p.z; if (was === 'eh_sealed') { // Siegel gewonnen: das gesammelte Licht reißt die Scheibe von innen auf
              corona(a, SUN_R, 1, 'gold'); f.add({ form: 'crater', x: a.x, z: a.z, w: 4, life: 3, pal: 'gold' });  for (let i = 0; i < 7; i++) st.later(i * 0.05, () => k.lance(x, y + 0.6, z, i * 2.4, 8, 0.7, '#ffe0a8', 0.45, 2.3)); k.emit({ sprite: SPR.shard, n: 30, x, y: y + 0.8, z, r: 1.6, speed: [5, 14], up: [3, 11], gravity: 12, life: [0.9, 1.6], size: [0.5, 1.2], color: '#3b1a66', color2: TINT.ink, spin: 9 }); k.pillar(x, z, 12, 0.9, '#ffe2a0', 1.4, 2); }
            k.emit({ sprite: SPR.shard, n: 22, x, y: y + 0.8, z, r: 1.6, speed: [2, 8], up: [1, 6], gravity: 13, life: [0.7, 1.2], size: [0.4, 1], color: '#3b1a66', color2: TINT.ink, spin: 8 }); f.add({ form: 'spikes', x: a.x, z: a.z, w: 2.6, h: 2, life: 0.5, pal: 'gold', on: 'bill' }); f.add({ form: 'wave', x: a.x, z: a.z, w: 5, life: 0.5, pal: 'gold' }); k.ctx.shock(a.x, a.z, 0.5); k.ctx.shake(a.x, a.z, 0.4); st.light(x, y, z, '#ffd58a', 44, 14, 0.6); st.repeat(8, 0.5, (i) => { const b = st.actor(a.id); if (i && b?.action?.id === 'stagger') { const q = heartAt(st, b); k.emit({ sprite: SPR.shard, n: 4, x: q.x, y: q.y + 0.6, z: q.z, r: 1.4, speed: [0.3, 1.4], up: [0, 1], gravity: 9, life: [0.7, 1], size: [0.25, 0.6], color: '#5a2f92', color2: TINT.ink, spin: 6 }); k.ctx.lights.flash(q.x, q.y, q.z, '#ffd58a', 14, 8, 0.4); } }); }
          return true; }
        case 'death': if (e.boss && BOSSES_B.has(e.defId)) { down = e.defId === 'ash_tyrant' ? 1 : 2; dx = e.x; dz = e.z; } return false;
        case 'bossDown': if (!down) return false; (down === 1 ? downTyrant : downHeart)(dx, dz); down = 0; return true;
        default: return false;
      }
    },
    update(dt: number, s: GameSession | null, cam: import('three').Camera) {
      tick++; pace.step(dt); if (s) { const id = s.state.run.bossId, a = id ? st.actor(id) : undefined; boss = a ?? null; if (a && !a.dead && BOSSES_B.has(a.defId)) { zones(s, a); live(s, a); } } f.update(dt, cam);
    },
    reset() { f.reset(); pace.reset(); seen.clear(); orbs.clear(); boss = null; down = 0; was = ''; }, dispose() { f.dispose(); },
  };
}
