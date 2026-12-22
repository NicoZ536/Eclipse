import type { AbilityDef, HitSpec } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { Actor, SimEvent } from '../../../contracts/sim';
import { Abilities } from '../../../sim/registry';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { chips, dust, embers, gather, mark, motes, nova } from './elements';
import { chest, rnd, tall, TAU, type Stage } from './util';

/** Schwungrichtung je Clip: Seite, Neigung */
const SWING: Record<string, [number, number]> = { attack1: [1, 0.22], attack2: [-1, -0.2], attack3: [1, 0.7], heavy: [1, 0.95], slam: [1, 1.35], sweep: [1, 0.06], spin: [1, 0], thrust: [1, 0], leap: [1, 1.2] };
const cur = (st: Stage, id: number) => { const a = st.actor(id); return a && !a.dead ? a : null; };

export function onCast(st: Stage, e: Extract<SimEvent, { type: 'cast' }>) {
  const a = st.actor(e.actorId), d = Abilities.find(e.ability); if (!a || !d) return;
  if (e.phase === 'windup') windup(st, a, d); else active(st, a, d);
}

function windup(st: Stage, a: Actor, d: AbilityDef) {
  const k = st.k, c = ELEM[d.element], w = a.action && a.action.windup > 0 ? a.action.windup : d.windup, big = a.scale; if (d.slot === 'light' || w < 0.14) return;
  if (d.slot === 'ultimate') { k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 3 * big, color: c.main, life: w + 0.7, hdr: 1.9, from: 0.6 }); gather(k, d.element, a.x, chest(a), a.z, 3.4 * big, Math.max(0.3, w), 22); st.light(a.x, 1.6, a.z, c.main, 18, 9, w + 0.2); return; }
  // Das Sammeln sitzt an der Waffe und folgt ihr in wenigen Schritten
  const spell = /cast|summon|channel/.test(d.anim), n = spell ? 9 : 5, steps = Math.max(1, Math.min(8, Math.round(w / 0.16)));
  st.repeat(steps, w / steps, () => { const b = cur(st, a.id); if (!b) return; const p = st.socket(b, spell && d.anim !== 'cast' ? 'hand' : 'weaponTip'); gather(k, d.element, p.x, p.y, p.z, (spell ? 0.95 : 0.65) * Math.sqrt(big), 0.2, n / Math.sqrt(steps)); });
  if (d.slot === 'heavy' || (d.slot === 'enemy' && d.armored)) st.later(w * 0.72, () => { const b = cur(st, a.id); if (!b) return; const p = st.socket(b, 'weaponTip'); k.emit({ sprite: SPR.star, n: 1, x: p.x, y: p.y, z: p.z, life: 0.2, size: 1.1 * Math.sqrt(big), grow: 0.4, spin: 0, color: a.team === 'foes' ? TINT.warn : '#fff2d4', hdr: 2.8 }); });
  if (spell && w > 0.3 && a.kind !== 'enemy') k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 1.15 * big, color: c.main, life: w + 0.25, hdr: 1.5, from: 0.8 });
}

function active(st: Stage, a: Actor, d: AbilityDef) {
  const k = st.k, c = ELEM[d.element], act = a.action, aim = act?.aim ?? a.facing, ult = d.slot === 'ultimate';
  if (d.lunge && d.lunge > 0.9) lunge(st, a, aim, d.lunge, d.element);
  if (ult) ultimate(st, a, d);
  if (!d.hits?.length) { if (!ult) release(st, a, d, aim); return; }
  const n = Math.min(12, d.hits.length); for (let i = 0; i < n; i++) { const h = d.hits[i]!; st.later(h.at * (act && d.hasted ? act.active / Math.max(0.01, d.active) : 1), () => { const b = cur(st, a.id); if (b) drawHit(st, b, d, h, i, b.action?.id === d.id ? b.action.aim : aim); }); }
  if (c && d.slot === 'active' && !['cone', 'rect'].includes(d.hits[0]!.shape.k)) st.light(a.x, 1.5, a.z, c.main, 16, 8, 0.3);
}

/** Zeichnet die Trefferform: Kegel → Schwung, Rechteck → Stoß, Kreis/Ring → Entladung */
function drawHit(st: Stage, a: Actor, d: AbilityDef, h: HitSpec, i: number, aim: number) {
  const k = st.k, el: Element = h.element ?? d.element, c = ELEM[el], foe = a.team === 'foes', y = chest(a), col = el === 'physical' ? (foe ? TINT.foe : '#ffe4b4') : c.main, heavy = !!h.heavy, ox = h.origin === 'aim' && a.action ? a.action.aimX : a.x, oz = h.origin === 'aim' && a.action ? a.action.aimZ : a.z, s = h.shape, [sd, tilt] = SWING[d.anim] ?? [1, 0.15], side = i % 2 ? -sd : sd;
  if (s.k === 'cone') {
    if (d.anim === 'thrust' || s.arc < 0.75) return thrust(st, a, aim, s.r, 0.34 + s.arc * 0.25, col, el, heavy);
    const life = heavy ? 0.36 : 0.29, wp = a.look?.weapon, twin = wp === 'daggers' || wp === 'shadowblades' || a.defId === 'shade';
    const width = heavy ? 0.62 : twin ? 0.28 : wp === 'hammer' || wp === 'greatsword' ? 0.56 : 0.44, arc = Math.min(TAU, s.arc * 1.12 + (d.anim === 'attack3' ? 0.35 : 0)), hdr = foe ? 1.6 : 1.9;
    k.slash(a.x, y, a.z, aim, s.r * 1.02, arc, col, life, { side, tilt: tilt * side, width, hdr }); if (twin) k.slash(a.x, y - 0.2, a.z, aim, s.r * 0.86, arc * 0.9, el === 'physical' ? '#c9a4ff' : c.core, life * 1.1, { side: -side, tilt: 0.4 * side, width: 0.24, hdr });
    if (d.anim === 'slam' || (heavy && (tilt > 0.9 || a.scale > 1.4))) { const q = s.r * 0.66; ground(st, a.x + Math.sin(aim) * q, a.z + Math.cos(aim) * q, Math.min(3, s.r * 0.55), el, heavy, a.scale > 1.5); }
    else if (heavy) dust(k, a.x + Math.sin(aim) * s.r * 0.6, a.z + Math.cos(aim) * s.r * 0.6, 0.8, 5, 0.6, TINT.dust, aim, 0.9);
    if (el !== 'physical') trail(st, a, aim, s.r, arc, side, el);
  } else if (s.k === 'rect') { if (!h.fx) thrust(st, a, aim, s.l + (s.offset ?? 0), Math.max(0.3, s.w * 0.42), col, el, heavy); }
  else {
    const off = s.k === 'circle' ? s.offset ?? 0 : 0, x = ox + Math.sin(aim) * off, z = oz + Math.cos(aim) * off;
    if (d.anim === 'spin' || d.anim === 'sweep') { k.slash(a.x, y * 0.9, a.z, aim + i * 1.7, s.r, TAU, col, 0.4, { side, tilt: 0.08 * side, width: 0.5, hdr: foe ? 1.6 : 1.9 }); if (i === 0) dust(k, a.x, a.z, s.r * 0.5, 9, 0.6); if (el !== 'physical') trail(st, a, aim, s.r, TAU, side, el); return; }
    if (h.fx) return; // eigenes fx-Ereignis zeichnet
    if (d.slot === 'ultimate') return nova(st, el, x, z, s.r, 1.5);
    if (d.anim === 'slam' || d.anim === 'leap' || (el === 'physical' && heavy)) { k.slash(a.x, y, a.z, aim, Math.max(1.8, off + 0.6), 2.4, col, 0.28, { side: 1, tilt: 1.35, width: 0.6 }); ground(st, x, z, s.r, el, heavy, a.scale > 1.5); return; }
    nova(st, el, x, z, s.r, heavy ? 1.3 : 0.9);
  }
}

function thrust(st: Stage, a: Actor, aim: number, len: number, w: number, col: string, el: Element, heavy: boolean) {
  const k = st.k, y = chest(a) * 0.95, x = a.x + Math.sin(aim) * 0.3, z = a.z + Math.cos(aim) * 0.3; k.lance(x, y, z, aim, len, w * (heavy ? 1.25 : 1), col, heavy ? 0.32 : 0.24, 1.9);
  const ex = a.x + Math.sin(aim) * len * 0.92, ez = a.z + Math.cos(aim) * len * 0.92; k.emit({ sprite: SPR.streak, n: heavy ? 10 : 6, x, y, z, r: 0.25, dir: aim, spread: 0.12, speed: [len * 3, len * 5], drag: 4, life: [0.18, 0.3], size: [0.3, 0.55], stretch: 1.3, color: col, hdr: 2.2 });
  k.emit({ sprite: SPR.star, n: 1, x: ex, y, z: ez, life: 0.16, delay: 0.05, size: heavy ? 1.5 : 1, grow: 0.5, color: ELEM[el].core, hdr: 2.6 }); if (heavy) dust(k, x, z, 0.5, 5, 0.55, TINT.dust, aim + Math.PI, 0.7);
  if (el !== 'physical') for (let i = 1; i < 4; i++) { const t = (i / 4) * len; sprinkle(st, el, a.x + Math.sin(aim) * t, y, a.z + Math.cos(aim) * t, 0.3, 2); }
}
/** Elementspur entlang des Schwungs */
function trail(st: Stage, a: Actor, aim: number, r: number, arc: number, side: number, el: Element) { const n = Math.round(4 + arc * 1.5); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, an = aim + side * (t - 0.5) * arc, q = r * rnd(0.72, 0.98); st.later(t * 0.1, () => sprinkle(st, el, a.x + Math.sin(an) * q, chest(a), a.z + Math.cos(an) * q, 0.2, 1.3)); } }
/** ein paar Teilchen des Elements */
export function sprinkle(st: Stage, el: Element, x: number, y: number, z: number, r: number, n: number) {
  const k = st.k, c = ELEM[el]; if (el === 'fire') k.emit({ sprite: SPR.flame, n, x, y, z, r, up: [0.8, 1.8], life: [0.25, 0.45], size: [0.35, 0.65], grow: 0.5, color: c.main, color2: '#b82a08', hdr: 2.1 });
  else if (el === 'ice') k.emit({ sprite: SPR.shard, n, x, y, z, r, speed: 0.6, up: [0.2, 1], gravity: 7, life: [0.35, 0.6], size: [0.16, 0.34], color: c.main, color2: c.dark, hdr: 1.6, spin: 4 });
  else if (el === 'lightning') { const g = rnd(0, TAU), l = 0.6; k.beam(x, y, z, x + Math.sin(g) * l, y + rnd(-0.4, 0.4), z + Math.cos(g) * l, c.main, 0.06, 0.16, 0.35); }
  else if (el === 'shadow') { k.emit({ sprite: SPR.ash, n: n * 1.5, x, y, z, r, up: [0.2, 1], speed: 0.6, life: [0.35, 0.6], size: [0.4, 0.75], color: '#2a0d4c', color2: TINT.ink }); k.emit({ sprite: SPR.streak, n: n * 0.7, x, y, z, r, up: [0.4, 1.4], life: [0.25, 0.45], size: 0.3, color: c.main, hdr: 2.4 }); }
  else if (el === 'poison') k.emit({ sprite: SPR.bubble, n, x, y, z, r, up: [0.4, 1.2], life: [0.35, 0.6], size: [0.14, 0.3], color: c.main, hdr: 1.4 });
  else if (el === 'physical') k.emit({ sprite: SPR.streak, n, x, y, z, r, up: [0.2, 1.4], gravity: 6, life: [0.2, 0.35], size: 0.3, color: c.main, hdr: 2 });
  else k.emit({ sprite: SPR.glow, n, x, y, z, r, up: [0.4, 1.3], speed: 0.4, life: [0.35, 0.6], size: [0.14, 0.28], grow: 0.3, color: c.main, hdr: 2.3 });
}
/** Einschlag in den Boden: Risse, Staubkranz, Druckring, Brocken */
export function ground(st: Stage, x: number, z: number, r: number, el: Element, heavy = true, huge = false) {
  const k = st.k, c = ELEM[el]; k.decal({ sprite: SPR.cracks, x, z, r: r * 1.05, color: el === 'physical' ? '#f0a850' : c.main, life: 1.3 + r * 0.2, alpha: 0.88, hdr: el === 'physical' ? 1.4 : 2, from: 1 }); k.decal({ sprite: SPR.ring, x, z, r: r * 1.35, color: el === 'physical' ? '#ffe0b0' : c.main, life: 0.42 + r * 0.03, hdr: 1.45 });
  dust(k, x, z, r * 0.6, 7 + r * 3, 0.55 + r * 0.14); chips(k, x, z, r * 0.7, 6 + r * 3, 4.5 + r * 0.5); if (el !== 'physical') { sprinkle(st, el, x, 0.5, z, r * 0.7, 6 + r * 2); st.light(x, 1, z, c.main, 18, r + 5, 0.35); } else st.light(x, 0.8, z, '#ffc070', 6, r + 3, 0.2);
  if (heavy) k.ctx.shake(x, z, huge ? 0.5 : 0.24); if (huge) k.ctx.shock(x, z, 0.4);
}
function lunge(st: Stage, a: Actor, dir: number, dist: number, el: Element) { const k = st.k, y = chest(a); k.emit({ sprite: SPR.streak, n: 4 + dist * 2, x: a.x, y, z: a.z, r: 0.5, dir, spread: 0.05, speed: [2, 5], drag: 4, life: [0.2, 0.32], size: [0.6, 1.1], stretch: 1.2, color: el === 'physical' ? '#e8dcc4' : ELEM[el].main, hdr: 1.3, alpha: 0.9 }); dust(k, a.x, a.z, 0.4, 3, 0.5, TINT.dust, dir + Math.PI, 0.5); }

/** Zauber ohne eigene Trefferform: Entladung an der Hand, Strahlenkranz in Zielrichtung */
function release(st: Stage, a: Actor, d: AbilityDef, aim: number) {
  const k = st.k, c = ELEM[d.element];
  if (d.anim === 'shout' || d.anim === 'roar') { const y = tall(a) * 0.85; for (let i = 0; i < 3; i++) k.emit({ sprite: SPR.ring, n: 1, x: a.x, y, z: a.z, life: 0.4, delay: i * 0.09, size: 0.7 * a.scale, grow: 4.5, color: a.team === 'foes' ? TINT.foe : '#ffe0a0', hdr: 1.6 }); k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 3.5 * a.scale, color: a.team === 'foes' ? TINT.foe : '#ffe0a0', life: 0.6, hdr: 1.6 }); dust(k, a.x, a.z, 0.8, 7, 0.55); return; }
  const p = st.socket(a, d.aim === 'self' ? 'chest' : d.anim === 'bow' ? 'hand' : 'weaponTip'), x = p.x, y = p.y, z = p.z;
  k.emit({ sprite: d.anim === 'bow' ? SPR.streak : SPR.star, n: d.anim === 'bow' ? 3 : 1, x, y, z, dir: aim, spread: 0.1, speed: d.anim === 'bow' ? [4, 8] : 0, stretch: 1, life: 0.18, size: d.anim === 'bow' ? 0.5 : 1.3, grow: 0.5, color: c.core, hdr: 2.6 });
  if (d.anim === 'bow') return; k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.2, size: 1, grow: 1.6, color: c.main, hdr: 2 }); sprinkle(st, d.element, x, y, z, 0.3, 4); st.light(x, y, z, c.main, 12, 6, 0.25);
  if (d.anim === 'castGround' || d.anim === 'summon') { k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 1.4 * a.scale, color: c.main, life: 0.8, hdr: 1.6, from: 0.7 }); motes(k, a.x, a.z, 1, 6, c.main); }
}
/** Auftakt aller Ultimates; Trefferformen kommen zusätzlich aus den HitSpecs */
function ultimate(st: Stage, a: Actor, d: AbilityDef) {
  const k = st.k, c = ELEM[d.element], x = a.x, z = a.z, r = d.hits?.[0] && 'r' in d.hits[0].shape ? d.hits[0].shape.r : 6, blade = /sweep|spin|dash|attack|thrust/.test(d.anim) || d.classId === 'shade';
  k.ctx.flash(c.main, 0.3, 0.45); k.ctx.shock(x, z, 1); k.ctx.shake(x, z, 0.75); st.light(x, 2.2, z, c.main, 70, 18, 0.9);
  k.decal({ sprite: SPR.rune, x, z, r: r * 0.95, color: c.main, life: 1.9, hdr: 2.1, from: 0.35 }); k.pillar(x, z, 8, 1.5, c.main, 0.8, 2);
  for (let i = 0; i < 3; i++) st.later(i * 0.13, () => k.decal({ sprite: SPR.ring, x, z, r: r * (0.75 + i * 0.25), color: i === 1 ? c.core : c.main, life: 0.6, hdr: 2.3 }));
  if (blade) st.repeat(9, 0.07, (i) => { const an = i * 2.4 + rnd(-0.3, 0.3), q = r * rnd(0.15, 0.6); k.slash(x + Math.sin(an) * q, rnd(0.7, 1.6), z + Math.cos(an) * q, an, rnd(2, 3.4), rnd(1.8, 3), i % 3 ? c.main : c.core, 0.3, { side: i % 2 ? 1 : -1, tilt: rnd(-0.9, 0.9), width: 0.35, hdr: 2.2 }); });
  else { const n = d.element === 'spirit' ? 10 : 7; for (let i = 0; i < n; i++) { const an = (i / n) * TAU, q = r * 0.72, px = x + Math.sin(an) * q, pz = z + Math.cos(an) * q; st.later(0.12 + i * 0.035, () => { k.pillar(px, pz, 4.5, 0.5, c.main, 0.65, 1.9); sprinkle(st, d.element, px, 0.6, pz, 0.6, 5); mark(k, d.element === 'arcane' ? 'physical' : d.element, px, pz, 1.1, 1.4); }); } }
  if (d.element === 'fire') embers(k, x, z, r, 30); else motes(k, x, z, r, 30, c.main); dust(k, x, z, r * 0.45, 16, 1);
}
