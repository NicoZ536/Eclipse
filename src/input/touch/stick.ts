import { viewH } from '../viewport';
import { h, setClass, setStyle } from '../../ui/core/dom';
import { deadzone } from '../deck';
import type { Spot } from './layout';

/** ab diesem Vielfachen des Radius wird gesprintet; darunter endet der Sprint wieder */ const SPRINT_ON = 1.25, SPRINT_OFF = 1.08, FOLLOW = 1.75;

/** Joystick: erscheint unter dem Daumen oder steht fest. Rechnet in Bildschirmpixeln, Ausgabe im Kameraraum (y = vorwärts). */
export class Stick {
  readonly el = h('div.t-stick', h('i.t-stick-ring'), h('i.t-stick-dash'), h('i.t-stick-knob')); private knob = this.el.lastElementChild as HTMLElement;
  x = 0; y = 0; len = 0; sprint = false; pointer: number | null = null;
  private home: Spot = { x: 0, y: 0, r: 54 }; private bx = 0; private by = 0; private floating = true;

  place(home: Spot, floating: boolean) { this.home = home; this.floating = floating; this.el.style.setProperty('--r', `${home.r.toFixed(1)}px`); if (this.pointer === null) this.rest(); }
  /** `here`: Mitte genau unter dem Daumen, auch beim festen Joystick (der Daumen lag schon auf) */
  begin(id: number, px: number, py: number, here = false) {
    this.pointer = id; const r = this.home.r; if (here) { this.bx = px; this.by = py; setClass(this.el, 'on', true); this.move(px, py); return this.paint(); }
    // Schwebend: Mitte unter dem Daumen, aber nie so nah am Rand, dass eine Richtung unerreichbar wird.
    this.bx = this.floating ? Math.max(r * 0.7, Math.min(innerWidth - r * 0.7, px)) : this.home.x; this.by = this.floating ? Math.min(viewH() - r * 0.7, py) : this.home.y;
    setClass(this.el, 'on', true); this.move(px, py); this.paint();
  }
  move(px: number, py: number) {
    let dx = px - this.bx, dy = py - this.by; const r = this.home.r, d = Math.hypot(dx, dy);
    if (this.floating && d > r * FOLLOW) { const k = (d - r * FOLLOW) / d; this.bx += dx * k; this.by += dy * k; dx = px - this.bx; dy = py - this.by; } // zieht mit, damit Richtungswechsel kurz bleiben
    const v = deadzone(dx / r, -dy / r, 0.14, 0.82), k = Math.min(1, (r * 1.12) / Math.max(1, Math.hypot(dx, dy)));
    this.x = v.x; this.y = v.y; this.len = v.len; const q = Math.hypot(dx, dy) / r; this.sprint = q > (this.sprint ? SPRINT_OFF : SPRINT_ON);
    this.kx = dx * k; this.ky = dy * k; this.stale = true;
  }
  private kx = 0; private ky = 0; private stale = false;
  /** Einmal je Bild: Der Finger meldet sich am iPhone bis zu 120-mal je Sekunde, zu sehen ist davon nur der letzte Stand */
  paint() {
    if (!this.stale) return; this.stale = false; setClass(this.el, 'sprint', this.sprint); setStyle(this.el, 'transform', `translate(${this.bx.toFixed(1)}px,${this.by.toFixed(1)}px)`); setStyle(this.knob, 'transform', `translate(${this.kx.toFixed(1)}px,${this.ky.toFixed(1)}px)`);
  }
  /** Verschiebt die Mitte mit, wenn sich das Bild unter dem Daumen bewegt hat. */
  shift(dx: number, dy: number) { this.bx += dx; this.by += dy; }
  end() { this.pointer = null; this.stale = false; this.x = this.y = this.len = 0; this.sprint = false; setClass(this.el, 'on', false); setClass(this.el, 'sprint', false); this.rest(); }
  private rest() { setStyle(this.el, 'transform', `translate(${this.home.x.toFixed(1)}px,${this.home.y.toFixed(1)}px)`); setStyle(this.knob, 'transform', 'translate(0,0)'); }
}
