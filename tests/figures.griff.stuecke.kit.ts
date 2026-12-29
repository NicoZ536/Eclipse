/**
 * Jedes Waffen- und Nebenhandstück mit eigener Gestalt an seiner Klasse, am echten Modell, in jeder Bewegung und mit jeder Fähigkeit. Die Nebenhand trägt reihum jede Waffenart der Klasse.
 * In acht Dateien, damit sie nebeneinander laufen.
 */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CLASS_WEAPONS, type ClassId, type WeaponType } from '../src/contracts/ids';
import { ITEM_BASES } from '../src/data/items';
import { MOVES, abilitiesOf, faults } from './figures.griff.kit';

/** Schläge einer Waffenart, ohne die Fähigkeiten der Klasse: Die sind mit der ersten Waffenart schon gemessen */
const strikesOf = (id: ClassId, weapon: WeaponType) => abilitiesOf(id, weapon).filter((t) => t.act!.startsWith(weapon));

export const testPieces = (id: ClassId, part: number, parts: number) => describe(`Eigene Waffen und Nebenhände sitzen in der Hand: ${id}, Teil ${part + 1} von ${parts}`, () => {
  const kinds = CLASS_WEAPONS[id], own = (slot: string) => ITEM_BASES.filter((b) => b.slot === slot && (!b.classId || b.classId === id));
  const all = [
    ...own('weapon').filter((b) => kinds.includes(b.weapon as WeaponType)).map((b) => ({ b, slot: 'weapon', weapon: b.weapon as WeaponType, tasks: [...MOVES, ...abilitiesOf(id, b.weapon!)] })),
    ...own('offhand').flatMap((b) => kinds.map((weapon, n) => ({ b, slot: 'offhand', weapon, tasks: [...MOVES, ...(n ? strikesOf(id, weapon) : abilitiesOf(id, weapon))] }))),
  ];
  it('kennt die Stücke', () => { expect(all.length).toBeGreaterThan(100); });
  it.each(all.filter((_, i) => i % parts === part).map((e) => [`${e.b.id} mit ${e.weapon}`, e] as const))('%s', (_name, { b, slot, weapon, tasks }) => {
    expect(faults({ id, look: { weapon, armorTier: 3, weaponTier: 3, tint: '#5a3fa0', gear: { [slot]: b.id } } }, tasks)).toEqual([]);
  });
});
