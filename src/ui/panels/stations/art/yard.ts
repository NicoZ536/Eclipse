/** Tallas Übungsplatz im Abendlicht: Palisade, Waffenständer, Banner und Zielscheibe, davor ein Seil. */
import { dusk } from './stuffs';
import { Etch, rect } from './etch';
import { BONE, GOLD, HIDE, IRON, LEATHER, LINEN, oval, RED, star, STEEL, turn, WOOD, type Ware } from '../../wares/plate';

const RUST: Ware = ['#a8623f', '#5a3028'];
const sky = (p: Etch) => { p.flat(rect(0, 0, 480, 480), '#2a2140'); p.flat('M0 210C90 176 150 214 240 186C330 160 400 200 480 176L480 480L0 480Z', '#3a2c4e').flat('M0 262C80 236 170 262 260 240C350 220 420 250 480 236L480 480L0 480Z', '#463252'); p.glow(330, 118, 74, '#ffd58a', 0.1).flat(star(330, 118, 22, 27, 38), '#d9a457', 1.4).flat(oval(330, 118, 26), '#0c0913', 1.8); };
export const yardBack = (): string => {
  const p = new Etch(480, 480); sky(p);
  for (let i = 0; i < 17; i++) { const x = i * 29 - 6, y = 232 + ((i * 37) % 17); p.part(`M${x} 420L${x} ${y}L${x + 13} ${y - 24}L${x + 26} ${y}L${x + 26} 420Z`, dusk(WOOD, 0.46), 4, 2); } p.part(rect(-4, 292, 488, 13), dusk(WOOD, 0.3), 3).part(rect(-4, 372, 488, 13), dusk(WOOD, 0.3), 3);
  // Banner
  for (const x of [64, 420]) { p.part(rect(x - 4, 60, 8, 330), dusk(WOOD, 0.2), 2).part(rect(x - 34, 70, 68, 8), dusk(WOOD, 0.1), 2).part(`M${x - 30} 78L${x + 30} 78L${x + 30} 236L${x} 214L${x - 30} 236Z`, RUST, 8).flat(star(x, 142, 12, 12, 21), GOLD[0], 1.6).flat(oval(x, 142, 9), '#1a1428', 1.4).line(`M${x - 24} 86L${x - 24} 222M${x + 24} 86L${x + 24} 222`, 1.6, '#d9b36a'); }
  // Zielscheibe
  p.part(turn('M388 440L396 440L410 316L402 316Z', 0), dusk(WOOD, 0.1), 2).part('M466 440L458 440L444 316L452 316Z', dusk(WOOD, 0.1), 2).part(oval(428, 340, 44), LINEN, 7).part(oval(428, 340, 30), RUST, 5, 1.8).part(oval(428, 340, 16), LINEN, 3, 1.8).flat(oval(428, 340, 6), GOLD[0], 1.4).line('M428 340L462 322M462 322L472 314M462 322L474 324', 2.4, '#e2d5b1');
  // Waffenständer
  p.part(rect(14, 330, 104, 10), WOOD, 3).part(rect(18, 330, 9, 110), WOOD, 3).part(rect(105, 330, 9, 110), WOOD, 3).part(rect(14, 408, 104, 9), WOOD, 3);
  p.part('M38 430L38 312L43 296L48 312L48 430Z', STEEL, 3).part(rect(32, 402, 22, 6), GOLD, 2).part(rect(64, 300, 6, 136), HIDE, 2).part('M67 262L76 284L67 304L58 284Z', STEEL, 3).part(rect(88, 318, 6, 118), HIDE, 2).part('M76 304L106 304L106 326L76 326Z', IRON, 4); return p.svg();
};
export const yardFront = (): string => {
  const p = new Etch(480, 480); p.flat('M0 438C120 428 360 428 480 438L480 480L0 480Z', '#5c4652', 2.4, 0.5).line('M20 456L70 453M150 462L210 459M300 454L350 457M400 464L460 460', 1.8, '#3a2c3c');
  for (const x of [22, 458]) p.part(rect(x - 7, 398, 14, 62), WOOD, 4).part(rect(x - 9, 392, 18, 9), dusk(WOOD, 0.2), 2); p.line('M22 414C120 440 360 440 458 414', 5.5, '#160f24').line('M22 414C120 440 360 440 458 414', 3, '#c9b48a');
  p.part(oval(392, 438, 27, 25), LEATHER, 6).part(oval(392, 438, 9, 8), GOLD, 2).line('M392 413L392 430M392 446L392 463M366 438L383 438M401 438L418 438', 2.4, '#d9b36a').part('M84 462C80 442 92 434 104 436L118 438C126 442 124 458 122 462Z', BONE, 4); return p.svg();
};
/** Kulisse der Aufstellung: Abendhimmel, Palisade und festgetretener Boden, der die Namen trägt */
export const lineup = (): string => {
  const p = new Etch(720, 620); p.flat(rect(0, 0, 720, 620), '#2a2140').flat('M0 270C130 230 220 276 360 240C500 206 610 256 720 226L720 620L0 620Z', '#3a2c4e').flat('M0 326C120 298 250 330 390 300C520 276 630 312 720 296L720 620L0 620Z', '#463252'); p.glow(560, 150, 92, '#ffd58a', 0.08).flat(star(560, 150, 24, 34, 48), '#d9a457', 1.4).flat(oval(560, 150, 33), '#0c0913', 1.8);
  for (const [x, y, k] of [[60, 60, 2], [130, 130, 1.4], [220, 50, 1.6], [300, 110, 1.2], [400, 60, 2], [470, 170, 1.3], [660, 70, 1.6], [690, 190, 1.2], [30, 190, 1.3]] as const) p.flat(star(x, y, 4, k, k * 3.4), '#e4d8ba');
  for (let i = 0; i < 25; i++) { const x = i * 30 - 10, y = 322 + ((i * 37) % 17); p.part(`M${x} 530L${x} ${y}L${x + 14} ${y - 26}L${x + 27} ${y}L${x + 27} 530Z`, dusk(WOOD, 0.62), 4, 2); } p.part(rect(-4, 380, 728, 13), dusk(WOOD, 0.5), 3).part(rect(-4, 458, 728, 13), dusk(WOOD, 0.5), 3);
  p.flat('M0 512C180 500 540 500 720 512L720 620L0 620Z', '#33283f', 2.6, 0.35).flat('M0 548C180 540 540 540 720 548L720 620L0 620Z', '#241c30'); return p.svg();
};
