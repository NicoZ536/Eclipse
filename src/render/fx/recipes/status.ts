import type { StatusId } from '../../../contracts/ids';
import type { GameSession } from '../../../contracts/app';
import type { Actor } from '../../../contracts/sim';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { motes, ward } from './elements';
import { chest, rnd, tall, type Stage } from './util';

/** Aufleuchten beim Beginn eines Status: Farbe und Zeichen über dem Kopf */
const ON: Partial<Record<StatusId, [string, number]>> = { burn: [ELEM.fire.main, SPR.flame], chill: [ELEM.ice.main, SPR.shard], shock: [ELEM.lightning.main, SPR.bolt], wet: [TINT.water, SPR.splat], poison: [ELEM.poison.main, SPR.bubble], bleed: [TINT.blood, SPR.splat], stun: [TINT.gold, SPR.star], root: ['#8aa05a', SPR.leaf], silence: [TINT.eclipse, SPR.ring], vulnerable: [TINT.gold, SPR.shard], curse: ['#8a35e8', SPR.rune], weaken: ['#7a4ab0', SPR.ash], taunt: ['#ffb060', SPR.impact], haste: [TINT.moon, SPR.streak], empower: ['#ffc04a', SPR.flame], enrage: ['#ffb040', SPR.flame] };
/** Unsichtbare Gegner dürfen sich durch keinen Effekt verraten */
export const hidden = (a: Actor) => a.team === 'foes' && a.statuses.some((q) => q.id === 'invisible');
/** Verlangsamt: bleierne Striche sinken am Körper herab */
const weigh = (k: Stage['k'], a: Actor, n: number) => k.emit({ keep: n < 3, sprite: SPR.streak, n, x: a.x, y: chest(a) * 1.25, z: a.z, r: 0.5 * a.scale, rim: true, up: [-1.9 * a.scale, -1.2 * a.scale], life: [0.45, 0.65], size: [0.3 * a.scale, 0.5 * a.scale], stretch: 1, color: '#a9a3d6', color2: '#3a3560', hdr: 1.3 });
export function onStatus(st: Stage, a: Actor, id: StatusId, on: boolean) {
  if (id !== 'invisible' && hidden(a)) return;
  const k = st.k, y = chest(a), s = a.scale;
  if (id === 'freeze') {
    if (on) { k.emit({ sprite: SPR.shard, n: 9, x: a.x, y: 0.25 * s, z: a.z, r: 0.75 * s, rim: true, up: [0.3, 0.8], drag: 6, life: [0.5, 0.8], size: [0.45 * s, 0.8 * s], spin: 0, color: '#a8e0ff', color2: ELEM.ice.dark, hdr: 1.5 }); k.decal({ sprite: SPR.cracks, x: a.x, z: a.z, r: 1.3 * s, color: ELEM.ice.main, life: 1.4, hdr: 1.9, from: 1 }); k.emit({ sprite: SPR.star, n: 1, x: a.x, y, z: a.z, life: 0.15, size: 1.2 * s, grow: 0.6, color: ELEM.ice.main, hdr: 1.8 }); }
    else k.emit({ sprite: SPR.shard, n: 12, x: a.x, y, z: a.z, r: 0.4 * s, speed: [1, 4], up: [0.6, 3], gravity: 13, life: [0.4, 0.75], size: [0.2, 0.45], color: '#a8e0ff', color2: ELEM.ice.dark, hdr: 1.5, spin: 6 }); return;
  }
  if (id === 'invisible') { k.emit({ sprite: SPR.smoke, n: 7, x: a.x, y: y * 0.8, z: a.z, r: 0.4, speed: [0.5, 1.6], up: [0.2, 0.8], drag: 2.4, life: [0.4, 0.7], size: [0.7, 1.1], grow: 1.3, color: '#4a3a6a', color2: TINT.ink, alpha: 0.9 }); return; }
  if (!on) return;
  if (id === 'invulnerable' || id === 'fortify') { ward(k, a.x, a.z, tall(a), a.radius + 0.5, id === 'fortify' ? '#ffd08a' : TINT.gold); return; }
  if (id === 'mark') { k.emit({ sprite: SPR.rune, n: 1, x: a.x, y: tall(a) + 0.5, z: a.z, life: 0.6, size: 1.6, grow: 0.5, spin: 1.5, color: '#c05bff', hdr: 2.2 }); return; }
  if (id === 'soulbind') { k.emit({ sprite: SPR.ring, n: 1, x: a.x, y, z: a.z, life: 0.4, size: 2.2 * s, grow: 0.4, color: ELEM.spirit.main, hdr: 2 }); return; }
  if (id === 'regen') { motes(k, a.x, a.z, 0.5, 5, TINT.heal); return; }
  if (id === 'slow') { weigh(k, a, 5); return; }
  const q = ON[id]; if (q) { k.emit({ sprite: q[1], n: 3, x: a.x, y: y + 0.3 * s, z: a.z, r: 0.4 * s, rim: true, speed: [0.3, 1], up: [0.8, 1.8], drag: 1.5, life: [0.35, 0.55], size: [0.35 * s, 0.6 * s], color: q[0], hdr: 1.7 }); if (id !== 'bleed') k.emit({ sprite: SPR.ring, n: 1, x: a.x, y, z: a.z, life: 0.22, size: 0.8 * s, grow: 1.9, color: q[0], hdr: 1.6 }); }
}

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
      case 'bleed': if (due(a, 5, 2)) k.emit({ keep: true, sprite: SPR.splat, n: 1, x, y, z, r: R, speed: 0.4, up: 0.6, gravity: 10, life: 0.5, size: [0.12, 0.22], color: TINT.blood }); break;
      case 'chill': if (due(a, 5, 3)) k.emit({ keep: true, sprite: SPR.shard, n: 1, x, y: y * 1.3, z, r: R * 1.2, up: [-0.8, -0.3], life: 0.6, size: 0.16, color: '#c0eaff', hdr: 1.6, spin: 2 }); break;
      case 'freeze': if (due(a, 5, 0)) k.emit({ keep: true, sprite: SPR.star, n: 1, x, y: y * rnd(0.5, 1.5), z, r: R, life: 0.3, size: 0.55, grow: 0.4, color: '#e8faff', hdr: 2.3 }); break;
      case 'shock': if (due(a, 3, 2)) { const g = rnd(0, 6.28), h = g + rnd(1.5, 3), q = R * 1.3; k.beam(x + Math.sin(g) * q, y * rnd(0.4, 1.5), z + Math.cos(g) * q, x + Math.sin(h) * q, y * rnd(0.4, 1.5), z + Math.cos(h) * q, ELEM.lightning.main, 0.065, 0.16, 0.35); } break;
      case 'wet': if (due(a, 6, 3)) k.emit({ keep: true, sprite: SPR.splat, n: 1, x, y, z, r: R, gravity: 9, life: 0.45, size: 0.14, color: TINT.water, hdr: 1.2 }); break;
      case 'mark': if (due(a, 8, 0)) k.emit({ keep: true, sprite: SPR.rune, n: 1, x, y: tall(a) + 0.45, z, life: 1.05, size: 0.95, spin: 1, color: '#c05bff', hdr: 1.9 }); break;
      case 'curse': case 'weaken': case 'silence': if (due(a, 5, 1)) k.emit({ keep: true, sprite: SPR.ash, n: 1, x, y: y * 1.4, z, r: R, up: [-0.7, -0.2], life: 0.7, size: 0.5, color: '#3a1466', color2: TINT.ink }); break;
      case 'stun': if (due(a, 3, 0)) k.emit({ keep: true, sprite: SPR.star, n: 1, x, y: tall(a) + 0.15, z, r: 0.38 * s, rim: true, life: 0.42, size: 0.42, color: TINT.gold, hdr: 2.2 }); break;
      case 'slow': if (due(a, 3, 2)) weigh(k, a, 1); break;
      case 'root': if (due(a, 7, 2)) k.emit({ keep: true, sprite: SPR.leaf, n: 1, x, y: 0.25, z, r: R * 1.4, rim: true, up: [0.3, 0.7], life: 0.6, size: 0.32, color: '#7a9a4a', color2: '#3a4a2a' }); break;
      case 'regen': if (due(a, 5, 0)) k.emit({ keep: true, sprite: SPR.leaf, n: 1, x, y: 0.5, z, r: R * 1.2, rim: true, up: [0.9, 1.5], life: 0.75, size: 0.2, color: '#b4f08a', color2: '#2f5a2c', hdr: 1.6, spin: 2 }); break;
      case 'enrage': if (due(a, 3, 1)) k.emit({ keep: true, sprite: SPR.flame, n: 1, x, y: y * rnd(0.8, 1.5), z, r: R, up: [1.2, 2], life: [0.3, 0.5], size: [0.4 * s, 0.65 * s], grow: 0.5, color: '#ffb040', color2: ELEM.fire.dark, hdr: 1.4 }); break;
      case 'empower': if (due(a, 5, 2)) k.emit({ keep: true, sprite: SPR.glow, n: 1, x, y: y * 0.7, z, r: R * 1.3, rim: true, up: [1, 1.8], life: 0.6, size: 0.24, grow: 0.3, color: '#ffc04a', hdr: 2.3 }); break;
      case 'haste': if (due(a, 3, 0) && Math.hypot(a.vx, a.vz) > 1) k.emit({ keep: true, sprite: SPR.streak, n: 1, x, y: y * rnd(0.4, 1.3), z, r: R, dir: Math.atan2(a.vx, a.vz), spread: 0, speed: 1.2, stretch: 1.5, life: 0.28, size: 0.6, color: TINT.moon, hdr: 1.6 }); break;
      case 'invulnerable': if (due(a, 6, 0)) k.emit({ keep: true, sprite: SPR.ring, n: 1, x, y, z, life: 0.45, size: 1.15 * s, grow: 1.2, color: '#ffd58a', hdr: 1.2, alpha: 0.7 }); break;
      case 'vulnerable': if (due(a, 8, 5)) k.emit({ keep: true, sprite: SPR.shard, n: 1, x, y: y * 1.3, z, r: R, up: 0.3, gravity: 5, life: 0.5, size: 0.24, color: '#ffd58a', hdr: 1.4, spin: 3 }); break;
    }
  };
  return {
    update(dt: number, s: GameSession) {
      const actors = s.state.actors; let step = false; acc += dt; if (acc >= 0.1) { acc = Math.min(acc - 0.1, 0.1); beat = (beat + 1) % 5040; step = true; }
      for (const a of actors) {
        if (a.dead || !a.statuses.length || Math.abs(a.x - f.x) > 24 || Math.abs(a.z - f.z) > 24) continue;
        for (const q of a.statuses) {
          if (q.id === 'soulbind' && q.linkId && (a.id < q.linkId || !bound(st.actor(q.linkId)))) { const b = st.actor(q.linkId); if (b && !b.dead) { k.link(a.x, chest(a), a.z, b.x, chest(b), b.z, ELEM.spirit.main, 0.1, (a.id % 10) / 10); if (step && due(a, 4, 0)) { const t = Math.random(); k.emit({ sprite: SPR.glow, n: 1, x: a.x + (b.x - a.x) * t, y: 1.1, z: a.z + (b.z - a.z) * t, up: [0.4, 0.9], life: 0.5, size: 0.2, grow: 0.3, color: ELEM.spirit.main, hdr: 2.2 }); } } }
          if (step) aura(a, q.id, q.stacks);
        }
      }
    },
  };
}
const bound = (a: Actor | undefined) => !!a?.statuses.some((q) => q.id === 'soulbind');
