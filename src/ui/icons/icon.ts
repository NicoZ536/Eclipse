import type { Element } from '../../contracts/ids';
import { GLYPHS } from './glyphs';
import { ALIASES, KEYWORDS } from './aliases';

export const ELEMENT_COLOR: Record<Element, string> = {
  physical: '#e4dac4', fire: '#ff9a55', ice: '#a5dcf2', lightning: '#f5dc83', shadow: '#b08cff', arcane: '#8fb8ff', poison: '#a9d26c', spirit: '#7ddcc0',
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
/** Gestochene Fassung für große Darstellungen (ab ~30 px): Umriss, zarte Lavierung und Schraffur zur Schattenseite. */
export const engravedSvg = (id: string, element?: Element) => { const g = glyphFor(id, element); return `<svg class="ic eng" viewBox="0 0 48 48" aria-hidden="true"><g class="e-wash">${g}</g><g class="e-hatch" mask="url(#eng-hatch)">${g}</g><g class="e-line">${g}</g></svg>`; };
export function engraved(id: string, element?: Element, cls = ''): HTMLElement { const e = document.createElement('i'); e.className = `icon ${cls}`; e.innerHTML = engravedSvg(id, element); return e; }
export function icon(id: string, element?: Element, cls = ''): HTMLElement {
  const e = document.createElement('i'); e.className = `icon ${cls}`; e.innerHTML = iconSvg(id, element); return e;
}
