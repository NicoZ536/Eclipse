/**
 * Zeichnet jemand eine Liste neu, während darin die Maus gedrückt ist, verschwindet die gedrückte Zeile vor dem Loslassen: Der Browser meldet dann keinen Klick und
 * bricht ein begonnenes Ziehen ab. Deshalb warten Listen, die sich von selbst auffrischen, mit `whenFree` auf das Loslassen. Wo das jemand vergisst, holt `watchPress` den Klick nach.
 */
let held: Element | null = null, dragged = false; const owed = new Map<Element, () => void>();

/** Was in diesem Bereich gerade gedrückt oder gezogen wird; null = nichts */
export const pressing = (area: Element): Element | null => (held && area.contains(held) ? held : null);
/** Läuft sofort oder, solange in `area` gedrückt wird, einmal nach dem Loslassen. Je Bereich gilt der letzte Auftrag. */
export function whenFree(area: Element, fn: () => void): void { if (pressing(area)) owed.set(area, fn); else { owed.delete(area); fn(); } }

const settle = () => { if (held) return; const l = [...owed.values()]; owed.clear(); for (const fn of l) { try { fn(); } catch (e) { console.error('Aufgeschobenes Neuzeichnen', e); } } };
const release = () => { held = null; dragged = false; setTimeout(settle); };

const ACTIVE = 'button,a,input,select,label,[role],[tabindex],[data-id],[data-key]';
/** Woran sich dasselbe Bedienelement nach dem Neuzeichnen erkennen lässt */
const mark = (e: Element) => JSON.stringify([e.tagName, e.getAttribute('role'), e.getAttribute('aria-label') ?? e.getAttribute('title') ?? e.textContent, { ...(e as HTMLElement).dataset }]);

export function watchPress(w: Window = window): void {
  let from: { target: Element; active: Element | null; mark: string; x: number; y: number } | null = null, lost = false;
  // Auch wer nur kurz herausgenommen und als dasselbe Element wieder eingesetzt wird, bekommt keinen Klick mehr.
  const see = (l: MutationRecord[]) => { if (from && !lost) lost = l.some((m) => [...m.removedNodes].some((n) => n.contains(from!.target))); }, eye = new MutationObserver(see);
  const twin = (x: number, y: number): HTMLElement | null => { const e = w.document.elementFromPoint(x, y)?.closest<HTMLElement>(ACTIVE) ?? null; return e && from && mark(e) === from.mark ? e : null; };
  w.addEventListener('pointerdown', (e) => {
    const t = e.target instanceof Element ? e.target : null; held = t; dragged = false; const active = t?.closest(ACTIVE) ?? null;
    from = t && active && e.button === 0 ? { target: t, active, mark: mark(active), x: e.clientX, y: e.clientY } : null; lost = false; eye.disconnect(); if (from) eye.observe(w.document, { childList: true, subtree: true });
  }, true);
  w.addEventListener('pointerup', (e) => {
    const was = from; see(eye.takeRecords()); eye.disconnect(); release(); if (!was || (was.target.isConnected && !lost) || Math.hypot(e.clientX - was.x, e.clientY - was.y) > 6) return;
    // Der Browser meldet den Klick gar nicht oder am umgebenden Kasten; gemeint war das neue Gegenstück der gedrückten Stelle.
    const astray = (c: Event) => { if (c.isTrusted) { c.stopImmediatePropagation(); c.preventDefault(); } }; w.addEventListener('click', astray, true);
    setTimeout(() => { w.removeEventListener('click', astray, true); if (from === was) twin(e.clientX, e.clientY)?.click(); });
  }, true);
  // Ein Klick und ein Ablegen gelten schon: Was sie auslösen, zeichnet sofort.
  w.addEventListener('click', () => { if (held) release(); }, true); w.addEventListener('drop', () => { if (held) release(); }, true);
  // Beginnt ein Ziehen, meldet der Browser `pointercancel`; losgelassen ist erst mit `dragend`.
  w.addEventListener('dragstart', () => { dragged = true; }, true); w.addEventListener('dragend', release, true);
  w.addEventListener('pointercancel', () => { eye.disconnect(); if (!dragged) release(); }, true); w.addEventListener('blur', () => { if (!dragged) release(); });
  // Fällt das Ende eines Ziehens weg (Quelle entfernt), zeigt es die nächste Bewegung ohne gedrückte Taste.
  w.addEventListener('pointermove', (e) => { if (held && !e.buttons) release(); }, true);
}
