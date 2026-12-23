/** Truhe, Brunnen, Hebel, Schrein, Feuer und Versteck der ersten Mission. `regions: []` hält sie aus gewürfelten Karten heraus. */
import type { Actor, Interactable } from '../../../contracts/sim';
import type { World } from '../../World';
import { foundWeapon } from '../../../data/prolog/reward';
import { dropResource, offerBoons } from '../api';
import { addEvent } from '../events/registry';
import { reviveActor } from '../../combat/downed';
import { bar, flowOf } from './flow';

const thing = (id: string, name: string, use: (w: World, i: Interactable, by: Actor) => void) => addEvent({ id, name, room: 'event', weight: 0, regions: [], place() {}, use });
/** Volles Leben und volle Tränke für beide */
export function restore(w: World, potions = true) {
  for (const h of w.heroes) { if (h.dead) continue; if (h.downed) reviveActor(w, h, 0, 1); w.heal(null, h, h.stats.maxHp); h.energy = h.stats.maxEnergy; h.stamina = h.stats.maxStamina; if (potions && h.kind === 'player') h.potions = Math.max(h.potions, h.setup?.potions ?? 3); }
}
/** Legt die gefundene Waffe vor die Truhe. */
export function dropWeapon(w: World, by: Actor, x: number, z: number) { const p = w.freeSpot(x, z, 0.3, by); w.spawnPickup({ kind: 'item', item: foundWeapon(by.setup!.classId), ownerId: by.id, amount: 1, x: p.x, z: p.z }); }

thing('prolog_chest', 'Truhe', (w, i, by) => {
  i.state = 2; w.emit({ type: 'fx', fx: 'chest_open', x: i.x, z: i.z, r: 1.8, element: 'arcane' }); const f = flowOf(w);
  if (f?.again) { dropResource(w, by.id, 'gold', 15, i.x + 1, i.z + 1); return; } dropWeapon(w, by, i.x + 0.9, i.z + 0.9);
});
thing('prolog_well', 'Brunnen', (w, i) => { i.state = 2; restore(w); w.emit({ type: 'fx', fx: 'rest', x: i.x, z: i.z, r: 3, element: 'ice' }); });
thing('prolog_lever', 'Hebel', (w, i) => { i.state = 2; bar(w, 'yardIn', false); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.2 }); });
/** Der erste Segen soll auf den ersten Blick verständlich sein. */ export const FIRST_BOONS = ['b_ember_touch', 'b_honed_dark', 'b_long_breath'];
thing('prolog_shrine', 'Sonnenschrein', (w, i, by) => { i.state = 2; w.emit({ type: 'fx', fx: 'shrine_bless', x: i.x, z: i.z, r: 4, element: 'spirit' }); offerBoons(w, by.id, { title: 'Der Schrein gibt dir Kraft', text: 'Wähle einen Segen. Er wirkt, bis diese Nacht vorbei ist.', list: FIRST_BOONS }); });
thing('prolog_fire', 'Lagerfeuer', (w, i) => { i.state = 2; restore(w); w.emit({ type: 'fx', fx: 'rest', x: i.x, z: i.z, r: 5, element: 'fire' }); });
thing('prolog_cache', 'Versteck', (w, i, by) => { i.state = 2; w.emit({ type: 'fx', fx: 'chest_open', x: i.x, z: i.z, r: 1.4, element: 'arcane' }); dropResource(w, by.id, 'gold', 60, i.x + 0.8, i.z + 0.8); dropResource(w, by.id, 'moonwood', 4, i.x + 0.8, i.z + 0.8); });
