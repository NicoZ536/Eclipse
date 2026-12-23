/** Karhaz, der Aschefürst: Er schmiedet, was er schlägt. Jeder Hieb lässt Glut zurück, bis die Arena selbst zur Esse wird. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, clamp01, dist } from '../../core/math';
import { area, callMinions, fan, ringWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { arenaOf } from '../../sim/ai/bosses/core';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { inTurn, isGroup } from '../../sim/party';
import { bossDef, heavy, drain } from './kit';

/** Schwacher Nachbrand: Hier brennt fast alles, der Stapel darf nicht den Kampf entscheiden. */
export const burn = (a: Actor) => [{ id: 'burn' as const, dur: 2, value: a.stats.power * 0.022 }];
/** Helden, die Karhaz sieht: Unsichtbare holt er weder ein, noch zielt er auf sie. */
export { visibleHeroes } from '../../sim/ai/senses';
/** Setzt einen unterbrochenen Sprung sauber ab. */
export function ground(w: World, a: Actor) { if (!a.y && !a.mem.leap) return; a.y = 0; a.mem.leap = undefined; const p = w.freeSpot(a.x, a.z, a.radius); a.x = p.x; a.z = p.z; }
/** Netz am Landeplatz: Wer im Sprung taumelt, fällt spätestens jetzt – auch wenn das Bossgehirn ruht, weil alle geflohen sind. */
const catchLeap = (w: World, z: Zone) => { const a = w.actor(z.ownerId); if (a && a.action?.id !== 'at_leap') ground(w, a); };
const quake = (w: World, a: Actor, power: number) => w.emit({ type: 'shake', x: a.x, z: a.z, power });
/** Glutfläche: brennt nach kurzer Warnung einige Sekunden */
const embers = (w: World, a: Actor, x: number, z: number, r: number, life: number) => area(w, a, { x, z, shape: { k: 'circle', r }, look: 'ember_pool', element: 'fire', arm: 0.8, life, every: 0.6, dmg: 0.25, status: burn(a) });
/** Hammerschlag vor die Füße; `r` Trefferkreis, hinterlässt Glut */
const hammer = (r: number, off: number, damage: number, life: number) => ({
  unblockable: true, hits: [{ at: 0, shape: { k: 'circle' as const, r, offset: off }, damage, heavy: true, knockback: 1.4, fx: 'forge_slam', tags: ['aoe'] }],
  onActive: ({ w, a, aim }: { w: World; a: Actor; aim: number }) => { embers(w, a, a.x + Math.sin(aim) * off, a.z + Math.cos(aim) * off, r * 0.85, life); quake(w, a, 0.9); },
});
/** Länge einer Bodenspalte bis zur nächsten Wand */
function reach(w: World, x: number, z: number, dir: number, max: number) { const n = navOf(w); let d = 1; while (d < max && n.clearance(x + Math.sin(dir) * d, z + Math.cos(dir) * d) >= 0) d += 0.5; return d; }
/** Landepunkt des Sprungs: möglichst nah am Wunschpunkt, in der Arena, mit Platz für den Fürsten und Weg zur Mitte. */
export function landing(w: World, a: Actor, x: number, z: number): { x: number; z: number } {
  const n = navOf(w), c = arenaOf(w, a), d = dist(x, z, c.x, c.z), dir = angleTo(c.x, c.z, x, z);
  for (let k = Math.min(d, c.r - a.radius - 0.4); k > 0; k -= 0.5) { const px = c.x + Math.sin(dir) * k, pz = c.z + Math.cos(dir) * k; if (n.fits(px, pz, a.radius) && n.waypoint(px, pz, c.x, c.z, a.radius)) return { x: px, z: pz }; }
  return n.fits(c.x, c.z, a.radius) ? { x: c.x, z: c.z } : w.freeSpot(c.x, c.z, a.radius);
}

reg(Abilities,
  heavy('at_hammer', 'Schmiedehammer', 6, 1.15, 3, { turn: 1.7, recover: 1, ...hammer(3, 3, 1.7, 5) }),
  heavy('at_hammer_chain', 'Hammerkette', 7, 0.85, 0, { turn: 2.6, lunge: 1.6, active: 0.2, recover: 0.4, ...hammer(2.7, 3, 1.35, 3) }),
  heavy('at_sweep', 'Weites Fegen', 5.4, 1, 3, { anim: 'sweep', turn: 1.8, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'cone', r: 6.4, arc: 2.7 }, damage: 1.35, heavy: true, knockback: 2.6 }] }),
  // Funkenflug: Lücken zwischen den Funken, zweite Salve versetzt
  heavy('at_sparks', 'Funkenflug', 13, 0.9, 7, { element: 'fire', anim: 'slam', turn: 2.2, active: 0.5, recover: 0.6, telegraph: { k: 'cone', r: 5, arc: 1.75 },
    onActive: ({ w, a, aim }) => fan(w, a, 6, 1.75, { look: 'forge_spark', element: 'fire', dir: aim, speed: 9.5, dmg: 0.42, radius: 0.3, life: 1.5, status: burn(a) }),
    onEnd: ({ w, a, aim }) => fan(w, a, 5, 1.4, { look: 'forge_spark', element: 'fire', dir: aim, speed: 9.5, dmg: 0.42, radius: 0.3, life: 1.5, status: burn(a) }) }),
  // Lavaspalten: erst der Riss, dann Sekunden offener Glut. Je Phase eine Spalte mehr; jeder Held bekommt seine eigene.
  heavy('at_fissures', 'Lavaspalten', 13, 1, 10, { element: 'fire', turn: 1.4, recover: 0.9, telegraph: null, onActive: ({ w, a, aim }) => {
    const n = 2 + a.boss!.phase, dirs = [aim], all = visibleHeroes(w, a); for (const h of isGroup(w) ? inTurn(a, 'fissure', all, 4) : all) { const d = angleTo(a.x, a.z, h.x, h.z); if (dirs.length < n && dirs.every((o) => Math.cos(o - d) < 0.9)) dirs.push(d); }
    for (let i = 1; dirs.length < n; i++) dirs.push(aim + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.62);
    for (const d of dirs) { const x = a.x + Math.sin(d) * a.radius, z = a.z + Math.cos(d) * a.radius; area(w, a, { x, z, rot: d, shape: { k: 'rect', l: reach(w, x, z, d, 13), w: 1.5 }, look: 'lava_fissure', element: 'fire', arm: 1, life: 3.4, every: 0.55, dmg: 0.5, status: burn(a) }); } quake(w, a, 0.6);
  } }),
  // Fürstensprung: Er holt sich, wer am weitesten weg steht. Der Landeplatz steht beim Absprung fest.
  heavy('at_leap', 'Fürstensprung', 15, 0.8, 11, { anim: 'leap', turn: 3, active: 1.1, recover: 1.1, telegraph: null, unblockable: true,
    onStart: ({ w, a, target }) => { if (!target) return; const far = visibleHeroes(w, a).reduce((m, h) => (dist(a.x, a.z, h.x, h.z) > dist(a.x, a.z, m.x, m.z) ? h : m), target); if (a.action) a.action.targetId = far.id; },
    onActive: ({ w, a, def, aimX, aimZ }) => { const p = landing(w, a, aimX, aimZ); a.mem.leap = { x0: a.x, z0: a.z, x: p.x, z: p.z }; area(w, a, { ...p, shape: { k: 'circle', r: 3.6 }, look: 'leap_landing', element: 'physical', arm: def.active, dmg: 1.7, heavy: true, knockback: 2.4, mem: { onArm: catchLeap, onEnd: catchLeap } }); },
    onTick: ({ a, def }, t) => { const l = a.mem.leap; if (!l) return; const k = clamp01(t / def.active); a.x = l.x0 + (l.x - l.x0) * k; a.z = l.z0 + (l.z - l.z0) * k; a.y = Math.sin(k * Math.PI) * 5; },
    onEnd: ({ w, a }) => { a.y = 0; a.mem.leap = undefined; w.emit({ type: 'fx', fx: 'forge_slam', x: a.x, z: a.z, r: 3.6, element: 'fire' }); quake(w, a, 1.1); if (a.boss!.phase > 1) ringWave(w, a, { look: 'ash_ring', element: 'fire', arm: 0.8, radii: [5.4], width: 1.8, delay: 0, dmg: 0.8, status: burn(a) }); } }),
  // ---- Phase 2 (Regen, Schmieden: Ablauf in sim/ai/bosses/ash_tyrant)
  heavy('at_ashrain', 'Ascheregen', 20, 1.1, 20, { element: 'fire', aim: 'self', anim: 'castUp', turn: 0, recover: 0.7, telegraph: null, onActive: ({ w, a }) => { a.mem.rain = w.state.time + 6.5; quake(w, a, 0.5); } }),
  heavy('at_call', 'Glut zu Fleisch', 20, 1, 26, { element: 'fire', aim: 'self', anim: 'summon', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const h = aliveHeroes(w).length, n = h > 2 ? h - 1 : Math.max(1, h); callMinions(w, a, 'ember_fiend', n, Math.max(2, n), 3); } }),
  heavy('at_forge', 'Weißglut', 99, 9, 0, { element: 'fire', aim: 'self', anim: 'channel', turn: 0, active: 0.3, recover: 1.2, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => {
    a.shield = 0; a.mem.forge = null; w.emit({ type: 'fx', fx: 'white_heat_nova', x: a.x, z: a.z, r: 17, element: 'fire' }); quake(w, a, 1.4);
    for (const h of aliveHeroes(w)) { drain(w, a, h, 0.42, 0.02, 'fire'); w.push(h, angleTo(a.x, a.z, h.x, h.z), 3); } w.status(a, 'enrage', 12, { src: a });
  } }),
  // ---- Phase 3
  heavy('at_hunt', 'Jagende Spalten', 16, 1, 12, { element: 'fire', turn: 2, recover: 0.8, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a); a.mem.hunt = (isGroup(w) ? inTurn(a, 'hunt', all, 2) : all.slice(0, 2)).map((h) => { const dir = angleTo(a.x, a.z, h.x, h.z); return { id: h.id, dir, x: a.x + Math.sin(dir) * a.radius, z: a.z + Math.cos(dir) * a.radius, left: 15 }; }); quake(w, a, 0.6);
  } }),
  heavy('at_flood', 'Die Esse läuft über', 99, 1, 0, { element: 'fire', aim: 'self', anim: 'roar', turn: 0, recover: 0.5, telegraph: null, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => { a.mem.flood = { kind: (a.mem.floods = ((a.mem.floods ?? -1) + 1) % 2), step: 0, at: w.state.time, turn: w.rng.range(0, Math.PI * 2), flip: w.rng.chance(0.5) ? 1 : 0 }; quake(w, a, 1);
    // Die Esse verschlingt die eigenen Glutteufel: Ihr Brand und der Lavabrand zusammen wären tödlich, egal wie gut man steht.
    for (const f of [...w.state.actors]) if (f.ownerId === a.id && !f.dead) { w.emit({ type: 'fx', fx: 'explosion', x: f.x, z: f.z, r: 1.2, element: 'fire' }); w.damage(null, f, { amount: 1e9, flat: true, element: 'arcane', secondary: true }); }
  } }),
);
reg(Enemies, bossDef('ash_tyrant', 'Karhaz, der Aschefürst', 'Er hat die Sonne angekettet', 'Seine Tochter Linn ist im Winter erfroren. Darum hat er die Sonne angekettet, damit es bei ihm nie wieder kalt wird. Sie hat sein Land verbrannt.', 'Am Ende hat er eingesehen, was er angerichtet hat. Er hat euch gebeten, die Sonne freizulassen.', {
  hp: 13300, power: 20.5, armor: 12, speed: 2.5, radius: 1.5, scale: 2.5, xp: 620, resist: { fire: 0.6, ice: -0.2 },
  abilities: ['at_hammer', 'at_hammer_chain', 'at_sweep', 'at_sparks', 'at_fissures', 'at_leap', 'at_ashrain', 'at_call', 'at_forge', 'at_hunt', 'at_flood'],
}));
