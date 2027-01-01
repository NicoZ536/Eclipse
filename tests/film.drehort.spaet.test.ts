/** Im ausgelieferten Spiel hat die Seite keinen Kartenbau: Ein Film in einem eigenen Gebiet holt ihn erst und wartet darauf. */
import { afterAll, afterEach, expect, it } from 'vitest';
import { LANDS } from '../src/data/lands';
import { landMap, landReady } from '../src/pack/motion/landspot';
import { generateLevel } from '../src/sim/world/generator';
import { setMaker } from '../src/sim/world/maker';
import { clear, handLand, pack, put, region } from './pack.story.kit';

const p = pack(); afterEach(() => clear(p)); afterAll(() => setMaker(generateLevel, () => true));
it('bestellt die Karte und ist bereit, sobald der Kartenbau da ist', () => {
  put(p, 'regions', { own: { x_hain: region({ hand: handLand({ boss: true }), boss: 'fallen_guardian' }) }, changed: {} }); const land = LANDS.get('x_hain')!, asked: string[] = [], ready = () => landReady(land, undefined, (s) => asked.push(`${s.regionId}/${s.seed}`));
  setMaker(() => { throw new Error('fehlt'); }, () => false); expect(ready()).toBe(false); expect(ready()).toBe(false); expect(asked).toEqual(['x_hain/7', 'x_hain/7']);
  setMaker(generateLevel, () => true); expect(ready()).toBe(true); const map = landMap(land); expect(map.rooms).toHaveLength(4); expect(asked).toHaveLength(2);
  /* Was schon gebaut ist, braucht ihn nicht noch einmal */ setMaker(() => { throw new Error('fehlt'); }, () => false); expect(ready()).toBe(true); expect(landMap(land)).toBe(map);
});
