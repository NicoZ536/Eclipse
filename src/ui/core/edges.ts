/**
 * Zeigt an Rollbereichen und Reiterleisten, dass es weitergeht: `ov-u/-d/-l/-r` blenden die Kante aus und ziehen eine feine Linie.
 * Gemessen wird nur, wenn der Browser das Layout ohnehin fertig hat (ResizeObserver, `scroll`), nie dazwischen.
 */
const SEL = '.scroll,.tabs', GAP = 5, SIDES = ['ov-u', 'ov-d', 'ov-l', 'ov-r'] as const;

export interface Extent { scrollTop: number; scrollLeft: number; scrollHeight: number; scrollWidth: number; clientHeight: number; clientWidth: number }
/** Bits in der Reihenfolge oben, unten, links, rechts. */
export const hiddenSides = (e: Extent): number =>
  (e.scrollTop > GAP ? 1 : 0) | (e.scrollHeight - e.clientHeight - e.scrollTop > GAP ? 2 : 0) | (e.scrollLeft > GAP ? 4 : 0) | (e.scrollWidth - e.clientWidth - e.scrollLeft > GAP ? 8 : 0);
/** Seitlich zählt nur, was sich auch wischen lässt; übersteht in einer senkrechten Liste etwas, wäre der Hinweis falsch. */
const sides = (e: HTMLElement) => hiddenSides(e) & (e.matches('.tabs,.x,.xy') ? 15 : 3);

export class ScrollEdges {
  private live = new Set<HTMLElement>(); private drawn = new WeakMap<Element, number>(); /** zuletzt gezeigter Reiter je Fenster */ private shown = new WeakMap<Element, string>();
  private size = new ResizeObserver((list) => { const els = list.map((e) => e.target as HTMLElement); for (const e of els) this.reveal(e); const bits = els.map(sides); els.forEach((e, i) => this.paint(e, bits[i]!)); });
  private tree = new MutationObserver(() => this.scan());

  constructor(private root: HTMLElement) { root.addEventListener('scroll', (e) => { const t = e.target as HTMLElement; if (this.live.has(t)) this.paint(t, sides(t)); }, { capture: true, passive: true }); }
  /** Nur Ebenen mit Fenstern; die Kampfanzeige ändert sich je Bild und rollt nie. */
  watch(layer: Element) { this.tree.observe(layer, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'aria-selected'] }); this.scan(); }

  /** Neu angemeldete Bereiche meldet der ResizeObserver noch vor dem nächsten Bild; so messen wir geänderten Inhalt ohne erzwungenes Layout. */
  private scan() {
    for (const e of this.live) if (!e.isConnected) { this.size.unobserve(e); this.live.delete(e); }
    this.root.querySelectorAll<HTMLElement>(SEL).forEach((e) => { if (this.live.has(e)) this.size.unobserve(e); else this.live.add(e); this.size.observe(e); });
  }
  private paint(e: HTMLElement, bits: number) {
    if ((this.drawn.get(e) ?? 0) === bits && e.classList.contains('ov') === bits > 0) return; this.drawn.set(e, bits); if (bits & 2) this.fit(e); e.classList.toggle('ov', bits > 0); SIDES.forEach((c, i) => e.classList.toggle(c, !!(bits & (1 << i))));
  }
  /** Zeilenabstand für das haftende Zeichen (base.css); das Layout ist an beiden Aufrufstellen fertig. */
  private fit(e: HTMLElement) { const s = getComputedStyle(e), gap = s.display === 'flex' ? parseFloat(s.rowGap) || 0 : 0; e.classList.toggle('ov-raster', s.display === 'grid'); if (gap) e.style.setProperty('--ovg', `${gap}px`); }
  /** Der gewählte Reiter darf nicht außerhalb der Leiste liegen; von Hand verschobene Leisten bleiben, wo sie sind. */
  private reveal(e: HTMLElement) {
    if (!e.classList.contains('tabs') || e.scrollWidth <= e.clientWidth) return; const tab = e.querySelector<HTMLElement>('[aria-selected="true"]'), home = e.closest('.window') ?? e; if (!tab) return;
    const id = tab.dataset.fk ?? ''; if (this.shown.get(home) === id) return; this.shown.set(home, id);
    const a = e.getBoundingClientRect(), b = tab.getBoundingClientRect(), pad = 28; if (b.left < a.left + pad) e.scrollLeft -= a.left + pad - b.left; else if (b.right > a.right - pad) e.scrollLeft += b.right - a.right + pad;
  }
}
