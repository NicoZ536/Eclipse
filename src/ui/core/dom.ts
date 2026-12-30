/** Kleine DOM-Werkzeuge ohne Framework. */
export type Child = Node | string | number | null | undefined | false | Child[];
type Props = { [k: string]: unknown };

/** `h('button.btn.primary', { onclick }, 'Text')` */
export function h<T extends HTMLElement = HTMLElement>(tag: string, props?: Props | Child, ...children: Child[]): T {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props !== null && props !== undefined && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) children.unshift(props as Child);
  else if (props) for (const [k, v] of Object.entries(props as Props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className += (el.className ? ' ' : '') + String(v);
    else if (k === 'style') el.style.cssText = String(v);
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  append(el, children); return el as T;
}
export function append(el: Node, children: Child[]) {
  for (const c of children) { if (c === null || c === undefined || c === false) continue; if (Array.isArray(c)) append(el, c); else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c))); }
}

const stencils = new Map<string, HTMLElement>();
/** Feste Zeichnungen: `make` liefert den Quelltext einmal, danach wird nur noch kopiert. Fenster setzen Dutzende davon auf einen Schlag; das Lesen kostete dort mehr als alles Übrige. */
export function stencil(key: string, make: () => string): HTMLElement {
  let e = stencils.get(key); if (!e) { e = document.createElement('i'); e.innerHTML = make(); stencils.set(key, e); } return e.cloneNode(true) as HTMLElement;
}

/** Schreibt nur bei Änderung in den DOM – für alles, was je Bild läuft. */
const memo = Symbol('Stand'), flags = Symbol('Klassen'), spot = Symbol('Ort');
type Marked = Element & { [memo]?: Map<string, unknown>; /** eigene Tabelle: Ein zusammengesetzter Schlüssel entstünde bei jeder Abfrage neu, im Gefecht hundertfach je Bild */ [flags]?: Map<string, boolean>; [spot]?: { x: number; y: number; tail: string } };
function changed(el: Marked, key: string, v: unknown) { const m = (el[memo] ??= new Map()); if (m.get(key) === v) return false; m.set(key, v); return true; }
/** Ein vorhandener Text wird überschrieben statt ausgetauscht: Ein neuer Knoten hieße für den Browser, dass sich der Baum geändert hat. */
export const setText = (el: Element, v: string) => { if (!changed(el, 't', v)) return; const c = el.firstChild; if (v && c && c === el.lastChild && c.nodeType === 3) (c as Text).data = v; else el.textContent = v; };
export const setHtml = (el: Element, v: string) => { if (changed(el, 'h', v)) el.innerHTML = v; };
export const setVar = (el: HTMLElement, name: string, v: string | number) => { if (changed(el, name, v)) el.style.setProperty(name, String(v)); };
/** Ohne Gedächtnis: `className` wird mancherorts im Ganzen gesetzt, gemerkte Werte stimmten dann nicht mehr. */
export const setClass = (el: Element, name: string, on: boolean) => { if (el.classList.contains(name) !== on) el.classList.toggle(name, on); };
/** Skalierung längs der Waagerechten in Schritten von 1/`steps`; geschrieben wird nur ein neuer Schritt. */
export const setScale = (el: HTMLElement, frac: number, steps = 1000) => { const n = Math.round(Math.max(0, Math.min(1, frac)) * steps); if (changed(el, 's', n)) el.style.transform = `scaleX(${n / steps})`; };
/** Deckkraft auf ein Hundertstel genau; nicht mit `setStyle(…,'opacity')` am selben Element mischen. */
export const setAlpha = (el: HTMLElement, v: number) => { const n = Math.round(v * 100); if (changed(el, 'a', n)) el.style.opacity = String(n / 100); };
const STYLE = { transform: '$transform', opacity: '$opacity', width: '$width', height: '$height', display: '$display', color: '$color', fontSize: '$fontSize', marginLeft: '$marginLeft', marginRight: '$marginRight' } as const;
/** Orte eines Elements setzt entweder `setPlace` oder `setStyle(…,'transform')`, nie beides. */
export const setStyle = (el: HTMLElement, name: 'transform' | 'opacity' | 'width' | 'height' | 'display' | 'color' | 'fontSize' | 'marginLeft' | 'marginRight', v: string) => { if (changed(el, STYLE[name], v)) el.style[name] = v; };
/** Wie `setClass`, aber mit Gedächtnis: nur für Elemente, deren `className` niemand im Ganzen setzt und deren Klasse `name` sonst niemand ändert. */
export const setFlag = (el: Element & Marked, name: string, on: boolean) => { const m = (el[flags] ??= new Map()); if (m.get(name) === on) return; m.set(name, on); el.classList.toggle(name, on); };
/** Ort in Bildpunkten auf ein Zehntel genau, dahinter eine feste Ausrichtung. Die Zeichenkette entsteht erst, wenn sich etwas bewegt hat. */
export const setPlace = (el: HTMLElement & Marked, x: number, y: number, tail = '') => {
  const X = Math.round(x * 10), Y = Math.round(y * 10), p = (el[spot] ??= { x: NaN, y: NaN, tail: '' }); if (p.x === X && p.y === Y && p.tail === tail) return; p.x = X; p.y = Y; p.tail = tail; el.style.transform = `translate3d(${X / 10}px,${Y / 10}px,0)${tail}`;
};
export const setAttr = (el: Element, name: string, v: string) => { if (changed(el, '@' + name, v)) el.setAttribute(name, v); };

/** Baut den Inhalt neu auf und erhält Scrollstände (`data-keep`) sowie den Fokus (`data-fk`). */
export function redraw(host: HTMLElement, children: Child[]) {
  const scroll = new Map<string, [number, number]>();
  host.querySelectorAll<HTMLElement>('[data-keep]').forEach((e) => scroll.set(e.dataset.keep!, [e.scrollLeft, e.scrollTop]));
  // Wer schon da war und wieder eingesetzt wird, soll nicht noch einmal einblenden
  const old = new Set<unknown>(host.querySelectorAll('*'));
  const fk = host.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset?.fk : undefined;
  host.replaceChildren(); append(host, children);
  host.querySelectorAll<HTMLElement>('[data-keep]').forEach((e) => { const s = scroll.get(e.dataset.keep!); if (s) { e.scrollLeft = s[0]; e.scrollTop = s[1]; } });
  if (fk) host.querySelector<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
  if (old.size && host.isConnected) for (const a of host.getAnimations?.({ subtree: true }) ?? []) { const e = a.effect as KeyframeEffect | null; if (old.has(e?.target) && e!.getComputedTiming().endTime !== Infinity) a.finish(); }
}
