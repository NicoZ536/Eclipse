/**
 * Zeigt an Rollbereichen und Reiterleisten, dass es weitergeht: `ov-u/-d/-l/-r` blenden die Kante aus und ziehen eine feine Linie.
 * Gemessen wird nur, wenn der Browser das Layout ohnehin fertig hat (ResizeObserver, `scroll`), nie dazwischen.
 */
import { setClass, setVar } from './dom';

const SEL = '.scroll,.tabs', GAP = 5, SIDES = ['ov-u', 'ov-d', 'ov-l', 'ov-r'] as const;

export interface Extent { scrollTop: number; scrollLeft: number; scrollHeight: number; scrollWidth: number; clientHeight: number; clientWidth: number }
/** Bits in der Reihenfolge oben, unten, links, rechts. `foot`: Innenrand unter dem Inhalt; fehlt nur noch er, ist nichts verdeckt. */
export const hiddenSides = (e: Extent, foot = 0): number =>
  (e.scrollTop > GAP ? 1 : 0) | (e.scrollHeight - e.clientHeight - e.scrollTop > GAP + foot ? 2 : 0) | (e.scrollLeft > GAP ? 4 : 0) | (e.scrollWidth - e.clientWidth - e.scrollLeft > GAP ? 8 : 0);
/** Seitlich zählt nur, was sich auch wischen lässt; übersteht in einer senkrechten Liste etwas, wäre der Hinweis falsch. */
const sides = (e: HTMLElement) => hiddenSides(e, feet.get(e)) & (e.matches('.tabs,.x,.xy') ? 15 : 3);
/** Innenrand unten je Bereich, gemessen in fit() */ const feet = new WeakMap<Element, number>();
/** Wohin haftet `bottom:0`? Je nach Browser an die Innenkante des Rahmens (0) oder an die des Innenrands (1). Einmal gemessen, sonst stünde das Zeichen dort zu hoch oder zu tief. */
function stickyInset(root: HTMLElement): number {
  const box = document.createElement('div'), pin = document.createElement('i'), fill = document.createElement('i'); box.style.cssText = 'position:absolute;visibility:hidden;overflow:auto;width:20px;height:40px;padding:0 0 10px;box-sizing:border-box';
  fill.style.cssText = 'display:block;height:200px'; pin.style.cssText = 'display:block;height:4px;position:sticky;bottom:0'; box.append(fill, pin); root.append(box);
  const off = box.getBoundingClientRect().bottom - pin.getBoundingClientRect().bottom; box.remove(); return off > 5 ? 1 : 0;
}

export class ScrollEdges {
  private live = new Set<HTMLElement>(); private drawn = new WeakMap<Element, number>(); /** zuletzt gezeigter Reiter je Fenster */ private shown = new WeakMap<Element, string>();
  private size = new ResizeObserver((list) => { const els = list.map((e) => e.target as HTMLElement); els.forEach((e) => this.reveal(e)); /* erst alles lesen, dann alles schreiben: abwechselnd rechnete der Browser je Bereich den Stil der ganzen Seite neu */ const fits = els.map((e) => this.fit(e)), bits = els.map(sides); els.forEach((e, i) => { fits[i]!(); this.paint(e, bits[i]!); }); });
  private tree = new MutationObserver(() => this.scan());

  constructor(private root: HTMLElement) { root.style.setProperty('--ovk', String(stickyInset(root))); root.addEventListener('scroll', (e) => { const t = e.target as HTMLElement; if (this.live.has(t)) this.paint(t, sides(t)); }, { capture: true, passive: true }); }
  /** Nur Ebenen mit Fenstern; die Kampfanzeige ändert sich je Bild und rollt nie. */
  watch(layer: Element) { this.tree.observe(layer, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'aria-selected'] }); this.scan(); }

  /** Neu angemeldete Bereiche meldet der ResizeObserver noch vor dem nächsten Bild; so messen wir geänderten Inhalt ohne erzwungenes Layout. */
  private scan() {
    for (const e of this.live) if (!e.isConnected) { this.size.unobserve(e); this.live.delete(e); }
    this.root.querySelectorAll<HTMLElement>(SEL).forEach((e) => { if (this.live.has(e)) this.size.unobserve(e); else this.live.add(e); this.size.observe(e); });
  }
  private paint(e: HTMLElement, bits: number) {
    if ((this.drawn.get(e) ?? 0) === bits && e.classList.contains('ov') === bits > 0) return; this.drawn.set(e, bits); e.classList.toggle('ov', bits > 0); SIDES.forEach((c, i) => e.classList.toggle(c, !!(bits & (1 << i))));
  }
  /** Maße für das haftende Zeichen (base.css): Zeilenabstand und Innenränder. Läuft nur im ResizeObserver, das Layout ist dort fertig. Liest sofort, das Schreiben kommt als Funktion zurück. */
  private fit(e: HTMLElement): () => void {
    const s = getComputedStyle(e), px = (v: string) => parseFloat(v) || 0, foot = px(s.paddingBottom), grid = s.display === 'grid', gap = s.display === 'flex' ? px(s.rowGap) : 0, left = px(s.paddingLeft), right = px(s.paddingRight); feet.set(e, foot);
    return () => { setClass(e, 'ov-raster', grid); setVar(e, '--ovg', `${gap}px`); setVar(e, '--ovp', `${foot}px`); setVar(e, '--ovl', `${left}px`); setVar(e, '--ovr', `${right}px`); };
  }
  /** Der gewählte Reiter darf nicht außerhalb der Leiste liegen; von Hand verschobene Leisten bleiben, wo sie sind. */
  private reveal(e: HTMLElement) {
    if (!e.classList.contains('tabs') || e.scrollWidth <= e.clientWidth) return; const tab = e.querySelector<HTMLElement>('[aria-selected="true"]'), home = e.closest('.window') ?? e; if (!tab) return;
    const id = tab.dataset.fk ?? ''; if (this.shown.get(home) === id) return; this.shown.set(home, id);
    const a = e.getBoundingClientRect(), b = tab.getBoundingClientRect(), pad = 28; if (b.left < a.left + pad) e.scrollLeft -= a.left + pad - b.left; else if (b.right > a.right - pad) e.scrollLeft += b.right - a.right + pad;
  }
}
