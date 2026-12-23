/** Reesas Portal in der Nacht: der steinerne Bogen auf seinen Stufen, darin das Licht, das den Weg öffnet. */
import { dusk, STONE } from './stuffs';
import { Etch, rect } from './etch';
import { GOLD, oval, star, turn } from '../../wares/plate';

const VIOLET = '#8a5cf0', TEAL = '#44e6cf';
export const gateBack = (): string => {
  const p = new Etch(720, 480); p.flat(rect(0, 0, 720, 480), '#1c1832').flat('M0 214C120 168 240 220 360 178C500 132 610 196 720 160L720 480L0 480Z', '#272040').flat('M0 300C140 262 280 306 420 268C540 238 640 276 720 258L720 480L0 480Z', '#322849');
  for (let i = 0; i < 24; i++) { const x = (i * 211) % 720, y = 16 + ((i * 67) % 170), k = 0.9 + ((i * 7) % 5) * 0.22; if (Math.hypot(x - 470, y - 230) > 190) p.flat(star(x, y, 4, k, k * 3.6), '#e4d8ba'); }
  // Licht im Bogen: Ringe, die nach innen heller werden
  p.glow(470, 250, 230, VIOLET, 0.12); p.flat('M368 408L368 236C368 100 572 100 572 236L572 408Z', '#1a1136');
  for (const [r, c, o] of [[96, '#3a2475', 1], [76, '#5636a8', 1], [56, VIOLET, 1], [35, '#b79bff', 1], [16, '#f2ebff', 1]] as const) p.flat(oval(470, 262, r, r * 1.32), c, o * 1.2);
  p.line('M470 262C520 236 546 292 506 340C462 384 396 340 402 262C410 176 520 150 556 226', 3.2, '#d9c8ff', 0.75).line('M470 262C430 282 420 226 458 196C500 170 548 214 536 276C520 352 430 372 396 306', 2.4, TEAL, 0.8);
  for (const [x, y, k] of [[404, 206, 1.4], [540, 190, 1.7], [428, 346, 1.5], [528, 332, 1.2], [470, 158, 1.3]] as const) p.flat(star(x, y, 4, k, k * 4), '#f2ebff');
  // Bogen aus einzelnen Steinen
  for (const x of [334, 572]) for (let i = 0; i < 4; i++) p.part(rect(x + (i % 2 ? 1 : -3), 372 - i * 44, 38 + (i % 2 ? 0 : 4), 43), dusk(STONE, 0.12 + (i % 2) * 0.1), 5);
  for (let i = 0; i < 9; i++) p.part(turn('M438 110L502 110L496 148L444 148Z', -84 + i * 21, 470, 262), dusk(STONE, 0.1 + (i % 2) * 0.12), 5);
  p.part('M446 92L494 92L488 150L452 150Z', STONE, 5).gem(470, 120, 10, VIOLET);
  for (const [x, y] of [[352, 350], [352, 262], [592, 350], [592, 262]] as const) p.line(`M${x - 6} ${y - 10}L${x + 5} ${y}L${x - 6} ${y + 9}M${x + 7} ${y - 8}L${x + 7} ${y + 8}`, 2.2, '#b79bff');
  // Stufen und Laternen
  p.part('M300 414L640 414L656 440L284 440Z', dusk(STONE, 0.1), 6).part('M272 440L668 440L690 482L250 482Z', dusk(STONE, 0.24), 6).flat('M0 440C90 430 180 434 262 440L240 480L0 480Z', '#2b2338', 2.2, 0.4);
  for (const x of [292, 662]) p.part(rect(x - 4, 316, 8, 118), dusk(GOLD, 0.5), 2).glow(x, 296, 34, '#ffb45c', 0.14).part(`M${x - 14} 282L${x + 14} 282L${x + 10} 316L${x - 10} 316Z`, dusk(GOLD, 0.35), 3).flame(x, 312, 0.95); return p.svg();
};
