/** Rangzeichen der Seltenheit: gestochenes Zeichen am oberen Rand der Zelle. Seltenheit bleibt so auch ohne Farbe erkennbar. */
import type { Rarity } from '../../../contracts/ids';
import { stencil } from '../../core/dom';

const gem = (x: number) => `M${x} 1l4 4-4 4-4-4Z`;
/** Zwölfzackige Sonne mit offener Scheibe. */
const SUN = (() => { let d = ''; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 4.4 : 7; d += `${i ? 'L' : 'M'}${(7 + Math.sin(a) * r).toFixed(2)} ${(7 - Math.cos(a) * r).toFixed(2)}`; } return `${d}ZM7 4.2a2.8 2.8 0 1 0 .01 0Z`; })();
/** Verfinsterte Sonne: Sichel zwischen zwei langen Strahlen. */
const ECLIPSE = 'M12 0a7 7 0 1 0 .01 0ZM12.900 1.900a5 5 0 1 1-.01 0ZM0 7l4-1.300v2.600ZM24 7l-4-1.300v2.600Z';
/** [Breite, Höhe, Pfad]; Gewöhnliches trägt kein Zeichen. */
export const RARITY_MARK: Record<Rarity, readonly [number, number, string] | null> = {
  common: null, uncommon: [10, 10, gem(5)], rare: [19, 10, gem(5) + gem(14)], epic: [28, 10, gem(5) + gem(14) + gem(23)], legendary: [14, 14, SUN], mythic: [24, 14, ECLIPSE],
};
export function rarityMark(r: Rarity): HTMLElement | null {
  const m = RARITY_MARK[r]; if (!m) return null; const [w, h, d] = m, e = stencil('rk-' + r, () => `<svg viewBox="0 0 ${w} ${h}" style="width:${(w * 0.8).toFixed(1)}px;height:${(h * 0.8).toFixed(1)}px"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`);
  e.className = 'rk-mark'; e.setAttribute('aria-hidden', 'true'); return e;
}
