/** Imke, die Flößerin: wirft den Anker und zieht nasse Bahnen. Darauf rutscht jeder; rutscht sie ins Leere, liegt sie auf der Nase. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { dist } from '../../core/math';
import { shapeHits } from '../../sim/combat/shapes';
import { area, groundWave } from '../../sim/ai/kit';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { CAPTAINS } from '../hunts/captains';
import { rush } from '../../sim/ai/bosses/captain';
import { bossDef, heavy } from './kit';

/** So lange bleibt eine Bahn nass, je Phase */ export const WET = [5, 7.5] as const;
/** Länge und Breite einer Bahn */ const LEN = 12, WIDTH = 2.8;
/** Wie schnell sich die Bewegung auf Nässe an den eigenen Willen anpasst (1/s), Höchsttempo */ const GRIP = 2.4, FASTEST = 8;
const phaseOf = (a: Actor) => Math.min(2, a.boss?.phase ?? 1);
export const lanes = (w: World, a: Actor): Zone[] => w.state.zones.filter((z) => z.look === 'wet_lane' && z.ownerId === a.id && z.t >= z.arm);
export const onWet = (w: World, a: Actor, x: number, z: number, r = 0) => lanes(w, a).some((q) => shapeHits(q.shape, q.x, q.z, q.rot, x, z, r));

/** Auf Nässe folgt der Körper dem Willen nur träge: Der Unterschied geht als Impuls ein und klingt nach der Bahn von selbst ab. */
function slip(w: World, z: Zone, dt: number) {
  for (const h of w.heroes) {
    if (!w.isAlive(h) || h.y > 0.3 || !shapeHits(z.shape, z.x, z.z, z.rot, h.x, h.z, 0)) continue; const now = w.state.tick, s = h.mem.slip?.tick >= now - 2 ? h.mem.slip : { x: h.vx + h.kx, z: h.vz + h.kz, tick: 0 }; if (s.tick === now) continue; h.mem.slip = s; s.tick = now;
    const k = Math.min(1, GRIP * dt); s.x += (h.vx * 1.15 - s.x) * k; s.z += (h.vz * 1.15 - s.z) * k; const v = Math.hypot(s.x, s.z); if (v > FASTEST) { s.x *= FASTEST / v; s.z *= FASTEST / v; }
    const g = 7 * dt; h.kx += (s.x - h.vx - h.kx) * g; h.kz += (s.z - h.vz - h.kz) * g; if (!w.has(h, 'wet')) w.status(h, 'wet', 3);
  }
}
/** Eine nasse Bahn von ihren Füßen aus. Über Wände läuft sie nicht. */
export function lay(w: World, a: Actor, dir: number, arm: number, dmg = 0) {
  area(w, a, { x: a.x, z: a.z, rot: dir, shape: { k: 'rect', l: LEN, w: WIDTH }, look: 'wet_lane', element: 'ice', arm, life: WET[phaseOf(a) - 1]!, dmg, heavy: true, knockback: dmg ? 1 : 0, tags: ['floor', 'wet', ...(dmg ? [] : ['mark'])], mem: { onTick: slip, onArm: (_w: World, z: Zone) => { if (!z.tags.includes('mark')) z.tags = [...z.tags, 'mark']; } } }); // nach dem Einschlag nur noch nass, keine Gefahr mehr
}

reg(Abilities,
  heavy('im_pole', 'Stakstange stoßen', 5.8, 0.85, 2.4, { anim: 'thrust', turn: 2.2, recover: 0.6, hits: [{ at: 0.04, shape: { k: 'rect', l: 6.4, w: 1.6 }, damage: 1.05, heavy: true, knockback: 2.4 }] }),
  heavy('im_sweep', 'Vom Floß fegen', 4.4, 0.95, 4.5, { anim: 'sweep', turn: 1.9, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'cone', r: 4.9, arc: 3.2 }, damage: 1, heavy: true, knockback: 3.4 }] }),
  heavy('im_anchor', 'Anker auswerfen', 13, 1, 5.5, { anim: 'throw', turn: 1.9, recover: 0.6, telegraph: { k: 'rect', l: LEN, w: WIDTH }, hits: [{ at: 0.04, shape: { k: 'rect', l: LEN, w: 2.2 }, damage: 1.05, heavy: true, knockback: 1.4 }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'fx', fx: 'anchor_throw', x: a.x, z: a.z, r: 1, element: 'physical', dir: aim, x2: a.x + Math.sin(aim) * LEN, z2: a.z + Math.cos(aim) * LEN }); lay(w, a, aim, 0.12); if (phaseOf(a) > 1) for (const o of [-0.62, 0.62]) lay(w, a, aim + o, 0.95, 0.8); } }),
  // Der Anker kommt am Seil zurück und bringt mit, wer im Weg steht.
  heavy('im_haul', 'Anker einholen', 12, 0.9, 9, { anim: 'attack2', turn: 0.8, recover: 0.7, hits: [{ at: 0.05, shape: { k: 'rect', l: LEN, w: 2.2 }, damage: 0.7, heavy: true, knockback: -4, fx: 'anchor_haul' }] }),
  // Nur auf nassem Boden: Sie stößt sich ab und rutscht quer durch den Raum.
  heavy('im_glide', 'Leinen los', 14, 0.95, 4, { anim: 'dash', turn: 1.6, active: 1, lunge: 14, recover: 0.7, unblockable: true, telegraph: { k: 'rect', l: 15.2, w: 2.6 }, tags: ['charge', 'heavy'], onActive: ({ a }) => { a.mem.gliding = true; }, ...rush({ dmg: 1.4, width: 1.3, knockback: 3 }) }),
  heavy('im_tide', 'Bugwelle', 13, 1, 9, { element: 'ice', anim: 'slam', turn: 2, recover: 0.8, telegraph: null, onActive: ({ w, a, aim }) => { for (const o of [-0.45, 0, 0.45]) groundWave(w, a, aim + o, { look: 'bow_wave', element: 'ice', len: 11, width: 2, speed: 9, from: 1.5, arm: 0.8, dmg: 0.8, knockback: 2, status: [{ id: 'wet', dur: 5 }] }); } }),
);
/** Führt der Weg zu (x, z) über nassen Boden? Sie selbst muss darauf stehen. */
export const wetWay = (w: World, a: Actor, x: number, z: number) => { if (!onWet(w, a, a.x, a.z, 0.3)) return false; const d = dist(a.x, a.z, x, z); let n = 0; for (const k of [0.25, 0.5, 0.75, 1]) if (onWet(w, a, a.x + (x - a.x) * k, a.z + (z - a.z) * k, 0.4)) n++; return d > 1.5 && n >= 2; };
reg(Enemies, bossDef('cap_ferryman', CAPTAINS.cap_ferryman.name, 'Fährt niemandem aus dem Weg', CAPTAINS.cap_ferryman.about, 'Sie baut Peer drei neue Boote.', {
  hp: 5400, power: 23, armor: 24, speed: 3, radius: 1, scale: 1.75, poise: 410, xp: 230, resist: { ice: 0.25, lightning: -0.15 }, abilities: ['im_pole', 'im_sweep', 'im_anchor', 'im_haul', 'im_glide', 'im_tide'],
}));
Enemies.get('cap_ferryman').boss!.phases = [0.5];
