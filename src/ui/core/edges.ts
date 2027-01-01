/**
 * Zeigt an Rollbereichen und Reiterleisten, dass es weitergeht: `ov-u/-d/-l/-r` blenden die Kante aus und ziehen eine feine Linie.
 * Gemessen wird nur, wenn der Browser das Layout ohnehin fertig hat (ResizeObserver, `scroll`), nie dazwischen.
 * Steht der Bereich still, endet der Ausschnitt unten zwischen zwei Zeilen (`--ov-cut`): Keine Zeile bleibt halb lesbar stehen, und der Winkel liegt darunter statt auf dem Text.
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

/** Zeile als Ober- und Unterkante im Bild */ export interface Row { top: number; bottom: number }
/** Wo der Ausschnitt enden muss, damit er keine Zeile durchschneidet: bei `y` oder darüber, höchstens `reach` weiter oben. null = dort liegt überall Schrift (etwa mehrere Spalten), dann blendet die Kante weich aus. `rows(y)` nennt die Zeilen auf dieser Höhe. */
export function cutAbove(y: number, reach: number, rows: (y: number) => readonly Row[]): number | null {
  for (let at = y; at >= y - reach;) { let top = Infinity; for (const q of rows(at)) { const tall = q.bottom - q.top, head = tall * 0.05, foot = tall * 0.14; /* Luft über und unter den Buchstaben; oben weniger, sonst bleiben Umlautpunkte und Oberlängen stehen */ if (q.top + head < at && q.bottom - foot > at) top = Math.min(top, q.top + head); } if (top === Infinity) return at; at = Math.min(at - 1, top - 1); }
  return null;
}
/** Von einem Kasten soll mehr zu sehen sein als sein Rand: Der erste Streifen (`from` = Oberkante) oder letzte (`from` = Unterkante) zählt wie eine Zeile, die man nicht durchschneidet. */
const RIM = 16; export const rim = (from: number, side: 'top' | 'bottom'): Row => (side === 'top' ? { top: from - 0.5, bottom: from + RIM } : { top: from - RIM, bottom: from + 0.5 });
/** Hat das Element einen sichtbaren Kasten? */ const boxed = (n: Element) => { const s = getComputedStyle(n); return parseFloat(s.borderTopWidth) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderBottomWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(s.backgroundColor); };
/** Schriftzeilen im Bereich `e`, die auf Höhe `y` liegen, dazu die Ränder von Kästen an der Kante `side` */
function rowsAt(e: HTMLElement, l: number, r: number, y: number, tall: number, side: 'top' | 'bottom'): Row[] {
  const seen = new Set<Element>(), out: Row[] = [], range = document.createRange();
  for (let x = l + 6; x < r; x += 18) for (const n of document.elementsFromPoint(x, y)) { if (n === e) break; if (seen.has(n) || !e.contains(n)) continue; seen.add(n); { const q = n.getBoundingClientRect(); if (Math.abs(q[side] - y) < RIM && q.height > RIM * 2 && boxed(n)) out.push(rim(q[side], side)); } for (const t of n.childNodes) if (t.nodeType === 3 && t.textContent!.trim()) { range.selectNodeContents(t); for (const q of range.getClientRects()) if (q.width > 1 && q.height < tall) out.push(q); } }
  return out;
}

/** Von einem Zeichen (Seltenheit, Raute, Symbol) soll mindestens die Hälfte zu sehen sein, sonst steht nur eine Spitze am Rand. */
export const crown = (q: Row, side: 'top' | 'bottom'): Row => { const half = (q.bottom - q.top) / 2; return side === 'top' ? { top: q.top, bottom: q.top + half } : { top: q.top + half, bottom: q.bottom }; };
/** Kleine Zeichen, die im Ausschnitt oder an seiner Kante liegen. Eigens gesucht: Sie nehmen meist keinen Finger an, `elementsFromPoint` sieht sie nicht. */
const signsIn = (e: HTMLElement, view: DOMRect, tall: number): Row[] => [...e.querySelectorAll('svg,i,.rk-mark')].map((n) => n.getBoundingClientRect()).filter((q) => q.width > 3 && q.height > 3 && q.height < tall && q.bottom > view.top && q.top < view.bottom);

const CUTS = ['--ov-cut', '--ov-soft', '--ov-cutu', '--ov-softu'];
/** Dasselbe für die obere Kante, von oben nach unten gesucht */
export const cutBelow = (y: number, reach: number, rows: (y: number) => readonly Row[]): number | null => { const c = cutAbove(-y, reach, (at) => rows(-at).map((q) => ({ top: -q.bottom, bottom: -q.top }))); return c === null ? null : -c; };

export class ScrollEdges {
  /** Breite des Rahmens, den `ov-rand` gibt, wie der Browser sie rundet */ private rim = '';
  /** wartet, bis der Bereich steht */ private still = new Map<HTMLElement, ReturnType<typeof setTimeout>>(); private cut = new WeakSet<Element>();
  private live = new Set<HTMLElement>(); private drawn = new WeakMap<Element, number>(); /** zuletzt gezeigter Reiter je Fenster */ private shown = new WeakMap<Element, string>();
  private size = new ResizeObserver((list) => { const els = list.map((e) => e.target as HTMLElement); els.forEach((e) => this.reveal(e)); /* erst alles lesen, dann alles schreiben: abwechselnd rechnete der Browser je Bereich den Stil der ganzen Seite neu */ const fits = els.map((e) => this.fit(e)), bits = els.map(sides); els.forEach((e, i) => { fits[i]!(); this.paint(e, bits[i]!); this.settle(e, 30); }); });
  private tree = new MutationObserver(() => this.scan());

  constructor(private root: HTMLElement) { root.style.setProperty('--ovk', String(stickyInset(root))); this.line(); globalThis.addEventListener?.('resize', () => this.line()); root.addEventListener('scroll', (e) => { const t = e.target as HTMLElement; if (!this.live.has(t)) return; this.paint(t, sides(t)); if (this.cut.has(t)) this.soften(t); this.settle(t, 110); }, { capture: true, passive: true }); }
  /** Browser runden den Rahmen auf ganze Bildpunkte ab, die Maske nicht: Wäre sie dicker als er, schimmerte über der Linie ein Streifen der nächsten Zeile durch. Beide nehmen darum das gerundete Maß; es ändert sich mit dem Zoom. */
  private line() { this.root.style.setProperty('--lw', ''); const probe = document.createElement('i'); probe.className = 'ov-rand'; this.root.append(probe); this.rim = getComputedStyle(probe).borderTopWidth; probe.remove(); /* Die Zugabe, weil 1,3333 px sonst noch einmal abgerundet würden */ this.root.style.setProperty('--lw', `${parseFloat(this.rim) + 0.01}px`); }
  /** Nur Ebenen mit Fenstern; die Kampfanzeige ändert sich je Bild und rollt nie. */
  watch(layer: Element) { this.tree.observe(layer, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open', 'aria-selected'] }); this.scan(); }

  /** Neu angemeldete Bereiche meldet der ResizeObserver noch vor dem nächsten Bild; so messen wir geänderten Inhalt ohne erzwungenes Layout. */
  private scan() {
    for (const e of this.live) if (!e.isConnected) { this.size.unobserve(e); this.live.delete(e); clearTimeout(this.still.get(e)); this.still.delete(e); }
    this.root.querySelectorAll<HTMLElement>(SEL).forEach((e) => { if (this.live.has(e)) this.size.unobserve(e); else { this.live.add(e); /* vor der ersten Messung, sonst änderte der Rahmen das Maß und alles liefe noch einmal */ if (!e.matches('.tabs,.x')) e.classList.add('ov-rand'); } this.size.observe(e); });
  }
  private soften(e: HTMLElement) { this.cut.delete(e); for (const v of CUTS) e.style.removeProperty(v); }
  private settle(e: HTMLElement, ms: number) {
    clearTimeout(this.still.get(e)); if (!(this.drawn.get(e)! & 3) || typeof document.elementsFromPoint !== 'function') { this.still.delete(e); return; }
    this.still.set(e, setTimeout(() => { this.still.delete(e); if (e.isConnected) this.snap(e); }, ms));
  }
  /** Läuft nur im Stillstand, einmal je Halt: erst lesen, dann schreiben */
  private snap(e: HTMLElement) {
    const b = e.getBoundingClientRect(), bits = this.drawn.get(e)!, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; if (b.width < 1 || !(bits & 3)) return;
    const reach = Math.min(rem * 2.6, b.height * 0.4), signs = signsIn(e, b, rem * 3), rows = (side: 'top' | 'bottom') => (at: number) => [...rowsAt(e, b.left, b.right, at, rem * 3, side), ...signs.map((q) => crown(q, side))], low = bits & 2 ? cutAbove(b.bottom - rem * 1.1, reach, rows('top')) : null, high = bits & 1 ? cutBelow(b.top + 2, Math.min(reach, rem * 2), rows('bottom')) : null;
    this.soften(e); if (low === null && high === null) return; this.cut.add(e);
    if (low !== null) { e.style.setProperty('--ov-cut', `${(b.bottom - low).toFixed(1)}px`); e.style.setProperty('--ov-soft', '1px'); } if (high !== null) { e.style.setProperty('--ov-cutu', `${(high - b.top).toFixed(1)}px`); e.style.setProperty('--ov-softu', '1px'); }
  }
  private paint(e: HTMLElement, bits: number) {
    if ((this.drawn.get(e) ?? 0) === bits && e.classList.contains('ov') === bits > 0) return; this.drawn.set(e, bits); e.classList.toggle('ov', bits > 0); SIDES.forEach((c, i) => e.classList.toggle(c, !!(bits & (1 << i))));
  }
  /** Maße für das haftende Zeichen (base.css): Zeilenabstand und Innenränder. Läuft nur im ResizeObserver, das Layout ist dort fertig. Liest sofort, das Schreiben kommt als Funktion zurück. */
  private fit(e: HTMLElement): () => void {
    const s = getComputedStyle(e), px = (v: string) => parseFloat(v) || 0, foot = px(s.paddingBottom), /* --ov-ganz: ein Raster, über dessen ganze Höhe das Zeichen haften kann, siehe .gift-row */ grid = s.display === 'grid' && !s.getPropertyValue('--ov-ganz'), gap = s.display === 'flex' ? px(s.rowGap) : 0, left = px(s.paddingLeft), right = px(s.paddingRight), /* steht dort unser Rahmen (`ov-rand`) oder ein eigener? */ own = !e.classList.contains('ov-rand') || px(s.borderLeftWidth) > 0 || s.borderTopWidth !== this.rim; feet.set(e, foot);
    return () => { setClass(e, 'ov-raster', grid); setClass(e, 'ov-eigen', own); setVar(e, '--ovg', `${gap}px`); setVar(e, '--ovp', `${foot}px`); setVar(e, '--ovl', `${left}px`); setVar(e, '--ovr', `${right}px`); };
  }
  /** Der gewählte Reiter darf nicht außerhalb der Leiste liegen; von Hand verschobene Leisten bleiben, wo sie sind. */
  private reveal(e: HTMLElement) {
    if (!e.classList.contains('tabs') || e.scrollWidth <= e.clientWidth) return; const tab = e.querySelector<HTMLElement>('[aria-selected="true"]'), home = e.closest('.window') ?? e; if (!tab) return;
    const id = tab.dataset.fk ?? ''; if (this.shown.get(home) === id) return; this.shown.set(home, id);
    const a = e.getBoundingClientRect(), b = tab.getBoundingClientRect(), pad = 28; if (b.left < a.left + pad) e.scrollLeft -= a.left + pad - b.left; else if (b.right > a.right - pad) e.scrollLeft += b.right - a.right + pad;
  }
}
