import { describe, expect, it } from 'vitest';
import { hero, item } from './meta.helpers';
import * as A from '../src/meta/actions';
import { ATTRIBUTE_IDS } from '../src/contracts/meta';
import type { ClassId } from '../src/contracts/ids';
import { heights, PARTS, pointGain } from '../src/ui/panels/hero/pillars';
import { figureOf, hasFigure } from '../src/ui/panels/hero/figures';
import { pathTo, specTrees, toNextRow } from '../src/ui/panels/hero/tree';

const CLASSES: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];
describe('Werte als Säulen', () => {
  it('nennt vorher genau die Werte, die nach dem Vergeben gelten', () => {
    for (const cls of CLASSES) for (const id of ATTRIBUTE_IDS) for (const n of [1, 5]) {
      const { p, c, act } = hero({ cls, level: 12 }), said = pointGain(p, c, id, n), own = c.attributes[id]; expect(c.attributes[id]).toBe(own);
      expect(act(A.spendAttribute(id, n)).ok).toBe(true); const now = new Map(A.statSheet(p, c).flatMap((g) => g.rows).map((r) => [r.id, r.text])); for (const s of said) expect(now.get(s.id), `${cls} ${id} ${s.id}`).toBe(s.to); if (n === 5) expect(said.length, `${cls} ${id}`).toBeGreaterThan(0);
    }
  });
  it('misst die Höhe an der stärksten Säule und trennt Eigenes von Ausrüstung', () => {
    const { c, act } = hero({ level: 12 }), bare = heights(c); expect(Math.max(...ATTRIBUTE_IDS.map((a) => bare[a].own + bare[a].gear))).toBeCloseTo(100); act(A.spendAttribute('dexterity', 5)); expect(heights(c).dexterity.own).toBeGreaterThan(bare.dexterity.own);
    const ring = item({ slot: 'ring', rarity: 'epic' }); ring.affixes = [{ stat: 'vitality', value: 9 }]; c.equipment.ring1 = ring; const h = heights(c).vitality; expect(h.gear).toBeGreaterThan(0); expect(h.total).toBe(c.attributes.vitality + 9);
  });
  it('zeichnet jedes Teil fehlerfrei', () => { for (const f of Object.values(PARTS)) expect(f()).not.toMatch(/NaN|undefined/); });
});
describe('Sternbilder', () => {
  it('hat für jede Spezialisierung eine eigene Figur', () => {
    const all = CLASSES.flatMap(specTrees).map((t) => t.spec.id); expect(all).toHaveLength(12); for (const id of all) { expect(hasFigure(id), id).toBe(true); expect(figureOf(id)).not.toMatch(/NaN/); } expect(new Set(all.map(figureOf)).size).toBe(12);
  });
  it('sagt, wie viele Punkte bis zur nächsten Reihe fehlen, und kennt den Weg zu einem Stern', () => {
    const { c, act } = hero({ level: 20 }), tree = specTrees('guardian')[0]!, first = tree.talents[0]!, need = toNextRow(c, tree)!; expect(need).toBe(tree.gates[1]); expect(act(A.learnTalent(first.id)).ok).toBe(true); expect(toNextRow(c, tree)).toBe(need - 1);
    const key = tree.talents.find((t) => t.kind === 'keystone')!, way = pathTo(tree, key.id); expect(way.has(key.id)).toBe(true); for (const id of way) for (const r of tree.talents.find((t) => t.id === id)!.requires) expect(way.has(r)).toBe(true); expect(way.size).toBeGreaterThan(2);
  });
});
