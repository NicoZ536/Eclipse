/** Rastplatz bei Nacht: Waldrand, Zelt und schwarze Sonne, davor das Lagerfeuer. */
import { dusk, STONE } from './stuffs';
import { Etch, rect } from './etch';
import { IRON, LINEN, oval, star, turn, WOOD, type Ware } from '../../wares/plate';

const PINE: Ware = ['#3f4a5e', '#222840'];
/** Nadelbaum in drei Kränzen, Fuß bei (x, y) */
const fir = (p: Etch, x: number, y: number, h: number, m: Ware) => { p.flat(rect(x - h * 0.03, y - h * 0.16, h * 0.06, h * 0.16), '#160f24'); for (const [a, b, w] of [[0.1, 0.52, 0.27], [0.36, 0.78, 0.2], [0.62, 1, 0.13]] as const) p.part(`M${x} ${y - h * b}L${x + h * w} ${y - h * a}L${x + h * w * 0.4} ${y - h * (a + 0.03)}L${x} ${y - h * (a - 0.02)}L${x - h * w * 0.4} ${y - h * (a + 0.03)}L${x - h * w} ${y - h * a}Z`, m, h * 0.03, 1.8); };
export const campBack = (): string => {
  const p = new Etch(960, 480); p.flat(rect(0, 0, 960, 480), '#1f1a34').flat('M0 200C180 150 330 214 500 170C680 128 820 190 960 150L960 480L0 480Z', '#2a2342').flat('M0 268C200 226 380 276 560 238C720 210 860 250 960 226L960 480L0 480Z', '#34294a');
  p.glow(480, 118, 118, '#ffd58a', 0.07).flat(star(480, 118, 28, 46, 68), '#d9a457', 1.6).flat(oval(480, 118, 45), '#0b0a10', 2);
  for (let i = 0; i < 26; i++) { const x = (i * 137) % 960, y = 14 + ((i * 53) % 150), k = 0.8 + ((i * 7) % 5) * 0.22; if (Math.hypot(x - 480, y - 118) > 130) p.flat(star(x, y, 4, k, k * 3.6), '#e4d8ba'); }
  for (let i = 0; i < 19; i++) fir(p, i * 54 - 6, 336 + ((i * 29) % 13), 118 + ((i * 47) % 66), dusk(PINE, 0.42)); for (const [x, h] of [[24, 292], [112, 232], [196, 186], [770, 196], [858, 240], [944, 300]] as const) fir(p, x, 372, h, PINE);
  // Zelt
  p.part('M640 372L716 236L806 372Z', dusk(LINEN, 0.42), 9).part('M640 372L716 236L700 372Z', dusk(LINEN, 0.24), 5).flat('M664 372L712 268L692 372Z', '#15101f', 1.6).line('M716 236L709 222M716 236L726 224M640 372L620 382M806 372L826 382', 2.6);
  p.flat('M0 356C240 338 720 338 960 356L960 480L0 480Z', '#3a2b36', 2.6, 0.4); p.glow(480, 412, 330, '#ff9a3c', 0.07, 78); return p.svg();
};
export const campFront = (): string => {
  const p = new Etch(960, 480), log = (d: string) => p.part(d, WOOD, 5, 2.4); p.glow(480, 372, 120, '#ffb45c', 0.1);
  for (const [x, y, r] of [[402, 446, 17], [430, 456, 15], [462, 461, 18], [500, 461, 17], [532, 455, 16], [560, 445, 18]] as const) p.part(oval(x, y, r, r * 0.72), STONE, r * 0.28);
  log(turn('M412 428L548 428L548 446L412 446Z', 14, 480, 436)); log(turn('M412 428L548 428L548 446L412 446Z', -14, 480, 436)); p.flame(452, 436, 2.1, '#e0702e', '#ffb45c').flame(512, 436, 2.3, '#e0702e', '#ffb45c').flame(481, 440, 4.1, '#ff9a3c', '#ffe9b0'); log('M428 436L534 436L538 452L424 452Z'); p.flat(oval(424, 444, 5, 7), '#d9b987', 1.4);
  for (const [x, y] of [[446, 296], [520, 282], [496, 254], [540, 326], [428, 330]] as const) p.flat(star(x, y, 4, 1.2, 4.4), '#ffd58a');
  p.part('M590 452C590 430 602 424 622 424C642 424 654 430 654 452Z', IRON, 6).part('M584 420L660 420L660 427L584 427Z', IRON, 2).line('M592 420C592 392 652 392 652 420', 2.8, '#8d8f9c'); return p.svg();
};
