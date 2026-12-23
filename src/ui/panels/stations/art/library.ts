/** Ysoldes Lesesaal: Regalwand mit rundem Fenster, davor das Pult. */
import { dusk, STONE, WAX } from './stuffs';
import { Etch, rect } from './etch';
import { BLUE, BONE, GOLD, GREEN, HIDE, LEATHER, NIGHT, oval, PAGE, RED, star, TEAL, VIOLET, WOOD, type Ware } from '../../wares/plate';

const SPINES: Ware[] = [RED, BLUE, LEATHER, NIGHT, GREEN, HIDE, TEAL, VIOLET, BONE], rnd = (n: number) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
/** Eine Reihe Bücher von x0 bis x1 auf dem Bord y */
function row(p: Etch, x0: number, x1: number, y: number, room: number, seed: number, dark: number) {
  let x = x0; for (let i = 0; x < x1 - 8; i++) {
    const w = Math.min(x1 - x, 11 + rnd(seed + i) * 13), h = room * (0.62 + rnd(seed + i * 3) * 0.32), m = dusk(SPINES[Math.floor(rnd(seed + i * 7) * SPINES.length)]!, dark);
    if (rnd(seed + i * 11) > 0.9 && x1 - x > 34) { p.part(`M${x} ${y}L${x + 10} ${y - h}L${x + 22} ${y - h + 3}L${x + 13} ${y}Z`, m, 3, 1.6); x += 26; continue; }
    p.part(rect(x, y - h, w, h), m, 3, 1.6).line(`M${x + 2} ${y - h + 7}L${x + w - 2} ${y - h + 7}M${x + 2} ${y - 8}L${x + w - 2} ${y - 8}`, 1.3, '#a9854c', 0.8); x += w + 0.6;
  }
}
export const libraryBack = (): string => {
  const p = new Etch(480, 480); p.flat(rect(0, 0, 480, 480), '#1f1a30');
  // Rundes Fenster mit der schwarzen Sonne
  p.part(oval(240, 118, 104), STONE, 9).flat(oval(240, 118, 88), '#2b3156', 2.4, 0.3).glow(240, 118, 84, '#ffd58a', 0.1).flat(star(240, 118, 24, 44, 62), '#e0b268', 1.6).flat(oval(240, 118, 42), '#0c0913', 2);
  p.line('M240 30L240 206M152 118L328 118M178 56L302 180M302 56L178 180', 3.2, '#160f24');
  // Regalwände
  for (const [x0, x1, s] of [[-6, 134, 1], [346, 486, 40]] as const) { p.part(rect(x0, -8, x1 - x0, 500), dusk(WOOD, 0.62), 4).flat(rect(x0 + 9, 0, x1 - x0 - 18, 480), '#15101f', 1.6); [76, 164, 252, 340, 428].forEach((y, i) => { row(p, x0 + 12, x1 - 12, y, 72, s + i * 13, 0.34); p.part(rect(x0 + 6, y, x1 - x0 - 12, 9), dusk(WOOD, 0.35), 2, 1.8); }); }
  // Niedriges Regal unter dem Fenster
  p.part(rect(128, 262, 224, 230), dusk(WOOD, 0.6), 4).flat(rect(138, 274, 204, 206), '#15101f', 1.6); [346, 428].forEach((y, i) => { row(p, 141, 339, y, 66, 90 + i * 17, 0.4); p.part(rect(134, y, 212, 9), dusk(WOOD, 0.38), 2, 1.8); });
  p.part(oval(176, 246, 17), dusk(BLUE, 0.2), 6, 1.8).line('M176 229C166 238 166 254 176 263M160 242C170 248 182 248 192 242', 1.4, '#a9854c').line('M159 254C160 268 192 268 193 254', 3, '#94692f'); return p.svg();
};
const candle = (p: Etch, x: number, y: number, h: number) => p.glow(x, y - h - 10, 62, '#ffb45c', 0.09).part(rect(x - 7, y - h, 14, h), WAX, 4, 1.8).line(`M${x - 7} ${y - h + 8}C${x - 10} ${y - h + 16} ${x - 8} ${y - h + 20} ${x - 7} ${y - h + 22}`, 1.6).flame(x, y - h + 1, 0.62);
export const libraryFront = (): string => {
  const p = new Etch(480, 480); candle(p, 62, 426, 46); candle(p, 86, 428, 28); p.part('M42 424L106 424L98 434L50 434Z', GOLD, 3, 2);
  p.part('M0 432L480 432L480 450L0 450Z', WOOD, 5, 2.6).flat(rect(0, 450, 480, 30), '#33252b', 2, 0.5).line('M20 458L460 458', 1.6, '#6d5439');
  p.part(rect(334, 414, 96, 18), RED, 4, 2).part(rect(342, 398, 82, 16), BLUE, 4, 2).part(rect(338, 384, 78, 14), LEATHER, 4, 2).flat(rect(344, 401, 78, 3), PAGE[0]).flat(rect(336, 417, 92, 3), PAGE[0]);
  p.part('M446 432C440 416 444 408 450 406L450 400L464 400L464 406C470 408 474 416 468 432Z', NIGHT, 4, 2).line('M457 402C458 380 468 362 478 350', 2.6, '#e2d5b1'); return p.svg();
};
