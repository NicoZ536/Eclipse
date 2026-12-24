/** Kapitänin Runa: Säbel und Befehle, dann neigt sich das Deck, zuletzt verschluckt der Nebel alles außer den Lichtern. Ablauf: sim/ai/bosses/fleet_captain */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, blink, callMinions } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn, isGroup } from '../../sim/party';
import { ebbing } from '../enemies/mistsea';
import { bossDef, heavy } from './kit';
import { lane } from './sea_kit';

/** So lange liegt das Deck schief */ export const TILT = 6;
reg(Abilities,
  heavy('fc_saber', 'Säbelhieb', 5, 0.9, 2.3, { anim: 'sweep', turn: 2.2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.8, arc: 2.3 }, damage: 1.15, heavy: true, knockback: 1.6 }] }),
  heavy('fc_lunge', 'Ausfall', 8.5, 1, 5, { anim: 'thrust', turn: 2, lunge: 4.4, active: 0.3, recover: 0.9, telegraph: { k: 'rect', l: 9.6, w: 1.9 }, hits: [{ at: 0.24, shape: { k: 'rect', l: 5.4, w: 1.9 }, damage: 1.45, heavy: true, knockback: 1.8 }] }),
  // Bug und Heck feuern auf ihren Befehl: eine Kugel auf jeden, eine dorthin, wohin er läuft.
  heavy('fc_salvo', 'Breitseite', 99, 0.95, 8, { element: 'fire', aim: 'self', anim: 'shout', turn: 0, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const apart = isGroup(w) ? 4 : 2.8, set: { x: number; z: number }[] = [], put = (x: number, z: number, arm: number) => { if (set.some((q) => dist(q.x, q.z, x, z) < apart)) return; set.push({ x, z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.1 }, look: 'cannon_fall', element: 'fire', arm, dmg: 1.05, heavy: true, knockback: 1 }); };
    w.emit({ type: 'fx', fx: 'broadside', x: a.x, z: a.z, r: 3, element: 'fire' }); for (const h of visibleHeroes(w, a)) { put(h.x, h.z, 1.2); put(h.x + h.vx * 0.9, h.z + h.vz * 0.9, 1.45); } for (let i = 0; i < 8 && set.length < 7 + (a.boss?.phase ?? 1); i++) { const an = w.rng.range(0, 6.283), r = w.rng.range(3, 11); put(a.x + Math.sin(an) * r, a.z + Math.cos(an) * r, 1.3 + i * 0.1); }
  } }),
  // Die tote Mannschaft stürmt quer übers Deck.
  heavy('fc_board', 'Enterkommando', 99, 1, 12, { element: 'shadow', aim: 'self', anim: 'summon', turn: 0, recover: 0.6, telegraph: null, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), hs = inTurn(a, 'board', visibleHeroes(w, a), 3); let k = 0; for (const h of hs) for (const turn of hs.length > 1 ? [0] : [0, 1.3]) { const d = w.rng.range(0, Math.PI * 2) + turn, p = lane(c, h.x, h.z, d); area(w, a, { x: p.x, z: p.z, rot: d, shape: { k: 'rect', l: p.l, w: 3 }, look: 'boarding_rush', element: 'shadow', arm: 1.5 + k++ * 0.8, dmg: 1.25, heavy: true, knockback: 2.4 }); }
  } }),
  // ---- Phase 2: Das Deck kippt. Fässer rollen in Bahnen: erst drei, dann die übrigen zwei. Bei Flut rutscht man stärker.
  heavy('fc_tilt', 'Das Deck kippt', 99, 1.2, 24, { aim: 'self', anim: 'roar', turn: 0, recover: 1, telegraph: null, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => {
    const c = arenaOf(w, a), dir = w.rng.range(0, Math.PI * 2), W = (c.r * 2) / 5; a.mem.tilt = { dir, until: w.state.time + TILT, pull: ebbing(w) ? 2.4 : 4 }; w.emit({ type: 'fx', fx: 'deck_tilt', x: c.x, z: c.z, r: c.r, element: 'physical', dir }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.9 });
    for (let i = 0; i < 5; i++) { const s = (i - 2) * W, x = c.x + Math.cos(dir) * s - Math.sin(dir) * c.r, z = c.z - Math.sin(dir) * s - Math.cos(dir) * c.r; area(w, a, { x, z, rot: dir, shape: { k: 'rect', l: c.r * 2, w: W - 0.5 }, look: 'barrel_run', element: 'physical', arm: i % 2 ? 3.9 : 2, dmg: 1.05, heavy: true, knockback: 1.6 }); }
  } }),
  heavy('fc_crew', 'Mannschaft rufen', 99, 1, 28, { element: 'shadow', aim: 'self', anim: 'summon', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const h = aliveHeroes(w).length, n = h > 2 ? h - 1 : Math.max(1, h); callMinions(w, a, 'wreck_sailor', n, Math.max(2, n), 4); } }),
  // ---- Phase 3: Sie tritt aus dem Nebel und schlägt um sich.
  heavy('fc_fogstep', 'Aus dem Nebel', 99, 1, 9, { element: 'shadow', aim: 'self', anim: 'slam', turn: 0, recover: 1.1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 3.6 }, damage: 1.5, heavy: true, knockback: 2, fx: 'slam' }], onStart: ({ w, a }) => { const c = arenaOf(w, a), h = inTurn(a, 'step', visibleHeroes(w, a), 1)[0]; if (!h) return; const d = angleTo(h.x, h.z, c.x, c.z); for (const k of [2.6, 1.8, 3.4]) if (blink(w, a, h.x + Math.sin(d) * k, h.z + Math.cos(d) * k, h, 'fog_step')) break; a.facing = angleTo(a.x, a.z, h.x, h.z); } }),
);
reg(Enemies, bossDef('fleet_captain', 'Kapitänin Runa', 'Führt die letzte Flotte', 'Sie hat Hunderte vor den Toten gerettet und versprochen, sie nie zurückzubringen. Ihr Wort hält sie noch immer.', 'Sie steht an der Reling und schaut in den Morgen. Der Säbel liegt auf der Karte, genau auf der Küste.', {
  hp: 13200, power: 22, armor: 18, speed: 2.8, radius: 1.3, scale: 2.2, xp: 700, resist: { shadow: 0.3, lightning: -0.2 },
  abilities: ['fc_saber', 'fc_lunge', 'fc_salvo', 'fc_board', 'fc_tilt', 'fc_crew', 'fc_fogstep'],
}));
