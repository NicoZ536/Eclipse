import { describe, expect, it } from 'vitest';
import { hero, item } from './meta.helpers';
import * as A from '../src/meta/actions';
import { ITEM_SLOT_TYPES } from '../src/data/items';
import { affixDef } from '../src/data/affixes';
import { findTrait } from '../src/data/traits';
import { forms, gain, outcomes, steps } from '../src/ui/panels/forge/gain';
import { anvilFront, anvilScene, hearthScene, potFrontScene, potScene } from '../src/ui/panels/forge/scene';
import { motif } from '../src/ui/panels/wares/draw';

const num = (s: string) => parseFloat(s.replace(/\./g, '').replace(',', '.'));
const digits = (s: string) => /,(\d+)/.exec(s)?.[1]!.length ?? 0;
describe('Schmiede', () => {
  it('nennt vor dem Schlag genau die Werte, die danach gelten', () => {
    const { p, c, act } = hero({ rich: true, level: 14, hub: 3 }), it = item({ slot: 'weapon', rarity: 'epic', itemLevel: 14 }); c.equipment.weapon = it;
    const said = steps(it), g = gain(p, c, it)!; expect(said.every((s) => s.from !== s.to || s.from === '0')).toBe(true); expect(g.damage).toBeGreaterThan(0);
    const was = A.statSheet(p, c), rows = said.map((s) => s.to); expect(act(A.upgradeItem(it.uid)).ok).toBe(true); steps(it).forEach((s, i) => expect(Math.abs(num(s.from) - num(rows[i]!)), s.label).toBeLessThanOrEqual(0.51 * 10 ** -Math.min(digits(s.from), digits(rows[i]!)))); // Nachkommastellen richten sich nach dem Abstand expect(A.statSheet(p, c)).not.toEqual(was);
  });
  it('rechnet den Gewinn auch für Stücke im Gepäck und schweigt bei fremder Klasse', () => {
    const { p, c } = hero({ level: 14 }), chest = item({ slot: 'chest', rarity: 'rare', itemLevel: 14 }); c.inventory.push(chest); expect(gain(p, c, chest)!.toughness).toBeGreaterThan(0); expect(c.equipment.chest?.uid).not.toBe(chest.uid);
    expect(gain(p, c, item({ slot: 'weapon', classId: 'shade' }))).toBeNull();
  });
  it('zeigt beim Umschmieden alles, was wirklich herauskommen kann', () => {
    for (const slot of ['weapon', 'chest', 'amulet'] as const) {
      const { c, act } = hero({ rich: true, level: 14, hub: 3 }), it = item({ slot, rarity: 'epic', itemLevel: 14 }); c.inventory.push(it); const own = it.affixes.length;
      for (let i = 0; i < 30; i++) {
        const can = outcomes(it, 0).map((o) => o.name), had = affixDef(it.affixes[0]!.stat).label; expect(act(A.rerollAffix(it.uid, 0)).ok).toBe(true); const now = affixDef(it.affixes[0]!.stat).label; expect(can).toContain(now); expect(can).not.toContain(had);
        const marks = outcomes(it, own).map((o) => o.name); expect(act(A.rerollTrait(it.uid, 0)).ok).toBe(true); expect(marks).toContain(findTrait(A.traitLines(it)[0]!.id)!.name);
      }
    }
  });
  it('kennt jede Form, die aus dem Rohling werden kann, samt Bild', () => {
    for (const cls of ['guardian', 'arcanist'] as const) for (const hub of [1, 3]) for (const slot of ITEM_SLOT_TYPES) {
      const { p, c, act } = hero({ cls, rich: true, level: 14, hub }), can = forms(p, c, slot); expect(can.length).toBeGreaterThan(0); for (const b of can) expect(motif(b.id), b.id).toBeTruthy();
      for (let i = 0; i < 12; i++) { c.inventory = []; expect(act(A.craftItem({ slot, rarity: 'rare' })).ok).toBe(true); expect(can.map((b) => b.id)).toContain(c.inventory[0]!.baseId); }
    }
  });
  it('zeichnet die Bühne fehlerfrei', () => { for (const f of [anvilFront, anvilScene, hearthScene, potFrontScene, potScene]) expect(f()).not.toMatch(/NaN|undefined/); });
});
