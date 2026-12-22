import type { Deck } from '../deck';
import { inBox, type TouchLayout } from './layout';
import type { Stick } from './stick';

const TAP_MS = 280, TAP_MOVE = 12, LONG_MS = 520, FRESH_MS = 220;
type Role = 'stick' | 'free' | 'gesture' | 'dead';
interface Finger { id: number; x: number; y: number; x0: number; y0: number; t0: number; role: Role; moved: boolean; timer: number }

/** Freie Spielfläche: Joystick, Antippen, langes Drücken und Zoomen mit zwei Fingern. Jeder Finger behält seine Rolle bis zum Abheben. */
export class Surface {
  zoom = 0; /** Antippen, von `sample` ausgewertet */ taps: { x: number; y: number; /** Tipp in der Joystickfläche: löst kein Ziel */ soft: boolean }[] = [];
  private fingers = new Map<number, Finger>();
  constructor(private canvas: HTMLCanvasElement, private deck: Deck, private stick: Stick, private layout: () => TouchLayout) {
    canvas.addEventListener('pointerdown', this.down); canvas.addEventListener('pointermove', this.move);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(t, (e) => this.up(e.pointerId, t === 'pointerup', e.timeStamp));
  }
  private down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return; this.deck.used('touch'); if (!this.deck.enabled) return;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* Finger schon wieder weg */ }
    const now = e.timeStamp, x = e.clientX, y = e.clientY, l = this.layout(), f: Finger = { id: e.pointerId, x, y, x0: x, y0: y, t0: e.timeStamp, role: 'free', moved: false, timer: 0 };
    const gesture = this.count('gesture'), partner = [...this.fingers.values()].find((o) => (o.role === 'free' || o.role === 'stick') && !o.moved && now - o.t0 < FRESH_MS) ?? [...this.fingers.values()].find((o) => o.role === 'free');
    if (inBox(l.cluster, x, y, 6)) f.role = 'dead'; // zwischen den Tasten: nichts auslösen
    else if (gesture >= 2) f.role = 'dead';
    else if (partner && partner.role !== 'stick' && !inBox(l.stickZone, x, y)) this.pair(partner, f);
    else if (partner && now - partner.t0 < FRESH_MS) this.pair(partner, f);
    else if (this.stick.pointer === null && inBox(l.stickZone, x, y)) { f.role = 'stick'; this.stick.begin(f.id, x, y); }
    else if (this.stick.pointer !== null && inBox(l.stickZone, x, y)) f.role = 'dead';
    else f.timer = window.setTimeout(() => { if (f.role === 'free' && !f.moved && this.fingers.get(f.id) === f) { f.role = 'dead'; this.deck.ping(f.x, f.y); } }, LONG_MS);
    this.fingers.set(f.id, f);
  };
  private pair(a: Finger, b: Finger) { if (a.role === 'stick') this.stick.end(); clearTimeout(a.timer); a.role = b.role = 'gesture'; }
  private count(r: Role) { let n = 0; for (const f of this.fingers.values()) if (f.role === r) n++; return n; }

  private move = (e: PointerEvent) => {
    const f = this.fingers.get(e.pointerId); if (!f) return; const other = f.role === 'gesture' ? [...this.fingers.values()].find((o) => o !== f && o.role === 'gesture') : undefined;
    if (other) this.zoom += (Math.hypot(f.x - other.x, f.y - other.y) - Math.hypot(e.clientX - other.x, e.clientY - other.y)) * 0.0032;
    f.x = e.clientX; f.y = e.clientY; if (!f.moved && Math.hypot(f.x - f.x0, f.y - f.y0) > TAP_MOVE) f.moved = true;
    if (f.role === 'stick') this.stick.move(f.x, f.y);
  };
  /** Es zählt der Zeitpunkt der Berührung, nicht der ihrer Verarbeitung: Ein ruckelndes Bild macht aus Antippen kein Halten. */
  private up(id: number, clean: boolean, at = 0) {
    const f = this.fingers.get(id); if (!f) return; this.fingers.delete(id); clearTimeout(f.timer);
    if (f.role === 'stick' && this.stick.pointer === id) this.stick.end();
    if (clean && !f.moved && at - f.t0 < TAP_MS && (f.role === 'free' || f.role === 'stick')) this.taps.push({ x: f.x, y: f.y, soft: f.role === 'stick' });
    if (f.role === 'gesture') for (const o of this.fingers.values()) if (o.role === 'gesture') o.role = 'dead';
  }
  lift() { for (const id of [...this.fingers.keys()]) this.up(id, false); if (this.stick.pointer !== null) this.stick.end(); }
  clear() { this.taps.length = 0; this.zoom = 0; }
}
