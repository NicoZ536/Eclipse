/** Zerlegt einen berechneten `cursor`-Wert in Bild und Spitze; ohne Bild (Textfeld, ausgeblendet) gibt es nichts zu zeichnen. */
export function cursorImage(value: string): { image: string; x: number; y: number } | null {
  const m = /^(.+\)) ([\d.]+) ([\d.]+)\s*,/.exec(value); return m ? { image: m[1]!, x: +m[2]!, y: +m[3]! } : null;
}

/**
 * Vertretung für den Mauszeiger: macOS blendet ihn bei jedem Tastendruck aus, bis sich die Maus bewegt, und eine Seite kann das nicht abstellen.
 * Solange zeichnet das Spiel denselben Zeiger an derselben Stelle selbst. Wo das System ihn stehen lässt, liegen beide deckungsgleich übereinander.
 */
export function installStandin() {
  const el = document.createElement('i'); el.id = 'zeiger'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); document.body.append(el);
  let x = 0, y = 0, inside = false, timer = 0;
  const hide = () => { if (!timer) return; clearInterval(timer); timer = 0; el.hidden = true; };
  /** Der Zeiger wechselt auch ohne Mausbewegung sein Bild, etwa wenn ein Fenster aufgeht oder ein Kampf beginnt. */
  const draw = () => {
    const under = document.elementFromPoint(x, y), c = under && cursorImage(getComputedStyle(under).cursor); el.hidden = !c; if (!c) return;
    el.style.backgroundImage = c.image; el.style.transform = `translate(${x - c.x}px,${y - c.y}px)`;
  };
  const on = { capture: true, passive: true }, track = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') { inside = false; return hide(); }
    if (inside && e.clientX === x && e.clientY === y) return; // Browser melden Bewegungen auch, wenn sich nur die Seite unter der ruhenden Maus ändert
    x = e.clientX; y = e.clientY; inside = true; hide();
  };
  addEventListener('pointermove', track, on); addEventListener('pointerdown', track, on);
  document.documentElement.addEventListener('mouseleave', () => { inside = false; hide(); }); addEventListener('blur', hide);
  addEventListener('keydown', () => { if (!inside || timer) return; timer = window.setInterval(draw, 100); draw(); }, on);
}
