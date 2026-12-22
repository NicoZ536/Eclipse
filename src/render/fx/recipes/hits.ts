import type { SimEvent } from '../../../contracts/sim';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { chips, dust, mark, motes, strike } from './elements';
import { chest, rnd, tall, type Stage } from './util';

type Ev<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>;
const pair: number[] = [0, 0];

export function onHit(st: Stage, e: Ev<'hit'>) {
  const k = st.k, a = st.actor(e.dstId), c = ELEM[e.element], y = a ? chest(a) : 1.1, R = a ? a.radius * 0.55 : 0.3, sx = Math.sin(e.dir), sz = Math.cos(e.dir), x = (a?.x ?? e.x) - sx * R, z = (a?.z ?? e.z) - sz * R, mine = st.local(e.srcId), me = st.local(e.dstId);
  if (e.dot) { // Schaden über Zeit: nur ein Zungenschlag des Elements
    const s = e.element === 'fire' ? SPR.flame : e.element === 'poison' ? SPR.bubble : e.element === 'physical' ? SPR.splat : SPR.star;
    k.emit({ sprite: s, n: 2, x, y, z, r: 0.35, up: [0.6, 1.5], life: [0.25, 0.45], size: [0.22, 0.45], grow: 0.6, color: e.element === 'physical' ? TINT.blood : c.main, color2: c.dark, hdr: e.element === 'physical' ? 1 : 1.9 }); return;
  }
  if (e.blocked || e.shielded) {
    const col = e.shielded ? '#7fb4ff' : '#ffe0a0';
    if (e.shielded) { const h = a ? tall(a) : 1.8; k.emit({ sprite: SPR.bubble, n: 1, x: a?.x ?? x, y: h * 0.55, z: a?.z ?? z, life: 0.28, size: h * 1.25, grow: 1.08, color: col, hdr: 1.6, alpha: 0.85, add: 0.4 }); k.emit({ sprite: SPR.shard, n: e.heavy ? 9 : 5, x, y, z, dir: e.dir + Math.PI, spread: 1, speed: [2, 5], up: [0.5, 3], gravity: 11, life: [0.35, 0.6], size: [0.14, 0.32], color: col, color2: '#2a4a90', hdr: 1.8, spin: 6 }); }
    else { k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.16, size: e.heavy ? 1.7 : 1.15, grow: 0.5, color: '#fff2d0', hdr: 2.6 }); k.emit({ sprite: SPR.streak, n: e.heavy ? 14 : 8, x, y, z, dir: e.dir + Math.PI, spread: 1.25, speed: [3, 9], up: [0.5, 4], gravity: 12, drag: 1.5, life: [0.2, 0.45], size: [0.2, 0.42], stretch: 1, color: '#ffd070', color2: '#c0501a', hdr: 2.6 }); }
    k.emit({ sprite: SPR.ring, n: 1, x, y, z, life: 0.2, size: 0.5, grow: e.heavy ? 3.4 : 2.4, color: col, hdr: 2 }); st.light(x, y, z, col, e.heavy ? 16 : 9, 6, 0.2);
    if (me && e.heavy) k.ctx.kick(e.dir, 0.12); return;
  }
  const p = e.crit ? (e.heavy ? 2.4 : 1.9) : e.heavy ? 1.65 : 0.85; strike(st, e.element, x, y, z, e.dir, p);
  if (e.element === 'physical' && a && a.team === 'heroes') k.emit({ sprite: SPR.splat, n: 4, x, y, z, dir: e.dir, spread: 0.8, speed: [1.5, 4], up: [0.5, 2.4], gravity: 12, life: [0.3, 0.5], size: [0.12, 0.24], color: TINT.blood });
  if (e.crit) { // Stern über der Trefferstelle, Schnittlinie quer zur Schlagrichtung
    k.emit({ sprite: SPR.star, n: 1, x, y: y + 0.1, z, life: 0.26, size: 2.7, grow: 0.5, spin: 0, color: e.element === 'physical' ? '#ffe2a0' : c.main, hdr: 2.2 }); k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.22, size: 1.7, grow: 1.6, color: e.element === 'physical' ? TINT.gold : c.main, hdr: 1.7 });
    k.lance(x - sx * 1.1, y, z - sz * 1.1, e.dir, 3.4, 0.16, e.element === 'physical' ? '#ffe2a0' : c.core, 0.22, 1.8);
  }
  if (e.heavy) { k.decal({ sprite: SPR.ring, x, z, r: 1.35 * Math.sqrt(p), color: c.main, life: 0.36, hdr: 1.5, from: 0.25 }); dust(k, x, z, 0.55, 5, 0.5); chips(k, x, z, 0.8, 5, 4.5, e.element === 'physical' ? TINT.stone : c.main); if (e.crit) mark(k, e.element, x, z, 1.3, 1.3); }
  if (p > 1) st.light(x, y + 0.3, z, c.main, 8 * p, 7, 0.22);
  if (mine) { k.ctx.kick(e.dir, e.heavy ? 0.2 : e.crit ? 0.13 : 0.045); } else if (me) { k.ctx.kick(e.dir, e.heavy ? 0.3 : 0.14); if (e.heavy) { k.ctx.flash('#ff2a2a', 0.16, 0.25); k.ctx.shake(x, z, 0.3); } }
  if ((mine || me) && (e.heavy || e.crit)) { pair[0] = e.srcId; pair[1] = e.dstId; k.ctx.hitstop(pair, e.heavy && e.crit ? 0.1 : e.heavy ? 0.08 : 0.055); }
}

export function onHeal(st: Stage, e: Ev<'heal'>) {
  const a = st.actor(e.dstId), k = st.k; if (!a || e.amount < 1) return; const big = Math.min(1, e.amount / Math.max(1, a.stats.maxHp * 0.15)), h = tall(a);
  if (big < 0.25) { k.emit({ sprite: SPR.glow, n: 1, x: a.x, y: h * 0.5, z: a.z, r: 0.45, rim: true, up: [0.8, 1.4], life: 0.6, size: 0.2, grow: 0.3, color: '#6fe8a0', hdr: 2 }); return; }
  k.pillar(a.x, a.z, h * 2.4, 0.7, '#58e89a', 0.75 + big * 0.2, 1.5); k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 1.5, color: '#58e89a', life: 0.5, hdr: 1.6 });
  k.emit({ sprite: SPR.leaf, n: 5 + 5 * big, x: a.x, y: 0.4, z: a.z, r: 0.65, rim: true, dir: undefined, speed: 0.2, up: [1.4, 2.6], drag: 0.7, life: [0.6, 1], size: [0.18, 0.32], color: '#a8f0b0', color2: '#2a9a60', hdr: 1.5, spin: 2 }); motes(k, a.x, a.z, 0.7, 6 * big, '#8affb8');
}

export function onParry(st: Stage, e: Ev<'parry'>) {
  const k = st.k, a = st.actor(e.dstId), b = st.actor(e.srcId), y = a ? chest(a) + 0.15 : 1.3, x = a && b ? a.x + (b.x - a.x) * 0.35 : e.x, z = a && b ? a.z + (b.z - a.z) * 0.35 : e.z;
  k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.34, size: 4, grow: 0.5, spin: 0, color: '#fff6dc', hdr: 3 }); k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.28, size: 2.3, grow: 1.7, color: TINT.gold, hdr: 2.6 });
  k.emit({ sprite: SPR.streak, n: 26, x, y, z, speed: [4, 12], up: [0, 6], gravity: 12, drag: 1.6, life: [0.25, 0.6], size: [0.25, 0.5], stretch: 1.1, color: '#ffe09a', color2: '#e0601a', hdr: 3 });
  k.emit({ sprite: SPR.ring, n: 1, x, y, z, life: 0.3, size: 0.8, grow: 4, color: '#bcd8ff', hdr: 2.2 }); k.decal({ sprite: SPR.ring, x, z, r: 3, color: '#ffe0a0', life: 0.5, hdr: 2 });
  st.light(x, y, z, '#ffe6b0', 45, 11, 0.35); if (st.local(e.srcId) || st.local(e.dstId)) { k.ctx.flash('#fff0d0', 0.14, 0.16); pair[0] = e.srcId; pair[1] = e.dstId; k.ctx.hitstop(pair, 0.1); } k.ctx.shock(x, z, 0.5); k.ctx.shake(x, z, 0.3);
}

export function onMiss(st: Stage, e: Ev<'miss'>) {
  const a = st.actor(e.dstId), k = st.k; if (!a) return; const y = chest(a);
  if (e.reason === 'dodge') k.emit({ sprite: SPR.streak, n: 4, x: a.x, y, z: a.z, r: 0.4, dir: a.facing + Math.PI, spread: 0.3, speed: [1.5, 3], life: 0.25, size: [0.4, 0.7], stretch: 1, color: TINT.moon, hdr: 1.4 });
  else { k.emit({ sprite: SPR.ring, n: 1, x: a.x, y, z: a.z, life: 0.25, size: 1.2, grow: 1.5, color: TINT.gold, hdr: 1.8 }); k.emit({ sprite: SPR.star, n: 1, x: a.x + rnd(-0.3, 0.3), y: y + rnd(0, 0.4), z: a.z, life: 0.2, size: 0.9, color: '#fff0c0', hdr: 2.2 }); }
}
