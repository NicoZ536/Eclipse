import { expect, it } from 'vitest';
import { BagWatch } from '../src/ui/hud/logic';
import { BAG_LIMIT } from '../src/meta/actions';
it('Übervolles Gepäck: meldet sich auch, wenn zwei Funde zugleich über die Grenze führen, und nur einmal je Lauf', () => {
  const b = new BagWatch(); expect(b.due('a', BAG_LIMIT)).toBe(false); expect(b.due('a', BAG_LIMIT + 2)).toBe(true); expect(b.due('a', BAG_LIMIT + 3)).toBe(false); expect(b.due('b', BAG_LIMIT + 3)).toBe(true);
});
