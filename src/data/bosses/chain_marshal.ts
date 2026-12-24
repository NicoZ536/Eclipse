/** Kasimir, der Kettenführer (Zwischenboss): lenkt gestohlenes Licht aus einem Gefäß und greift mit der halbfertigen Kette. Ablauf: sim/ai/bosses/chain_marshal */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, beam, callMinions, shot } from '../../sim/ai/kit';
import { rayLen } from '../../sim/ai/light/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { zonesOf } from '../../sim/ai/bosses/captain';
import { inTurn, isGroup } from '../../sim/party';
import type { Actor, Projectile } from '../../contracts/sim';
import type { EnemyId } from '../../contracts/ids';
import type { World } from '../../sim/World';
import { bossDef, heavy } from './kit';

const last = (a: Actor) => (a.boss?.phase ?? 1) > 1;
/** Kleiner Strahl: Länge, Breite, Dauer, Drehtempo in rad/s */ export const JAR = { l: 12, w: 1.4, life: 2.6, turn: 0.5 } as const;
/** Trifft der Greifer, zieht die Kette den Helden vor Kasimir. */
const haul = (w: World, p: Projectile, h: Actor) => { const a = w.actor(p.ownerId); if (!a || a.dead || !w.isAlive(h)) return; beam(w, 'link_haul', a, h, 'physical'); w.push(h, angleTo(h.x, h.z, a.x, a.z), Math.max(0, dist(h.x, h.z, a.x, a.z) - a.radius - h.radius - 1)); w.status(h, 'slow', 0.6); a.mem.gotHim = w.state.time; };
/** Wer ihm beisteht: Piken zuerst, in Phase 2 Schützen und Schilde */ const TROOP: EnemyId[][] = [['sol_pike', 'sol_medic', 'sol_pike'], ['sol_crossbow', 'sol_shield', 'sol_pike']];

reg(Abilities,
  heavy('ka_chain', 'Kettenhieb', 5, 1, 2.4, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.8, arc: 2.2 }, damage: 1.2, heavy: true, knockback: 2.2 }] }),
  heavy('ka_thrust', 'Kettenstoß', 7, 0.95, 4.5, { anim: 'thrust', turn: 2, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'rect', l: 7.5, w: 1.6 }, damage: 1.25, heavy: true, knockback: 2.4 }] }),
  heavy('ka_grab', 'Kettengriff', 11, 1, 9, { anim: 'throw', turn: 2.2, recover: 0.8, telegraph: { k: 'rect', l: 11.4, w: 0.9 }, tags: ['heavy', 'pull'], onActive: ({ w, a, aim }) => { shot(w, a, { look: 'link_hook', element: 'physical', dir: aim, speed: 15, dmg: 0.7, radius: 0.42, life: 0.7 }).mem.onHit = haul; } }),
  heavy('ka_stomp', 'Aufstampfen', 4, 1.05, 7, { aim: 'self', anim: 'slam', turn: 0, recover: 0.9, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 3.4 }, damage: 1.35, heavy: true, knockback: 2, fx: 'marshal_stomp' }] }),
  heavy('ka_call', 'Soldaten rufen', 99, 1, 30, { aim: 'self', anim: 'roar', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'marshal_call', x: a.x, z: a.z, r: 5, element: 'physical' }); const n = [1, 2, 2, 3][Math.min(3, w.players.length - 1)] ?? 1; for (const id of TROOP[last(a) ? 1 : 0]!.slice(0, n)) callMinions(w, a, id, 1, n, 4); } }),
  // ---- mit Gefäß
  heavy('ka_jar', 'Licht aus dem Gefäß', 14, 1.1, 10, { element: 'fire', anim: 'channel', turn: 1.6, active: JAR.life, recover: 0.9, telegraph: null, unblockable: true, tags: ['heavy', 'light'], onStart: ({ w, a, aim }) => {
    area(w, a, { x: a.x, z: a.z, rot: aim, shape: { k: 'rect', l: rayLen(w, a.x, a.z, aim, JAR.l), w: JAR.w }, look: 'jar_beam', element: 'fire', arm: 1.1, life: JAR.life, every: 0.25, dmg: 0.26, tags: ['light'] }); } }),
  heavy('ka_drops', 'Licht verschütten', 16, 0.9, 7, { element: 'fire', anim: 'castGround', telegraph: null, turn: 2, recover: 0.7, tags: ['light'], onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'drops', all, 3) : all, put = (x: number, z: number, arm: number) => { spill(w, a, x, z); area(w, a, { x, z, shape: { k: 'circle', r: 1.9 }, look: 'light_drop', element: 'fire', arm, dmg: 0.95, heavy: true, tags: ['light'] }); };
    hs.forEach((h, i) => { put(h.x, h.z, 1 + i * 0.12); put(h.x + h.vx * 0.9, h.z + h.vz * 0.9 + (Math.hypot(h.vx, h.vz) < 1 ? 3.6 : 0), 1.35 + i * 0.12); });
  } }),
  // ---- Phase 2: Zwischen den Scherben spannt sich das Licht, eine Bahn nach der anderen.
  heavy('ka_links', 'Scherben zusammenketten', 99, 0.9, 9, { element: 'fire', aim: 'self', anim: 'castGround', telegraph: null, turn: 0, recover: 1, tags: ['heavy', 'light'], onActive: ({ w, a }) => {
    const l = zonesOf(w, a, 'jar_shard'); if (l.length < 3) return; const from = w.rng.int(0, l.length - 1), step = w.rng.chance(0.5) ? 1 : 2, n = 4; for (const s of l) s.progress = 0;
    for (let i = 0; i < n; i++) { const p = l[(from + i * step) % l.length]!, q = l[(from + (i + 1) * step) % l.length]!; p.progress = q.progress = 1; area(w, a, { x: p.x, z: p.z, rot: angleTo(p.x, p.z, q.x, q.z), shape: { k: 'rect', l: dist(p.x, p.z, q.x, q.z), w: 1.3 }, look: 'shard_line', element: 'fire', arm: 1.1 + i * 0.35, life: 0.25, dmg: 1.05, heavy: true, tags: ['light'] }); }
  } }),
);
function spill(w: World, a: Actor, x: number, z: number) { w.emit({ type: 'fx', fx: 'jar_spill', x: a.x, z: a.z, r: 0.6, element: 'fire', x2: x, z2: z }); }
reg(Enemies, bossDef('chain_marshal', 'Kasimir, der Kettenführer', 'Schmiedet die neue Kette', 'Der letzte Hauptmann von Karhaz. Er will das Licht aus dem Turm stehlen und daraus eine neue Kette machen. Sein Gefäß verträgt aber nicht viel Licht auf einmal.', 'Die halbfertige Kette liegt im Sand. Ihr nehmt das zwölfte Glied mit.', {
  hp: 6600, power: 24, armor: 34, speed: 2.9, radius: 1.1, scale: 1.9, poise: 440, xp: 260, resist: { fire: 0.3, lightning: -0.2 }, abilities: ['ka_chain', 'ka_thrust', 'ka_grab', 'ka_stomp', 'ka_call', 'ka_jar', 'ka_drops', 'ka_links'],
}));
Enemies.get('chain_marshal').boss!.phases = [0.5];
