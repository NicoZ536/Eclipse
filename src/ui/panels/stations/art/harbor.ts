/** Der Hafen am Alten Steg im Morgenlicht: Pfähle, Bootshaus, Onnos Kessel. Das Boot zeigt, was Swantje schon eingebaut hat. */
import { dusk, STONE } from './stuffs';
import { Etch, rect } from './etch';
import { COPPER, LINEN, type Ware } from '../../wares/plate';

const WOOD: Ware = ['#b08a5a', '#5f4530'], OLD: Ware = ['#8d8069', '#4b4236'], NEW: Ware = ['#d6a566', '#7b5333'];
export const harborArt = (level: number) => (): string => {
  const p = new Etch(720, 420);
  // Himmel mit tiefer Sonne, Wasser in ruhigen Bändern, zwei Inseln im letzten Nebel
  p.flat(rect(0, 0, 720, 420), '#5b6f86').flat('M0 0L720 0L720 84C560 104 420 70 250 96C150 110 60 92 0 104Z', '#3f5069').flat('M0 150C120 136 260 160 400 142C540 126 640 150 720 138L720 236L0 236Z', '#c99a6a').flat('M0 182C160 170 330 194 480 178C590 168 660 184 720 176L720 236L0 236Z', '#e6bd7f');
  p.glow(540, 206, 92, '#ffe2a0', 0.2).flat('M494 218A46 46 0 0 1 586 218Z', '#fff0c4', 1.6); p.flat('M40 226C70 204 96 200 124 212C150 196 178 206 196 226Z', '#66757c', 1.4, 0.4).flat('M640 226C660 210 688 206 720 214L720 228Z', '#66757c', 1.4, 0.4).flat('M20 230C80 214 150 238 230 222C300 210 360 230 420 224L420 238L20 238Z', '#d9d2c0');
  p.flat(rect(0, 228, 720, 192), '#2f5660').flat('M0 262C140 250 250 272 400 258C540 246 640 266 720 256L720 420L0 420Z', '#274a56').flat('M0 330C160 316 330 342 500 324C600 314 670 330 720 322L720 420L0 420Z', '#1e3b48');
  for (let i = 0; i < 26; i++) { const x = (i * 167) % 700, y = 240 + ((i * 53) % 170); p.line(`M${x} ${y}c9 -5 14 -5 22 0c8 5 14 5 22 0`, 1.6, i % 3 ? '#4f8088' : '#e6bd7f', i % 3 ? 0.8 : 0.5); }
  // Steg
  for (const x of [28, 118, 208, 298]) p.part(rect(x, 296, 15, 112), dusk(WOOD, 0.35), 4); p.part('M0 280L336 280L348 304L0 304Z', WOOD, 5); for (let i = 0; i < 9; i++) p.line(`M${20 + i * 37} 281L${24 + i * 37} 303`, 1.6);
  // Bootshaus mit Werkbank und Laterne
  p.part(rect(18, 138, 178, 142), dusk(OLD, 0.12), 6); for (let i = 1; i < 7; i++) p.line(`M18 ${138 + i * 20}L196 ${138 + i * 20}`, 1.3); p.part('M2 142L106 74L212 142L196 152L106 94L18 152Z', dusk(STONE, 0.2), 6).flat(rect(66, 176, 78, 104), '#241c2c', 2).glow(105, 226, 40, '#ffb45c', 0.2); p.part(rect(74, 238, 62, 8), NEW, 2).line('M84 236L104 214M92 236L116 220', 3, '#d6a566');
  // Onnos Kessel auf dem Steg
  p.line('M246 280L262 206M294 280L270 206', 4).line('M266 208L266 232', 2).part('M244 234L290 234C292 258 284 268 267 268C250 268 242 258 244 234Z', dusk(COPPER, 0.25), 4).flame(267, 281, 0.55).line('M258 224C252 212 264 206 258 194M274 224C270 214 282 206 276 192', 2.4, '#e9dfc8', 0.75);
  // Boot: alt und geflickt, mit jedem Ausbau heiler und voller
  const hull = level > 1 ? NEW : level ? WOOD : OLD; p.flat('M374 356C460 372 600 372 690 350L678 366C590 384 470 384 388 370Z', '#16303c', 0, 0.3);
  if (level > 2) { p.part(rect(520, 262, 52, 40), WOOD, 4).line('M520 276L572 276M546 262L546 302', 2); p.part('M578 302C572 280 580 266 598 266C616 266 624 280 618 302Z', LINEN, 4).line('M590 268L606 268', 3); }
  p.part('M372 292C392 300 470 306 540 306C610 306 670 298 694 284C690 326 668 352 640 358C560 368 470 366 420 356C396 346 378 322 372 292Z', hull, 7); p.line('M378 312C450 326 610 326 688 306M388 334C460 346 610 346 672 330', 1.8);
  if (level > 1) p.part('M368 284C400 294 480 300 540 300C610 300 672 292 698 276L700 290C670 304 610 314 540 314C476 314 402 308 370 298Z', dusk(COPPER, 0.1), 3); else { p.part('M452 316L494 318L492 344L450 341Z', dusk(WOOD, 0.1), 3).line('M458 322L464 336M484 324L480 338', 1.6); p.part('M580 322L616 318L618 340L584 344Z', dusk(LINEN, 0.3), 3); }
  for (const [x, y] of [[452, 300], [600, 298]] as const) { const oar = level ? NEW : OLD; p.part(`M${x} ${y}L${x + 8} ${y - 2}L${x - 44} ${y + 88}L${x - 52} ${y + 86}Z`, oar, 2).part(`M${x - 44} ${y + 80}C${x - 34} ${y + 92} ${x - 46} ${y + 116} ${x - 62} ${y + 116}C${x - 70} ${y + 102} ${x - 62} ${y + 82} ${x - 52} ${y + 78}Z`, oar, 3); }
  if (!level) p.line('M560 386L584 360', 2.4, '#d9d2c0', 0.5); p.line('M348 296C356 318 362 306 374 298', 2.4, '#d6c08a'); return p.svg();
};
