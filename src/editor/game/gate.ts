/** Weiche für Zeiger und Tasten im Spielrahmen. Sie meldet sich vor allen Empfängern des Spiels an: Im Bearbeiten-Betrieb erreicht das Spiel nichts davon. */
export type Listener = (e: PointerEvent | WheelEvent | KeyboardEvent | MouseEvent) => void;
export class Gate {
  /** Empfänger im Bearbeiten-Betrieb */ edit: Listener | null = null; /** hört im Spielbetrieb mit, ohne einzugreifen; `true` = verbraucht */ keys: ((e: KeyboardEvent) => boolean) | null = null;
  constructor(w: Window, readonly editing: () => boolean) {
    const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel', 'keydown', 'keyup', 'touchstart', 'touchmove', 'touchend', /* Kneifen in Safari */ 'gesturestart', 'gesturechange', 'gestureend'];
    for (const t of types) w.addEventListener(t, (e) => {
      if (!this.editing()) { if (t === 'keydown' && this.keys?.(e as KeyboardEvent)) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
      if (t === 'wheel' || t.startsWith('gesture') || t === 'contextmenu' || t === 'pointerdown' || t === 'mousedown') e.preventDefault(); e.stopImmediatePropagation(); if (/^(pointer|wheel|key|dblclick|gesture)/.test(t)) this.edit?.(e as PointerEvent);
    }, { capture: true, passive: false });
  }
}
