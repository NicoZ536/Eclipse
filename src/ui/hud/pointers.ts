/** Bodenmarke des Ziels, Pings und Randpfeile für Partner, Ziel und Pings. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle, setText } from '../core/dom';
import { engravedSvg, iconSvg } from '../icons/icon';
import { lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { clampToEdge, metres, toView, type Box, type EdgePoint } from './logic';
import { pointer, reticle } from './svg';
import { heroColor } from './vitals';

const TILT = 0.8;
export class Reticle implements HudPart {
  readonly el = h('div.target-mark', { html: reticle() }); private id = 0; private spin = 0;
  constructor(private ui: Ui) {}
  frame(f: HudFrame) {
    const a = f.byId.get(this.ui.input.targetId ?? 0); if (!a || a.dead) { setStyle(this.el, 'display', 'none'); this.id = 0; return; }
    const { render, input } = this.ui, x = lerpX(a, f.s), z = lerpZ(a, f.s), c = render.worldToScreen(x, 0.05, z), e = render.worldToScreen(x - Math.cos(render.yaw) * (a.radius + 0.55), 0.05, z + Math.sin(render.yaw) * (a.radius + 0.55)), r = Math.max(16, Math.hypot(e.x - c.x, e.y - c.y));
    this.spin = input.targetLocked ? 0 : (this.spin + f.dt * 24) % 360; setStyle(this.el, 'display', c.visible ? '' : 'none'); setClass(this.el, 'locked', !!input.targetLocked);
    setStyle(this.el, 'transform', `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) scale(1,${TILT}) rotate(${this.spin.toFixed(0)}deg) scale(${(r / 50).toFixed(3)})`);
    if (a.id !== this.id) { this.id = a.id; (this.el.firstElementChild as SVGElement).animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' }); }
  }
}

/** Marke, die im Bild am Ort steht und außerhalb als Pfeil am Rand klebt. */
class Beacon {
  readonly el: HTMLElement; private ptr = h('span.bc-p', { html: pointer() }); private face = h('span.bc-f'); private far = h('span.bc-d'); private shown = '';
  constructor(cls: string) { this.el = h('div.beacon', { class: cls }, this.ptr, this.face, this.far); setStyle(this.el, 'display', 'none'); }
  glyph(key: string, html: string, color: string) { if (this.shown === key) return; this.shown = key; this.face.innerHTML = `<i class="icon">${html}</i>`; this.el.style.setProperty('--c', color); }
  hide() { setStyle(this.el, 'display', 'none'); }
  place(ui: Ui, box: Box, o: EdgePoint, f: HudFrame, x: number, y: number, z: number, onlyEdge: boolean) {
    // Hinter der Kamera kippt die Projektion um; außerhalb des Bildes zählt deshalb die Weltrichtung.
    const p = ui.render.worldToScreen(x, y, z), v = toView(x - f.me.x, z - f.me.z, ui.render.yaw), dist = Math.hypot(x - f.me.x, z - f.me.z);
    if (p.visible) clampToEdge(p.x, p.y, box, o); else clampToEdge((box.x0 + box.x1) / 2 + v.x * 1e4, (box.y0 + box.y1) / 2 + v.y * TILT * 1e4, box, o); const on = o.inside && p.visible; if (on && onlyEdge) return this.hide();
    setStyle(this.el, 'display', ''); setClass(this.el, 'edge', !on); setStyle(this.el, 'transform', `translate3d(${(on ? p.x : o.x).toFixed(1)}px,${(on ? p.y : o.y).toFixed(1)}px,0)`);
    if (!on) setStyle(this.ptr, 'transform', `rotate(${((o.angle * 180) / Math.PI).toFixed(0)}deg)`); setText(this.far, on ? '' : metres(dist));
  }
}
interface Ping { b: Beacon; x: number; z: number; t: number }
const PING_TIME = 6;
export class Beacons implements HudPart {
  readonly el = h('div.beacons'); private partner = new Beacon('ally'); private goal = new Beacon('goal'); private pings: Ping[] = []; private box: Box = { x0: 0, y0: 0, x1: 1, y1: 1 }; private o: EdgePoint = { x: 0, y: 0, angle: 0, inside: false };
  constructor(private ui: Ui) { this.el.append(this.partner.el, this.goal.el); this.refresh(); }
  /** Rahmen, an dem Randpfeile kleben: hält Leisten und Tastenfeld frei. */
  refresh() {
    const w = innerWidth, ht = innerHeight, { phone, portrait } = this.ui, touch = this.ui.root.classList.contains('touch'), b = this.box;
    b.x0 = w * 0.05; b.x1 = w * 0.95; b.y0 = ht * 0.2; b.y1 = ht * 0.76;
    if (phone && !portrait) { b.x0 = w * 0.09; b.x1 = w * 0.91; b.y0 = ht * 0.36; b.y1 = ht * 0.8; if (touch) { if (this.ui.app.settings.touch.mirrored) b.x0 = Math.min(w * 0.4, 318); else b.x1 = Math.max(w * 0.6, w - 318); b.y1 = ht * 0.72; } }
    else if (phone) { b.x0 = 30; b.x1 = w - 30; b.y0 = ht * 0.27; b.y1 = ht * 0.6; }
  }
  event(e: SimEvent, f: HudFrame) {
    if (e.type !== 'ping') return; let p = this.pings.find((x) => x.t <= 0); if (!p) { if (this.pings.length < 4) { p = { b: new Beacon('ping'), x: 0, z: 0, t: 0 }; this.el.append(p.b.el); this.pings.push(p); } else p = this.pings.reduce((m, x) => (x.t < m.t ? x : m)); }
    const a = f.byId.get(e.playerId); p.x = e.x; p.z = e.z; p.t = PING_TIME; p.b.glyph('ping' + e.playerId, iconSvg('ping'), a ? heroColor(a) : '#8fb8ff'); p.b.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
  }
  private to(b: Beacon, a: Pick<Actor, 'x' | 'z'>, f: HudFrame, y: number, edge: boolean) { b.place(this.ui, this.box, this.o, f, a.x, y, a.z, edge); }
  frame(f: HudFrame) {
    const p = f.partner, r = f.s.state.run, g = r.goal; // Der Zielpfeil schweigt im Kampf
    if (p && !p.dead) { this.partner.glyph(p.defId + p.downed, engravedSvg(p.downed ? 'heart' : p.defId), p.downed ? '#ff7d8d' : heroColor(p)); this.to(this.partner, p, f, 0.9, true); } else this.partner.hide();
    if (g && f.calm && r.phase === 'active' && Math.hypot(g.x - f.me.x, g.z - f.me.z) > 9) { this.goal.glyph('goal', iconSvg('star'), '#ffb45e'); this.to(this.goal, g, f, 0.5, true); } else this.goal.hide();
    for (const q of this.pings) { if (q.t <= 0) continue; q.t -= f.dt; if (q.t <= 0) q.b.hide(); else this.to(q.b, q, f, 0.2, false); }
  }
}
