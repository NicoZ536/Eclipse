/** Corvins Stand bei Nacht, dazu die Waage für den Verkauf und das Tuch über der Auslage. */
import { BONE, COPPER, dusk as dim, GREEN_CLOTH, LINEN } from './stuffs';
import { Etch, rect } from './etch';
import { GOLD, HIDE, IRON, LEATHER, NIGHT, oval, PAGE, RED, STEEL, TEAL, turn, VIOLET, WOOD, type Ware } from '../../wares/plate';

const far = (m: Ware) => dim(m, 0.52);
/** Flasche mit Fuß bei (x, y) */
const flask = (p: Etch, x: number, y: number, k: number, m: Ware) => p.part(`M${x - 5 * k} ${y - 38 * k}L${x + 5 * k} ${y - 38 * k}L${x + 5 * k} ${y - 26 * k}C${x + 16 * k} ${y - 20 * k} ${x + 15 * k} ${y} ${x + 10 * k} ${y}L${x - 10 * k} ${y}C${x - 15 * k} ${y} ${x - 16 * k} ${y - 20 * k} ${x - 5 * k} ${y - 26 * k}Z`, m, 4 * k, 1.8).flat(rect(x - 6 * k, y - 43 * k, 12 * k, 6 * k), '#6b5138', 1.4);
const books = (p: Etch, x: number, y: number, list: [number, number, Ware][]) => { for (const [w, hh, m] of list) { p.part(rect(x, y - hh, w, hh), m, 3, 1.8).line(`M${x + 2} ${y - hh + 8}L${x + w - 2} ${y - hh + 8}M${x + 2} ${y - 9}L${x + w - 2} ${y - 9}`, 1.4, '#b08a4c'); x += w; } };
const jar = (p: Etch, x: number, y: number, m: Ware) => p.part(`M${x - 13} ${y - 30}C${x - 20} ${y - 20} ${x - 18} ${y} ${x - 10} ${y}L${x + 10} ${y}C${x + 18} ${y} ${x + 20} ${y - 20} ${x + 13} ${y - 30}Z`, m, 5, 1.8).part(rect(x - 15, y - 37, 30, 8), far(WOOD), 2, 1.8);
export function lantern(p: Etch, x: number, y: number, k = 1): Etch {
  const m = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_a, a: string, b: string) => `${(x + +a * k).toFixed(1)} ${(y + +b * k).toFixed(1)}`);
  return p.glow(x, y + 26 * k, 92 * k, '#ffb45c', 0.11).line(m('M0 -400L0 -8'), 2.4 * k, '#0c0913').part(m('M-10 0L10 0L16 9L-16 9Z'), GOLD, 3).flat(m('M-14 9L14 9L12 44L-12 44Z'), '#4d2f1c', 2).flat(m('M-11 11L11 11L9 42L-9 42Z'), '#ffc56e').flame(x, y + 41 * k, 0.8 * k, '#ff9a3c', '#fff3c8').line(m('M-5 9L-5 44M5 9L5 44'), 1.8).part(m('M-15 44L15 44L12 51L-12 51Z'), GOLD, 2);
}
export const stallBack = (): string => {
  const p = new Etch(480, 480); p.flat(rect(0, 0, 480, 480), '#251d33');
  // Bretterwand
  for (let i = 0; i < 9; i++) p.flat(rect(i * 56 - 10, 0, 54, 480), i % 2 ? '#2c2339' : '#292036', 1.4, 0.32).line(`M${i * 56 + 8} ${40 + ((i * 97) % 180)}L${i * 56 + 12} ${150 + ((i * 97) % 200)}`, 1.2, '#1a1428');
  // Tuch hinter dem Händler
  p.part('M150 0L330 0L338 300C300 316 268 300 240 312C206 302 176 318 142 300Z', dim(GREEN_CLOTH, 0.34), 10).line('M178 6L172 292M214 6L212 300M262 6L266 304M300 6L308 300', 2, '#12202a', 0.7).line('M146 284C176 302 206 286 240 296C268 284 300 300 337 284', 2.4, '#b08a4c');
  // Borde
  for (const y of [150, 262, 372]) { for (const [a, b] of [[0, 138], [344, 480]] as const) p.part(rect(a - 6, y, b - a + 8, 11), dim(WOOD, 0.3), 3).line(`M${a + 20} ${y + 11}L${a + 10} ${y + 30}M${b - 20} ${y + 11}L${b - 10} ${y + 30}`, 4, '#15101f'); }
  flask(p, 26, 150, 1.1, far(TEAL)); flask(p, 60, 150, 0.9, far(VIOLET)); jar(p, 102, 150, far(COPPER)); books(p, 356, 150, [[16, 52, far(RED)], [13, 60, far(NIGHT)], [18, 46, far(LEATHER)], [14, 56, far(GREEN_CLOTH)]]); jar(p, 446, 150, far(BONE));
  books(p, 8, 262, [[17, 58, far(NIGHT)], [14, 48, far(RED)], [20, 62, far(HIDE)]]); jar(p, 100, 262, far(TEAL)); flask(p, 446, 262, 1, far(GOLD)); flask(p, 366, 262, 0.95, far(TEAL)); p.part(oval(406, 244, 18), far(BONE), 5, 1.8);
  jar(p, 24, 372, far(COPPER)); flask(p, 64, 372, 1.1, far(VIOLET)); p.part(oval(106, 356, 17), far(IRON), 5, 1.8); books(p, 352, 372, [[18, 60, far(GREEN_CLOTH)], [15, 50, far(LEATHER)], [15, 64, far(RED)], [20, 52, far(NIGHT)]]); flask(p, 452, 372, 1.15, far(TEAL));
  lantern(p, 408, 286, 1.05); return p.svg();
};
/** Münze in Schräglage */ export const coin = (p: Etch, x: number, y: number, r = 9) => p.part(oval(x, y + 2.4, r, r * 0.52), ['#b98236', '#7c5220'], 1, 1.6).part(oval(x, y, r, r * 0.52), ['#ffd98a', '#c28f41'], 3, 1.6);
const pile = (p: Etch, x: number, y: number, n: number) => { for (let i = 0; i < n; i++) coin(p, x + ((i * 7) % 3) - 1, y - i * 5); };
export const stallFront = (): string => {
  const p = new Etch(480, 480); p.part('M0 424L480 424L480 446L0 446Z', WOOD, 5, 2.6).flat(rect(0, 446, 480, 34), '#3a2a30', 2, 0.5).line('M60 446L60 480M170 446L170 480M300 446L300 480M410 446L410 480', 2);
  p.part('M288 424C288 398 296 384 306 378L302 366C312 370 326 370 334 366L330 378C344 386 350 402 350 424Z', LEATHER, 8).line('M305 378L331 378', 3, '#d9b36a').flat(oval(319, 402, 9), '#7c5220', 1.6).flat(turn('M319 396L324 402L319 408L314 402Z', 0, 319, 402), '#ffd98a');
  pile(p, 366, 420, 6); pile(p, 386, 422, 3); pile(p, 376, 428, 2); pile(p, 408, 426, 1); p.part('M420 418L468 408L474 424L424 432Z', PAGE, 4).line('M430 420L462 413M432 425L458 419', 1.4, '#6d6060'); return p.svg();
};
/** Tuch mit Zipfeln über der Auslage */
export const awning = (): string => {
  const p = new Etch(720, 44, 3.4), n = 18, w = 720 / n; for (let i = 0; i < n; i++) p.part(`M${i * w} -4L${(i + 1) * w} -4L${(i + 1) * w} 22C${(i + 1) * w} 38 ${i * w} 38 ${i * w} 22Z`, i % 2 ? GREEN_CLOTH : LINEN, 4, 2); p.part(rect(-4, -6, 728, 13), WOOD, 3, 2); return p.svg().replace('xMidYMax slice', 'none');
};
/** Waage; `tilt` −1 (Gold schwer) bis 1 (Ware schwer). Die Schalen tragen die Marken für das, was darauf liegt. */
export const PANS = { left: 0.24, right: 0.76 } as const;
export const scalesPost = (): string => { const p = new Etch(360, 190); p.glow(180, 40, 90, '#ffd58a', 0.05).part('M172 26L188 26L190 160L170 160Z', GOLD, 5).part('M128 172C128 160 160 164 168 152L192 152C200 164 232 160 232 172L238 184L122 184Z', GOLD, 7).part(oval(180, 24, 12), GOLD, 5).gem(180, 24, 5, TEAL[0]).line('M178 60L178 140', 1.4, '#94692f').part('M174 12L180 -2L186 12Z', STEEL, 2); return p.svg('0 -6 360 196').replace('xMidYMax slice', 'xMidYMid meet'); };
export const scalesBeam = (): string => { const p = new Etch(360, 60); p.part('M86 30C110 14 150 20 180 26C210 20 250 14 274 30C250 26 214 32 180 38C146 32 110 26 86 30Z', GOLD, 4).part(oval(86, 30, 6), GOLD, 2).part(oval(274, 30, 6), GOLD, 2); return p.svg().replace('xMidYMax slice', 'xMidYMid meet'); };
export const scalesPan = (): string => { const p = new Etch(150, 116); p.line('M75 2L14 78M75 2L136 78M75 2L75 76', 1.8, '#d9b36a').part('M6 78L144 78C140 100 108 110 75 110C42 110 10 100 6 78Z', GOLD, 9).part('M2 74L148 74L148 81L2 81Z', GOLD, 2); return p.svg().replace('xMidYMax slice', 'xMidYMid meet'); };
/** Goldhaufen in der Schale: wächst mit dem Betrag */
export const hoard = (n: number): string => { const p = new Etch(120, 74); const spots = Array.from({ length: n }, (_, i) => { const row = i < 7 ? 0 : i < 13 ? 1 : i < 18 ? 2 : i < 22 ? 3 : 4, at = i - [0, 7, 13, 18, 22][row]!, len = [7, 6, 5, 4, 3][row]!; return [60 + (at - (len - 1) / 2) * 14.5, 66 - row * 9] as const; }); for (const [x, y] of spots) coin(p, x, y, 10.5); return p.svg().replace('xMidYMax slice', 'xMidYMax meet'); };
