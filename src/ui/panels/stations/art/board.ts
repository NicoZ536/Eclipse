/** Jorids Brett in der Zuflucht: Bretterwand unter einem kleinen Dach, daran Zettel, Nägel und elf Haken für die Kettenglieder. */
import { dusk, STONE } from './stuffs';
import { Etch, rect } from './etch';
import { GOLD, IRON, LINEN, oval, PAGE, RED, STEEL, WOOD, type Ware } from '../../wares/plate';

const OLD: Ware = ['#7d6a55', '#41362f'];
/** Zettel mit Kopfzeile oder Umriss eines Gesichts, leicht schief */
function note(p: Etch, x: number, y: number, w: number, hh: number, lean: number, head: boolean) {
  const at = (u: number, v: number) => `${(x + u * w - lean * v * 10).toFixed(1)} ${(y + v * hh + lean * u * 10).toFixed(1)}`;
  p.part(`M${at(0, 0)}L${at(1, 0)}L${at(1, 1)}L${at(0, 1)}Z`, dusk(PAGE, 0.3), 4, 2);
  if (head) p.line(`M${at(0.34, 0.62)}C${at(0.2, 0.2)} ${at(0.8, 0.2)} ${at(0.66, 0.62)}M${at(0.18, 0.86)}C${at(0.3, 0.66)} ${at(0.7, 0.66)} ${at(0.82, 0.86)}`, 2.4, '#2b2233');
  else for (let i = 0; i < 4; i++) p.line(`M${at(0.16, 0.26 + i * 0.17)}L${at(i === 3 ? 0.56 : 0.84, 0.26 + i * 0.17)}`, 1.8, '#4a3d4d');
  p.flat(oval(x + w / 2, y + 7, 5), RED[0], 1.6);
}
export const boardBack = (): string => {
  const p = new Etch(480, 480); p.flat(rect(0, 0, 480, 480), '#231b34').glow(240, 170, 220, '#ffd58a', 0.07);
  for (let i = 0; i < 9; i++) p.part(rect(-6, 64 + i * 42, 492, 41), dusk(OLD, 0.4 + (i % 3) * 0.07), 4, 2);
  p.part('M-10 66L-10 30L240 -14L490 30L490 66L240 24Z', dusk(STONE, 0.3), 5, 2.4).part(rect(-8, 60, 16, 420), dusk(WOOD, 0.35), 3).part(rect(472, 60, 16, 420), dusk(WOOD, 0.35), 3);
  note(p, 34, 92, 92, 112, -0.5, true); note(p, 352, 96, 92, 112, 0.6, true); note(p, 40, 246, 84, 74, 0.5, false); note(p, 364, 244, 82, 92, -0.4, false); note(p, 198, 74, 88, 60, 0.3, false); note(p, 34, 352, 88, 92, -0.4, true); note(p, 362, 362, 86, 84, 0.4, true);
  // Laterne am Haken und eine Kette aus gebrachten Gliedern
  p.line('M150 60L150 86', 3, '#160f24').glow(150, 112, 54, '#ffb45c', 0.16).part('M138 90L162 90L166 134L134 134Z', GOLD, 3).flat(rect(142, 96, 16, 32), '#ffe2a0', 1.4).flame(150, 126, 0.42);
  for (let i = 0; i < 5; i++) p.part(oval(326, 78 + i * 19, i % 2 ? 5 : 9, 12), i % 2 ? IRON : STEEL, 2, 1.8).flat(oval(326, 78 + i * 19, i % 2 ? 1.5 : 4, 6), '#231b34', 1); p.line('M196 134C214 142 268 142 288 132', 1.6, LINEN[0], 0.6); return p.svg();
};
