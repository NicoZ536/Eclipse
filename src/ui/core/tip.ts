import { viewH } from '../../input/viewport';
import type { Ui } from './ctx';
import { h } from './dom';

const PAD = 8, GAP = 10;
interface Sides { left: number; top: number; right: number; bottom: number }
/** Rechts neben `at`, sonst links, sonst darunter oder darüber, immer innerhalb von `area`; ist kein Platz für alles, zählen die obere und die linke Kante. */
export function placeTip(at: Sides, size: { width: number; height: number }, area: Sides): { x: number; y: number } {
  let x = at.right + GAP, y = at.top; if (x + size.width > area.right) x = at.left - size.width - GAP;
  if (x < area.left) { x = Math.max(area.left, Math.min(area.right - size.width, (at.left + at.right - size.width) / 2)); y = at.bottom + GAP; if (y + size.height > area.bottom) y = at.top - size.height - GAP; }
  return { x, y: Math.max(area.top, Math.min(area.bottom - size.height, y)) };
}

let open: HTMLElement | null = null;
export const hideTip = () => { open?.remove(); open = null; };
/** Kurzinfo: Maus schwebt, Touch hält kurz bzw. tippt (`tap`), Tastaturfokus zeigt ebenfalls. */
export function attachTip(ui: Ui, el: HTMLElement, content: () => Node, tap = true) {
  const show = () => {
    hideTip(); const t = h('div.tip', { role: 'tooltip' }, content()); ui.root.append(t); open = t;
    const s = getComputedStyle(t), px = (v: string) => parseFloat(v) || 0; /* Aussparung und Home-Leiste, vom Stylesheet aufgelöst (.tip) */
    const area = { left: PAD + px(s.scrollMarginLeft), top: PAD + px(s.scrollMarginTop), right: innerWidth - PAD - px(s.scrollMarginRight), bottom: viewH() - PAD - px(s.scrollMarginBottom) };
    if (t.offsetHeight > area.bottom - area.top) t.classList.add('tight'); // zu hoch: Der Inhalt lässt weg, was er anderswo auch zeigt
    const { x, y } = placeTip(el.getBoundingClientRect(), t.getBoundingClientRect(), area);
    t.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  };
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); }); el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) show(); }); el.addEventListener('blur', hideTip);
  if (tap) el.addEventListener('click', () => { if (ui.input.device === 'touch' || ui.input.touch) show(); });
}
/** Eine lange Liste rollt unter dem Finger, erst ein Tipp darauf schließt sie */
globalThis.addEventListener?.('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !(e.target as Element).closest?.('.boon-list')) hideTip(); }, true); globalThis.addEventListener?.('click', (e) => { if (open?.contains(e.target as Node)) hideTip(); });
