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

/** Schreibt nur bei Änderung in den DOM – für alles, was je Bild läuft. */
const memo = new WeakMap<Element, Map<string, unknown>>();
function changed(el: Element, key: string, v: unknown) { let m = memo.get(el); if (!m) memo.set(el, (m = new Map())); if (m.get(key) === v) return false; m.set(key, v); return true; }
export const setText = (el: Element, v: string) => { if (changed(el, 't', v)) el.textContent = v; };
export const setHtml = (el: Element, v: string) => { if (changed(el, 'h', v)) el.innerHTML = v; };
export const setVar = (el: HTMLElement, name: string, v: string | number) => { if (changed(el, name, v)) el.style.setProperty(name, String(v)); };
/** Ohne Gedächtnis: `className` wird mancherorts im Ganzen gesetzt, gemerkte Werte stimmten dann nicht mehr. */
export const setClass = (el: Element, name: string, on: boolean) => { if (el.classList.contains(name) !== on) el.classList.toggle(name, on); };
export const setStyle = (el: HTMLElement, name: 'transform' | 'opacity' | 'width' | 'display' | 'color', v: string) => { if (changed(el, '$' + name, v)) el.style[name] = v; };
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
