import { viewH } from '../../input/viewport';
import type { Ui } from './ctx';
import { h } from './dom';

let open: HTMLElement | null = null;
export const hideTip = () => { open?.remove(); open = null; };
/** Kurzinfo: Maus schwebt, Touch hält kurz bzw. tippt (`tap`), Tastaturfokus zeigt ebenfalls. */
export function attachTip(ui: Ui, el: HTMLElement, content: () => Node, tap = true) {
  const show = () => {
    hideTip(); const t = h('div.tip', { role: 'tooltip' }, content()); ui.root.append(t); open = t;
    if (t.offsetHeight > viewH() - 16) t.classList.add('tight'); // zu hoch: Der Inhalt lässt weg, was er anderswo auch zeigt
    const r = el.getBoundingClientRect(), b = t.getBoundingClientRect(), pad = 8; let x = r.right + 10, y = r.top;
    if (x + b.width > innerWidth - pad) x = r.left - b.width - 10;
    if (x < pad) { x = Math.max(pad, Math.min(innerWidth - b.width - pad, r.left + r.width / 2 - b.width / 2)); y = r.bottom + 10; if (y + b.height > viewH() - pad) y = r.top - b.height - 10; }
    t.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.max(pad, Math.min(viewH() - b.height - pad, y)))}px)`;
  };
  el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); }); el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) show(); }); el.addEventListener('blur', hideTip);
  if (tap) el.addEventListener('click', () => { if (ui.input.device === 'touch' || ui.input.touch) show(); });
}
addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') hideTip(); }, true);
