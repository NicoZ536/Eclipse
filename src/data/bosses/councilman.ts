/** Osric, der Ratsherr: Er schloss die Kellertür ab und hält sie bis heute zu. Ablauf der Mechaniken: sim/ai/bosses/councilman */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, fan, groundWave } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn, isGroup } from '../../sim/party';
import { chimes } from '../../sim/world/noise';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bossDef, drain, heavy } from './kit';

/** Glocken in seinem Saal */
export const bells = (w: World, a: Actor): Interactable[] => { const c = arenaOf(w, a); return chimes(w).filter((i) => dist(i.x, i.z, c.x, c.z) < c.r + 1); };
export const ringing = (w: World, a: Actor) => bells(w, a).filter((i) => i.state === 1);

reg(Abilities,
  heavy('os_gavel', 'Mit dem Hammer aufs Pult', 5, 1.1, 4, { turn: 1.7, unblockable: true, recover: 0.95, hits: [{ at: 0, shape: { k: 'circle', r: 2.8, offset: 2.6 }, damage: 1.5, heavy: true, knockback: 1.5, fx: 'slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); for (const o of (a.boss?.phase ?? 1) > 1 ? [-0.7, 0, 0.7] : [0]) groundWave(w, a, aim + o, { look: 'ground_wave', element: 'physical', len: 12, width: 1.8, speed: 11, from: 4.6, arm: 0.45, dmg: 0.85 }); } }),
  heavy('os_keys', 'Schlüsselbund', 5, 0.95, 2.5, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 6, arc: 2.5 }, damage: 1.15, heavy: true, knockback: 2 }] }),
  heavy('os_decree', 'Verordnungen', 14, 0.9, 6, { element: 'arcane', anim: 'throw', turn: 2.2, telegraph: { k: 'cone', r: 6, arc: 1.2 }, onActive: ({ w, a, aim }) => { fan(w, a, 5, 1.2, { look: 'decree', element: 'arcane', dir: aim, speed: 9.5, dmg: 0.6, radius: 0.32, life: 1.5 }); if ((a.boss?.phase ?? 1) > 1) fan(w, a, 4, 0.9, { look: 'decree', element: 'arcane', dir: aim, speed: 6.5, dmg: 0.6, radius: 0.32, life: 2 }); } }),
  // Schlösser schnappen unter jedem zu, der stehen bleibt
  heavy('os_locks', 'Zugesperrt', 16, 0.8, 8, { anim: 'castGround', telegraph: null, recover: 0.6, onActive: ({ w, a }) => {
    const apart = isGroup(w) ? 4 : 2.6, set: { x: number; z: number }[] = [], put = (x: number, z: number, arm: number) => { if (set.some((q) => dist(q.x, q.z, x, z) < apart)) return; set.push({ x, z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.9 }, look: 'lock_snap', element: 'physical', arm, dmg: 0.85, heavy: true, status: [{ id: 'root', dur: 1 }] }); };
    for (const h of visibleHeroes(w, a)) { put(h.x, h.z, 1); put(h.x + h.vx * 0.8, h.z + h.vz * 0.8, 1.25); } for (let i = 0; i < 7 && set.length < 7; i++) { const an = w.rng.range(0, 6.283), r = w.rng.range(3, 10); put(a.x + Math.sin(an) * r, a.z + Math.cos(an) * r, 1.1 + i * 0.1); }
  } }),
  // „Ruhe im Saal!“ Wer sich rührt, den trifft der Hammer. Läutet eine Glocke, schlägt er nach ihr.
  heavy('os_hush', '„Ruhe im Saal!“', 99, 1.7, 21, { aim: 'self', anim: 'castUp', turn: 0, active: 3, recover: 0.7, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic'] }),
  // ---- Phase 2: Die Leute drängen durch die Tür und laufen dorthin, wo es läutet.
  heavy('os_crowd', 'Die Tür gibt nach', 99, 2.2, 15, { aim: 'self', anim: 'roar', turn: 0, active: 0.3, recover: 0.8, telegraph: null, tags: ['heavy', 'mechanic'] }),
  heavy('os_witness', 'Leute, die ihn hören', 99, 1, 30, { aim: 'self', anim: 'summon', turn: 0, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const h = inTurn(a, 'crowd', aliveHeroes(w), 3).length; for (let i = 0; i < 1 + h; i++) { const c = arenaOf(w, a), an = w.rng.range(0, 6.283), p = w.freeSpot(c.x + Math.sin(an) * c.r * 0.7, c.z + Math.cos(an) * c.r * 0.7, 0.5); const s = w.spawnEnemy('cellar_dweller', p.x, p.z, { level: a.level, look: 'emerge', ownerId: a.id, roomId: a.mem.roomId }); s.mem.alert = true; } } }),
  // ---- Phase 3: Nur wenn genug Glocken zugleich läuten, finden die Leute ihn hinter seinen Ketten.
  heavy('os_shut', 'Er schließt sich ein', 99, 17, 0, { element: 'shadow', aim: 'self', anim: 'channel', turn: 0, active: 0.3, recover: 1.2, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => {
    w.emit({ type: 'fx', fx: 'door_slam', x: a.x, z: a.z, r: 17, element: 'physical' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1.3 }); for (const h of aliveHeroes(w)) { drain(w, a, h, 0.45, 0.02, 'physical'); w.push(h, angleTo(a.x, a.z, h.x, h.z), 3); } w.status(a, 'empower', 8, { src: a });
  } }),
);
reg(Enemies, bossDef('councilman', 'Osric, der Ratsherr', 'Hält die Kellertür zu', 'Er hat sechzig Leute im Keller eingeschlossen. Als es ihm leidtat, ging er selbst hinunter, aber aufgeschlossen hat er nicht. Er fürchtet ihre Rache.', 'Die Kellertür steht offen. Neben dem Schloss liegt sein Schlüsselbund.', {
  hp: 14200, power: 22, armor: 26, speed: 2.5, radius: 1.35, scale: 2.2, xp: 720, resist: { shadow: 0.2, physical: 0.05, spirit: -0.2 },
  abilities: ['os_gavel', 'os_keys', 'os_decree', 'os_locks', 'os_hush', 'os_crowd', 'os_witness', 'os_shut'],
}));
