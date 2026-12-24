/** Wenzel, der Ausrufer (Zwischenboss): Er schickte damals alle in den Keller und ruft es noch immer. Ablauf: sim/ai/bosses/town_crier */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area, callMinions, ringWave, shot } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn, isGroup } from '../../sim/party';
import { bossDef, heavy } from './kit';

reg(Abilities,
  heavy('wz_bell', 'Handglocke', 4.4, 0.9, 2.4, { element: 'spirit', anim: 'sweep', turn: 2.1, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.2, arc: 2.3 }, damage: 1.05, heavy: true, knockback: 2 }] }),
  heavy('wz_staff', 'Platz da!', 5.2, 0.85, 4.5, { anim: 'thrust', turn: 2.2, lunge: 1.6, hits: [{ at: 0.06, shape: { k: 'rect', l: 5.8, w: 2 }, damage: 1.1, heavy: true, knockback: 3.2 }] }),
  heavy('wz_shout', 'Bekanntmachung', 14, 0.95, 6, { element: 'spirit', anim: 'roar', turn: 2, telegraph: { k: 'cone', r: 8, arc: 0.9 }, onActive: ({ w, a, aim }) => { for (const o of [-0.32, 0, 0.32]) shot(w, a, { look: 'sound_wave', element: 'spirit', dir: aim + o, speed: 10, dmg: 0.8, radius: 0.8, life: 1.3, pierce: 3, knockback: 1.4, status: [{ id: 'silence', dur: 1.2 }] }); } }),
  heavy('wz_toll', 'Glockenschlag', 7, 1.2, 8, { element: 'spirit', anim: 'castUp', aim: 'self', turn: 0, recover: 0.9, unblockable: true, telegraph: null, onActive: ({ w, a }) => { ringWave(w, a, { look: 'sound_ring', element: 'spirit', arm: 0.5, dmg: 0.95, radii: [1.4, 4.4, 7.4, 10.4], width: 1.5, delay: 0.4, heavy: true }); } }),
  heavy('wz_plaster', 'Der Putz fällt', 16, 0.8, 8, { anim: 'castGround', telegraph: null, recover: 0.6, onActive: ({ w, a }) => { const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'plaster', all, 3) : all; for (const h of hs) for (const [k, t] of [[0, 0.95], [0.8, 1.25]] as const) area(w, a, { x: h.x + h.vx * k, z: h.z + h.vz * k, shape: { k: 'circle', r: 1.8 }, look: 'rockfall', element: 'physical', arm: t, dmg: 0.85, heavy: true }); } }),
  heavy('wz_gather', '„Alle in den Keller!“', 99, 1.1, 22, { element: 'spirit', aim: 'self', anim: 'summon', turn: 0, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const h = aliveHeroes(w).length; callMinions(w, a, 'cellar_dweller', 1 + h, 2 + h, 4); } }),
  // Er ruft und hört nicht auf. Sind alle Helden still, hören die Blinden nur noch ihn.
  heavy('wz_proclaim', 'Die lange Bekanntmachung', 99, 1.2, 26, { element: 'spirit', aim: 'self', anim: 'channel', turn: 0, active: 6, recover: 0.8, telegraph: null, tags: ['heavy', 'mechanic'] }),
);
reg(Enemies, bossDef('town_crier', 'Wenzel, der Ausrufer', 'Schickt alle in den Keller', 'Er rief damals durch die Straßen, dass es im Keller sicher ist. Er wusste nicht, dass der Rat die Tür zuschließt.', 'Er sitzt auf der Treppe und hat die Glocke auf den Knien. Es ist ganz still.', {
  hp: 6500, power: 23, armor: 26, speed: 2.9, radius: 1.05, scale: 1.75, poise: 410, xp: 240, resist: { spirit: 0.3, shadow: 0.1, lightning: -0.2 }, abilities: ['wz_bell', 'wz_staff', 'wz_shout', 'wz_toll', 'wz_plaster', 'wz_gather', 'wz_proclaim'],
}));
Enemies.get('town_crier').boss!.phases = [0.55];
