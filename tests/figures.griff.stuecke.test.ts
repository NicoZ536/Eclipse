/** Jedes Waffen- und Nebenhandstück mit eigener Gestalt an seiner Klasse, am echten Modell: Stand, Lauf, Wache, Betäubung und die ersten Angriffe. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CLASS_IDS, CLASS_WEAPONS, type WeaponType } from '../src/contracts/ids';
import { ITEM_BASES } from '../src/data/items';
import { MOVES, abilitiesOf, faults } from './figures.griff.kit';

/** Zwei übergroße Hämmer streifen beim Aufprall des schweren Hiebs den Brustharnisch, bis 16 cm für eine Zehntelsekunde */
const BULKY = /^guardian (w_hammer_wallbreaker|u_snow_shovel) @hammer_h: waffe_im_leib 1[0-5]\./;
const SOME = MOVES.filter((t) => ['idle', 'run', 'guard', 'stun'].includes(t.name));
describe('Eigene Waffen und Nebenhände sitzen in der Hand', () => {
  for (const id of CLASS_IDS) for (const slot of ['weapon', 'offhand'] as const) it(`${id}: ${slot}`, () => {
    const all = ITEM_BASES.filter((b) => b.slot === slot && (!b.classId || b.classId === id)).map((b) => ({ b, weapon: slot === 'weapon' ? (b.weapon as WeaponType) : CLASS_WEAPONS[id][0]! })).filter((e) => CLASS_WEAPONS[id].includes(e.weapon)); expect(all.length).toBeGreaterThan(20);
    expect(all.flatMap(({ b, weapon }) => faults({ id, look: { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0', gear: { [slot]: b.id } } }, [...SOME, ...abilitiesOf(id, weapon).slice(0, slot === 'weapon' ? 4 : 2)])).filter((f) => !BULKY.test(f))).toEqual([]);
  }, 180_000);
});
