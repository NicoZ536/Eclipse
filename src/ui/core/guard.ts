/**
 * Schutz vor ungewollten und Rettung verlorener Tastendrücke – einmal für die ganze Oberfläche.
 * 1. Browser erzeugen nur für den ersten Finger ein `click`. Liegt der Daumen auf dem Joystick, wären alle Knöpfe tot;
 *    für weitere Finger lösen wir den Klick selbst aus.
 * 2. Nach einer ausgeführten Spielstand-Aktion (`settle`) ruhen Klicks kurz: Ein Doppeltipp träfe sonst, was nach dem Neuzeichnen
 *    an derselben Stelle liegt. Ausgenommen sind Bedienelemente mit `data-rapid` (z. B. Attributpunkte).
 * 3. Gehaltenes Enter oder Leertaste löst einen Knopf nur einmal aus.
 */
const SLOP = 14, QUIET_MS = 380, PRESSABLE = 'button,a[href],[role="button"],summary,label';

export class PressGuard {
  private quiet = 0; private extra = new Map<number, { el: HTMLElement; x: number; y: number }>();
  constructor(root: HTMLElement) {
    root.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || e.isPrimary) return; const el = (e.target as Element).closest<HTMLElement>(PRESSABLE); if (el) this.extra.set(e.pointerId, { el, x: e.clientX, y: e.clientY });
    }, true);
    const end = (e: PointerEvent, fire: boolean) => {
      const p = this.extra.get(e.pointerId); if (!p) return; this.extra.delete(e.pointerId);
      if (fire && p.el.isConnected && !p.el.matches(':disabled') && Math.hypot(e.clientX - p.x, e.clientY - p.y) < SLOP) p.el.click();
    };
    addEventListener('pointerup', (e) => end(e, true), true); addEventListener('pointercancel', (e) => end(e, false), true);
    root.addEventListener('click', (e) => { if (performance.now() < this.quiet && !(e.target as Element).closest('[data-rapid]')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    addEventListener('keydown', (e) => { if (e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && (e.target as Element | null)?.closest?.(PRESSABLE)) e.preventDefault(); }, true);
  }
  /** Nach einer Aktion mit Folgen aufrufen. */
  settle(ms = QUIET_MS) { this.quiet = performance.now() + ms; }
}
