/** Der Oberpriester: Taufbecken nehmen den Platz, dann brechen sie auf. Dazwischen läuft die Flut hinaus und wieder herein. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { addShield, area, callMinions, fan, ringWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import { call } from '../../sim/ai/midbosses/core';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { foe, heavy, midbossDef } from './kit';

export const basinsOf = (w: World, a: Actor): Zone[] => w.state.zones.filter((z) => z.ownerId === a.id && z.look === 'baptism_pool');
const wet = [{ id: 'wet' as const, dur: 5 }];
/** Wachen: allein eine, sonst je zwei Helden eine mehr */ const guards = (w: World) => (w.players.length > 2 ? 3 : w.players.length > 1 ? 2 : 1);

reg(Abilities,
  foe('hp_lances', 'Salzlanzen', 12, 0.8, 2.2, { element: 'ice', anim: 'cast', turn: 3, recover: 0.6, telegraph: null, onActive: ({ w, a, aim }) => fan(w, a, a.midboss!.phase > 1 ? 5 : 3, a.midboss!.phase > 1 ? 1.1 : 0.62, { look: 'water_bolt', element: 'ice', dir: aim, speed: 10, dmg: 0.75, life: 1.5, status: wet }) }),
  foe('hp_staff', 'Stabschlag', 2.8, 0.6, 3, { element: 'ice', anim: 'sweep', turn: 3, recover: 0.5, hits: [{ at: 0.02, shape: { k: 'cone', r: 3.3, arc: 2.2 }, damage: 0.9, knockback: 2.8, status: wet }] }),
  // Taufbecken: eines unter jedem Helden, eines daneben. Sie bleiben liegen, nässen und bremsen.
  heavy('hp_basins', 'Taufbecken', 13, 0.8, 9, { element: 'ice', anim: 'castGround', turn: 3, recover: 0.6, telegraph: null, onActive: ({ w, a }) => {
    const put = (x: number, z: number) => { if (navOf(w).fits(x, z, 0.6)) area(w, a, { x, z, shape: { k: 'circle', r: 2.1 }, look: 'baptism_pool', element: 'ice', arm: 1.05, life: 9, every: 0.8, dmg: 0.28, status: [...wet, { id: 'slow', dur: 0.9 }] }); };
    inTurn(a, 'basin', visibleHeroes(w, a), 3).forEach((h, i) => { put(h.x, h.z); if (i) return; const r = w.rng.range(0, Math.PI * 2); for (const s of a.midboss!.phase > 1 ? [0, 2.4] : [0]) put(h.x + Math.sin(r + s) * 4.6, h.z + Math.cos(r + s) * 4.6); });
  } }),
  // Danach bricht jedes Becken weiter auf, als es breit ist.
  heavy('hp_surge', 'Die Becken brechen auf', 20, 0.9, 7, { element: 'ice', anim: 'slam', aim: 'self', turn: 0, recover: 0.9, telegraph: null, onStart: ({ w, a }) => call({ w, a }, 'surge', 14), onActive: ({ w, a }) => {
    for (const z of basinsOf(w, a)) { z.mem.done = true; area(w, a, { x: z.x, z: z.z, shape: { k: 'circle', r: 3.3 }, look: 'baptism_burst', element: 'ice', arm: 0.95, dmg: 1.25, heavy: true, knockback: 2, status: wet }); } w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.4 });
  } }),
  // Ebbe und Flut: Ringe laufen hinaus, nach der Wendung kehren sie auch zurück.
  heavy('hp_tide', 'Ebbe und Flut', 10, 0.9, 10, { element: 'ice', anim: 'castUp', aim: 'self', turn: 0, recover: 0.9, telegraph: null, onActive: ({ w, a }) => {
    const o = { look: 'tide_ring', element: 'ice' as const, width: 1.5, delay: 0.55, dmg: 0.75, knockback: 0.8, status: wet }; ringWave(w, a, { ...o, arm: 0.85, radii: [1.6, 4.6, 7.6] }); if (a.midboss!.phase > 1) ringWave(w, a, { ...o, arm: 2.7, radii: [6.1, 3.1, 0.3] });
  } }),
  heavy('hp_guard', 'Tempelwache', 20, 1, 26, { element: 'ice', anim: 'summon', aim: 'self', turn: 0, recover: 0.6, telegraph: null, tags: ['summon', 'protect'], onActive: ({ w, a }) => { callMinions(w, a, 'drowned', guards(w), guards(w), 3); addShield(w, a, a.stats.maxHp * 0.06); } }),
);
reg(Enemies, midbossDef('high_priest', 'sanctum', 'Der Oberpriester', 'Hüter des Orakels', 'Er hat die Warnung des Orakels ausgelacht und ist mit der Tempelwache ertrunken, die er noch immer führt. Lock ihn von seinen Becken weg, denn sie brechen weiter auf, als sie breit sind.', 'caster', {
  hp: 4250, power: 26, armor: 8, speed: 2.9, radius: 0.7, poise: 220, keep: 4.5, resist: { ice: 0.4, lightning: -0.25 }, abilities: ['hp_lances', 'hp_staff', 'hp_basins', 'hp_surge', 'hp_tide', 'hp_guard'],
}));
