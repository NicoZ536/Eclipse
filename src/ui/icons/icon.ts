import type { Element } from '../../contracts/ids';
import { GLYPHS } from './glyphs';
import { ALIASES, KEYWORDS } from './aliases';

export const ELEMENT_COLOR: Record<Element, string> = {
  physical: '#d5d9e6', fire: '#ff8f4a', ice: '#8fdcff', lightning: '#ffe27a', shadow: '#a779ff', arcane: '#6fa8ff', poison: '#9be05a', spirit: '#5fe8c0',
};
export const ELEMENT_NAME: Record<Element, string> = {
  physical: 'Körperlich', fire: 'Feuer', ice: 'Frost', lightning: 'Blitz', shadow: 'Schatten', arcane: 'Arkan', poison: 'Gift', spirit: 'Geist',
};

const cache = new Map<string, string>();
/** Findet zu einer beliebigen Inhalts-ID ein Symbol: exakt, über Alias, über Wortstamm oder über das Element. */
export function glyphFor(id: string, element?: Element): string {
  const key = `${id}|${element ?? ''}`; let g = cache.get(key);
  if (g === undefined) {
    g = GLYPHS[id] ?? GLYPHS[ALIASES[id] ?? ''];
    if (!g) { const low = id.toLowerCase(); for (const [word, target] of KEYWORDS) if (low.includes(word)) { g = GLYPHS[target]; break; } }
    g ??= GLYPHS[element ?? 'diamond'] ?? GLYPHS.diamond!; cache.set(key, g);
  }
  return g;
}
export const iconSvg = (id: string, element?: Element) => `<svg class="ic" viewBox="0 0 48 48" aria-hidden="true">${glyphFor(id, element)}</svg>`;
export function icon(id: string, element?: Element, cls = ''): HTMLElement {
  const e = document.createElement('i'); e.className = `icon ${cls}`; e.innerHTML = iconSvg(id, element); return e;
}
