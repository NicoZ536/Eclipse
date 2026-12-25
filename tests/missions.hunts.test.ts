/** Die Schauplätze der Jagden: jeder Raum einmalig, gleiche Karte bei gleichem Startwert, nichts steckt ineinander, ein eigener Höhepunkt je Zettel. */
import { describe, expect, it } from 'vitest';
import { CAPTAIN_IDS } from '../src/contracts/ids';
import { HUNTS } from '../src/sim/world/gen/sections/hunts';
import { generateLevel } from '../src/sim/world/generator';
import { Moments } from '../src/sim/world/quests/moments';
import { MISSIONS, specOf } from './missions.rules';
import { clashes, tell, thingsOf } from './overlap.kit';

const own = MISSIONS.filter((m) => m.chapter === 'hunts'), all = own.map((m) => [m.id, m] as const);
it('zwölf Zettel, zwölf Abschnitte, zwölf Höhepunkte', () => { expect(own).toHaveLength(CAPTAIN_IDS.length + 1); expect(HUNTS).toHaveLength(own.length); expect(own.filter((m) => !Moments.find(m.id)).map((m) => m.id)).toEqual([]); });
it('jeder Raum kommt in allen Jagden und in den Aufträgen ihrer Gebiete nur einmal vor', () => { const names = own.flatMap((m) => generateLevel(specOf(m, 9)).rooms.map((r) => r.name)); expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]); });
describe('Karten', () => {
  it.each(all)('%s: gleicher Startwert, gleiche Karte; anderer Startwert, gleicher Umriss', (_id, m) => {
    const a = generateLevel(specOf(m, 3)), b = generateLevel(specOf(m, 3)), c = generateLevel(specOf(m, 4)); expect(JSON.stringify(a.props)).toBe(JSON.stringify(b.props));
    let both = 0, any = 0; for (let i = 0; i < a.solid.length; i++) { const u = !a.solid[i], v = !c.solid[i]; if (u && v) both++; if (u || v) any++; } expect(both / any).toBeGreaterThan(0.7); expect(a.props.filter((q) => !q.hidden).length).toBeGreaterThan(20);
  });
  it.each(all)('%s: nichts steckt ineinander, gemessen am gezeichneten Modell', (_id, m) => { const bad: string[] = []; for (const seed of [3, 5, 9, 17]) { const map = generateLevel(specOf(m, seed)); for (const q of clashes(thingsOf(map).things)) bad.push(`${seed}: ${tell(map, q)}`); } expect(bad).toEqual([]); });
});
