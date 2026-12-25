/** Versunkenes Heiligtum, Rückweg des Nebelmeers: In der Kartenkammer der Priester. Wasserrinnen im Boden zeichnen die Strömungen des Meeres nach. */
import { sdCircle, sdEllipse } from '../canvas';
import { F, G, bits, fillAll, hall, hem, join, lay, mass, oval, rect, round, thaw, yonder, type Bit, type Place, type Shape } from './sanctum_own';

type Marks = [number, number] | undefined;
/** Gefliester Saal mit Rinnen; `streams` = [x, z, Breite, Tiefe, Drehung] */
const chamber = (name: string, form: Shape, mark: Marks, streams: [number, number, number, number, number?][], list: Bit[]) => hall(name, form, G.tile, { rough: 0.5, mark, shape: (x) => { for (const [px, pz, w, d, turn] of streams) lay(x, oval(w, d, turn ?? 0, px, pz), G.shallow, 0.4); }, dress: (x) => { bits(x, list); hem(x, 1, 3.8, ['pillar_broken', 'urn', null, 'pillar', 'candles', 'book_pile'], { keep: 0.7, scale: 0.9 }); } });
export const charts: Place = {
  green: 0.15, way: { main: G.tile, inner: G.stone, half: 3.3, rough: 0.5, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('pillar', side * (half + 0.5), 0, 0, { inSolid: true, scale: 0.9 }); else if (i % 5 === 1 && side > 0) s.put('lantern', half, 0); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 17, 47) > 0.55 ? F.wall : F.water)); mass(c, sdEllipse(70, 128, 34, 10, 0.1), { x: 70, z: 128 }, 40, F.water, 2); mass(c, sdCircle(96, 30, 18), { x: 96, z: 30 }, 22, F.water, 2); },
  rooms: {
    S: hall('Die Treppe der Lotsenpriester', oval(10, 9), G.stone, { rough: 0.8, dress: (x) => { bits(x, [['statue', -4.6, -6, 0.3, 0.9], ['lantern', 5, -5], ['urn', 7.4, -1], ['mooring', -7.6, 1]]); } }),
    A: chamber('Der Saal der steigenden Rinnen', oval(13.6, 12, 0.2), [-4, -6.6], [[2, 2, 9, 2, 0.6], [-1, 4, 7, 1.6, -0.5]], [['archive_shelf', 6, -9.4, -0.3], ['lectern', 9.6, -3, -0.8], ['book_pile', -10, -2, 0.4], ['statue_broken', -9, 6]]),
    B: chamber('Der Gang der Gezeitenräder', round(10), undefined, [[0, 0, 8, 1.8, 0.8]], [['gearwork', -5, -6.4, 0.2], ['gearwork', 4.6, -6.6, -0.3, 0.8], ['urn', 7.6, 2]]),
    K: chamber('Das vergessene Lesepult', round(8), undefined, [], [['lectern', 0, -4.6], ['book_pile', 3, -4, 0.3], ['candles', -3, -4]]),
    C: chamber('Der Saal der vier Pulte', join(oval(12, 13), round(7, 6, -4)), [4, -7.4], [[-3, 3, 6, 1.6, 0.3]], [['obelisk', -7, -9, 0, 1.1], ['archive_shelf', -11, 0, 1.5], ['pillar', 10.8, 0], ['candles', 8, 6]]),
    E: chamber('Die Karte im Boden', oval(14, 13, -0.2), [-3, -8], [[0, 1, 6.6, 6, 0.3]], [['statue', 6, -10, -0.2, 1.1], ['archive_shelf', -10, -5, 0.8], ['lectern', 11, -1, -1.4], ['pillar', -11.6, 3], ['urn', 9.6, 7]]),
  },
  end(c) { yonder(c, [['statue', 70, 126, 0, 1.6], ['pillar', 80, 130, 0, 1.4], ['obelisk', 96, 32, 0, 1.6], ['pillar_broken', 88, 26, 0.6, 1.4]]); thaw(c); },
};
