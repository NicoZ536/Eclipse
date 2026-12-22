/** Ziehen auf einen Platz, mit Maus und Finger: Fähigkeiten an ihrer Rune, Gegenstände an ihrer Zelle. */
import type { Ui } from '../../core/ctx';
import { hideTip } from '../../core/tip';

const START = 9, HOLD = 260;
/** `hold`: Der Finger muss erst kurz liegen bleiben, damit sich die Liste darunter weiter schieben lässt. `drop` erhält das Ziel mit `data-drop`, über dem losgelassen wurde. `accepts` hebt passende Ziele hervor. */
export function draggable(ui: Ui, handle: HTMLElement, accepts: (target: string) => boolean, drop: (target: string) => void, hold = false) {
  let lifted = false; if (hold) handle.addEventListener('touchmove', (e) => { if (lifted && e.cancelable) e.preventDefault(); }, { passive: false }); else handle.classList.add('grab');
  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return; const id = e.pointerId, x0 = e.clientX, y0 = e.clientY; const slow = hold && e.pointerType !== 'mouse', t0 = e.timeStamp; let ghost: HTMLElement | null = null, over: HTMLElement | null = null;
    const lift = slow ? setTimeout(() => { lifted = true; handle.classList.add('lifted'); }, HOLD) : 0;
    const targets = () => [...ui.root.querySelectorAll<HTMLElement>('[data-drop]')];
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      if (!ghost) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < START) return; if (slow && m.timeStamp - t0 < HOLD) return end(m); hideTip(); ghost = handle.cloneNode(true) as HTMLElement; ghost.classList.add('drag-ghost'); ui.root.append(ghost); for (const t of targets()) t.classList.toggle('accepts', accepts(t.dataset.drop!)); }
      ghost.style.transform = `translate(${m.clientX}px,${m.clientY}px) translate(-50%,-60%) scale(1.15)`;
      const hit = document.elementsFromPoint(m.clientX, m.clientY).map((n) => (n as HTMLElement).closest<HTMLElement>('[data-drop].accepts')).find((n) => n) ?? null;
      if (hit !== over) { over?.classList.remove('over'); hit?.classList.add('over'); over = hit; }
    };
    const end = (u: PointerEvent) => {
      if (u.pointerId !== id) return; for (const [k, f] of [['pointermove', move], ['pointerup', end], ['pointercancel', end]] as const) removeEventListener(k, f); clearTimeout(lift); lifted = false; handle.classList.remove('lifted'); if (!ghost) return;
      ghost.remove(); for (const t of targets()) t.classList.remove('accepts', 'over');
      // Der Klick nach dem Loslassen gehört noch zum Ziehen.
      const swallow = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', swallow, { capture: true, once: true }); setTimeout(() => removeEventListener('click', swallow, true), 60);
      if (over && u.type === 'pointerup') drop(over.dataset.drop!);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
  handle.addEventListener('dragstart', (e) => e.preventDefault());
}
