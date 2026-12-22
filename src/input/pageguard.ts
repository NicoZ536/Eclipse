/** Hält Safari und Chrome davon ab, während des Spiels zu scrollen, zu zoomen oder Textmenüs zu öffnen. */
const FREE = '.scroll,.tabs,.scroll *,input,textarea,select';

export function guardPage(canvas: HTMLCanvasElement, touchLayer: HTMLElement) {
  const stop = (e: Event) => { if (e.cancelable) e.preventDefault(); }, hard = { passive: false } as const;
  // Auf Spielfläche und Tasten erzeugt der Browser keine Klicks, Lupen oder Doppeltipp-Zooms mehr. Zeigerereignisse kommen weiterhin an.
  for (const el of [canvas, touchLayer]) for (const t of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'selectstart']) el.addEventListener(t, stop, hard);
  document.addEventListener('touchmove', (e) => { const t = e.target; if (e.touches.length > 1 || !(t instanceof Element) || !t.closest(FREE)) stop(e); }, hard);
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, stop, hard);
  document.addEventListener('dblclick', (e) => { if (!(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) stop(e); }, hard);
  // Seitenzoom über Strg+Mausrad bzw. Trackpad
  document.addEventListener('wheel', (e) => { if (e.ctrlKey) stop(e); }, hard);
}
