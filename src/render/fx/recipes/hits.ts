import type { SimEvent } from '../../../contracts/sim';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { chips, dust, motes, scatter, strike } from './elements';
import { FROST_FOES, iceHit } from './frost';
import { chest, rnd, tall, type Stage } from './util';

type Ev<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>;
const pair: number[] = [0, 0];

export function onHit(st: Stage, e: Ev<'hit'>) {
  const k = st.k, a = st.actor(e.dstId), c = ELEM[e.element], y = a ? chest(a) : 1.1, R = a ? a.radius * 0.95 : 0.3, sx = Math.sin(e.dir), sz = Math.cos(e.dir), x = (a?.x ?? e.x) - sx * R, z = (a?.z ?? e.z) - sz * R, mine = st.local(e.srcId), me = st.local(e.dstId);
  if (e.dot) { // Schaden über Zeit: nur ein Zungenschlag des Elements
    const s = e.element === 'fire' ? SPR.flame : e.element === 'poison' ? SPR.bubble : e.element === 'physical' ? SPR.splat : SPR.star;
    k.emit({ sprite: s, n: 2, x, y, z, r: 0.35, up: [0.6, 1.5], life: [0.25, 0.45], size: [0.22, 0.45], grow: 0.6, color: e.element === 'physical' ? TINT.blood : c.main, color2: c.dark, hdr: e.element === 'physical' ? 1 : 1.9 }); return;
  }
  if (e.shielded && !e.blocked && a && FROST_FOES.has(a.defId)) { iceHit(st, x, y, z, e.dir, e.heavy); if (mine) k.ctx.kick(e.dir, e.heavy ? 0.13 : 0.04); return; }
  if (e.blocked || e.shielded) {
    const col = e.shielded ? '#7fb4ff' : '#ffe0a0';
    if (e.shielded) { const h = a ? tall(a) : 1.8; k.emit({ sprite: SPR.bubble, n: 1, x: a?.x ?? x, y: h * 0.55, z: a?.z ?? z, life: 0.28, size: h * 1.25, grow: 1.08, color: col, hdr: 1.6, alpha: 0.85, add: 0.4 }); k.emit({ sprite: SPR.shard, n: e.heavy ? 9 : 5, x, y, z, dir: e.dir + Math.PI, spread: 1, speed: [2, 5], up: [0.5, 3], gravity: 11, life: [0.35, 0.6], size: [0.14, 0.32], color: col, color2: '#2a4a90', hdr: 1.8, spin: 6 }); }
    else { k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.1, size: e.heavy ? 1.15 : 0.8, grow: 0.6, color: '#fff2d0', hdr: 2.2 }); k.debris({ shape: 'splinter', n: e.heavy ? 5 : 3, x, y, z, dir: e.dir + Math.PI, spread: 1.1, speed: [2, 6], up: [1, 4], life: [0.4, 0.6], size: [0.07, 0.15], color: '#ffd890', lo: '#7a4a12', hdr: 1.2 }); k.emit({ sprite: SPR.streak, n: e.heavy ? 14 : 8, x, y, z, dir: e.dir + Math.PI, spread: 1.25, speed: [3, 9], up: [0.5, 4], gravity: 12, drag: 1.5, life: [0.2, 0.45], size: [0.2, 0.42], stretch: 1, color: '#ffd070', color2: '#c0501a', hdr: 2.6 }); }
    st.light(x, y, z, col, e.heavy ? 16 : 9, 6, 0.2);
    if (me && e.heavy) k.ctx.kick(e.dir, 0.12); return;
  }
  // Treffen viele im selben Bild, tragen nur die ersten den vollen Schlag
  const nth = st.nth(), p = (e.crit ? (e.heavy ? 2.3 : 1.8) : e.heavy ? 1.65 : 0.85) * (nth > 2 ? 0.5 : 1); strike(st, e.element, x, y, z, e.dir, p);
  if (a && (e.heavy || e.crit || a.boss) && !a.dead) k.ctx.figure(a.id)?.jolt?.(e.dir, e.heavy && e.crit ? 1.25 : e.heavy || e.crit ? 1 : 0.45); // Bosse zucken auch bei leichten Hieben, statt nur aufzuhellen
  if (e.element === 'physical' && a && (a.team === 'heroes' || nth < 3)) k.debris({ shape: 'drop', n: a.team === 'heroes' ? 4 : e.heavy ? 4 : 2, x, y, z, dir: e.dir, spread: 0.6, speed: [1.5, 5], up: [0.8, 3], life: [0.4, 0.7], size: [0.07, 0.16], color: a.team === 'heroes' ? '#b0202e' : '#4a2c5e', lo: '#1c0a18' });
  if (e.crit && nth === 0) { // ein einziger großer Riss-Stern in Elementfarbe vor einem Tuscheklecks
    const col = e.element === 'physical' ? '#ffd65a' : c.main; k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.13, size: 2, grow: 1.2, color: TINT.ink, keep: true }); k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.11, size: 2.5, grow: 0.7, color: col, hdr: 1.9, keep: true });
    k.lance(x - sx * 0.2, y, z - sz * 0.2, e.dir + 1.2, 1.5, 0.12, col, 0.13, 1.6); k.lance(x - sx * 0.2, y, z - sz * 0.2, e.dir - 1.2, 1.5, 0.12, col, 0.13, 1.6);
  }
  if (e.heavy && nth < 3) { // Wucht hat eine Richtung: Splitterfächer, flacher Staubkeil, kurze Tuschestriche am Boden
    const el = e.element; k.decal({ sprite: SPR.wedge, x: x - sx * 0.2, z: z - sz * 0.2, r: 1.7 * Math.sqrt(p), rot: -e.dir, form: 0.62, color: el === 'physical' ? '#f0e2c2' : c.main, life: 0.38, hdr: 1.2, from: 1 }); scatter(k, el, x, y * 0.7, z, 4, 6.5, 4.5, 0.16, e.dir, 0.6, 0.85); if (el !== 'physical') chips(k, x + sx * 0.4, z + sz * 0.4, 0.6, 2, 4);
    k.emit({ sprite: SPR.smoke, n: 5, x, y: 0.25, z, r: 0.25, dir: e.dir, spread: 0.55, speed: [3.5, 7], up: [0.1, 0.6], drag: 4.5, life: [0.45, 0.75], size: [0.35, 0.6], grow: 1.8, color: TINT.dust, color2: TINT.dustLo, alpha: 0.85 });
  }
  if (p > 1) st.light(x, y + 0.3, z, c.main, 8 * p, 7, 0.22);
  if (mine) { k.ctx.kick(e.dir, e.heavy ? 0.2 : e.crit ? 0.13 : 0.045); } else if (me) { k.ctx.kick(e.dir, e.heavy ? 0.3 : 0.14); if (e.heavy) { st.flash('#ff2f14', 0.08); k.ctx.shake(x, z, 0.3); } }
  if ((mine || me) && (e.heavy || e.crit)) { pair[0] = e.srcId; pair[1] = e.dstId; k.ctx.hitstop(pair, e.heavy && e.crit ? 0.1 : e.heavy ? 0.08 : 0.055); }
}

export function onHeal(st: Stage, e: Ev<'heal'>) {
  const a = st.actor(e.dstId), k = st.k; if (!a || e.amount < 1) return; const big = Math.min(1, e.amount / Math.max(1, a.stats.maxHp * 0.15)), h = tall(a);
  if (big < 0.25) { k.emit({ sprite: SPR.glow, n: 1, x: a.x, y: h * 0.5, z: a.z, r: 0.45, rim: true, up: [0.8, 1.4], life: 0.6, size: 0.2, grow: 0.3, color: TINT.heal, hdr: 2 }); return; }
  k.pillar(a.x, a.z, h * 2.4, 0.7, TINT.heal, 0.75 + big * 0.2, 1.5); k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 1.5, color: TINT.heal, life: 0.5, hdr: 1.6 });
  k.emit({ sprite: SPR.leaf, n: 5 + 5 * big, x: a.x, y: 0.4, z: a.z, r: 0.65, rim: true, dir: undefined, speed: 0.2, up: [1.4, 2.6], drag: 0.7, life: [0.6, 1], size: [0.18, 0.32], color: '#b4f08a', color2: '#2f5a2c', hdr: 1.5, spin: 2 }); motes(k, a.x, a.z, 0.7, 6 * big, TINT.heal);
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
  if (e.reason === 'dodge') k.emit({ sprite: SPR.streak, n: 4, x: a.x, y, z: a.z, r: 0.4, dir: a.facing + Math.PI, spread: 0.3, speed: [1.5, 3], life: 0.25, size: [0.4, 0.7], stretch: 1, color: TINT.moon, hdr: 1.4 });
  else { k.emit({ sprite: SPR.ring, n: 1, x: a.x, y, z: a.z, life: 0.25, size: 1.2, grow: 1.5, color: TINT.gold, hdr: 1.8 }); k.emit({ sprite: SPR.star, n: 1, x: a.x + rnd(-0.3, 0.3), y: y + rnd(0, 0.4), z: a.z, life: 0.2, size: 0.9, color: '#fff0c0', hdr: 2.2 }); }
}
