import { expect, test } from 'vitest';
import { Abilities } from '../src/sim/registry';
import applier, { cardOf } from '../src/pack/sim/forge/abilities';
import { shape } from '../src/pack/shape/abilities';
import { castSums, mount } from './forge.kit';

/** Angepasste Fassung gegen Original, Schritt für Schritt über Prüfsummen. Zwei Dateien teilen sich die Fähigkeiten, damit sie nebeneinander rechnen. */
test('Fähigkeiten, Hälfte 1: jede angepasste Fassung beginnt mit genau demselben Verhalten', () => {
  const ids = Abilities.ids().filter((_, i) => i % 2 === 0), before = new Map(ids.map((id) => [id, castSums(id).join()])), on = mount(applier);
  on.set(shape.check(JSON.parse(JSON.stringify({ made: {}, changed: Object.fromEntries(ids.map((id) => [id, cardOf(Abilities.get(id))])) }))), null);
  try { expect(ids.length).toBeGreaterThan(290); expect(ids.filter((id) => castSums(id).join() !== before.get(id))).toEqual([]); } finally { on.set(shape.empty(), null); }
}, 120_000);
