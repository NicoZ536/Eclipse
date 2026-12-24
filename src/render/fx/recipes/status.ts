import { hearing } from './under';
import type { StatusId } from '../../../contracts/ids';
import type { GameSession } from '../../../contracts/app';
import type { Actor } from '../../../contracts/sim';
import { hasStatus } from '../../figures/status';
import { ELEM, MATTER, TINT } from '../palette';
import { breath, DEEP, ICE, ICE_LO, powder, vapour } from './frost';
import { SPR } from '../types';
import { heatAura, sunlit } from './light';
import { chips, dust, motes, scatter, ward } from './elements';
import { chest, rnd, tall, TAU, type Stage } from './util';

/** Beginn eines Status: jede Gruppe hat ihre eigene Geste, keine gemeinsame Ringwelle */
const START: Partial<Record<StatusId, (st: Stage, a: Actor, y: number, s: number) => void>> = {
  burn: ({ k }, a, y, s) => { k.emit({ sprite: SPR.flame, n: 7, x: a.x, y: y * 0.7, z: a.z, r: 0.45 * s, rim: true, up: [1.6, 3.4], drag: 1.5, life: [0.3, 0.55], size: [0.6 * s, 1.1 * s], grow: 0.4, color: ELEM.fire.main, color2: ELEM.fire.dark, hdr: 1.6 }); k.emit({ sprite: SPR.streak, n: 8, x: a.x, y, z: a.z, r: 0.4 * s, up: [2.5, 5], life: [0.4, 0.8], size: 0.2, stretch: 1.2, color: '#ffb040', hdr: 2.2 }); },
  chill: ({ k }, a, y, s) => { k.debris({ shape: 'crystal', n: 6, x: a.x, y: y * 1.5, z: a.z, r: 0.45 * s, rim: true, speed: 0.3, up: [-0.4, 0.4], gravity: 7, life: [0.6, 0.9], size: [0.07 * s, 0.13 * s], color: MATTER.ice.color, lo: MATTER.ice.lo }); k.emit({ sprite: SPR.smoke, n: 4, x: a.x, y: 0.3, z: a.z, r: 0.5 * s, rim: true, speed: [0.4, 1], drag: 2, life: [0.5, 0.8], size: 0.6 * s, grow: 1.4, color: '#cfe8f4', color2: '#7fa8c8', alpha: 0.7 }); },
  shock: ({ k }, a, y, s) => { for (let i = 0; i < 4; i++) { const g = rnd(0, TAU), h = g + rnd(1.6, 3), q = 0.6 * s; k.beam(a.x + Math.sin(g) * q, y * rnd(0.2, 0.8), a.z + Math.cos(g) * q, a.x + Math.sin(h) * q, y * rnd(1, 1.8), a.z + Math.cos(h) * q, ELEM.lightning.main, 0.09, rnd(0.14, 0.26), 0.5); } },
  wet: ({ k }, a, y, s) => k.debris({ shape: 'drop', n: 9, x: a.x, y: y * 1.6, z: a.z, r: 0.35 * s, rim: true, speed: [0.6, 1.8], up: [0.5, 2.4], life: [0.5, 0.8], size: [0.1, 0.2], color: TINT.water, lo: '#2d5f78' }),
  poison: ({ k }, a, y, s) => { k.debris({ shape: 'drop', n: 5, x: a.x, y, z: a.z, r: 0.3 * s, speed: [0.8, 2.2], up: [1.5, 3.4], life: [0.5, 0.75], size: [0.1, 0.2], color: MATTER.poison.color, lo: MATTER.poison.lo }); k.emit({ sprite: SPR.bubble, n: 6, x: a.x, y, z: a.z, r: 0.5 * s, rim: true, up: [0.8, 1.8], life: [0.4, 0.8], size: [0.2, 0.44], color: ELEM.poison.main, hdr: 1.2 }); },
  bleed: ({ k }, a, y, s) => { bloodDrops(k, a, y, 6); k.decal({ sprite: SPR.splat, x: a.x, z: a.z, r: 0.75 * s, color: '#6a1020', life: 1.6, alpha: 0.85, from: 0.4 }); },
  stun: ({ k }, a, y, s) => { k.emit({ sprite: SPR.star, n: 1, x: a.x, y: y * 1.6, z: a.z, life: 0.12, size: 1.2 * s, grow: 0.6, color: TINT.gold, hdr: 2, keep: true }); k.debris({ shape: 'splinter', n: 4, x: a.x, y: y * 1.6, z: a.z, speed: [1.5, 3], up: [1.5, 3], life: [0.4, 0.6], size: [0.08, 0.14], color: '#ffd65a', lo: '#7a4a12', hdr: 1.2 }); },
  silence: ({ k }, a, y, s) => k.emit({ sprite: SPR.ring, n: 1, x: a.x, y: y * 1.45, z: a.z, life: 0.32, size: 1.5 * s, grow: 0.3, color: TINT.eclipse, hdr: 1.6, keep: true }),
  vulnerable: ({ k }, a, y, s) => k.debris({ shape: 'slab', n: 7, x: a.x, y: y * 1.1, z: a.z, r: 0.4 * s, rim: true, speed: [1.2, 3], up: [1.5, 3.4], life: [0.6, 0.9], size: [0.09 * s, 0.17 * s], color: '#e8c070', lo: '#5a3a18' }), // der Panzer platzt ab
  curse: ({ k }, a, y, s) => { k.emit({ sprite: SPR.rune, n: 1, x: a.x, y: tall(a) + 0.4, z: a.z, life: 0.55, size: 1.3 * s, grow: 0.55, spin: 1.5, color: '#9a45f8', hdr: 1.9, keep: true }); k.emit({ sprite: SPR.ash, n: 8, x: a.x, y: y * 1.6, z: a.z, r: 0.5 * s, rim: true, up: [-2.4, -1.2], life: [0.4, 0.7], size: [0.4, 0.75], stretch: 0.5, color: '#3a1466', color2: TINT.ink }); },
  weaken: ({ k }, a, y, s) => k.emit({ sprite: SPR.ash, n: 10, x: a.x, y: y * 1.5, z: a.z, r: 0.5 * s, rim: true, up: [-2.6, -1.2], life: [0.4, 0.7], size: [0.4, 0.8], stretch: 0.6, color: '#5a4a86', color2: TINT.ink }),
  taunt: ({ k }, a, y, s) => { for (const q of [-0.35, 0, 0.35]) k.emit({ sprite: SPR.streak, n: 1, x: a.x + q * s, y: tall(a) + 0.35, z: a.z, up: 1.6, dir: 0, life: 0.4, size: 0.6 * s, stretch: 1, color: '#ffb060', hdr: 1.8, keep: true }); void y; },
  warm: ({ k }, a, y, s) => { k.emit({ sprite: SPR.streak, n: 7, x: a.x, y: y * 0.5, z: a.z, r: 0.5 * s, rim: true, up: [1, 2.4], drag: 0.8, life: [0.5, 0.9], size: [0.1, 0.2], stretch: 1.1, color: '#ffd36a', color2: '#ff8a2a', hdr: 2 }); vapour(k, a.x, a.z, 0.4, 2, 0.5); }, // der Reif verdampft
  /** Rauch in der Lunge: Er hustet, dunkle Ballen quellen vor dem Gesicht */ breathless: (st, a) => { const m = st.socket(a, 'head'); st.k.emit({ sprite: SPR.smoke, n: 6, x: m.x + Math.sin(a.facing) * 0.3, y: m.y, z: m.z + Math.cos(a.facing) * 0.3, r: 0.12, dir: a.facing, spread: 0.6, speed: [0.5, 1.8], up: [0.2, 0.9], drag: 2, life: [0.45, 0.8], size: [0.25, 0.45], grow: 1.9, color: '#6a6472', color2: '#262230', alpha: 0.9, keep: true }); },
  haste: ({ k }, a, y) => k.emit({ sprite: SPR.streak, n: 9, x: a.x, y, z: a.z, r: 0.5, dir: a.facing, spread: 0.1, speed: [3, 7], drag: 4, life: [0.2, 0.4], size: [0.4, 0.75], stretch: 1.4, color: TINT.moon, hdr: 1.6 }),
  empower: ({ k }, a, y, s) => k.emit({ sprite: SPR.flame, n: 6, x: a.x, y: y * 0.6, z: a.z, r: 0.5 * s, rim: true, up: [1.8, 3.2], life: [0.35, 0.6], size: [0.4 * s, 0.7 * s], grow: 0.4, color: '#ffc04a', color2: ELEM.fire.dark, hdr: 1.6 }),
  enrage: ({ k }, a, y, s) => { k.emit({ sprite: SPR.flame, n: 8, x: a.x, y: y * 0.8, z: a.z, r: 0.5 * s, rim: true, speed: 0.8, up: [2, 4], life: [0.35, 0.6], size: [0.5 * s, 0.9 * s], grow: 0.4, color: '#ffb040', color2: ELEM.fire.dark, hdr: 1.5 }); dust(k, a.x, a.z, 0.6 * s, 5, 0.6 * s); },
};
/** Blut: dunkle Tropfen im Bogen */
const bloodDrops = (k: Stage['k'], a: Actor, y: number, n: number) => k.debris({ shape: 'drop', n, x: a.x, y, z: a.z, r: 0.25 * a.scale, speed: [0.8, 2], up: [1.2, 2.8], life: [0.5, 0.7], size: [0.09, 0.17], color: '#b0202e', lo: '#3a0812' });
/** Wurzeln: Ranken stehen rund um die Füße, solange der Halt dauert */
function roots(st: Stage, a: Actor, dur: number) { const k = st.k, s = a.scale; k.decal({ sprite: SPR.cracks, x: a.x, z: a.z, r: 1.15 * s, color: '#8aa05a', life: Math.min(4, dur + 0.4), from: 1 }); k.rise({ shape: 'claw', n: 5, x: a.x, z: a.z, r: 0.62 * s, rim: true, even: true, turn: a.facing + 0.6, lean: [-0.3, -0.12], time: 0.12, life: Math.min(6, dur / 0.8), size: [0.8 * s, 1.25 * s], width: 0.11, color: '#8fae58', lo: '#2c3d16' }); dust(k, a.x, a.z, 0.5 * s, 5, 0.5); }
/** Unsichtbare Gegner dürfen sich durch keinen Effekt verraten */
export const hidden = (a: Actor) => a.team === 'foes' && hasStatus(a, 'invisible');
/** Verlangsamt: bleierne Striche sinken am Körper herab */
const weigh = (k: Stage['k'], a: Actor, n: number) => k.emit({ keep: n < 3, sprite: SPR.streak, n, x: a.x, y: chest(a) * 1.25, z: a.z, r: 0.5 * a.scale, rim: true, up: [-1.9 * a.scale, -1.2 * a.scale], life: [0.45, 0.65], size: [0.3 * a.scale, 0.5 * a.scale], stretch: 1, color: '#a9a3d6', color2: '#3a3560', hdr: 1.3 });
export function onStatus(st: Stage, a: Actor, id: StatusId, on: boolean) {
  if (id !== 'invisible' && hidden(a)) return;
  const k = st.k, y = chest(a), s = a.scale;
  if (id === 'freeze') {
    if (on) { k.rise({ shape: 'crystal', n: 7, x: a.x, z: a.z, r: 0.7 * s, rim: true, lean: [0.15, 0.5], time: 0.07, life: [0.7, 1], size: [0.55 * s, 1.05 * s], width: 0.2, color: MATTER.ice.color, lo: MATTER.ice.lo }); k.decal({ sprite: SPR.impact, x: a.x, z: a.z, r: 1.3 * s, color: '#cfeeff', life: 1.2, alpha: 0.6, from: 0.5 }); k.emit({ sprite: SPR.star, n: 1, x: a.x, y, z: a.z, life: 0.1, size: 1.1 * s, grow: 0.6, color: ELEM.ice.main, hdr: 1.8 }); }
    else { scatter(k, 'ice', a.x, y, a.z, 11, 4.5, 3.6, 0.17 * s); k.emit({ sprite: SPR.smoke, n: 4, x: a.x, y: y * 0.7, z: a.z, r: 0.3, speed: [0.8, 1.8], drag: 3, life: [0.4, 0.6], size: 0.6 * s, grow: 1.4, color: '#cfe8f4', color2: '#7fa8c8', alpha: 0.7 }); } return;
  }
  if (id === 'root') { if (on) roots(st, a, a.statuses.find((q) => q.id === 'root')?.t || a.statuses.find((q) => q.id === 'root')?.dur || 1.5); else { chips(k, a.x, a.z, 0.8 * s, 6, 4, '#8fae58', '#2c3d16'); k.emit({ sprite: SPR.leaf, n: 6, x: a.x, y: 0.4, z: a.z, r: 0.5 * s, speed: [0.6, 1.8], up: [1, 2.4], gravity: 5, life: [0.5, 0.9], size: [0.2, 0.36], color: '#7a9a4a', color2: '#3a4a2a', spin: 3 }); } return; }
  if (id === 'invisible') { k.emit({ sprite: SPR.smoke, n: 7, x: a.x, y: y * 0.8, z: a.z, r: 0.4, speed: [0.5, 1.6], up: [0.2, 0.8], drag: 2.4, life: [0.4, 0.7], size: [0.7, 1.1], grow: 1.3, color: '#4a3a6a', color2: TINT.ink, alpha: 0.9 }); return; }
  if (!on) return;
  if (id === 'invulnerable' && a.action?.id === 'dance_of_darkness') return; if (id === 'invulnerable' || id === 'fortify') { ward(k, a.x, a.z, tall(a), a.radius + 0.5, id === 'fortify' ? '#ffd08a' : TINT.gold); return; }
  if (id === 'mark') { k.emit({ sprite: SPR.rune, n: 1, x: a.x, y: tall(a) + 0.5, z: a.z, life: 0.6, size: 1.6, grow: 0.5, spin: 1.5, color: '#c05bff', hdr: 2.2 }); return; }
  if (id === 'soulbind') { k.emit({ sprite: SPR.ring, n: 1, x: a.x, y, z: a.z, life: 0.4, size: 2.2 * s, grow: 0.4, color: ELEM.spirit.main, hdr: 2 }); return; }
  if (id === 'regen') { motes(k, a.x, a.z, 0.5, 5, TINT.heal); return; }
  if (id === 'slow') { weigh(k, a, 5); return; }
  START[id]?.(st, a, y, s);
}
/** Zeichen über dem Kopf nach Wichtigkeit */
const SIGN: Partial<Record<StatusId, number>> = { stun: 9, mark: 8, silence: 7, vulnerable: 6, breathless: 5.5, dazzled: 5.2, curse: 5, weaken: 4, chill: 3, slow: 2, wet: 1 };
/** Dauerhafte Status: seltene, versetzte Aufflackerer je Akteur statt Dauerregen */
export function createStatusAura(st: Stage) {
  let acc = 0, beat = 0; const k = st.k, f = k.ctx.u.uFocus.value;
  const due = (a: Actor, every: number, salt: number) => (beat + a.id * 5 + salt) % every === 0;
  const aura = (a: Actor, id: StatusId, stacks: number) => {
    if (hidden(a)) return;
    const s = a.scale, x = a.x, z = a.z, y = chest(a), R = 0.42 * s;
    switch (id) {
      case 'burn': if (due(a, 2, 0)) k.emit({ keep: true, sprite: SPR.flame, n: 1 + (stacks > 1 ? 1 : 0), x, y: y * rnd(0.5, 1.3), z, r: R, up: [0.9, 1.7], life: [0.35, 0.6], size: [0.5 * s, 0.95 * s], grow: 0.5, color: ELEM.fire.main, color2: ELEM.fire.dark, hdr: 2.1 }); if (due(a, 6, 1)) k.emit({ keep: true, sprite: SPR.streak, n: 1, x, y: y * 1.4, z, r: R, up: [1.5, 2.6], life: 0.6, size: 0.18, stretch: 1, color: '#ffb040', hdr: 2.6 }); break;
      case 'poison': if (due(a, 2, 1)) k.emit({ keep: true, sprite: SPR.bubble, n: 1, x, y: y * rnd(0.6, 1.5), z, r: R, up: [0.5, 1], life: [0.5, 0.8], size: [0.18, 0.34], color: ELEM.poison.main, hdr: 1.4 }); if (due(a, 9, 4)) k.emit({ keep: true, sprite: SPR.splat, n: 1, x, y, z, r: R, gravity: 9, life: 0.45, size: 0.2, color: ELEM.poison.main, color2: ELEM.poison.dark }); break;
      case 'bleed': if (due(a, 5, 2)) { bloodDrops(k, a, y, 2 + Math.min(2, stacks)); k.decal({ sprite: SPR.splat, x: x + rnd(-0.4, 0.4) * s, z: z + rnd(-0.4, 0.4) * s, r: rnd(0.3, 0.5) * s, color: '#6a1020', life: 2.4, alpha: 0.85, from: 0.5 }); } break;
      case 'chill': if (due(a, 5, 3)) k.debris({ shape: 'crystal', n: 1, x, y: y * 1.4, z, r: R * 1.1, rim: true, speed: 0.1, up: 0, gravity: 3, life: 0.9, size: 0.08, color: MATTER.ice.color, lo: MATTER.ice.lo }); break;
      case 'cold': { // Atem vor dem Mund, Reif um die Füße; ab Stufe 4 wächst Eis, und er zittert Splitter ab
        const n = Math.min(5, stacks); if (due(a, [40, 32, 25, 15, 11][n - 1]!, 0)) breath(st, a, n > 3 ? 1.5 : 1); if (due(a, n > 3 ? 9 : 16, 5)) for (let i = 0; i < Math.ceil(n / 2); i++) { const q = rnd(0, TAU), d = rnd(0.35, 0.5 + 0.09 * n) * s; k.decal({ sprite: SPR.star, x: x + Math.sin(q) * d, z: z + Math.cos(q) * d, r: rnd(0.16, 0.24 + 0.03 * n), color: '#7fa6da', life: 1.8, alpha: 0.75, from: 0.4 }); }
        if (n < 4) break; if (due(a, 14 - n, 2)) { const q = rnd(0, TAU); k.rise({ shape: 'crystal', n: 2, x: x + Math.sin(q) * 0.55 * s, z: z + Math.cos(q) * 0.55 * s, r: 0.16, lean: [0.1, 0.4], time: 0.25, life: [1, 1.5], size: [0.2, 0.34 + 0.06 * (n - 4)], width: 0.24, color: ICE, lo: ICE_LO }); } if (due(a, 8, 6)) { k.debris({ shape: 'crystal', n: 1, x, y: y * 1.3, z, r: R, rim: true, speed: 0.4, up: [0, 0.5], gravity: 7, life: 0.7, size: [0.05, 0.09], color: ICE, lo: ICE_LO }); if (n > 4) powder(k, x, z, 0.4, 1, 0.45, { speed: 0.5 }); } break; }
      case 'warm': if (due(a, 7, 3)) k.decal({ sprite: SPR.glow, x, z, r: 1.15 * s, color: '#ffa63c', life: 1.5, alpha: 0.34, from: 0.9 }); if (due(a, 13, 1)) k.emit({ keep: true, sprite: SPR.streak, n: 1, x, y: 0.2, z, r: R * 1.3, rim: true, up: [0.6, 1.2], life: [0.6, 0.9], size: [0.07, 0.12], stretch: 1.1, color: '#ffd36a', color2: '#ff8a2a', hdr: 1.9 }); break;
      case 'loud': if (st.local(a.id) && beat % 4 === 0) hearing(st, a, stacks); break;
      case 'breathless': if (due(a, 6, 2)) { const m = st.socket(a, 'head'); k.emit({ keep: true, sprite: SPR.smoke, n: 2, x: m.x + Math.sin(a.facing) * 0.25, y: m.y, z: m.z + Math.cos(a.facing) * 0.25, r: 0.08, dir: a.facing, spread: 0.5, speed: [0.3, 1], up: [0.2, 0.7], drag: 1.6, life: [0.4, 0.7], size: [0.16, 0.3], grow: 1.9, color: '#6a6472', color2: '#262230', alpha: 0.9 }); } break; // Husten
      case 'freeze': if (due(a, 5, 0)) k.emit({ keep: true, sprite: SPR.star, n: 1, x, y: y * rnd(0.5, 1.5), z, r: R, life: 0.3, size: 0.55, grow: 0.4, color: '#e8faff', hdr: 2.3 }); break;
      case 'shock': if (due(a, 3, 2)) { const g = rnd(0, 6.28), h = g + rnd(1.5, 3), q = R * 1.3; k.beam(x + Math.sin(g) * q, y * rnd(0.4, 1.5), z + Math.cos(g) * q, x + Math.sin(h) * q, y * rnd(0.4, 1.5), z + Math.cos(h) * q, ELEM.lightning.main, 0.065, 0.16, 0.35); } break;
      case 'wet': if (due(a, 4, 3)) k.debris({ shape: 'drop', n: 1, x, y: y * 0.9, z, r: R, rim: true, speed: 0.2, up: 0, life: 0.5, size: 0.11, color: TINT.water, lo: '#2d5f78' }); break;
            case 'curse': case 'weaken': if (due(a, 5, 1)) k.emit({ keep: true, sprite: SPR.ash, n: 1, x, y: y * 1.4, z, r: R, up: [-0.7, -0.2], life: 0.7, size: 0.5, color: '#3a1466', color2: TINT.ink }); break;
            case 'slow': if (due(a, 3, 2)) weigh(k, a, 1); break;
            case 'regen': if (due(a, 5, 0)) k.emit({ keep: true, sprite: SPR.leaf, n: 1, x, y: 0.5, z, r: R * 1.2, rim: true, up: [0.9, 1.5], life: 0.75, size: 0.2, color: '#b4f08a', color2: '#2f5a2c', hdr: 1.6, spin: 2 }); break;
      case 'enrage': if (due(a, 3, 1)) k.emit({ keep: true, sprite: SPR.flame, n: 1, x, y: y * rnd(0.8, 1.5), z, r: R, up: [1.2, 2], life: [0.3, 0.5], size: [0.4 * s, 0.65 * s], grow: 0.5, color: '#ffb040', color2: ELEM.fire.dark, hdr: 1.4 }); break;
      case 'empower': if (due(a, 5, 2)) k.emit({ keep: true, sprite: SPR.glow, n: 1, x, y: y * 0.7, z, r: R * 1.3, rim: true, up: [1, 1.8], life: 0.6, size: 0.24, grow: 0.3, color: '#ffc04a', hdr: 2.3 }); break;
      case 'haste': if (due(a, 3, 0) && Math.hypot(a.vx, a.vz) > 1) k.emit({ keep: true, sprite: SPR.streak, n: 1, x, y: y * rnd(0.4, 1.3), z, r: R, dir: Math.atan2(a.vx, a.vz), spread: 0, speed: 1.2, stretch: 1.5, life: 0.28, size: 0.6, color: TINT.moon, hdr: 1.6 }); break;
      case 'invulnerable': /* Bosse tragen dafür nur den hellen Umriss */ if (!a.boss && due(a, 3, 0)) k.decal({ sprite: SPR.ring, x, z, r: 0.95 * s, color: a.action?.id === 'dance_of_darkness' ? '#a65cff' : '#ffd58a', life: 0.5, from: 0.7, hdr: 1.3, alpha: 0.8 }); break; // am Boden, damit die Gestalt frei bleibt
      case 'vulnerable': if (due(a, 8, 5)) k.emit({ keep: true, sprite: SPR.shard, n: 1, x, y: y * 1.3, z, r: R, up: 0.3, gravity: 5, life: 0.5, size: 0.24, color: '#ffd58a', hdr: 1.4, spin: 3 }); break;
    }
  };
  // Ein einziger Eintrag für alle Zeichen: sie werden jedes Bild neu gesetzt und sollen dabei nichts anlegen
  const H = { sprite: SPR.star as number, x: 0, y: 0, z: 0, size: 1, color: '', hdr: 1, rot: 0, alpha: 1 };
  const put = (sprite: number, x: number, y: number, z: number, size: number, color: string, hdr = 1, rot = 0, alpha = 1) => { H.sprite = sprite; H.x = x; H.y = y; H.z = z; H.size = size; H.color = color; H.hdr = hdr; H.rot = rot; H.alpha = alpha; k.hold(H); };
  /** Ein einziges ruhiges Zeichen über dem Kopf, das wichtigste gewinnt; es hängt jedes Bild an der Figur */
  const sign = (a: Actor, al: number) => {
    if (a.boss || hidden(a)) return; let top: StatusId | '' = '', rank = 0; for (const q of a.statuses) { const r = q.id === 'cold' ? (q.stacks > 3 ? 3.5 : 0) : SIGN[q.id] ?? 0; if (r > rank) { rank = r; top = q.id; } } if (!top) return;
    const s = Math.sqrt(a.scale), x = a.px + (a.x - a.px) * al, z = a.pz + (a.z - a.pz) * al, y = tall(a) + a.y + 0.28, t = st.time, bob = Math.sin(t * 3 + a.id) * 0.04;
    if (top === 'stun') { for (let i = 0; i < 3; i++) { const g = t * 5 + (i / 3) * TAU; put(SPR.star, x + Math.sin(g) * 0.42 * s, y + Math.cos(g * 0.5) * 0.03, z + Math.cos(g) * 0.42 * s, (0.36 + 0.08 * Math.cos(g + 0.8)) * s, TINT.gold, 1.8, t * 2 + i); } return; }
    if (top === 'mark') { put(SPR.splat, x, y + 0.2 + bob, z, 0.75 * s, TINT.ink, 1, 0, 0.7); put(SPR.rune, x, y + 0.2 + bob, z, 0.8 * s, '#d070ff', 1.9, t * 0.8); return; }
    if (top === 'silence') { put(SPR.ring, x, y + bob, z, 0.55 * s, TINT.eclipse, 1.5); put(SPR.streak, x, y + bob, z, 0.55 * s, TINT.eclipse, 1.6, 0.8); return; }
    if (top === 'slow') { for (let i = 0; i < 2; i++) { const d = ((t * 0.9 + i * 0.5) % 1) * 0.3; for (let q = -1; q < 2; q += 2) { put(SPR.streak, x + q * 0.1 * s, y + 0.27 - d, z - q * 0.1 * s, 0.36 * s, '#dfe6f4', 1.3, -q * 0.75); } } return; } // Winkel sinken: schwere Füße
    if (top === 'chill') { for (let i = 0; i < 3; i++) put(SPR.streak, x, y + 0.12 + bob, z, 0.56 * s, '#bfeaff', 1.6, t * 0.5 + (i * Math.PI) / 3); return; } // Schneestern
    if (top === 'cold') { const pu = 1 + 0.07 * Math.sin(t * 4); for (let i = 0; i < 3; i++) { const g = t * 0.4 + (i * Math.PI) / 3; put(SPR.streak, x, y + 0.14 + bob, z, 0.98 * s * pu, DEEP, 1, g); put(SPR.streak, x, y + 0.14 + bob, z, 0.84 * s * pu, '#d8f2ff', 1.6, g); } put(SPR.star, x, y + 0.14 + bob, z, 0.3 * s * pu, '#8fd4ff', 1.7, t * 0.4); return; } // großer Schneestern mit Tusche: jetzt ans Feuer
    if (top === 'wet') { for (let i = 0; i < 2; i++) { const d = (t * 0.8 + i * 0.5) % 1; put(SPR.flame, x + (i - 0.5) * 0.3 * s, y + 0.3 - d * 0.34, z - (i - 0.5) * 0.3 * s, 0.34 * s * Math.min(1, d * 5), '#6fc4e8', 1.2); } return; } // Tropfen
    if (top === 'breathless') { const pu = (t * 1.1) % 1; put(SPR.splat, x, y + 0.42, z, 1.05 * s, TINT.ink, 1, 0, 0.75); put(SPR.smoke, x, y + 0.42, z, (0.92 - 0.2 * pu) * s, '#b9b2c2', 1, 0.3); put(SPR.streak, x, y + 0.42, z, 0.85 * s, '#ff9a5a', 1.5, 0.785); return; } // durchgestrichene Wolke: keine Luft
    if (top === 'curse') { put(SPR.splat, x, y + 0.12 + bob, z, 0.62 * s, TINT.ink, 1, 0, 0.85); put(SPR.flame, x, y + 0.16 + bob, z, (0.5 + 0.05 * Math.sin(t * 9)) * s, '#b45cff', 1.7); return; } // dunkle Flamme
    if (top === 'weaken') { put(SPR.shard, x - 0.08 * s, y + 0.2 + bob, z + 0.08 * s, 0.34 * s, '#b9b2d4', 1.1, 0.5); put(SPR.shard, x + 0.1 * s, y - 0.02 - bob, z - 0.1 * s, 0.3 * s, '#7a6aa0', 1.1, 2.3); return; } // zerbrochene Klinge
    if (top === 'dazzled') { const pu = 0.9 + 0.14 * Math.sin(t * 8); put(SPR.star, x, y + 0.2 + bob, z, 0.62 * s * pu, '#ffe9b0', 1.8, t * 0.6); put(SPR.star, x, y + 0.2 + bob, z, 0.34 * s, '#ffffff', 2, -t * 0.9); return; } // blendender Stern
    if (top === 'vulnerable') { put(SPR.shard, x - 0.12 * s, y + bob, z, 0.36 * s, '#ffd070', 1.3, 0.35); put(SPR.shard, x + 0.13 * s, y - 0.06 + bob, z, 0.32 * s, '#ffd070', 1.3, -0.5); }
  };
  /** Ab Stufe 4 ein feiner, atmender Eisrand (bei Hitze ein heller Lichtrand) am Bild des eigenen Helden, über die vorhandene Randtönung; kurze Blitze gehen vor */
  const frostEdge = (s: GameSession) => { const me = st.actor(s.localId); if (!me || me.dead || st.time < st.flashed) return; let n = 0, hot = 0; for (let i = 0; i < me.statuses.length; i++) if (me.statuses[i]!.id === 'cold') n = me.statuses[i]!.stacks; else if (me.statuses[i]!.id === 'heat') hot = me.statuses[i]!.stacks; if (hot > 3) k.ctx.flash('#ffd890', (hot > 4 ? 0.32 : 0.16) * (0.85 + 0.15 * Math.sin(st.time * 3)), 0.12); if (n > 3) k.ctx.flash('#8fc8ff', (n > 4 ? 0.34 : 0.19) * (0.82 + 0.18 * Math.sin(st.time * 1.7)), 0.12); };
  return {
    update(dt: number, s: GameSession) {
      const actors = s.state.actors; let step = false; frostEdge(s); sunlit(st, s, f.x, f.z); acc += dt; if (acc >= 0.1) { acc = Math.min(acc - 0.1, 0.1); beat = (beat + 1) % 5040; step = true; }
      for (const a of actors) {
        if (a.dead || !a.statuses.length || Math.abs(a.x - f.x) > 24 || Math.abs(a.z - f.z) > 24) continue;
        sign(a, s.alpha); for (const q of a.statuses) {
          if (q.id === 'soulbind' && q.linkId && (a.id < q.linkId || !bound(st.actor(q.linkId)))) { const b = st.actor(q.linkId); if (b && !b.dead) { k.link(a.x, chest(a), a.z, b.x, chest(b), b.z, ELEM.spirit.main, 0.1, (a.id % 10) / 10); if (step && due(a, 4, 0)) { const t = Math.random(); k.emit({ sprite: SPR.glow, n: 1, x: a.x + (b.x - a.x) * t, y: 1.1, z: a.z + (b.z - a.z) * t, up: [0.4, 0.9], life: 0.5, size: 0.2, grow: 0.3, color: ELEM.spirit.main, hdr: 2.2 }); } } }
          if (step) q.id === 'heat' ? heatAura(st, a, q.stacks, beat) : aura(a, q.id, q.stacks);
        }
      }
    },
  };
}
const bound = (a: Actor | undefined) => !!a && hasStatus(a, 'soulbind');
