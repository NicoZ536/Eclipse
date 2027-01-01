/** Rad, zwei Finger oder Kneifen? Der Browser meldet alles drei als Rad. Entschieden wird einmal je Geste und bis zu ihrem Ende beibehalten, damit das Bild mitten im Streichen nicht plötzlich zoomt. */
export type Device = 'auto' | 'mouse' | 'trackpad';
export type Roll = 'pinch' | 'scroll' | 'wheel';
export interface WheelLike { /** aus Safaris eigener Geste (`pinchAsWheel`) */ pinch?: boolean; deltaX: number; deltaY: number; deltaMode: number; ctrlKey: boolean; timeStamp: number; wheelDeltaY?: number; wheelDeltaX?: number }

/** Pause, nach der eine neue Geste beginnt (ms) */ const REST = 280;
/** Ein einzelnes Ereignis für sich genommen */
export function guess(e: WheelLike): 'mouse' | 'trackpad' {
  if (e.deltaMode !== 0) return 'mouse'; /* schräg geht nur mit Fingern */ if (e.deltaX && e.deltaY) return 'trackpad'; const d = e.deltaY || e.deltaX, w = e.deltaY ? e.wheelDeltaY : e.wheelDeltaX; if (!d) return 'trackpad';
  if (w === undefined || !w) return Math.abs(d) >= 50 ? 'mouse' : 'trackpad';
  /* Ganze Rasten (40 Punkte und mehr) gleich zu Beginn: Maus ohne Beschleunigung, in Safari auch genau das Dreifache. Finger beginnen mit wenigen Punkten. */ if (w % 120 === 0 && Math.abs(d) >= 40) return 'mouse';
  /* macOS: Finger melden genau das Dreifache, eine Maus mit Beschleunigung krumme Werte */ if (Math.abs(w + 3 * d) < 1e-6) return 'trackpad'; if (Math.abs(w + 3 * d) < 0.05) return 'mouse'; return Math.abs(w) % 120 === 0 ? 'mouse' : 'trackpad';
}
export class Wheel {
  private kind: 'mouse' | 'trackpad' | null = null; private at = -1e9; /** zuletzt sicher erkannt, für den Hinweis beim ersten Mal */ seen: 'mouse' | 'trackpad' | null = null;
  read(e: WheelLike, device: Device = 'auto'): Roll {
    if (e.pinch) { this.at = e.timeStamp; this.kind = this.seen = 'trackpad'; return 'pinch'; } const fresh = e.timeStamp - this.at > REST; this.at = e.timeStamp; if (device !== 'auto') this.kind = device; else if (fresh || !this.kind) this.kind = guess(e); this.seen = this.kind; return this.kind === 'mouse' ? 'wheel' : e.ctrlKey ? 'pinch' : 'scroll';
  }
}
/** Faktor des Abstands für ein Ereignis: Rad je Raste, Kneifen stufenlos. Nie mehr als etwa ein Viertel auf einmal. */
export function factor(e: WheelLike, roll: Roll, speed = 1): number {
  const px = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 100 : e.deltaY || e.deltaX, most = (v: number) => Math.max(-0.28, Math.min(0.28, v)); if (roll === 'pinch') return Math.exp(e.pinch ? px * 0.011 * speed : most(px * 0.011 * speed)); /* Mäuse am Mac melden bei langsamem Drehen winzige Schritte */ const notch = Math.sign(px) * Math.max(0.25, Math.min(2.4, Math.abs(px) / 100)); return Math.exp(most(notch * 0.14 * speed));
}

/** Kneifen: in Safari die eigene Geste, sonst Rad mit ctrl und kleinen Schritten. Strg und Mausrad meldet ganze Rasten. */ const pinched = (e: WheelLike) => !!e.pinch || (e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaY) < 50);
/** Vergrößerung einer Fläche, die das Rad nur zum Heranholen nutzt (Zeitleiste, Kurven, Diagramme); `rate` je Bildpunkt */
export const grow = (e: WheelLike, rate: number): number => (pinched(e) ? 1 / factor(e, 'pinch') : Math.exp(-e.deltaY * rate));
/** Fläche zum Schieben und Heranholen (Knoten, Karten, Spielfeld): Zwei Finger schieben, Rad und Kneifen holen heran. */
export function slide(wheel: Wheel, e: WheelLike, device: Device, move: (dx: number, dy: number) => void, zoom: (k: number) => void): void { const roll = wheel.read(e, device); if (roll === 'scroll') move(-e.deltaX, -e.deltaY); else if (e.deltaX || e.deltaY) zoom(1 / factor(e, roll)); }
/** Safari meldet Kneifen als eigene Geste und vergrößert sonst die ganze Seite. Hier wird daraus dasselbe Rad-Ereignis wie in anderen Browsern. */
export function pinchAsWheel(w: Window): void {
  let last = 1; const on = (type: string, run: (e: Event & { scale: number; clientX: number; clientY: number }) => void) => w.addEventListener(type, (e) => { e.preventDefault(); run(e as never); }, { capture: true, passive: false });
  on('gesturestart', () => { last = 1; }); on('gestureend', () => {}); on('gesturechange', (e) => {
    if (!(e.scale > 0) || e.scale === last) return; const k = e.scale / last; last = e.scale; const W = (w as unknown as { WheelEvent: typeof WheelEvent }).WheelEvent, r = new W('wheel', { bubbles: true, cancelable: true, composed: true, view: w, clientX: e.clientX, clientY: e.clientY, deltaY: -Math.log(k) / 0.011, ctrlKey: true }); Object.defineProperty(r, 'pinch', { value: true }); e.target?.dispatchEvent(r);
  });
}
