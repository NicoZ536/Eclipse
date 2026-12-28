/** Versunkenes Heiligtum, Rückweg des Nebelmeers: In der Kartenkammer der Priester. Wasserrinnen im Boden zeichnen die Strömungen des Meeres nach. */
import { sdCircle, sdEllipse } from '../canvas';
import { F, G, fillAll, hem, join, mass, oval, round, thaw, yard, yonder, type Place, type Shape } from './sanctum_own';

/** Gefliester Saal; Rinnen (`S`) zeichnen Strömungen nach, Becken sind Häfen */
const chamber = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.tile, soil, list, { rough: 0.5, mark, dress: (x) => hem(x, 1, 4.6, ['pillar_broken', 'urn', null, 'pillar', 'candles'], { keep: 0.6, scale: 0.9 }) });
export const charts: Place = {
  green: 0.15, way: { main: G.tile, inner: G.stone, half: 3.3, rough: 0.5, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('pillar', side * (half + 0.5), 0, 0, { inSolid: true, scale: 0.9 }); else if (i % 5 === 1 && side > 0) s.put('lantern', half, 0); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 17, 47) > 0.55 ? F.wall : F.water)); mass(c, sdEllipse(70, 128, 34, 10, 0.1), { x: 70, z: 128 }, 40, F.water, 2); mass(c, sdCircle(96, 30, 18), { x: 96, z: 30 }, 22, F.water, 2); },
  rooms: {
    S: yard('Die Treppe der Lotsenpriester', oval(11, 10), G.stone, 'T 0 0 6 4|Bo 7 0 2.7 2.7', 'stairs 0 7 0 1.3|statue -4.4 6 .1 1.3|statue 4.4 6 -.1 1.3|~boat 7 0 .3 .9|mooring -7 0|lantern -3 4.6', { rough: 0.8 }),
    A: chamber('Der Saal der steigenden Rinnen', oval(13.6, 12.4, 0.2), [-1, 5], 'S 0 -4.6 11 1.2|S 7.6 0 1.2 6|Po 0 0 3', '@books 5.4 6.6|@books -6 6|lectern 5 1.4 -.5|statue_broken -8 1 .3 1.4|table -6.4 -1 .6'),
    B: chamber('Der Gang der Gezeitenräder', round(11), undefined, 'Bo -6.6 1 2.8 2.8|Bo 6.6 1 2.8 2.8', '~gearwork -6.6 1.2 .2 1.2|~gearwork 6.6 1.2 -.2 1.2|pipes 0 7|candles -3 5.4|candles 3 5.4'),
    K: chamber('Das vergessene Lesepult', round(9), undefined, 'Wo 0 1 4 4', 'lectern 0 5.4|book_pile 2.4 5 .3|book_pile -2 5.6 1|candles -3.4 4|bookshelf 5 3 -.6'),
    C: chamber('Der Saal der vier Pulte', join(oval(12, 13), round(7, 6, -4)), [1, 5], 'Sr 0 0 8.8 7|T 0 0 1.4 10|Tx 0 0 10 1.4', 'lectern -5.4 4.4 .4|lectern 5.4 4.4 -.4|lectern -5 -4 .4|lectern 5 -4 -.4|obelisk -3 8 0 1.2|@books 7 7|candles 9 1'),
    // Der ganze Boden ist eine Seekarte: Inseln aus Moos, Rinnen als Strom
    E: chamber('Die Karte im Boden', oval(14, 13.4, -0.2), [-1.4, 5.4], 'So 0 0 9.4 6.4|Mo -5 1 1.8 1.4|Mo 4.6 -2 2 1.4|Mo 3 2.6 1.4 1|Po 0 0 2.4', 'statue 4 8 0 1.4|statue -5 7.6 0 1.4|@books -8.6 4.4|lectern 9 2 -.7|telescope 8 5 -.5'),
  },
  end(c) { yonder(c, [['statue', 70, 126, 0, 1.6], ['pillar', 80, 130, 0, 1.4], ['obelisk', 96, 32, 0, 1.6], ['pillar_broken', 88, 26, 0.6, 1.4]]); thaw(c); },
};
