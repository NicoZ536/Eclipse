/** Fokus über Umbauten hinweg halten: Wer mit Tastatur oder Bildschirmleser unterwegs ist, darf nie auf der leeren Seite landen. */
import type { Ui } from '../core/ctx';
import { initialFocus, topLayer } from '../core/focusnav';

const take = (e: HTMLElement | null | undefined) => { e?.focus({ preventScroll: true }); return !!e && document.activeElement === e; };
/** Zum ersten sinnvollen Element der obersten Ebene */
export const toTop = (ui: Ui) => { const top = topLayer(ui.root); return take(top && initialFocus(top)); };
/** Baut `host` um. Lag der Fokus darin und ist sein Element fort, geht er an dasselbe (`data-fk`), sonst an das erste sinnvolle. */
export function keepFocus(ui: Ui, host: HTMLElement, change: () => void) {
  const a = document.activeElement, was = a instanceof HTMLElement && host.contains(a) ? a : null; change(); if (!was || (was.isConnected && was.getClientRects().length && take(was))) return;
  const same = was.dataset.fk ? host.querySelector<HTMLElement>(`[data-fk="${CSS.escape(was.dataset.fk)}"]`) : null; if (!take(same) && !take(initialFocus(host))) toTop(ui);
}
