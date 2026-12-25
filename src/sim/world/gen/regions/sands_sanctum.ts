/** Versunkenes Heiligtum, Rückweg aus der Wüste: Am Strand der leeren Muscheln. Ein ausgetrocknetes Becken, am Ufer Berge aus Muschelschalen. */
import { sdCircle, sdEllipse } from '../canvas';
import { F, G, bits, fillAll, hall, hem, join, lay, mass, oval, rect, round, thaw, yonder, type Bit, type Place, type Shape } from './sanctum_own';

type Marks = [number, number] | undefined;
/** Sandbank mit flachen Pfützen; `pools` = [x, z, Breite, Tiefe, Drehung] */
const bank = (name: string, form: Shape, mark: Marks, pools: [number, number, number, number, number?][], list: Bit[]) => hall(name, form, G.sand, { rough: 1.6, mark, shape: (x) => { for (const [px, pz, w, d, turn] of pools) lay(x, oval(w, d, turn ?? 0, px, pz), G.shallow, 1.2); }, dress: (x) => { bits(x, list); hem(x, 1, 3.6, ['shells', 'rock', null, 'coral', 'shells', 'driftwood'], { keep: 0.75, scale: 0.9 }); } });
export const polishing: Place = {
  green: 0.3, way: { main: G.sand, inner: G.stone, half: 3.4, rough: 1.4, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('shells', side * (half + 0.5), 0, 0, { inSolid: true }); else if (i % 5 === 1 && side > 0) s.put('lantern', half, 0); else if (i % 5 === 3) s.put('reeds', side * (half + 0.6), 0, 0, { inSolid: true }); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 15, 71) > 0.6 ? F.cliff : F.water)); mass(c, sdEllipse(112, 78, 26, 13, -0.2), { x: 112, z: 78 }, 32, F.water, 2); mass(c, sdCircle(22, 14, 16), { x: 22, z: 14 }, 20, F.cliff, 2); },
  rooms: {
    S: hall('Die Muschelsammler am Ufer', oval(10, 9), G.sand, { rough: 1.2, dress: (x) => { bits(x, [['sail_tent', -4.6, -5, 0.3, 0.9], ['net_rack', 4, -6, -0.2], ['lantern', 7.4, -1], ['shells', -7.6, 1, 0.4, 1.2]]); } }),
    A: bank('Die Bank der steigenden Flut', oval(14, 11.6, 0.2), [-4, -6.4], [[2, 2, 8, 5, 0.3]], [['giant_clam', 7, -7.6, -0.3], ['shells', -10.6, -3, 0.4, 1.4], ['boat_wreck', 10.6, 2, -0.6, 0.8], ['reeds', -8, 7]]),
    K: bank('Das Nest der Krebse', round(8), undefined, [[2, 2, 3, 2.4, 0]], [['shells', -3.4, -4.4, 0.2, 1.3], ['driftwood', 3.6, -4.6, 0.4]]),
    B: bank('Der Weg aus Schalen', rect(10, 8.6, 0.3, 4), undefined, [[-4, 3, 3.4, 2, 0.4]], [['shells', -5, -5.6, 0, 1.5], ['shells', 4.6, -6, 0.8, 1.2], ['mast', 8, 0, 0, 0.9]]),
    C: bank('Der Strudel im Sand', join(oval(12, 13), round(7, 6, -4)), [4, -7.6], [[0, 1, 7, 6, 0.4]], [['giant_clam', -7, -8, 0.4], ['coral', -10.6, 0, 0, 1.3], ['obelisk', 11.4, -4, 0, 0.9], ['shells', 8, 7, 0.4, 1.2]]),
    E: bank('Die letzte volle Muschelbank', oval(13.4, 12, -0.3), [-3, -7], [[5, 4, 4.4, 3, 0.2], [-7, 5, 3, 2, 0.6]], [['giant_clam', 5.6, -9, -0.2, 1.1], ['shells', -9.4, -4.6, 0.3, 1.6], ['shells', 10.6, -1, 0.9, 1.4], ['boat', -10.6, 2, 0.9]]),
  },
  end(c) { yonder(c, [['giant_clam', 104, 74, 0, 1.6], ['mast', 122, 80, 0, 1.5], ['ship_rib', 112, 82, 0.6, 1.2], ['obelisk', 24, 18, 0, 1.6]]); thaw(c); },
};
