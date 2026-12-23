/** Effektrezepte der fünf Zwischengegner: Federn, Pfeile, Salzwasser, Glut und Kettenglieder. Ergänzen die allgemeinen Rezepte, je Aktion mit eigenem Stoff. */
import type { Actor, SimEvent } from '../../../contracts/sim';
import type { MidbossId } from '../../../contracts/ids';
import { ELEM, TINT } from '../palette';
import { SPR, type FxKit } from '../types';
import { chips, dust, embers, gather, motes } from './elements';
import { chest, rnd, tall, TAU, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
const { sin, cos } = Math, FEATHER = '#2c2a3c', FEATHER2 = '#0e0c16', FOAM = '#e6f8ff', SEA = '#2d6f8c', IRON = '#8d95a6', IRON2 = '#23242c', GOLD = '#ffce6a';

// ------------------------------------------------------------ Bausteine
/** Schwarze Federn: große trudeln, kleine stieben */
export function feathers(k: FxKit, x: number, y: number, z: number, r: number, n: number, speed: number, o: { dir?: number; spread?: number; up?: number; rim?: boolean } = {}) {
  k.emit({ sprite: SPR.leaf, n, x, y, z, r, rim: o.rim, dir: o.dir, spread: o.spread, speed: [speed * 0.35, speed], up: [0.3, o.up ?? 3], gravity: 2.6, drag: 1.8, life: [0.7, 1.4], size: [0.3, 0.62], color: FEATHER, color2: FEATHER2, spin: 5 });
  k.emit({ sprite: SPR.shard, n: Math.ceil(n * 0.4), x, y, z, r, dir: o.dir, spread: o.spread, speed: [speed * 0.5, speed * 1.3], up: [0.4, o.up ?? 3], drag: 2.4, life: [0.35, 0.6], size: [0.18, 0.34], color: '#5a4a86', color2: FEATHER2, spin: 7 });
}
const drops = (k: FxKit, x: number, y: number, z: number, r: number, n: number, speed: number, up: number, rim = false) => k.emit({ sprite: SPR.splat, n, x, y, z, r, rim, speed: [speed * 0.4, speed], up: [up * 0.4, up], gravity: 11, life: [0.45, 0.8], size: [0.16, 0.38], stretch: 0.5, color: FOAM, color2: SEA, hdr: 1.1 });
const ripple = (k: FxKit, x: number, z: number, r: number, life = 0.7, delayFrom = 0.2) => k.decal({ sprite: SPR.ring, x, z, r, color: '#cdefff', life, alpha: 0.75, from: delayFrom, hdr: 1.1, form: 0 });
/** Rufwelle am Boden: Befehl oder Schrei geht hinaus */
const shout = (st: Stage, a: Actor, r: number, color: string) => { for (let i = 0; i < 2; i++) st.later(i * 0.13, () => st.k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: r * (0.7 + i * 0.3), color, life: 0.45, hdr: 1.3, from: 0.2, form: 0 })); dust(st.k, a.x, a.z, 0.8, 8, 0.8); };
/** Funken an der Spitze der Waffe */
const tip = (st: Stage, a: Actor, n: number, color = '#ffb040') => { const p = st.socket(a, 'weaponTip'); st.k.emit({ sprite: SPR.streak, n, x: p.x, y: p.y, z: p.z, r: 0.15, speed: [1.5, 5], up: [1, 4.5], gravity: 9, life: [0.25, 0.5], size: [0.1, 0.22], stretch: 1.6, color: '#fff2cc', color2: color, hdr: 2.3 }); };
/** Kette von A nach B, Glied für Glied ausgeworfen */
function chainLine(st: Stage, x: number, z: number, x2: number, z2: number, y: number, life: number, hot: boolean, run = 0.12) {
  const d = Math.hypot(x2 - x, z2 - z), n = Math.min(14, Math.max(2, Math.round(d / 0.78))), yaw = Math.atan2(x2 - x, z2 - z);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; st.k.forms.solid({ kind: hot ? 'hotLink' : 'link', x: x + (x2 - x) * t, y: y + sin(t * Math.PI) * 0.12, z: z + (z2 - z) * t, yaw, s: 0.86, life: life - t * run, delay: t * run, rise: 0.05 }); }
}
/** Glieder springen aus dem Boden rund um einen Punkt */
const linkBurst = (st: Stage, x: number, z: number, r: number, n: number, s = 0.8, life = 0.8) => { for (let i = 0; i < n; i++) { const q = (i / n) * TAU + rnd(-0.2, 0.2); st.k.forms.solid({ kind: 'link', x: x + sin(q) * r, z: z + cos(q) * r, yaw: q, from: 0, tilt: -rnd(0.7, 1.3), s: s * rnd(0.85, 1.2), life: life * rnd(0.8, 1.1), delay: rnd(0, 0.06), rise: 0.1 }); } };
const iron = (k: FxKit, x: number, y: number, z: number, n: number, speed = 5) => k.debris({ shape: 'splinter', n, x, y, z, r: 0.25, speed: [speed * 0.4, speed], up: [2, 6], life: [0.5, 0.9], size: [0.08, 0.2], color: IRON, lo: IRON2 });

// ------------------------------------------------------------ Aktionen
interface Cast { /** ab Beginn des Ausholens */ windup?: (st: Stage, a: Actor, w: number) => void; /** im Augenblick des Auslösens */ active?: (st: Stage, a: Actor, aim: number) => void; /** ersetzt das allgemeine Rezept beim Auslösen */ own?: boolean }
const beat = (st: Stage, a: Actor, from: number, to: number, gap: number, fn: (b: Actor, i: number) => void) => st.beats(st.during(a), from, to, gap, fn);
const CASTS: Record<string, Cast> = {
  // Rabenjäger
  rh_thrust: { active: (st, a, aim) => feathers(st.k, a.x + sin(aim) * 1.6, chest(a), a.z + cos(aim) * 1.6, 0.3, 4, 3, { dir: aim, spread: 0.5 }) },
  rh_hook: { active: (st, a, aim) => feathers(st.k, a.x + sin(aim), chest(a) * 0.8, a.z + cos(aim), 0.8, 7, 3.4, { dir: aim, spread: 1.2, up: 1.6 }) },
  rh_rush: { windup: (st, a, w) => beat(st, a, 0.1, w, 0.22, (b, i) => { dust(st.k, b.x, b.z, 0.4, 3, 0.55, TINT.dust, b.facing + Math.PI, 0.5); if (i % 2) chips(st.k, b.x, b.z, 0.5, 3, 3); }), active: (st, a) => beat(st, a, a.action?.t ?? 0, 99, 0.07, (b) => { if (b.action?.phase !== 'active') return; feathers(st.k, b.x, chest(b), b.z, 0.4, 2, 1.5, { up: 1.4 }); dust(st.k, b.x, b.z, 0.35, 3, 0.7, TINT.dust, (b.action?.aim ?? b.facing) + Math.PI, 0.6); }) },
  rh_snares: { own: true, active: (st, a) => { const p = st.socket(a, 'hand'); iron(st.k, p.x, p.y, p.z, 10, 6); feathers(st.k, p.x, p.y, p.z, 0.2, 5, 2.4); } },
  rh_ravens: { windup: (st, a, w) => beat(st, a, 0, w, 0.12, (b) => { const q = rnd(0, TAU), r = 1.6 * b.scale; feathers(st.k, b.x + sin(q) * r, tall(b) * rnd(0.8, 1.2), b.z + cos(q) * r, 0.2, 2, 1.6, { dir: q + 1.8, spread: 0.3, up: 1.8 }); }), own: true, active: (st, a, aim) => { feathers(st.k, a.x, tall(a), a.z, 0.8, 16, 7, { dir: aim, spread: 0.9, up: 2 }); st.k.ctx.shake(a.x, a.z, 0.15); } },
  rh_flock: { windup: (st, a, w) => beat(st, a, 0, w, 0.08, (b, i) => { const q = i * 1.3, r = 1.3 * b.scale; feathers(st.k, b.x + sin(q) * r, 0.3 + i * 0.28, b.z + cos(q) * r, 0.15, 3, 2.6, { dir: q + 1.9, spread: 0.3, up: 2.4 }); }), own: true },
  // Mauerhauptfrau
  wc_bash: { active: (st, a, aim) => { const x = a.x + sin(aim) * 1.5, z = a.z + cos(aim) * 1.5; chips(st.k, x, z, 0.7, 6, 3.4); iron(st.k, x, chest(a) * 0.8, z, 5, 4); } },
  wc_plant: { windup: (st, a, w) => st.at(st.during(a), w - 0.2, (b) => tip(st, b, 6, GOLD)) },
  wc_salvo: { own: true, active: (st, a, aim) => { shout(st, a, 6, GOLD); const p = st.socket(a, 'weaponTip'); st.k.emit({ sprite: SPR.star, n: 1, x: p.x, y: p.y, z: p.z, life: 0.2, size: 1.4, grow: 0.4, color: GOLD, hdr: 2.2, keep: true }); volleyUp(st, a, aim, 9); } },
  wc_hunt: { own: true, active: (st, a, aim) => { shout(st, a, 4, GOLD); volleyUp(st, a, aim, 5); } },
  wc_call: { own: true, active: (st, a) => { shout(st, a, 7, GOLD); motes(st.k, a.x, a.z, 1.6, 8, '#bfe6ff'); } },
  // Oberpriester
  hp_lances: { windup: (st, a, w) => { const p = st.socket(a, 'weaponTip'); gather(st.k, 'ice', p.x, p.y, p.z, 1.5, Math.max(0.3, w), 12); }, own: true, active: (st, a) => { const p = st.socket(a, 'weaponTip'); drops(st.k, p.x, p.y, p.z, 0.3, 12, 4, 3); } },
  hp_staff: { active: (st, a, aim) => { for (let i = 0; i < 5; i++) { const q = aim + (i / 4 - 0.5) * 2; drops(st.k, a.x + sin(q) * 2.4, 0.4, a.z + cos(q) * 2.4, 0.3, 3, 3, 3.4); } } },
  hp_basins: { own: true, active: (st, a) => { ripple(st.k, a.x, a.z, 2.6); drops(st.k, a.x, 0.3, a.z, 1, 14, 2, 5, true); } },
  hp_surge: { windup: (st, a, w) => beat(st, a, 0.1, w, 0.2, (b, i) => ripple(st.k, b.x, b.z, 1.6 + i * 0.7, 0.5)), own: true, active: (st, a) => { st.k.forms.add({ kind: 'column', x: a.x, z: a.z, w: 1.6, h: 3.4, pal: 'water', life: 0.6, rise: 0.12, alpha: 0.7 }); drops(st.k, a.x, 0.4, a.z, 1.4, 20, 5, 6, true); ripple(st.k, a.x, a.z, 5, 0.6); } },
  hp_tide: { windup: (st, a, w) => beat(st, a, 0, w, 0.14, (b) => { const q = rnd(0, TAU); drops(st.k, b.x + sin(q) * 1.4, 0.2, b.z + cos(q) * 1.4, 0.2, 3, 0.6, 4.5); }), own: true, active: (st, a) => { ripple(st.k, a.x, a.z, 4, 0.6); drops(st.k, a.x, 0.3, a.z, 1.2, 18, 5, 4, true); st.light(a.x, 1.6, a.z, '#9adfff', 14, 8, 0.4); } },
  hp_guard: { own: true, active: (st, a) => { ripple(st.k, a.x, a.z, 3.4); st.k.forms.add({ kind: 'swath', x: a.x, y: 0.3, z: a.z, w: 5, h: 1.2, pal: 'water', life: 1.1, rise: 0.2, grow: 1.4, alpha: 0.8 }); drops(st.k, a.x, 0.3, a.z, 1.4, 12, 3, 4, true); } },
  // Kettenschmied
  cs_hammer: { windup: (st, a, w) => glow(st, a, w) }, cs_hammer2: { windup: (st, a, w) => glow(st, a, w) },
  cs_back: { active: (st, a) => { tip(st, a, 8); embers(st.k, a.x, a.z, 1.4, 6); } },
  cs_hook: { windup: (st, a, w) => beat(st, a, 0.1, w, 0.16, (b) => { const p = st.socket(b, 'offhand'); st.k.emit({ sprite: SPR.streak, n: 3, x: p.x, y: p.y, z: p.z, r: 0.25, up: [0.5, 2], life: [0.3, 0.5], size: [0.1, 0.2], stretch: 1.2, color: '#ffe0a0', color2: '#ff7a24', hdr: 2.1 }); }), own: true },
  cs_lay: { own: true, active: (st, a) => { linkBurst(st, a.x, a.z, 1.5, 6); embers(st.k, a.x, a.z, 1.6, 12); chips(st.k, a.x, a.z, 1.2, 6, 4); st.k.ctx.shake(a.x, a.z, 0.3); } },
  cs_mend: { windup: (st, a, w) => beat(st, a, 0.35, w - 0.1, 0.55, (b) => { tip(st, b, 9); const p = st.socket(b, 'weaponTip'); st.light(p.x, p.y, p.z, ELEM.fire.main, 12, 6, 0.22); embers(st.k, b.x, b.z, 1, 3); }), own: true, active: (st, a) => motes(st.k, a.x, a.z, 1.4, 12, '#ffb45a') },
  // Kettenmeister
  cm_lash: { active: (st, a, aim) => { chainLine(st, a.x + sin(aim), a.z + cos(aim), a.x + sin(aim) * 7.2, a.z + cos(aim) * 7.2, 0.35, 0.42, false, 0.1); const x = a.x + sin(aim) * 7, z = a.z + cos(aim) * 7; chips(st.k, x, z, 0.8, 6, 4); dust(st.k, x, z, 0.6, 5, 0.7); } },
  cm_whirl: { active: (st, a) => { for (let i = 0; i < 12; i++) { const q = a.facing + (i / 12) * TAU, t = i * 0.016; st.k.forms.solid({ kind: 'link', x: a.x + sin(q) * 4.8, y: 0.7, z: a.z + cos(q) * 4.8, yaw: q + Math.PI / 2, s: 1.1, life: 0.3, delay: t, rise: 0.05 }); } dust(st.k, a.x, a.z, 4.6, 12, 0.8); } },
  cm_shackle: { own: true, active: (st, a) => { const p = st.socket(a, 'offhand'); iron(st.k, p.x, p.y, p.z, 7, 6); motes(st.k, a.x, a.z, 1, 6, GOLD); } },
  cm_cage: { windup: (st, a, w) => beat(st, a, 0.2, w, 0.2, (b) => linkBurst(st, b.x, b.z, 1.2, 2, 0.6, 0.4)), own: true, active: (st, a) => { linkBurst(st, a.x, a.z, 1.4, 6); chips(st.k, a.x, a.z, 1.2, 8, 5); } },
  cm_clock: { windup: (st, a, w) => beat(st, a, 0.1, w, 0.15, (b, i) => { const q = b.facing + i * 0.7; dust(st.k, b.x + sin(q) * 2.4, b.z + cos(q) * 2.4, 0.3, 2, 0.6); }), own: true, active: (st, a) => { st.k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 2.2, color: GOLD, life: 0.5, hdr: 1.5, from: 0.4 }); iron(st.k, a.x, chest(a), a.z, 8, 7); } },
  cm_rain: { own: true, active: (st, a) => { linkBurst(st, a.x, a.z, 1.8, 8, 1, 1); st.k.ctx.shake(a.x, a.z, 0.5); chips(st.k, a.x, a.z, 1.6, 12, 6); dust(st.k, a.x, a.z, 1.6, 12, 1); } },
};
/** Pfeile steigen hinter ihr auf: Die Salve kommt von der Mauer */
function volleyUp(st: Stage, a: Actor, aim: number, n: number) { for (let i = 0; i < n; i++) st.later(i * 0.025, () => { const s = (i / Math.max(1, n - 1) - 0.5) * 9, x = a.x - sin(aim) * 3 + cos(aim) * s, z = a.z - cos(aim) * 3 - sin(aim) * s; st.k.emit({ sprite: SPR.streak, n: 1, x, y: 1.4, z, dir: aim, spread: 0.05, speed: [7, 9], up: [13, 16], life: [0.4, 0.5], size: [0.4, 0.55], stretch: 2.6, color: '#f2e6c8', color2: '#8a6a48', hdr: 1.3 }); }); }
/** Der Hammer glüht vor dem Schlag, nach der Wendung deutlich stärker */
function glow(st: Stage, a: Actor, w: number) { const hot = (a.midboss?.phase ?? 1) > 1; beat(st, a, w * 0.35, w, 0.12, (b) => tip(st, b, hot ? 6 : 2)); if (hot) st.at(st.during(a), w - 0.22, (b) => { const p = st.socket(b, 'weaponTip'); st.k.emit({ sprite: SPR.star, n: 1, x: p.x, y: p.y, z: p.z, life: 0.22, size: 2, grow: 0.3, spin: 0, color: ELEM.fire.core, hdr: 2.4, keep: true }); }); }

export const hasMidbossCast = (id: string) => id in CASTS;
/** @returns wahr, wenn das allgemeine Rezept entfällt */
export function midbossCast(st: Stage, a: Actor, id: string, phase: 'windup' | 'active'): boolean {
  const c = CASTS[id]; if (!c) return false; if (phase === 'windup') { c.windup?.(st, a, a.action?.windup || 0.8); return false; }
  c.active?.(st, a, a.action?.aim ?? a.facing); return !!c.own;
}

// ------------------------------------------------------------ benannte Effekte
export const MID_FX: Record<string, (st: Stage, e: FxEv) => void> = {
  /** Fangeisen schnappt zu */
  snare_snap(st, e) { const k = st.k; iron(k, e.x, 0.4, e.z, 9, 5); chips(k, e.x, e.z, 0.6, 5, 3.5); k.emit({ sprite: SPR.star, n: 1, x: e.x, y: 0.7, z: e.z, life: 0.12, size: 1.5, grow: 0.5, color: '#fff0d0', hdr: 2.4 }); k.decal({ sprite: SPR.impact, x: e.x, z: e.z, r: 1.1, color: '#ffe2b0', life: 0.2, hdr: 1.6, from: 0.4 }); },
  /** Schwarm löst sich auf und setzt sich neu zusammen */
  raven_step(st, e) { const k = st.k; feathers(k, e.x, 1.6, e.z, 0.7, 18, 5, { up: 4 }); if (e.x2 === undefined || e.z2 === undefined) return; const d = Math.atan2(e.x2 - e.x, e.z2 - e.z), L = Math.hypot(e.x2 - e.x, e.z2 - e.z), x2 = e.x2, z2 = e.z2; for (let i = 1; i < 5; i++) st.later(i * 0.03, () => feathers(k, e.x + (sin(d) * L * i) / 5, 2, e.z + (cos(d) * L * i) / 5, 0.4, 4, 4, { dir: d, spread: 0.3, up: 1 })); st.later(0.15, () => { feathers(k, x2, 1.5, z2, 1.3, 14, -2.6, { rim: true, up: 1.4 }); dust(k, x2, z2, 0.7, 6, 0.7); }); },
  /** Haken an der glühenden Kette */
  chain_hook(st, e) { if (e.x2 === undefined || e.z2 === undefined) return; const k = st.k, d = e.dir ?? 0; chainLine(st, e.x + sin(d) * 1.2, e.z + cos(d) * 1.2, e.x2, e.z2, 0.85, 0.5, true); k.lance(e.x, 1, e.z, d, 10.5, 0.3, '#ff9a3a', 0.24, 1.8); iron(k, e.x2, 0.9, e.z2, 6, 4); st.later(0.12, () => embers(k, e.x2!, e.z2!, 0.6, 8)); },
};

// ------------------------------------------------------------ Auftritt, Wendung, Ende
const MOMENT: Record<MidbossId, (st: Stage, a: Actor, p: number) => void> = {
  raven_hunter(st, a, p) { st.repeat(5, 0.16, (i) => feathers(st.k, a.x, 0.6 + i * 0.6, a.z, 1.5 + i * 0.2, Math.round(7 * p), 4, { up: 3 })); },
  wall_captain(st, a, p) { shout(st, a, 6 * p, GOLD); st.k.rise({ shape: 'slab', n: 6, x: a.x, z: a.z, r: 1.5, rim: true, even: true, lean: [0.4, 0.9], time: 0.12, life: [0.8, 1.2], size: [0.4, 0.62], width: 0.2, color: '#b4a99c', lo: '#4a4456' }); chips(st.k, a.x, a.z, 1.6, 9 * p, 5); },
  high_priest(st, a, p) { const n = 5; for (let i = 0; i < n; i++) { const q = (i / n) * TAU; st.later(0.1 + i * 0.09, () => { const x = a.x + sin(q) * 2.4, z = a.z + cos(q) * 2.4; st.k.forms.add({ kind: 'column', x, z, w: 0.9 * p, h: 2.6 * p, pal: 'water', life: 0.7, rise: 0.14 }); drops(st.k, x, 0.4, z, 0.3, 5, 2.4, 4); }); } ripple(st.k, a.x, a.z, 5 * p, 0.8); },
  chain_smith(st, a, p) { const beatTip = (b: Actor) => { tip(st, b, Math.round(12 * p)); embers(st.k, b.x, b.z, 1.6, Math.round(8 * p)); }; st.repeat(3, 0.3, () => { const b = st.actor(a.id); if (b) beatTip(b); }); linkBurst(st, a.x, a.z, 1.7, 5); st.light(a.x, 1.6, a.z, ELEM.fire.main, 18 * p, 8, 0.7); },
  chain_master(st, a, p) { linkBurst(st, a.x, a.z, 2, Math.round(8 * p), 1, 1.2); chips(st.k, a.x, a.z, 1.8, 10, 5); motes(st.k, a.x, a.z, 1.8, 10, GOLD); st.k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 3.4 * p, color: GOLD, life: 0.6, hdr: 1.5, from: 0.3 }); },
};
export function onMidboss(st: Stage, a: Actor, id: MidbossId, what: 'intro' | 'turn' | 'down') {
  MOMENT[id](st, a, what === 'intro' ? 1 : 1.35); if (what === 'intro') { dust(st.k, a.x, a.z, 1.4, 9, 0.9); return; }
  st.k.decal({ sprite: SPR.cracks, x: a.x, z: a.z, r: 1.7 * a.scale, color: '#ffcf94', life: 1.8, from: 0.8, alpha: 0.85 }); st.k.ctx.shake(a.x, a.z, what === 'turn' ? 0.5 : 0.4); st.k.ctx.shock(a.x, a.z, 0.35);
  if (what === 'down') { st.k.emit({ sprite: SPR.splat, n: 1, x: a.x, y: chest(a), z: a.z, life: 0.2, size: 2.4 * a.scale, grow: 1.2, color: TINT.ink, keep: true }); st.later(0.5, () => motes(st.k, a.x, a.z, 1.4, 14, '#e8dcff', 0.4)); }
}
