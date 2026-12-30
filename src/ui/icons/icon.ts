import { type Element, weaponKin } from '../../contracts/ids';
import { findBase } from '../../data/items';
import { stencil } from '../core/dom';
import { GLYPHS } from './glyphs';
import { gearGlyph } from './gear';
import { ALIASES, KEYWORDS } from './aliases';
import { CONTENT_ALIASES } from './content';

export const ELEMENT_COLOR: Record<Element, string> = {
  physical: '#e4d8ba', fire: '#ff8a3c', ice: '#a5dcf2', lightning: '#f3dd8a', shadow: '#b79aff', arcane: '#9dbdf0', poison: '#a9d26c', spirit: '#6fdcc9',
};
export const ELEMENT_NAME: Record<Element, string> = {
  physical: 'Körperlich', fire: 'Feuer', ice: 'Frost', lightning: 'Blitz', shadow: 'Schatten', arcane: 'Arkan', poison: 'Gift', spirit: 'Geist',
};

const cache = new Map<string, string>();
/** Findet zu einer beliebigen Inhalts-ID ein Symbol: exakt, über Alias, über Wortstamm oder über das Element. */
export function glyphFor(id: string, element?: Element): string {
  const key = `${id}|${element ?? ''}`; let g = cache.get(key);
  if (g === undefined) {
    const look = id.startsWith('gear:') ? findBase(id.slice(5))?.look?.() : undefined; if (look) { g = gearGlyph(look); cache.set(key, g); return g; }
    /* Eigene Waffenarten zeigen das Zeichen ihres Vorbilds */ if (id.startsWith('w_x_')) id = `w_${weaponKin(id.slice(2))}`;
    g = GLYPHS[id] ?? GLYPHS[CONTENT_ALIASES[id] ?? ALIASES[id] ?? ''];
    if (!g) { const low = id.toLowerCase(); for (const [word, target] of KEYWORDS) if (low.includes(word)) { g = GLYPHS[target]; break; } }
    g ??= GLYPHS[element ?? 'diamond'] ?? GLYPHS.diamond!; cache.set(key, g);
  }
  return g;
}
/** Fertige Texte je Zeichen: Manche Anzeige fragt je Bild danach und bekommt so stets dieselbe Zeichenkette. */
const once = (make: (id: string, element?: Element) => string) => { const known = new Map<Element | undefined, Map<string, string>>(); return (id: string, element?: Element) => { let m = known.get(element); if (!m) known.set(element, (m = new Map())); let s = m.get(id); if (s === undefined) m.set(id, (s = make(id, element))); return s; }; };
/** Eigene Bilder als Zeichen (`asset:<Datei>`); die Adresse nennt das Inhaltspaket */ export const pictures: { url(id: string): string | undefined } = { url: () => undefined };
const own = (id: string, cls: string): string | null => (id.startsWith('asset:') ? `<svg class="ic ${cls}" viewBox="0 0 48 48" aria-hidden="true"><image href="${(pictures.url(id.slice(6)) ?? '').replace(/["<&]/g, '')}" width="48" height="48"/></svg>` : null);
const drawn = once((id, element) => `<svg class="ic" viewBox="0 0 48 48" aria-hidden="true">${glyphFor(id, element)}</svg>`);
export const iconSvg = (id: string, element?: Element): string => own(id, '') ?? drawn(id, element);
/** Gestochene Fassung für große Darstellungen (ab ~30 px): Umriss, zarte Lavierung und Schraffur zur Schattenseite. */
const etched = once((id, element) => { const g = glyphFor(id, element); return `<svg class="ic eng" viewBox="0 0 48 48" aria-hidden="true"><g class="e-wash">${g}</g><g class="e-hatch" mask="url(#eng-hatch)">${g}</g><g class="e-line">${g}</g></svg>`; });
export const engravedSvg = (id: string, element?: Element): string => own(id, 'eng') ?? etched(id, element);
const stamp = (svg: string, cls: string) => { const e = stencil(svg, () => svg); e.className = `icon ${cls}`; return e; };
export function engraved(id: string, element?: Element, cls = ''): HTMLElement { return stamp(engravedSvg(id, element), cls); }
export function icon(id: string, element?: Element, cls = ''): HTMLElement { return stamp(iconSvg(id, element), cls); }
