/** Taschenzeichen aus Bauplänen: einfarbig auf dem 48er-Raster, zwei Tiefen, Edelsteine ausgespart. Die kolorierte Fassung steht in ware.ts. */
import { type ItemLook, type P2, type Tone } from '../../data/items/looks/solids';
import { trace, type Shape } from './trace';

/** Zurückgesetzte Stoffe stehen in der zweiten Tiefe */
const BACK = new Set<Tone>(['grip', 'wood', 'cloth', 'dark', 'stone']);
export function gearGlyph(look: ItemLook): string {
  const { list, box: [x0, x1, y0, y1] } = trace(look);
  const k = 43 / Math.max(x1 - x0, y1 - y0), px = 24 - ((x0 + x1) / 2) * k, py = 24 + ((y0 + y1) / 2) * k, num = (v: number) => String(+v.toFixed(1)), d = (l: P2[]) => `M${l.map(([x, y]) => `${num(px + x * k)} ${num(py - y * k)}`).join('L')}Z`;
  const seen = (e: Shape) => { let a = Infinity, b = -Infinity, c = Infinity, g = -Infinity; for (const [x, y] of e.pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); g = Math.max(g, y); } return Math.max(b - a, g - c) * k > 3.2; }; // Kleinkram verschwimmt nur
  return list.filter(seen).map((e) => `<path${BACK.has(e.m) ? ' class="g2"' : ''} d="${d(e.pts)}${e.hole ? d(e.hole) : ''}"/>`).join('');
}
