/** Eingesteckte Aufzeichnungen sind weg: für den Finder sofort, für die anderen erst, wenn auch sie gelesen haben. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { loreOf } from '../src/data/lore';
import { World } from '../src/sim/World';
import { nearestInteractable, use } from '../src/sim/world/interactables';
import { takenBy } from '../src/sim/world/taken';
import { setupFor } from './helpers';

const spec = { seed: 4711, regionId: 'woods', difficulty: 'wanderer' } as ConstructorParameters<typeof World>[0];
const world = (...known: string[][]) => { const w = new World(spec), players = known.map((story, n) => w.addPlayer({ ...setupFor(n ? 'shade' : 'guardian'), story })); w.step(); return { w, players, spots: w.state.interactables.filter((i) => i.kind === 'lore') }; };

describe('Aufzeichnungen', () => {
  it('Einstecken nimmt genau diese weg, nicht die übrigen', () => {
    const { w, players: [p], spots } = world([]), seen = spots.filter((i) => !takenBy(i, p!.id)); expect(seen.length).toBe(Math.min(spots.length, loreOf(spec.regionId).length));
    const i = seen[0]!; expect(nearestInteractable([i], i.x, i.z, p!.id)).toBe(i); use(w, i, p!);
    expect(takenBy(i, p!.id)).toBe(true); expect(i.state).toBe(2); expect(nearestInteractable([i], i.x, i.z, p!.id)).toBeNull(); expect(seen.slice(1).every((o) => !takenBy(o, p!.id) && o.state === 0)).toBe(true);
  });
  it('zu zweit bleibt sie für den anderen liegen, bis auch er gelesen hat', () => {
    const { w, players: [a, b], spots: [i] } = world([], []); use(w, i!, a!); expect([takenBy(i!, a!.id), takenBy(i!, b!.id), i!.state]).toEqual([true, false, 0]); expect(nearestInteractable([i!], i!.x, i!.z, b!.id)).toBe(i);
    use(w, i!, b!); expect([takenBy(i!, b!.id), i!.state]).toEqual([true, 2]);
  });
  it('wer im Gebiet alles gelesen hat, findet leere Plätze', () => {
    const all = loreOf(spec.regionId).map((l) => `lore_${l.id}`), one = world(all); expect(one.spots.every((i) => takenBy(i, one.players[0]!.id) && i.state === 2)).toBe(true);
    const last = world(all.slice(1)); expect(last.spots.filter((i) => !takenBy(i, last.players[0]!.id))).toHaveLength(1);
  });
});
