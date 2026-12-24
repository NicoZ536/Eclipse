/** Gesche, die Glöcknerin (Glockenriff): Ihr Klang trifft jeden, der ihn hört. Hinter den Felsen ist es still. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, fan, groundWave, ringWave } from '../../sim/ai/kit';
import { expose } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn } from '../../sim/party';
import { ebbing } from '../enemies/mistsea';
import { bossDef, drain, heavy } from './kit';
import { lee, stones } from './sea_kit';

/** Vorlauf des großen Schlags; so lange bleibt Zeit bis hinter den Felsen */ export const TOLL = 2.8;
/** Bei Flut trägt das Wasser den Schall schneller */ const pace = (tide: boolean) => (tide ? 0.42 : 0.62);

reg(Abilities,
  heavy('fr_swing', 'Klöppel schwingen', 4.4, 0.95, 2.5, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.2, arc: 2.4 }, damage: 1.1, heavy: true, knockback: 2.6 }] }),
  heavy('fr_drop', 'Klöppel fallen lassen', 5, 1.15, 5, { turn: 1.6, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.8, offset: 2.5 }, damage: 1.5, heavy: true, knockback: 1.4, fx: 'slam' }], onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); if ((a.boss?.phase ?? 1) > 1) groundWave(w, a, aim, { look: 'sound_crack', element: 'spirit', len: 11, width: 1.8, speed: 11, from: 4.4, arm: 0.45, dmg: 0.85 }); } }),
  // Drei Schallringe laufen nach außen, dazwischen ist Platz.
  heavy('fr_rings', 'Dreimal läuten', 12, 0.95, 7, { element: 'spirit', aim: 'self', anim: 'castUp', turn: 0, recover: 0.8, telegraph: null, onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'bell_ring', x: a.x, z: a.z, r: 3, element: 'spirit' }); ringWave(w, a, { radii: [1.8, 5, 8.2, 11.4], width: 1.7, delay: pace(!ebbing(w)), look: 'sound_ring', element: 'spirit', arm: 0.75, dmg: 0.8, heavy: true, knockback: 1 }); } }),
  heavy('fr_notes', 'Helle Töne', 14, 0.85, 6, { element: 'spirit', anim: 'cast', turn: 2.4, recover: 0.6, telegraph: { k: 'cone', r: 5, arc: 1.2 }, onActive: ({ w, a, aim }) => { fan(w, a, (a.boss?.phase ?? 1) > 1 ? 7 : 5, 1.25, { look: 'bell_note', element: 'spirit', dir: aim, speed: 9, dmg: 0.55, radius: 0.32, life: 1.5 }); } }),
  // Der große Schlag geht durch und durch. Nur der Schatten der Felsen schützt.
  heavy('fr_toll', 'Der große Schlag', 99, TOLL, 24, { element: 'spirit', aim: 'self', anim: 'channel', turn: 0, active: 0.3, recover: 0.8, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic'],
    onStart: ({ w, a }) => { a.mem.lee = stones(w, a).map((s) => lee(a, s)); for (const p of a.mem.lee) w.spawnZone({ look: 'sound_lee', element: 'spirit', team: 'heroes', ownerId: a.id, x: p.x, z: p.z, shape: { k: 'circle', r: p.r }, life: TOLL + 0.2, tags: ['mark', 'safe'] }); w.emit({ type: 'fx', fx: 'bell_swing', x: a.x, z: a.z, r: 3, element: 'spirit' }); },
    onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'bell_toll', x: a.x, z: a.z, r: 16, element: 'spirit' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1.1 }); for (const h of aliveHeroes(w)) { if ((a.mem.lee ?? []).some((p: { x: number; z: number; r: number }) => dist(p.x, p.z, h.x, h.z) < p.r + 0.3)) continue; drain(w, a, h, 0.4, 0.02, 'spirit'); w.push(h, angleTo(a.x, a.z, h.x, h.z), 3); w.status(h, 'slow', 2, { src: a }); } },
    onEnd: ({ w, a }) => { if (!a.dead) expose(w, a, 3); } }),
  // Das Echo: Auch die Felsen klingen nach.
  heavy('fr_echo', 'Echo der Felsen', 99, 1, 14, { element: 'spirit', aim: 'self', anim: 'castUp', turn: 0, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const all = stones(w, a); w.emit({ type: 'fx', fx: 'bell_ring', x: a.x, z: a.z, r: 3, element: 'spirit' }); const from = all.length ? all : visibleHeroes(w, a); inTurn(a, 'echo', from.map((s, i) => ({ ...s, id: i + 1 })) as never, 2).forEach((s, i) => ringWave(w, a, { x: s.x, z: s.z, radii: [1.6, 4.6], width: 1.6, delay: pace(!ebbing(w)), look: 'sound_ring', element: 'spirit', arm: 0.95 + i * 0.7, dmg: 0.75, heavy: true, knockback: 0.8 }));
    for (const h of inTurn(a, 'peal', visibleHeroes(w, a), 2)) area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: 1.9 }, look: 'sound_burst', element: 'spirit', arm: 1.1, dmg: 0.85, heavy: true });
  } }),
);
reg(Enemies, bossDef('fog_ringer', 'Gesche, die Glöcknerin', 'Läutet gegen den Nebel', 'Ihre Glocke hat Schiffe sicher am Riff vorbeigeführt. Das Riff ist gewachsen, und jetzt lockt der Klang sie auf die Felsen.', 'Die Glocke ist still. Zum ersten Mal hört man hier oben nur das Meer.', {
  hp: 6300, power: 23, armor: 20, speed: 2.6, radius: 1.05, scale: 1.7, poise: 400, xp: 235, resist: { spirit: 0.4, lightning: -0.25 }, abilities: ['fr_swing', 'fr_drop', 'fr_rings', 'fr_notes', 'fr_toll', 'fr_echo'],
}));
Enemies.get('fog_ringer').boss!.phases = [0.5];
