/** Getragenes aus Modelldateien: Das Gepäckzeichen zeigt weiter Rumpf oder Hand, und die Form der Datei liegt an der Stelle des Bauplans. */
import { describe, expect, it } from 'vitest';
import { ITEM_BASES } from '../src/data/items';
import { trace, traceSolids, type Shape } from '../src/ui/icons/trace';

const key = (l: readonly Shape[]) => l.map((s) => `${s.m} ${s.pts.map((p) => p.map((v) => v.toFixed(4)).join()).join(' ')}`).sort();
describe('Zeichen getragener Stücke', () => {
  for (const slot of ['chest', 'gloves'] as const) it(slot, () => {
    let seen = 0;
    for (const b of ITEM_BASES) {
      const look = b.slot === slot ? b.look?.() : undefined; if (!look) continue; seen++;
      const plain = trace(look), dressed = trace(look, undefined, 1, traceSolids(look.main, 0, 1));
      expect(dressed.list.length, b.id).toBeGreaterThanOrEqual(plain.list.length); // Zier von Einzelstücken steht nur in `main`
      if (!b.unique) { const gap = plain.box.map((v, i) => Math.abs(v - dressed.box[i]!)); expect(Math.max(...gap), b.id).toBeLessThan(0.02); }
      const own = key(plain.list), same = key(dressed.list).filter((k) => own.includes(k)); expect(same.length, b.id).toBeGreaterThan(0); // Rumpf und Hand unverändert
    }
    expect(seen).toBeGreaterThan(50);
  });
});
