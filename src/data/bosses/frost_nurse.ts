/** Edda, die Amme: Sie sammelt jedes Feuer ein, weil sie glaubt, das Kind friere noch. Ablauf der Mechaniken: sim/ai/bosses/frost_nurse */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, callMinions, fan, groundWave } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn, isGroup } from '../../sim/party';
import { addCold, bowls, setBowl } from '../../sim/world/cold';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bossDef, drain, heavy } from './kit';

const chill = (dur: number, stacks = 1) => ({ id: 'chill' as const, dur, stacks });
const burn = (a: Actor) => [{ id: 'burn' as const, dur: 2.5, value: a.stats.power * 0.025 }];
/** Feuerschalen ihres Hofs */
export const hearths = (w: World, a: Actor): Interactable[] => { const c = arenaOf(w, a); return bowls(w).filter((i) => dist(i.x, i.z, c.x, c.z) < c.r + 1); };
export const burning = (w: World, a: Actor) => hearths(w, a).filter((i) => i.state === 1);
/** Bahn quer durch den Hof durch den Punkt (x, z): Anfang am Rand und Länge */
export function lane(c: { x: number; z: number; r: number }, x: number, z: number, dir: number) { const ux = Math.sin(dir), uz = Math.cos(dir), along = (x - c.x) * ux + (z - c.z) * uz, off = Math.abs((x - c.x) * uz - (z - c.z) * ux), half = Math.sqrt(Math.max(4, c.r * c.r - off * off)); return { x: x - ux * (along + half), z: z - uz * (along + half), l: half * 2 }; }

reg(Abilities,
  heavy('ed_swing', 'Laterne schwingen', 5, 1, 2.5, { element: 'fire', anim: 'sweep', turn: 1.9, hits: [{ at: 0.05, shape: { k: 'cone', r: 6, arc: 2.5 }, damage: 1.2, heavy: true, knockback: 1.8, status: [{ id: 'burn', dur: 2 }] }] }),
  heavy('ed_staff', 'Mit dem Stab aufstoßen', 6, 1.15, 5, { element: 'ice', turn: 1.6, unblockable: true, recover: 1, hits: [{ at: 0, shape: { k: 'circle', r: 3, offset: 2.6 }, damage: 1.55, heavy: true, knockback: 1.4, fx: 'ice_slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); for (const o of (a.boss?.phase ?? 1) > 1 ? [-0.75, 0, 0.75] : [0]) groundWave(w, a, aim + o, { look: 'ice_crack', element: 'ice', len: 13, width: 1.8, speed: 11, from: 4.8, arm: 0.45, dmg: 0.9, status: [chill(3)] }); } }),
  // Eiszapfen: zwei unter jeden, einer dorthin, wohin er läuft. In der Gruppe liegen sie weiter auseinander.
  heavy('ed_icicles', 'Eiszapfen', 16, 0.8, 7, { element: 'ice', anim: 'castGround', telegraph: null, recover: 0.6, onActive: ({ w, a }) => {
    const apart = isGroup(w) ? 4 : 2.6, set: { x: number; z: number }[] = [], put = (x: number, z: number, arm: number) => { if (set.some((q) => dist(q.x, q.z, x, z) < apart)) return; set.push({ x, z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.9 }, look: 'icicle', element: 'ice', arm, dmg: 0.95, heavy: true, status: [chill(3)] }); };
    for (const h of visibleHeroes(w, a)) { put(h.x, h.z, 1); put(h.x + h.vx * 0.8, h.z + h.vz * 0.8, 1.25); } for (let i = 0; i < 9 && set.length < 9; i++) { const an = w.rng.range(0, 6.283), r = w.rng.range(3, 10); put(a.x + Math.sin(an) * r, a.z + Math.cos(an) * r, 1.1 + i * 0.09); }
  } }),
  heavy('ed_embers', 'Glut verschütten', 13, 0.9, 8, { element: 'fire', anim: 'throw', turn: 2.2, recover: 0.7, telegraph: { k: 'cone', r: 5, arc: 1.3 }, onActive: ({ w, a, aim, target }) => {
    fan(w, a, 5, 1.3, { look: 'forge_spark', element: 'fire', dir: aim, speed: 9.5, dmg: 0.5, radius: 0.3, life: 1.4, status: burn(a) }); if (target) area(w, a, { x: target.x, z: target.z, shape: { k: 'circle', r: 2.2 }, look: 'ember_pool', element: 'fire', arm: 1, life: 3.5, every: 0.6, dmg: 0.32, status: burn(a) });
  } }),
  // Sie holt das nächste brennende Feuer in ihre Laterne. Aus der Laterne schlägt es dann zurück.
  heavy('ed_gather', 'Feuer einsammeln', 99, 2.2, 12, { element: 'fire', aim: 'self', anim: 'castUp', turn: 0, recover: 0.8, telegraph: null, tags: ['snuff'], onActive: ({ w, a }) => {
    const l = burning(w, a); if (!l.length) return; const i = l.reduce((p, q) => (dist(q.x, q.z, a.x, a.z) < dist(p.x, p.z, a.x, a.z) ? q : p)); w.emit({ type: 'fx', fx: 'fire_stolen', x: i.x, z: i.z, r: 1, element: 'fire', x2: a.x, z2: a.z }); setBowl(w, i, false); a.mem.stolen = (a.mem.stolen ?? 0) + 1;
    area(w, a, { x: a.x, z: a.z, shape: { k: 'ring', r: 7.4, inner: 3.6 }, look: 'lantern_ring', element: 'fire', arm: 0.9, dmg: 0.9, heavy: true, status: burn(a) });
  } }),
  // ---- Phase 2
  heavy('ed_storm', 'Schneesturm', 99, 1.4, 34, { element: 'ice', aim: 'self', anim: 'roar', turn: 0, recover: 0.6, telegraph: null, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => { a.mem.storm = { until: w.state.time + 9, dir: w.rng.range(0, Math.PI * 2) }; w.emit({ type: 'fx', fx: 'blizzard', x: a.x, z: a.z, r: 17, element: 'ice', dir: a.mem.storm.dir }); } }),
  heavy('ed_sledge', 'Der leere Schlitten', 99, 1, 13, { element: 'ice', aim: 'self', anim: 'summon', turn: 0, recover: 0.5, telegraph: null, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'sledge', all, 3) : all; let k = 0;
    for (const h of hs) for (const turn of hs.length > 1 ? [0] : [0, 1.3]) { const dir = w.rng.range(0, Math.PI * 2) + turn, p = lane(c, h.x, h.z, dir); area(w, a, { x: p.x, z: p.z, rot: dir, shape: { k: 'rect', l: p.l, w: 3 }, look: 'sledge_run', element: 'ice', arm: 1.5 + k++ * 0.85, dmg: 1.35, heavy: true, knockback: 2.6 }); }
  } }),
  heavy('ed_hounds', 'Die Hunde rufen', 99, 1, 28, { element: 'ice', aim: 'self', anim: 'summon', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const h = aliveHeroes(w).length, n = h > 2 ? h - 1 : Math.max(1, h); callMinions(w, a, 'ice_hound', n, Math.max(2, n), 4); } }),
  // ---- Phase 3: Nur wenn alle Feuer zugleich brennen, hört sie auf zu singen.
  heavy('ed_lullaby', 'Wiegenlied', 99, 17, 0, { element: 'ice', aim: 'self', anim: 'channel', turn: 0, active: 0.3, recover: 1.2, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => {
    w.emit({ type: 'fx', fx: 'frost_nova', x: a.x, z: a.z, r: 17, element: 'ice' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1.3 }); for (const h of aliveHeroes(w)) { drain(w, a, h, 0.45, 0.02, 'ice'); addCold(w, h, 100); w.push(h, angleTo(a.x, a.z, h.x, h.z), 3); } w.status(a, 'empower', 8, { src: a });
  } }),
);
reg(Enemies, bossDef('frost_nurse', 'Edda, die Amme', 'Hütet ein leeres Bett', 'Sie hat Linn großgezogen und wollte im Schneesturm nur Holz holen. Seitdem holt sie jedes Feuer, das sie findet.', 'Die Laterne steht neben ihr und brennt noch. Auf ihrem Schoß liegt eine Kinderdecke, ordentlich gefaltet.', {
  hp: 21000, power: 21.5, armor: 14, speed: 2.5, radius: 1.4, scale: 2.3, xp: 660, resist: { ice: 0.6, fire: 0.1, spirit: -0.2 },
  abilities: ['ed_swing', 'ed_staff', 'ed_icicles', 'ed_embers', 'ed_gather', 'ed_storm', 'ed_sledge', 'ed_hounds', 'ed_lullaby'],
}));
