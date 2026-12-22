import type { Deck } from '../deck';
import { inBox, type TouchLayout } from './layout';
import type { Stick } from './stick';

const TAP_MS = 280, TAP_MOVE = 12, LONG_MS = 520, FRESH_MS = 220, PINCH = 190;
/** `rest`: Joystick-Daumen, der unter einem Fenster liegen blieb; er lenkt danach weiter. */
type Role = 'stick' | 'rest' | 'free' | 'gesture' | 'dead';
interface Finger { id: number; x: number; y: number; x0: number; y0: number; t0: number; role: Role; moved: boolean; timer: number; /** war Joystick, bevor eine Geste daraus wurde */ thumb: boolean }

/** Freie Spielfläche: Joystick, Antippen, langes Drücken und Zoomen mit zwei Fingern. Jeder Finger behält seine Rolle bis zum Abheben. */
export class Surface {
  zoom = 0; /** Antippen, von `sample` ausgewertet */ taps: { x: number; y: number; /** Tipp in der Joystickfläche: löst kein Ziel */ soft: boolean }[] = [];
  private fingers = new Map<number, Finger>(); /** Die Adressleiste hat das Bild verschoben: Die nächste Bewegung ist ein Sprung, kein Lenken. */ private jumped = false;
  constructor(private canvas: HTMLCanvasElement, private deck: Deck, private stick: Stick, private layout: () => TouchLayout) {
    canvas.addEventListener('pointerdown', this.down); canvas.addEventListener('pointermove', this.move);
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(t, (e) => this.up(e.pointerId, t === 'pointerup', e.timeStamp));
  }
  private down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return; this.deck.used('touch'); if (!this.deck.enabled) return;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* Finger schon wieder weg */ }
    const now = e.timeStamp, x = e.clientX, y = e.clientY, l = this.layout(), f: Finger = { id: e.pointerId, x, y, x0: x, y0: y, t0: e.timeStamp, role: 'free', moved: false, timer: 0, thumb: false }, zone = inBox(l.stickZone, x, y);
    // Der Daumen am Joystick bleibt dort, was immer die andere Hand tut. Nur zwei Finger, die fast zugleich dicht beieinander in seiner Fläche landen, sind eine Geste.
    const all = [...this.fingers.values()], partner = zone ? all.find((o) => o.role === 'stick' && !o.moved && now - o.t0 < FRESH_MS && Math.hypot(o.x - x, o.y - y) < PINCH) : all.find((o) => o.role === 'free');
    if (inBox(l.cluster, x, y, 6)) f.role = 'dead'; // zwischen den Tasten: nichts auslösen
    else if (all.some((o) => o.role === 'gesture' && (!zone || inBox(l.stickZone, o.x0, o.y0)))) f.role = 'dead';
    else if (partner) this.pair(partner, f);
    else if (this.stick.pointer === null && zone) { f.role = 'stick'; this.stick.begin(f.id, x, y); }
    else if (zone) f.role = 'dead';
    else f.timer = window.setTimeout(() => { if (f.role === 'free' && !f.moved && this.fingers.get(f.id) === f) { f.role = 'dead'; this.deck.ping(f.x, f.y); } }, LONG_MS);
    this.fingers.set(f.id, f);
  };
  private pair(a: Finger, b: Finger) { if (a.role === 'stick') { this.stick.end(); a.thumb = true; } clearTimeout(a.timer); a.role = b.role = 'gesture'; }

  private move = (e: PointerEvent) => {
    const f = this.fingers.get(e.pointerId); if (!f) return; if (f.role === 'rest') { f.x = e.clientX; f.y = e.clientY; if (this.deck.enabled) this.take(f); return; }
    if (this.jumped && f.role === 'stick') { this.jumped = false; this.stick.shift(e.clientX - f.x, e.clientY - f.y); }
    const other = f.role === 'gesture' ? [...this.fingers.values()].find((o) => o !== f && o.role === 'gesture') : undefined;
    if (other) this.zoom += (Math.hypot(f.x - other.x, f.y - other.y) - Math.hypot(e.clientX - other.x, e.clientY - other.y)) * 0.0032;
    f.x = e.clientX; f.y = e.clientY; if (!f.moved && Math.hypot(f.x - f.x0, f.y - f.y0) > TAP_MOVE) f.moved = true;
    if (f.role === 'stick') this.stick.move(f.x, f.y);
  };
  /** Es zählt der Zeitpunkt der Berührung, nicht der ihrer Verarbeitung: Ein ruckelndes Bild macht aus Antippen kein Halten. */
  private up(id: number, clean: boolean, at = 0) {
    const f = this.fingers.get(id); if (!f) return; this.fingers.delete(id); clearTimeout(f.timer);
    if (f.role === 'stick' && this.stick.pointer === id) this.stick.end();
    if (clean && !f.moved && at - f.t0 < TAP_MS && (f.role === 'free' || f.role === 'stick')) this.taps.push({ x: f.x, y: f.y, soft: f.role === 'stick' });
    if (f.role === 'gesture') for (const o of this.fingers.values()) if (o.role === 'gesture') { if (o.thumb && this.stick.pointer === null) { o.role = 'stick'; this.stick.begin(o.id, o.x, o.y); } else o.role = 'dead'; }
  }
  /** Zahl der Finger, die hier noch als aufliegend gelten */ get count() { return this.fingers.size; }
  lift() { for (const id of [...this.fingers.keys()]) this.up(id, false); if (this.stick.pointer !== null) this.stick.end(); this.jumped = false; }
  /** Fenster offen: Alles ruht. Nur der Daumen am Joystick bleibt gemerkt, solange er aufliegt. */
  suspend() {
    for (const f of [...this.fingers.values()]) { if (f.role !== 'rest' && f.role !== 'stick' && !(f.role === 'gesture' && f.thumb)) { this.up(f.id, false); continue; } clearTimeout(f.timer); f.role = 'rest'; f.moved = true; }
    if (this.stick.pointer !== null) this.stick.end(); this.jumped = false;
  }
  /** Fenster zu: Der liegen gebliebene Daumen lenkt weiter. */
  resume() { for (const f of this.fingers.values()) if (f.role === 'rest') return this.take(f); }
  /** Mitte genau unter dem Daumen: Der Held steht, bis der Daumen zieht. */
  private take(f: Finger) { if (this.stick.pointer !== null) { f.role = 'dead'; return; } f.role = 'stick'; this.stick.begin(f.id, f.x, f.y, true); }
  /** Bild gedreht: Alte Koordinaten gelten nicht mehr. Der Daumen setzt bei seiner nächsten Bewegung neu an. */
  turned() { this.suspend(); }
  /** Bildhöhe geändert (Adressleiste): Derselbe Daumen meldet gleich andere Koordinaten. */
  shifted() { this.jumped = this.stick.pointer !== null; }
  clear() { this.taps.length = 0; this.zoom = 0; }
}
