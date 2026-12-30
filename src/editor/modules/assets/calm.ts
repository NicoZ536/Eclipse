/** Hält einen Neuaufbau zurück, solange die Maus im Bereich gedrückt ist: Sonst verschwindet der Regler unter dem Zeiger oder ein Klick geht ins Leere. `true` = später noch einmal. */
export function holdWhilePressed(host: HTMLElement, draw: () => void): () => boolean {
  let pressed = false, owed = false;
  const release = () => { if (!pressed) return; pressed = false; for (const k of ENDS) removeEventListener(k, release, true); if (owed) { owed = false; setTimeout(draw); } };
  host.addEventListener('pointerdown', (e) => { if (pressed || e.target instanceof HTMLSelectElement) return; pressed = true; for (const k of ENDS) addEventListener(k, release, true); }, true);
  return () => { if (pressed) owed = true; return pressed; };
}
const ENDS = ['pointerup', 'pointercancel', 'dragend', 'blur'] as const;

/** Baut neu auf und behält dabei Rollstand und Tastaturfokus */
export function keepPlace(host: HTMLElement, build: () => void): void {
  const top = host.scrollTop, focused = document.activeElement; build(); host.scrollTop = top; if (focused instanceof HTMLElement && focused !== document.activeElement && host.contains(focused)) focused.focus({ preventScroll: true });
}
