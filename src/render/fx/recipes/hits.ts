import type { SimEvent } from '../../../contracts/sim';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { chips, dust, motes, scatter, strike, type Blow } from './elements';
import { FROST_FOES, iceHit } from './frost';
import { chest, onScreen, rnd, tall, type Stage } from './util';

type Ev<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>;
const pair: number[] = [0, 0];
/** greifen mit Klauen und Zähnen an: ihr Treffer reißt drei Spuren statt eines Hiebs */
const CLAWS = /^(lost|shadeling|soul_eater|thorn_beast|drowned|ember_fiend|hollow_stag)$/;
/** Farbe der Wunde eines Helden: nur an der Figur, nie am Boden (dort hieße Rot Gefahr) */
const WOUND = '#e0303c';

export function onHit(st: Stage, e: Ev<'hit'>) {
  const k = st.k, a = st.actor(e.dstId), c = ELEM[e.element], y = a ? chest(a) : 1.1, R = a ? a.radius * 0.95 : 0.3, sx = Math.sin(e.dir), sz = Math.cos(e.dir), x = (a?.x ?? e.x) - sx * R, z = (a?.z ?? e.z) - sz * R, mine = st.local(e.srcId), me = st.local(e.dstId);
  if (e.dot) { // Schaden über Zeit: nur ein Zungenschlag des Elements
    const s = e.element === 'fire' ? SPR.flame : e.element === 'poison' ? SPR.bubble : e.element === 'physical' ? SPR.splat : SPR.star;
    k.emit({ sprite: s, n: 2, x, y, z, r: 0.35, up: [0.6, 1.5], life: [0.25, 0.45], size: [0.22, 0.45], grow: 0.6, color: e.element === 'physical' ? TINT.blood : c.main, color2: c.dark, hdr: e.element === 'physical' ? 1 : 1.9 }); return;
  }
  if (e.shielded && !e.blocked && a && FROST_FOES.has(a.defId)) { iceHit(st, x, y, z, e.dir, e.heavy); if (mine) k.ctx.kick(e.dir, e.heavy ? 0.13 : 0.04); return; }
  if (e.blocked || e.shielded) {
    const col = e.shielded ? '#7fb4ff' : '#ffc860', S = (e.heavy ? 1.75 : 1.3) * Math.sqrt(a?.scale ?? 1), fx = x - sx * 0.25, fz = z - sz * 0.25;
    // Der Schild steht als Zeichen zwischen Schlag und Figur, weicht einen Schritt zurück und zerfällt; der Schlag selbst gleitet seitlich ab
    k.emit({ sprite: SPR.shield, n: 1, x: fx, y, z: fz, dir: e.dir, spread: 0, speed: e.heavy ? 3.4 : 1.8, drag: 8, life: e.heavy ? 0.36 : 0.28, size: S, grow: 1.08, rot: 0, color: col, color2: e.shielded ? '#4f7fd0' : '#d8962e', hdr: 1.3, keep: true });
    if (e.shielded) { const h = a ? tall(a) : 1.8; k.emit({ sprite: SPR.bubble, n: 1, x: a?.x ?? x, y: h * 0.55, z: a?.z ?? z, life: 0.22, size: h * 1.25, grow: 1.1, color: col, hdr: 1.3, alpha: 0.35, add: 0.3 }); k.emit({ sprite: SPR.shard, n: e.heavy ? 9 : 5, x: fx, y, z: fz, dir: e.dir + Math.PI, spread: 1, speed: [2, 5], up: [0.5, 3], gravity: 11, life: [0.35, 0.6], size: [0.14, 0.32], color: col, color2: '#2a4a90', hdr: 1.8, spin: 6 }); }
    else for (const q of [-1, 1]) { k.emit({ sprite: SPR.streak, n: e.heavy ? 8 : 5, x: fx, y, z: fz, dir: e.dir + Math.PI + q * 1.15, spread: 0.35, speed: [4, 10], up: [0.3, 4], gravity: 12, drag: 1.5, life: [0.2, 0.45], size: [0.22, 0.44], stretch: 1.1, color: '#ffd070', color2: '#c0501a', hdr: 2.4 }); k.debris({ shape: 'splinter', n: e.heavy ? 3 : 2, x: fx, y, z: fz, dir: e.dir + Math.PI + q * 1.15, spread: 0.4, speed: [2, 6], up: [1, 4], life: [0.4, 0.6], size: [0.07, 0.15], color: '#ffd890', lo: '#7a4a12', hdr: 1.2 }); }
    if (e.heavy && a) dust(k, a.x + sx * 0.3, a.z + sz * 0.3, 0.45, 6, 0.55, TINT.dust, e.dir, 0.8); // die Füße rutschen nach hinten
    st.light(x, y, z, col, e.heavy ? 16 : 9, 6, 0.2);
    if (me && e.heavy) k.ctx.kick(e.dir, 0.12); return;
  }
  // Treffen viele im selben Bild, tragen nur die ersten den vollen Schlag
  const nth = st.nth(), p = (e.crit ? (e.heavy ? 2.3 : 1.8) : e.heavy ? 1.65 : 0.85) * (nth > 2 ? 0.5 : 1), b = st.actor(e.srcId), near = !!b && Math.abs(b.x - x) + Math.abs(b.z - z) < 4.2 + b.radius, hero = a?.kind === 'player';
  const blow: Blow = nth > 3 || e.crit && nth === 0 ? 'none' : e.heavy ? 'crash' : near ? (b && CLAWS.test(b.defId) ? 'claw' : 'hew') : 'spark';
  strike(st, e.element, x, y, z, e.dir, p, hero && e.element === 'physical' ? WOUND : undefined, blow);
  if (a && (e.heavy || e.crit || a.boss) && !a.dead) k.ctx.figure(a.id)?.jolt?.(e.dir, e.heavy && e.crit ? 1.25 : e.heavy || e.crit ? 1 : 0.45); // Bosse zucken auch bei leichten Hieben, statt nur aufzuhellen
  if (e.element === 'physical' && a && (a.team === 'heroes' || nth < 3)) k.debris({ shape: 'drop', n: a.team === 'heroes' ? 4 : e.heavy ? 4 : 2, x, y, z, dir: e.dir, spread: 0.6, speed: [1.5, 5], up: [0.8, 3], life: [0.4, 0.7], size: [0.07, 0.16], color: a.team === 'heroes' ? '#b0202e' : '#4a2c5e', lo: '#1c0a18' });
  if (e.crit && nth === 0) { // ein einziger großer Zackenstern in Elementfarbe vor einem Tuscheklecks
    const col = e.element === 'physical' ? '#ffd65a' : c.main; k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.17, size: 1.6, grow: 1.35, color: TINT.ink, keep: true }); k.emit({ sprite: SPR.crash, n: 1, x, y, z, life: 0.24, size: 1.75, grow: 1.25, rot: rnd(0, 6.28), color: col, color2: c.dark, hdr: 1.6, keep: true });
    k.lance(x - sx * 0.2, y, z - sz * 0.2, e.dir + 1.2, 1.5, 0.12, col, 0.13, 1.6); k.lance(x - sx * 0.2, y, z - sz * 0.2, e.dir - 1.2, 1.5, 0.12, col, 0.13, 1.6);
  }
  if (e.heavy && nth < 3) { // Wucht hat eine Richtung: Splitterfächer, flacher Staubkeil, kurze Tuschestriche am Boden
    const el = e.element; k.decal({ sprite: SPR.wedge, x: x - sx * 0.2, z: z - sz * 0.2, r: 1.7 * Math.sqrt(p), rot: -e.dir, form: 0.62, color: el === 'physical' ? '#f0e2c2' : c.main, life: 0.38, hdr: 1.2, from: 1 }); scatter(k, el, x, y * 0.7, z, 4, 6.5, 4.5, 0.16, e.dir, 0.6, 0.85); if (el !== 'physical') chips(k, x + sx * 0.4, z + sz * 0.4, 0.6, 2, 4);
    k.emit({ sprite: SPR.smoke, n: 4, x, y: 0.25, z, r: 0.25, dir: e.dir, spread: 0.55, speed: [3.5, 7], up: [0.1, 0.6], drag: 4.5, life: [0.45, 0.75], size: [0.35, 0.6], grow: 1.8, color: TINT.dust, color2: TINT.dustLo, alpha: 0.85 });
  }
  if (p > 1) st.light(x, y + 0.3, z, c.main, 8 * p, 7, 0.22);
  if (mine) { k.ctx.kick(e.dir, e.heavy ? 0.2 : e.crit ? 0.13 : 0.045); } else if (me) { k.ctx.kick(e.dir, e.heavy ? 0.3 : 0.14); if (e.heavy) { st.flash('#ff2f14', 0.08); k.ctx.shake(x, z, 0.3); } }
  if ((mine || me) && (e.heavy || e.crit)) { pair[0] = e.srcId; pair[1] = e.dstId; k.ctx.hitstop(pair, e.heavy && e.crit ? 0.1 : e.heavy ? 0.08 : 0.055); }
}

export function onHeal(st: Stage, e: Ev<'heal'>) {
  const a = st.actor(e.dstId), k = st.k; if (!a || e.amount < 1) return; const big = Math.min(1, e.amount / Math.max(1, a.stats.maxHp * 0.15)), h = tall(a);
  // Heilkreuz aus Blättern: klein bei jedem Tropfen, groß bei einer echten Heilung. Steigt auf, während alles Schädliche zur Seite fliegt
  if (big < 0.25) { k.emit({ sprite: SPR.cure, n: 1, x: a.x, y: h * 0.75, z: a.z, r: 0.5, rim: true, up: [0.9, 1.4], drag: 1, life: 0.7, size: 0.36, grow: 0.8, rot: 0, color: TINT.heal, color2: '#2f5a2c', hdr: 1.3, keep: true }); return; }
  k.emit({ sprite: SPR.cure, n: 1, x: a.x, y: h * 0.7, z: a.z, up: 3.2, drag: 3.4, life: 0.95, size: 0.75 + 0.35 * big, grow: 1.15, rot: 0, color: '#9bee62', color2: '#2f5a2c', hdr: 1.4, keep: true });
  for (let i = 0; i < 8; i++) { const g = i * 0.785; k.emit({ sprite: SPR.leaf, n: 1, x: a.x + Math.sin(g) * 0.8, y: 0.15 + i * 0.05, z: a.z + Math.cos(g) * 0.8, dir: g + 1.8, spread: 0.1, speed: 2.3, up: [1.5, 2.3], drag: 1.2, delay: i * 0.035, life: [0.6, 0.9], size: [0.2, 0.34], color: '#b4f08a', color2: '#2f5a2c', hdr: 1.3, spin: 2 }); } // Blätter winden sich um den Leib
  k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 1.5, color: TINT.heal, life: 0.5, hdr: 1.6 });
  st.light(a.x, 1.4, a.z, TINT.heal, 7, 5, 0.4); motes(k, a.x, a.z, 0.7, 6 * big, TINT.heal);
}

export function onParry(st: Stage, e: Ev<'parry'>) {
  const k = st.k, a = st.actor(e.dstId), b = st.actor(e.srcId), y = a ? chest(a) + 0.15 : 1.3, x = a && b ? a.x + (b.x - a.x) * 0.35 : e.x, z = a && b ? a.z + (b.z - a.z) * 0.35 : e.z;
  // Klinge auf Klinge: zwei gekreuzte Tuschestriche, heller Punkt, Funken fächern quer zur Schlagrichtung
  const d = a && b ? Math.atan2(b.x - a.x, b.z - a.z) : a?.facing ?? 0; for (const q of [-1, 1]) { k.beam(x - Math.cos(d) * 0.95 * q, y - 0.75, z + Math.sin(d) * 0.95 * q, x + Math.cos(d) * 0.95 * q, y + 0.75, z - Math.sin(d) * 0.95 * q, TINT.ink, 0.085, 0.1); k.beam(x - Math.cos(d) * 0.8 * q, y - 0.62, z + Math.sin(d) * 0.8 * q, x + Math.cos(d) * 0.8 * q, y + 0.62, z - Math.sin(d) * 0.8 * q, '#fff2cc', 0.06, 0.13); }
  k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.12, size: 1.3, grow: 1.2, color: TINT.ink, keep: true }); k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.1, size: 1.35, grow: 0.7, spin: 0, color: '#fff6dc', hdr: 2.6, keep: true });
  for (const q of [-1, 1]) { k.emit({ sprite: SPR.streak, n: 13, x, y, z, dir: d + q * 1.35, spread: 0.45, speed: [4, 12], up: [0.5, 6], gravity: 13, drag: 1.4, life: [0.3, 0.65], size: [0.22, 0.46], stretch: 1.2, color: '#ffe09a', color2: '#e0601a', hdr: 2.4 }); k.debris({ shape: 'splinter', n: 3, x, y, z, dir: d + q * 1.35, spread: 0.5, speed: [3, 7], up: [2, 5], life: [0.5, 0.8], size: [0.08, 0.17], color: '#ffe0a0', lo: '#7a4a12', hdr: 1.3 }); }
  k.decal({ sprite: SPR.wedge, x, z, r: 2, rot: -d - Math.PI, form: 0.9, color: '#f0e2c2', life: 0.35, from: 1 }); dust(k, a?.x ?? x, a?.z ?? z, 0.4, 5, 0.5, TINT.dust, d + Math.PI, 0.7);
  st.light(x, y, z, '#ffe6b0', 45, 11, 0.35); if (st.local(e.srcId) || st.local(e.dstId)) { st.flash('#fff0d0'); pair[0] = e.srcId; pair[1] = e.dstId; k.ctx.hitstop(pair, 0.09); } k.ctx.shock(x, z, 0.3); k.ctx.shake(x, z, 0.3);
}

export function onMiss(st: Stage, e: Ev<'miss'>) {
  const a = st.actor(e.dstId), k = st.k; if (!a) return; const y = chest(a);
  if (e.reason === 'dodge') { gust(st, a.x, a.z, a.scale, a.facing); k.emit({ sprite: SPR.streak, n: 4, x: a.x, y, z: a.z, r: 0.4, dir: a.facing + Math.PI, spread: 0.3, speed: [1.5, 3], life: 0.25, size: [0.4, 0.7], stretch: 1, color: TINT.moon, hdr: 1.4 }); }
  else { k.emit({ sprite: SPR.ring, n: 1, x: a.x, y, z: a.z, life: 0.25, size: 1.2, grow: 1.5, color: TINT.gold, hdr: 1.8 }); k.emit({ sprite: SPR.star, n: 1, x: a.x + rnd(-0.3, 0.3), y: y + rnd(0, 0.4), z: a.z, life: 0.2, size: 0.9, color: '#fff0c0', hdr: 2.2 }); }
}
/** Ausgewichen: ein Windwirbel dreht sich dort, wo der Schlag ins Leere geht. Kühl, offen und ohne Splitter – das Gegenteil eines Treffers */
export function gust(st: Stage, x: number, z: number, scale: number, dir: number, color = '#c4d8ff') { st.k.emit({ sprite: SPR.whirl, n: 1, x, y: 0.95 * scale, z, life: 0.34, size: 1.9 * scale, grow: 1.35, rot: onScreen(dir), spin: 5, color, color2: '#5a6ea0', hdr: 1.3, keep: true }); }
