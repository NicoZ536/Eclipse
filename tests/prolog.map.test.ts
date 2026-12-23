import { describe, expect, it } from 'vitest';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, stampGates, walkMask } from '../src/sim/world/gen/validate';
import { BARS, PLACES, at, barIndex } from '../src/sim/world/gen/prolog_sites';
import type { MapSpec } from '../src/contracts/sim';

const spec: MapSpec = { regionId: 'woods', seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, scene: 'prolog' };
const map = generateLevel(spec), open = walkMask(map, 0.6), all = flood(open, map.w, map.spawn.x, map.spawn.z);
/** Erreichbares, wenn diese Sperren zu sind */
const shut = (...ids: string[]) => flood(stampGates(open.slice(), map, 0.45, map.gates.filter((_, i) => ids.includes(BARS[i]!.id))), map.w, map.spawn.x, map.spawn.z);
const seen = (m: Uint8Array, id: string) => { const p = PLACES.find((q) => q.id === id)!, q = at(p.u, p.v); return reached(m, map.w, q.x, q.z, 2); };

describe('Die alte Straße', () => {
  it('ist immer gleich, unabhängig vom Startwert', () => { const b = generateLevel({ ...spec, seed: 99 }); expect(b.solid).toEqual(map.solid); expect(b.props).toEqual(map.props); expect(b.interactables).toEqual(map.interactables); });
  it('alle zwölf Orte und Dinge sind zu erreichen', () => {
    for (const p of PLACES) expect(seen(all, p.id), p.name).toBe(true);
    for (const i of map.interactables) expect(reached(all, map.w, i.x, i.z, i.radius + 0.9), `${i.kind} ${Math.round(i.x)}/${Math.round(i.z)}`).toBe(true);
  });
  it('jede Sperre schließt die Straße ganz ab', () => {
    for (const [id, before, after] of [['stack', 'road', 'cart'], ['gorge', 'gorge', 'hollow'], ['hollow', 'hollow', 'bridge'], ['bridge', 'bridge', 'inn'], ['yardIn', 'inn', 'yard'], ['yardOut', 'yard', 'shrine'], ['windfall', 'windfall', 'cross'], ['blockIn', 'cross', 'block']] as const) { const m = shut(id); expect(seen(m, before), `${id}: ${before}`).toBe(true); expect(seen(m, after), `${id}: ${after}`).toBe(false); }
  });
  it('Baum und Wegkreuz fallen neben den Weg und sperren niemanden ein', () => { expect(seen(shut('trunk', 'cross'), 'block')).toBe(true); expect(map.gates[barIndex('trunk')]!.closed).toBe(false); });
  it('der Startplatz ist frei und blickt die Straße hinauf', () => { const s = map.spawn; for (const p of map.props) if (p.collide) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(2.4); expect(Math.sin(s.facing)).toBeLessThan(-0.6); expect(Math.cos(s.facing)).toBeLessThan(-0.6); });
});
