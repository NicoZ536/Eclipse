/** Gerlind, die Fahnenträgerin: kämpft mit der Fahne als Stange, rammt sie ein und zieht dann den Säbel. Im Kreis der Fahne sind alle Feinde stärker. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { clamp01, dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { placeThing, thingDef } from '../../sim/ai/bosses/captain';
import { area } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { CAPTAINS } from '../hunts/captains';
import { ground } from './ash_tyrant';
import { bossDef, heavy } from './kit';

/** Halbmesser des Fahnenkreises im Lager und im Versteck */ export const CIRCLE = [5, 6.5] as const;
/** So lange steht die Fahne, wenn niemand sie umschlägt */ export const STANDS = 20;
/** Im Versteck schlägt der Rand des Kreises alle so viele Sekunden aus */ const PULSE = 5;
const phaseOf = (a: Actor) => Math.min(2, a.boss?.phase ?? 1);

/** Der Kreis treibt an: mehr Schaden und Tempo für alle, sie selbst steckt darin nur halb so viel ein. */
const cheer = (w: World, z: Zone, b: Actor) => { w.status(b, 'empower', 0.4); if (b.id === z.ownerId) w.status(b, 'fortify', 0.4); else w.status(b, 'haste', 0.4); };
function pulse(w: World, z: Zone, dt: number) {
  const a = w.actor(z.ownerId); if (!a || a.dead || phaseOf(a) < 2 || z.shape.k !== 'circle' || Math.floor(z.t / PULSE) === Math.floor((z.t - dt) / PULSE)) return;
  area(w, a, { x: z.x, z: z.z, shape: { k: 'ring', r: z.shape.r + 1, inner: z.shape.r - 1.4 }, look: 'banner_ring', element: 'fire', arm: 1.2, dmg: 0.9, heavy: true, knockback: 1.6 });
}
export function plant(w: World, a: Actor, x: number, z: number) {
  const c = arenaOf(w, a), d = dist(x, z, c.x, c.z), max = c.r - 1.5; if (d > max) { x = c.x + ((x - c.x) / d) * max; z = c.z + ((z - c.z) / d) * max; }
  const f = placeThing(w, a, 'war_banner', x, z); a.mem.flag = f.id; a.mem.flagEnd = w.state.time + STANDS;
  a.mem.flagZone = area(w, a, { x: f.x, z: f.z, shape: { k: 'circle', r: CIRCLE[phaseOf(a) - 1]! }, look: 'banner_circle', element: 'fire', arm: 0.4, life: STANDS + 1, tags: ['mark', 'floor'], mem: { allies: cheer, onTick: pulse } }).id;
  w.emit({ type: 'fx', fx: 'banner_plant', x: f.x, z: f.z, r: 2.4, element: 'physical' }); w.emit({ type: 'shake', x: f.x, z: f.z, power: 0.5 });
}
const catchVault = (w: World, z: Zone) => { const a = w.actor(z.ownerId); if (a && a.action?.id !== 'gl_vault') ground(w, a); };

reg(Abilities,
  // Mit der Fahne: lang und schwer
  heavy('gl_pole', 'Mit der Spitze stoßen', 6.2, 0.9, 2.6, { anim: 'thrust', turn: 2.2, recover: 0.7, hits: [{ at: 0.04, shape: { k: 'rect', l: 6.8, w: 1.6 }, damage: 1.15, heavy: true, knockback: 1.8 }] }),
  heavy('gl_wave', 'Fahne schwenken', 4.8, 1.05, 4.5, { anim: 'spin', aim: 'self', turn: 0, active: 0.5, recover: 0.9, telegraph: { k: 'circle', r: 5 }, hits: [{ at: 0.1, shape: { k: 'circle', r: 5 }, damage: 1, heavy: true, knockback: 3, fx: 'banner_sweep' }] }),
  heavy('gl_plant', 'Fahne einrammen', 99, 1, 7, { anim: 'slam', turn: 2, recover: 0.7, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.4, offset: 1.6 }, damage: 1.3, heavy: true, knockback: 2 }], onActive: ({ w, a, aim }) => plant(w, a, a.x + Math.sin(aim) * 1.6, a.z + Math.cos(aim) * 1.6) }),
  // Ohne Fahne: kurz und schnell
  heavy('gl_sabre', 'Säbelhiebe', 3.2, 0.8, 1.8, { anim: 'attack3', turn: 2.6, active: 0.5, recover: 0.5, lunge: 1.2, telegraph: { k: 'cone', r: 4.2, arc: 1.9 }, hits: [0.1, 0.4].map((at) => ({ at, shape: { k: 'cone' as const, r: 3.4, arc: 1.9 }, damage: 0.65, heavy: true, knockback: 0.8 })) }),
  heavy('gl_pennant', 'Wimpel werfen', 17, 0.85, 5, { anim: 'throw', turn: 2.6, recover: 0.6, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'pennant', all, 3) : all; hs.forEach((h, k) => { const x = h.x + h.vx * 0.35, z = h.z + h.vz * 0.35; w.emit({ type: 'fx', fx: 'pennant_throw', x: a.x, z: a.z, r: 0.6, element: 'physical', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.9 }, look: 'pennant_drop', element: 'physical', arm: 1 + k * 0.15, dmg: 0.85, heavy: true, knockback: 0.8 }); });
  } }),
  // Versteck: Sie springt an der Stange mitten unter die Helden und stellt die Fahne dort auf.
  heavy('gl_vault', 'Stabsprung', 13, 0.9, 8, { anim: 'leap', turn: 3, active: 0.85, recover: 0.9, telegraph: null, unblockable: true,
    onActive: ({ w, a, def, aimX, aimZ }) => { const c = arenaOf(w, a), d = dist(aimX, aimZ, c.x, c.z), k = Math.min(1, (c.r - a.radius - 1) / Math.max(0.1, d)), p = w.freeSpot(c.x + (aimX - c.x) * k, c.z + (aimZ - c.z) * k, a.radius, a); a.mem.leap = { x0: a.x, z0: a.z, x: p.x, z: p.z }; area(w, a, { ...p, shape: { k: 'circle', r: 2.8 }, look: 'vault_landing', element: 'physical', arm: def.active, dmg: 1.35, heavy: true, knockback: 2, mem: { onArm: catchVault, onEnd: catchVault } }); },
    onTick: ({ a, def }, t) => { const l = a.mem.leap; if (!l) return; const k = clamp01(t / def.active); a.x = l.x0 + (l.x - l.x0) * k; a.z = l.z0 + (l.z - l.z0) * k; a.y = Math.sin(k * Math.PI) * 3; },
    onEnd: ({ w, a }) => { a.y = 0; a.mem.leap = undefined; plant(w, a, a.x, a.z + 1.4); } }),
);
reg(Enemies,
  thingDef('war_banner', 'Gerlinds Fahne', 'In ihrem Kreis sind alle Feinde stärker. Schlagt sie um.', 120, 0.5),
  bossDef('cap_banner', CAPTAINS.cap_banner.name, 'Hält die schwarze Sonne hoch', CAPTAINS.cap_banner.about, 'Aus ihrer Fahne sind vier warme Decken geworden.', {
    hp: 6900, power: 23, armor: 24, speed: 3.1, radius: 0.95, scale: 1.75, poise: 400, xp: 230, abilities: ['gl_pole', 'gl_wave', 'gl_plant', 'gl_sabre', 'gl_pennant', 'gl_vault'],
  }));
Enemies.get('cap_banner').boss!.phases = [0.5];
