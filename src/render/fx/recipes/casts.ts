import { classKin, weaponKin } from '../../../contracts/ids';
import type { AbilityDef, HitSpec } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { Actor, SimEvent } from '../../../contracts/sim';
import { foeCast } from './etappenFoes';
import { Abilities } from '../../../sim/registry';
import { bossCast } from './bossesA';
import { frostCast } from './frost';
import { midbossCast } from './midbosses';
import { dawnCast } from './morningFoes';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { isSpell } from './charge';
import { chips, dust, gather, impactHeavy, mark, motes, nova, spikes } from './elements';
import { chest, onScreen, rnd, tall, TAU, type Stage } from './util';

/** Stahl der Helden: kühl, damit sich der Schnitt vom warmen Boden abhebt */
const STEEL = '#cfdcf4';
/** Schwungrichtung je Clip: Seite, Neigung */
const SWING: Record<string, [number, number]> = { attack1: [1, 0.22], attack2: [-1, -0.2], attack3: [1, 0.7], heavy: [1, 0.95], slam: [1, 0.85], sweep: [1, 0.06], spin: [1, 0], thrust: [1, 0], leap: [1, 1.2] };
const cur = (st: Stage, id: number) => { const a = st.actor(id); return a && !a.dead ? a : null; };

export function onCast(st: Stage, e: Extract<SimEvent, { type: 'cast' }>) {
  const a = st.actor(e.actorId), d = Abilities.find(e.ability); if (!a || !d || bossCast(st, a, d.id, e.phase) || frostCast(st, a, d.id, e.phase) || dawnCast(st, a, d.id, e.phase) || midbossCast(st, a, d.id, e.phase)) return;
  foeCast(st, a, d, e.phase); if (e.phase === 'windup') windup(st, a, d); else active(st, a, d);
}

/** Auftakt am Boden; Sammellicht und Klingenblitz führt charge.ts jedes Bild am Sockel nach */
function windup(st: Stage, a: Actor, d: AbilityDef) {
  const k = st.k, c = ELEM[d.element], w = a.action && a.action.windup > 0 ? a.action.windup : d.windup, big = a.scale; if (d.slot === 'light' || w < 0.14) return;
  if (d.slot === 'ultimate') { k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 1.7 * big, color: c.main, life: Math.min(0.6, w + 0.12), hdr: 1.6, from: 0.6 }); gather(k, d.element, a.x, chest(a), a.z, 2.8 * big, Math.max(0.3, w), 18); k.debris({ shape: 'rock', n: 7, x: a.x, y: 0.1, z: a.z, r: 1.3 * big, rim: true, speed: 0.2, up: [1.5, 3], gravity: 5, life: [w + 0.3, w + 0.5], size: [0.05, 0.12], color: '#9a93a0', lo: '#4a4456' }); st.light(a.x, 1.6, a.z, c.main, 18, 9, w + 0.2); return; }
  if (isSpell(d)) { if (w > 0.3 && a.kind !== 'enemy') k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 1.15 * big, color: c.main, life: w + 0.25, hdr: 1.5, from: 0.8 }); }
  else if (d.slot === 'heavy' || (d.slot === 'enemy' && d.armored)) dust(k, a.x, a.z, 0.35 * big, 3, 0.45 * Math.sqrt(big), TINT.dust, a.facing + Math.PI, 0.9); // Fuß stemmt sich in den Boden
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
  const k = st.k, el: Element = h.element ?? d.element, c = ELEM[el], foe = a.team === 'foes', y = chest(a), col = el === 'physical' ? (foe ? TINT.foe : STEEL) : c.main, heavy = !!h.heavy, ox = h.origin === 'aim' && a.action ? a.action.aimX : a.x, oz = h.origin === 'aim' && a.action ? a.action.aimZ : a.z, s = h.shape, [sd, tilt] = SWING[d.anim] ?? [1, 0.15], side = i % 2 ? -sd : sd;
  if (s.k === 'cone') {
    if (d.anim === 'thrust' || s.arc < 0.75) return thrust(st, a, aim, s.r, 0.34 + s.arc * 0.25, col, el, heavy);
    const life = heavy ? 0.29 : 0.24, wp = a.look && weaponKin(a.look.weapon), twin = wp === 'daggers' || wp === 'shadowblades' || classKin(a.defId) === 'shade';
    // Der Bogen reicht vom Klingenende bis zur wahren Reichweite, Klinge und Bogen berühren sich
    const blade = (twin ? 0.95 : wp === 'greatsword' ? 1.35 : 1.1) * a.scale, width = Math.min(heavy ? 0.62 : 0.54, Math.max(twin ? 0.26 : 0.34, 1 - blade / s.r)), arc = Math.min(TAU, s.arc * 1.12 + (d.anim === 'attack3' ? 0.35 : 0)), hdr = foe ? 1.5 : 1.6;
    k.slash(a.x, y, a.z, aim, s.r * 1.02, arc, col, life, { side, tilt: tilt * side, width, hdr }); if (twin) k.slash(a.x, y - 0.2, a.z, aim, s.r * 0.84, arc * 0.9, el === 'physical' ? '#b48aff' : c.main, life * 1.1, { side: -side, tilt: 0.4 * side, width: 0.26, hdr });
    if (d.anim === 'slam' || (heavy && tilt > 0.9)) { const q = s.r * 0.66; ground(st, a.x + Math.sin(aim) * q, a.z + Math.cos(aim) * q, Math.min(3, s.r * 0.55), el, heavy, a.scale > 1.5); }
    else if (heavy) { const n = 5; for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, an = aim - side * (t - 0.5) * arc * -1, q = s.r * 0.82; st.later(t * 0.07, () => { dust(k, a.x + Math.sin(an) * q, a.z + Math.cos(an) * q, 0.3, 2, 0.6, TINT.dust, an, 0.5); if (j % 2) chips(k, a.x + Math.sin(an) * q, a.z + Math.cos(an) * q, 0.4, 2, 3); }); } } // der Luftzug reißt Staub entlang des Bogens hoch
    if (el !== 'physical') trail(st, a, aim, s.r, arc, side, el);
  } else if (s.k === 'rect') { if (!h.fx) thrust(st, a, aim, s.l + (s.offset ?? 0), Math.max(0.3, s.w * 0.42), col, el, heavy); }
  else {
    const off = s.k === 'circle' ? s.offset ?? 0 : 0, x = ox + Math.sin(aim) * off, z = oz + Math.cos(aim) * off;
    if (d.anim === 'spin' || d.anim === 'sweep') { // Serien drehen als schmaler Bogen weiter, nur der Einzelschlag schließt den Kreis; bei großen Gegnern höchstens 1,2 m hoch, sonst läge der Schwung in der Schrägsicht neben der Warnfläche
      const series = d.hits!.length > 2; k.slash(a.x, foe ? Math.min(y * 0.9, 1.2) : y * 0.9, a.z, aim + i * 2.4, s.r, series ? 3.5 : TAU, col, series ? 0.2 : 0.3, { side: series ? sd : side, tilt: 0.08 * side, width: series ? 0.24 : 0.4, hdr: foe ? 1.6 : 1.8, linger: series ? 0.15 : undefined }); if (i === 0) dust(k, a.x, a.z, s.r * 0.5, 9, 0.6); if (el !== 'physical') trail(st, a, aim, s.r, TAU, side, el); return; }
    if (h.fx) return; // eigenes fx-Ereignis zeichnet
    if (d.slot === 'ultimate') return nova(st, el, x, z, s.r, 1.2);
    if (d.anim === 'slam' || d.anim === 'leap' || (el === 'physical' && heavy)) { k.slash(a.x, y, a.z, aim, Math.max(1.9, off + 0.7), 2.1, col, 0.22, { side: 1, tilt: 0.85, width: 0.36, hdr: 1.6 }); ground(st, x, z, s.r, el, heavy, a.scale > 1.5); return; }
    nova(st, el, x, z, s.r, heavy ? 1.2 : 0.8);
  }
}

/** Stoß: die Lanze beginnt an der Waffenspitze, vorn platzt ein kleiner Stern mit Splittern */
function thrust(st: Stage, a: Actor, aim: number, len: number, w: number, col: string, el: Element, heavy: boolean) {
  const k = st.k, y = chest(a) * 0.95, r0 = Math.min(len * 0.5, 1.05 * a.scale), sx = Math.sin(aim), sz = Math.cos(aim), x = a.x + sx * r0, z = a.z + sz * r0, ex = a.x + sx * len * 0.96, ez = a.z + sz * len * 0.96; k.lance(x, y, z, aim, len - r0, w * (heavy ? 1.15 : 0.9), col, heavy ? 0.26 : 0.2, 1.7);
  k.emit({ sprite: SPR.streak, n: heavy ? 7 : 3, x: x + sx * 0.4, y, z: z + sz * 0.4, r: 0.15, dir: aim, spread: 0.1, speed: [len * 3, len * 5], drag: 4, life: [0.16, 0.28], size: [0.3, 0.55], stretch: 1.3, color: col, hdr: 1.8 });
  k.emit({ sprite: SPR.star, n: 1, x: ex, y, z: ez, life: 0.1, delay: 0.04, size: heavy ? 1.05 : 0.7, grow: 0.5, color: el === 'physical' ? '#ffffff' : ELEM[el].core, hdr: 2 }); if (heavy) { dust(k, a.x, a.z, 0.5, 5, 0.55, TINT.dust, aim + Math.PI, 0.7); for (const q of [-1, 1]) k.decal({ sprite: SPR.wedge, x: a.x + sx * len * 0.35, z: a.z + sz * len * 0.35, r: len * 0.6, rot: -aim - q * 0.12, form: 0.16, color: TINT.dust, life: 0.4, from: 1, alpha: 0.7 }); }
  if (el !== 'physical') for (let i = 1; i < 4; i++) { const t = (i / 4) * len; sprinkle(st, el, a.x + sx * t, y, a.z + sz * t, 0.3, 2); }
}
/** Elementspur entlang des Schwungs */
function trail(st: Stage, a: Actor, aim: number, r: number, arc: number, side: number, el: Element) { const n = Math.round(4 + arc * 1.5); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, an = aim + side * (t - 0.5) * arc, q = r * rnd(0.72, 0.98); st.later(t * 0.1, () => sprinkle(st, el, a.x + Math.sin(an) * q, chest(a), a.z + Math.cos(an) * q, 0.2, 1.3)); } }
/** ein paar Teilchen des Elements */
export function sprinkle(st: Stage, el: Element, x: number, y: number, z: number, r: number, n: number) {
  const k = st.k, c = ELEM[el]; if (el === 'fire') k.emit({ sprite: SPR.flame, n, x, y, z, r, up: [0.8, 1.8], life: [0.25, 0.45], size: [0.35, 0.65], grow: 0.5, color: c.main, color2: ELEM.fire.dark, hdr: 2.1 });
  else if (el === 'ice') k.emit({ sprite: SPR.shard, n, x, y, z, r, speed: 0.6, up: [0.2, 1], gravity: 7, life: [0.35, 0.6], size: [0.16, 0.34], color: c.main, color2: c.dark, hdr: 1.6, spin: 4 });
  else if (el === 'lightning') { const g = rnd(0, TAU), l = 0.6; k.beam(x, y, z, x + Math.sin(g) * l, y + rnd(-0.4, 0.4), z + Math.cos(g) * l, c.main, 0.06, 0.16, 0.35); }
  else if (el === 'shadow') { k.emit({ sprite: SPR.ash, n: n * 1.5, x, y, z, r, up: [0.2, 1], speed: 0.6, life: [0.35, 0.6], size: [0.4, 0.75], color: '#2a0d4c', color2: TINT.ink }); k.emit({ sprite: SPR.streak, n: n * 0.7, x, y, z, r, up: [0.4, 1.4], life: [0.25, 0.45], size: 0.3, color: c.main, hdr: 2.4 }); }
  else if (el === 'poison') k.emit({ sprite: SPR.bubble, n, x, y, z, r, up: [0.4, 1.2], life: [0.35, 0.6], size: [0.14, 0.3], color: c.main, hdr: 1.4 });
  else if (el === 'physical') k.emit({ sprite: SPR.streak, n, x, y, z, r, up: [0.2, 1.4], gravity: 6, life: [0.2, 0.35], size: 0.3, color: c.main, hdr: 2 });
  else k.emit({ sprite: SPR.glow, n, x, y, z, r, up: [0.4, 1.3], speed: 0.4, life: [0.35, 0.6], size: [0.14, 0.28], grow: 0.3, color: c.main, hdr: 2.3 });
}
/** Einschlag in den Boden: schwer mit Schollen und Staubwand, leicht nur Bruch, Staub und Splitt */
export function ground(st: Stage, x: number, z: number, r: number, el: Element, heavy = true, huge = false) {
  const k = st.k; if (heavy) { impactHeavy(st, el, x, z, r, huge ? 1.25 : 1); if (huge) { k.ctx.shock(x, z, 0.4); k.ctx.shake(x, z, 0.3); } return; }
  mark(k, el, x, z, r * 0.8, 1.4); dust(k, x, z, r * 0.6, 6 + r * 2, 0.5 + r * 0.12); chips(k, x, z, r * 0.7, 4 + r * 2, 4 + r * 0.4); if (el !== 'physical') sprinkle(st, el, x, 0.5, z, r * 0.7, 5 + r * 2); st.light(x, 0.8, z, el === 'physical' ? '#ffd9a0' : ELEM[el].main, el === 'physical' ? 5 : 12, r + 3, 0.2);
}
function lunge(st: Stage, a: Actor, dir: number, dist: number, el: Element) { // Tempostriche nur seitlich und hinter dem Körper, nie über ihm
  const k = st.k, sx = Math.sin(dir), sz = Math.cos(dir), w = 0.42 * a.scale, h = tall(a); for (let i = 0; i < 6; i++) { const q = i % 2 ? w * (1 + i * 0.08) : -w * (1 + i * 0.08), y = h * (0.12 + i * 0.13), l = Math.min(1.8, 0.5 + dist * 0.35) * (0.7 + 0.3 * (i % 3)), x = a.x + sz * q - sx * 0.35, z = a.z - sx * q - sz * 0.35; k.beam(x, y, z, x - sx * l, y, z - sz * l, i % 3 === 0 ? TINT.ink : el === 'physical' ? '#e8dcc4' : ELEM[el].main, 0.045, 0.15 + i * 0.01); }
  dust(k, a.x, a.z, 0.4, 5, 0.55, TINT.dust, dir + Math.PI, 0.6);
}

/** Seite des Stabschwungs, wechselt mit der Folge */
const act2 = (a: Actor) => !/2$/.test(a.action?.id ?? '');
/** Zauber ohne eigene Trefferform: Schwung, Wurf und Nachklang an der Waffe */
function release(st: Stage, a: Actor, d: AbilityDef, aim: number) {
  const k = st.k, c = ELEM[d.element];
  if (d.anim === 'shout' || d.anim === 'roar') { // Schallbögen vor dem Mund, höchstens 1,5 m weit; am Boden nur Staub
    const y = tall(a) * 0.85, big = Math.min(1.5, a.scale); for (let i = 0; i < 2; i++) k.emit({ sprite: SPR.ring, n: 1, x: a.x + Math.sin(aim) * 0.4, y, z: a.z + Math.cos(aim) * 0.4, life: 0.32, delay: i * 0.1, size: 0.5 * big, grow: 3.6, color: a.team === 'foes' ? TINT.bone : '#ffe0a0', hdr: 1.2, alpha: 0.8 }); dust(k, a.x, a.z, 0.8, 6, 0.5); return;
  }
  const p = st.socket(a, d.aim === 'self' ? 'chest' : d.anim === 'bow' ? 'hand' : 'weaponTip'), sx = Math.sin(aim), sz = Math.cos(aim), big = Math.sqrt(a.scale), self = d.aim === 'self';
  const fwd = (p.x - a.x) * sx + (p.z - a.z) * sz, high = a.team === 'heroes' && /castUp|castGround|summon/.test(d.anim), back = !self && !high && d.anim !== 'bow' && fwd < 0.45 * a.scale; // Helden heben oder rammen ihr Gerät: Dort sitzt der Zauber am Gerät selbst. Ist die Spitze noch hinter dem Leib, sitzt der Wurf vor der Brust, wo das Geschoss losfliegt
  const x = back ? a.x + sx * 0.85 * a.scale : p.x, y = back ? chest(a) : p.y, z = back ? a.z + sz * 0.85 * a.scale : p.z;
  if (d.anim === 'bow') { k.emit({ sprite: SPR.streak, n: 3, x, y, z, dir: aim, spread: 0.1, speed: [4, 8], stretch: 1, life: 0.18, size: 0.5, grow: 0.5, color: c.core, hdr: 2.2 }); k.emit({ sprite: SPR.whirl, n: 1, x: x + sx * 0.3, y, z: z + sz * 0.3, dir: aim, speed: 2.5, drag: 6, life: 0.24, size: 0.65 * big, grow: 1.7, rot: onScreen(aim), color: '#e8dcc4', color2: TINT.dustLo, keep: true }); return; }
  if (/blink|step|mw_mist/.test(d.id) || (!isSpell(d) && d.slot !== 'light')) { sprinkle(st, d.element, x, y, z, 0.2, 3); return; } // Waffenangriffe und Sprünge haben ihr eigenes Bild: nur ein paar Funken
  // Schwung: Der Stab zieht einen kurzen Bogen in Elementfarbe. Wurf: vor der Spitze reißt ein Zackenstern auf. Nachklang: ein Wirbel bleibt stehen, Funken sinken
  if (!self) { const n = act2(a); k.slash(a.x, chest(a), a.z, aim, 1.65 * a.scale, 1.9, c.main, 0.2, { side: n ? 1 : -1, tilt: n ? 0.3 : -0.3, width: 0.42, hdr: 1.5 }); }
  if (d.element === 'shadow') k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.24, size: 0.9 * big, grow: 1.4, color: c.dark, color2: TINT.ink, keep: true });
  k.emit({ sprite: SPR.crash, n: 1, x: x + sx * 0.2, y, z: z + sz * 0.2, life: 0.18, size: 0.8 * big, grow: 1.35, rot: rnd(0, TAU), color: c.main, color2: c.dark, hdr: d.element === 'lightning' ? 1.2 : 1.5, keep: true });
  k.emit({ sprite: SPR.whirl, n: 1, x, y, z, delay: 0.05, life: 0.3, size: 0.85 * big, grow: 1.5, rot: onScreen(aim), spin: 4, color: c.main, color2: c.dark, hdr: 1.4, keep: true });
  k.emit({ sprite: SPR.glow, n: 3, x, y, z, r: 0.25, dir: aim, spread: 1.2, speed: [0.3, 1], up: [-0.4, 0.3], gravity: 0.8, delay: 0.1, life: [0.5, 0.8], size: [0.1, 0.18], grow: 0.4, color: c.main, hdr: 1.8 });
  k.emit({ sprite: SPR.streak, n: 7, x, y, z, dir: aim, spread: 0.7, speed: [3, 8], up: [-0.5, 1.8], drag: 4, life: [0.14, 0.26], size: [0.2, 0.42], stretch: 1.2, color: c.main, hdr: 1.8 }); sprinkle(st, d.element, x, y, z, 0.2, 3); st.light(x, y, z, c.main, 12, 6, 0.25);
  if (d.anim === 'castGround' || d.anim === 'summon') { // die Kraft schießt aus dem Stab nach oben und fällt am Ziel herab: Held und Fläche gehören sichtbar zusammen
    const tx = a.action?.aimX ?? a.x, tz = a.action?.aimZ ?? a.z; k.emit({ sprite: SPR.streak, n: 7, x, y, z, r: 0.15, up: [9, 14], drag: 1.5, life: [0.22, 0.36], size: [0.4, 0.7], stretch: 1.4, color: c.main, color2: c.dark, hdr: 1.8, keep: true }); if (a.team === 'heroes') k.emit({ sprite: SPR.streak, n: 9, x: tx, y: 5, z: tz, r: 0.9, up: [-17, -12], delay: [0.16, 0.3], life: 0.3, size: [0.4, 0.75], stretch: 1.4, color: c.main, hdr: 1.8, keep: true });
    k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 1.2 * a.scale, color: c.main, life: 0.5, hdr: 1.4, from: 0.7 }); motes(k, a.x, a.z, 1, 6, c.main); }
}
/** Auftakt aller Ultimates: Licht, Druckwelle und aufschießende Funken am Rand der Figur. Ring, Rune und Materie zeichnet allein das Rezept der Fähigkeit. */
function ultimate(st: Stage, a: Actor, d: AbilityDef) {
  const k = st.k, c = ELEM[d.element], x = a.x, z = a.z; st.flash(c.main); k.ctx.shock(x, z, 0.6); k.ctx.shake(x, z, 0.7); chips(k, x, z, 1.6, 9, 6); st.light(x, 4.6, z, c.main, 46, 17, 0.6);
  k.emit({ sprite: SPR.streak, n: 18, x, y: 0.5, z, r: 1.15, rim: true, speed: [0.6, 2.2], up: [5, 10], drag: 3, life: [0.25, 0.45], size: [0.45, 0.85], stretch: 1.3, color: c.main, color2: c.dark, hdr: 1.8 }); dust(k, x, z, 1.4, 10, 0.75);
  if (d.id === 'absolute_zero') { k.decal({ sprite: SPR.ring, x, z, r: 7, color: c.main, life: 0.55, hdr: 1.6, from: 0.3 }); for (let i = 0; i < 12; i++) { const an = (i / 12) * TAU; st.later(i * 0.02, () => spikes(k, x + Math.sin(an) * 5.6, z + Math.cos(an) * 5.6, 0.6, 2, 1.5)); } }
}
