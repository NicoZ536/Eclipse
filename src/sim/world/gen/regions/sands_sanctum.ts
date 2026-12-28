/** Versunkenes Heiligtum, Rückweg aus der Wüste: Am Strand der leeren Muscheln. Ein ausgetrocknetes Becken, am Ufer Berge aus Muschelschalen. */
import { sdCircle, sdEllipse } from '../canvas';
import { F, G, fillAll, hem, join, mass, oval, rect, round, thaw, yard, yonder, type Place, type Shape } from './sanctum_own';

/** Sandbank mit flachen Pfützen */
const bank = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.sand, soil, list, { rough: 1.6, mark, dress: (x) => hem(x, 1, 4, ['shells', 'rock', null, 'coral', 'shells', 'driftwood'], { keep: 0.7, scale: 0.9 }) });
export const polishing: Place = {
  green: 0.3, way: { main: G.sand, inner: G.stone, half: 3.4, rough: 1.4, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('shells', side * (half + 0.5), 0, 0, { inSolid: true }); else if (i % 5 === 1 && side > 0) s.put('lantern', half, 0); else if (i % 5 === 3) s.put('reeds', side * (half + 0.6), 0, 0, { inSolid: true }); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 15, 71) > 0.6 ? F.cliff : F.water)); mass(c, sdEllipse(112, 78, 26, 13, -0.2), { x: 112, z: 78 }, 32, F.water, 2); mass(c, sdCircle(22, 14, 16), { x: 22, z: 14 }, 20, F.cliff, 2); },
  rooms: {
    S: yard('Die Muschelsammler am Ufer', oval(11, 10), G.sand, 'So 7 -1 3 3|Wo -4 5 3 1.8', '@camp -4 5.6|net_rack 4 6 -.2|@clams 7 2.4|shells -7 0 .4 1.2|sacks -6.4 2|boat 7 -1.4 .5', { rough: 1.2 }),
    A: bank('Die Bank der steigenden Flut', oval(14, 12, 0.2), [-1, 5], 'So 6 -3 5 3|So -8 1 3 2', '@clams 5 6|shells -7 5 .4 1.4|@wreck 8 0|~reeds -8 1|driftwood -5 -4 .6|giant_clam 5 -4 0 1.2'),
    K: bank('Das Nest der Krebse', round(9), undefined, 'So 0 -3 3 2', 'shells -3 5 .2 1.4|driftwood 3 5.4 .4|giant_clam 5.4 2 -.3 1.1|rock_large -6 1 0 .7'),
    B: bank('Der Weg aus Schalen', rect(11, 9.6, 0.3, 4), undefined, 'So -6 -1 3 2.4', '@clams -4 6|shells 3 6 .8 1.4|shells 5.4 4.6 0 1.6|mast 7 2 0 .9|@reef -7 1.4|sacks 6 -1'),
    C: bank('Der Strudel im Sand', join(oval(12, 13), round(7, 6, -4)), [2, 5], 'Sr 0 0 8.4 5.4', '@clams -5 6|obelisk 6.4 6 0 1.1|coral -8.4 1 0 1.5|shells 7 1 .4 1.3|@reef 8 -3'),
    E: bank('Die letzte volle Muschelbank', oval(13.6, 12.4, -0.3), [-2, 5], 'Bo 7.4 0 3 3|So -7 -2 3 2.4', '@clams 3.4 7|giant_clam -7 5 .3 1.5|~giant_clam 7.4 0 -.3 1.6|shells -6 1 .3 1.6|boat -7 -2 .9|shells 5 4 .9 1.4'),
  },
  end(c) { yonder(c, [['giant_clam', 104, 74, 0, 1.6], ['mast', 122, 80, 0, 1.5], ['ship_rib', 112, 82, 0.6, 1.2], ['obelisk', 24, 18, 0, 1.6]]); thaw(c); },
};
