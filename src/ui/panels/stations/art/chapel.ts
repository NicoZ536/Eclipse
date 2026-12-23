/** Maeras Kapelle: Spitzbögen, farbiges Glas, viele Kerzen. Dazu das Rosenfenster der Seelenlichter und der Altar des Tauschs. */
import { swell } from '../../../icons/engraving';
import { dusk, STONE, WAX } from './stuffs';
import { Etch, rect } from './etch';
import { GOLD, INK, oval, star } from '../../wares/plate';

const candle = (p: Etch, x: number, y: number, h: number, k = 1) => p.part(rect(x - 5.5 * k, y - h, 11 * k, h), WAX, 3 * k, 1.7).line(`M${x - 5 * k} ${y - h + 6}C${x - 8 * k} ${y - h + 12} ${x - 7 * k} ${y - h + 17} ${x - 5 * k} ${y - h + 19}`, 1.4).flame(x, y - h + 1, 0.5 * k);
/** Spitzbogen: Fuß bei y, Breite w, Höhe h */ const arch = (x: number, y: number, w: number, h: number) => `M${x - w / 2} ${y}L${x - w / 2} ${y - h * 0.55}C${x - w / 2} ${y - h * 0.8} ${x - w * 0.2} ${y - h * 0.95} ${x} ${y - h}C${x + w * 0.2} ${y - h * 0.95} ${x + w / 2} ${y - h * 0.8} ${x + w / 2} ${y - h * 0.55}L${x + w / 2} ${y}Z`;
export const chapelBack = (): string => {
  const p = new Etch(480, 480), far = dusk(STONE, 0.56); p.flat(rect(0, 0, 480, 480), '#231d34'); for (let y = 0; y < 14; y++) for (let x = -1; x < 9; x++) p.flat(rect(x * 62 + (y % 2) * 31, y * 35, 60, 33), (x * 7 + y * 3) % 5 ? '#292240' : '#2e2647', 1.2, 0.16);
  for (const [x, w, h, tints] of [[74, 104, 330, ['#5b4a9a', '#3f8f8a', '#b98a3e']], [406, 104, 330, ['#3f8f8a', '#7d5a9e', '#5b78b0']], [240, 150, 400, ['#7a63bf', '#c39a4a', '#3f8f8a']]] as const) {
    const y = 356; p.part(arch(x, y + 10, w + 26, h + 24), far, 7); p.flat(arch(x, y, w, h), '#151024', 2.2); const id = `a${x}`; p.put(`<clipPath id="${id}"><path d="${arch(x, y, w - 8, h - 8)}"/></clipPath><g clip-path="url(#${id})">`);
    for (let r = 0; r < 12; r++) for (let c = 0; c < 4; c++) { const cw = w / 4, px = x - w / 2 + c * cw, py = y - r * 34; p.flat(`M${px + cw / 2} ${py - 34}L${px + cw} ${py - 17}L${px + cw / 2} ${py}L${px} ${py - 17}Z`, tints[(r + c * 2) % 3]!, 1.6, 0.4); } p.put('</g>').line(`M${x} ${y}L${x} ${y - h + 6}`, 4);
  }
  p.glow(240, 150, 120, '#ffd58a', 0.05); for (const x of [150, 330]) { p.part(rect(x - 13, 40, 26, 390), dusk(STONE, 0.38), 6).part(rect(x - 20, 344, 40, 16), dusk(STONE, 0.3), 4).part(rect(x - 20, 92, 40, 14), dusk(STONE, 0.3), 4).glow(x, 324, 54, '#ffb45c', 0.09); candle(p, x, 344, 26); candle(p, x - 12, 344, 16, 0.8); }
  p.part(rect(-4, 372, 488, 20), dusk(STONE, 0.42), 4); for (let i = 0; i < 9; i++) { const x = 18 + i * 56; p.glow(x, 344, 34, '#ffb45c', 0.05); candle(p, x, 372, 16 + ((i * 13) % 19), 0.9); } return p.svg();
};
export const chapelFront = (): string => {
  const p = new Etch(480, 480); p.part('M0 436L480 436L480 456L0 456Z', STONE, 5, 2.6).flat(rect(0, 456, 480, 24), '#3a3450', 2, 0.5); p.part('M150 436L330 436L316 480L164 480Z', dusk(STONE, 0.12), 6).flat(star(240, 458, 12, 9, 15), '#ffd58a', 1.4).flat(oval(240, 458, 7), '#0c0913', 1.4);
  for (const [x, h, k] of [[26, 58, 1.2], [54, 38, 1.1], [84, 48, 1], [404, 42, 1.1], [432, 62, 1.2], [460, 34, 1]] as const) { p.glow(x, 436 - h - 12, 44, '#ffb45c', 0.07); candle(p, x, 438, h, k); } return p.svg();
};

// ---------------------------------------------------------------- Rosenfenster
export interface Pane { id: string; color: string; rank: number; max: number }
export interface RosePlan { svg: string; /** Mitte jeder Scheibe in Prozent */ at: Record<string, { x: number; y: number }> }
const R = 500, f = (v: number) => +v.toFixed(1), pol = (r: number, a: number) => `${f(R + Math.sin(a) * r)} ${f(R - Math.cos(a) * r)}`;
/** Jede Scheibe besteht aus so vielen Feldern, wie sie Ränge hat; von innen nach außen füllen sie sich mit Farbe. Beliebig viele Scheiben. */
export function rose(outer: readonly Pane[], inner: readonly Pane[]): RosePlan {
  const at: RosePlan['at'] = {}; let s = '';
  /** `sit`: Abstand der Zeichen von der Mitte. Weit genug auseinander, dass zwei Finger breit Platz bleibt */ const ring = (list: readonly Pane[], r0: number, r1: number, gap: number, bulge: number, sit: number) => list.forEach((p, i) => {
    const w = (Math.PI * 2) / Math.max(list.length, 1), mid = i * w, half = w / 2; at[p.id] = { x: 50 + (Math.sin(mid) * sit) / 10, y: 50 - (Math.cos(mid) * sit) / 10 };
    let body = ''; for (let k = 0; k < p.max; k++) { const a = r0 + ((r1 - r0) * k) / p.max, b = r0 + ((r1 - r0) * (k + 1)) / p.max, last = k === p.max - 1, g0 = gap / a, g1 = gap / b, on = k < p.rank, d = `M${pol(a, mid - half + g0)}L${pol(b, mid - half + g1)}${last && bulge ? `Q${pol(r1 + bulge, mid - half * 0.55)} ${pol(r1 + bulge, mid)}Q${pol(r1 + bulge, mid + half * 0.55)} ${pol(b, mid + half - g1)}` : `A${f(b)} ${f(b)} 0 0 1 ${pol(b, mid + half - g1)}`}L${pol(a, mid + half - g0)}A${f(a)} ${f(a)} 0 0 0 ${pol(a, mid - half + g0)}Z`; body += `<path class="${on ? 'on' : 'off'}" d="${d}"/>${on ? `<path class="ray" d="${d}"/>` : ''}`; }
    const g0 = gap / r0, g1 = gap / r1; s += `<g data-pane="${p.id}" style="--g:${p.color}">${body}<path class="rim" d="M${pol(r0, mid - half + g0)}L${pol(r1, mid - half + g1)}${bulge ? `Q${pol(r1 + bulge, mid - half * 0.55)} ${pol(r1 + bulge, mid)}Q${pol(r1 + bulge, mid + half * 0.55)} ${pol(r1, mid + half - g1)}` : `A${f(r1)} ${f(r1)} 0 0 1 ${pol(r1, mid + half - g1)}`}L${pol(r0, mid + half - g0)}A${f(r0)} ${f(r0)} 0 0 0 ${pol(r0, mid - half + g0)}Z"/></g>`;
  });
  let rays = ''; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 84 : 98; rays += swell(R + Math.cos(a) * 58, R + Math.sin(a) * 58, R + Math.cos(a) * r, R + Math.sin(a) * r, 7, 1); }
  let teeth = ''; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; teeth += swell(R + Math.cos(a) * 474, R + Math.sin(a) * 474, R + Math.cos(a) * 490, R + Math.sin(a) * 490, 5, 1); }
  ring(outer, 262, 420, 7, 34, 372); ring(inner, 118, 236, 8, 0, 172);
  return { at, svg: `<svg viewBox="0 0 1000 1000" aria-hidden="true"><defs><pattern id="glass" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M-2 16L16 -2M-2 2L2 -2M12 16L16 12" stroke="${INK}" stroke-width="2.6" opacity=".55"/></pattern></defs><circle cx="500" cy="500" r="496" fill="#57516c" stroke="${INK}" stroke-width="6"/><path d="${teeth}" fill="#8b8797"/><circle cx="500" cy="500" r="466" fill="#0f0b1a" stroke="${GOLD[0]}" stroke-width="4"/>${s}<circle cx="500" cy="500" r="249" fill="none" stroke="#6f6788" stroke-width="10"/><circle cx="500" cy="500" r="249" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="500" cy="500" r="108" fill="#1d1928" stroke="${GOLD[0]}" stroke-width="4"/><path d="${rays}" fill="#ffd58a"/><circle cx="500" cy="500" r="52" fill="#0b0a10" stroke="#ffd58a" stroke-width="5"/></svg>` };
}
/** Altar mit zwei Schalen: links verbrennt, was du gibst, rechts sammelt sich, was du erhältst */
export const offering = (): string => {
  const p = new Etch(360, 170), bowl = (x: number) => p.part(`M${x - 58} 78L${x + 58} 78C${x + 54} 108 ${x + 30} 120 ${x} 120C${x - 30} 120 ${x - 54} 108 ${x - 58} 78Z`, GOLD, 8).part(`M${x - 62} 73L${x + 62} 73L${x + 62} 81L${x - 62} 81Z`, GOLD, 2).part(`M${x - 14} 120L${x + 14} 120L${x + 22} 134L${x - 22} 134Z`, GOLD, 4);
  p.glow(180, 74, 58, '#ffb45c', 0.08); bowl(82); bowl(278); p.part(rect(4, 134, 352, 14), STONE, 4).part('M20 148L340 148L330 170L30 170Z', dusk(STONE, 0.2), 6); p.part(rect(171, 92, 18, 42), WAX, 5).flame(180, 93, 1.25); return p.svg().replace('xMidYMax slice', 'xMidYMid meet');
};
