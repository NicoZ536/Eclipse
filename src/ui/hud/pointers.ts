/** Bodenmarke des Ziels, Pings und Randpfeile für Mitspieler, Auftrag, Siegel und Pings. */
import type { SimEvent } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle, setText } from '../core/dom';
import { memberOf } from '../core/party';
import { engravedSvg, iconSvg } from '../icons/icon';
import { heroColor, lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { TILT, metres, toView } from './logic';
import { labelAbove, type Spot } from './space';
import { pointer, reticle } from './svg';

export class Reticle implements HudPart {
  readonly el = h('div.target-mark', { html: reticle() }); private id = 0; private spin = 0;
  constructor(private ui: Ui) {}
  frame(f: HudFrame) {
    const a = f.byId.get(this.ui.input.targetId ?? 0); if (!a || a.dead) { setStyle(this.el, 'display', 'none'); this.id = 0; return; }
    const { render, input } = this.ui, x = lerpX(a, f.s), z = lerpZ(a, f.s), c = f.cam.at(x, 0.05, z), e = f.cam.at(x - Math.cos(render.yaw) * (a.radius + 0.55), 0.05, z + Math.sin(render.yaw) * (a.radius + 0.55)), r = Math.max(16, Math.hypot(e.x - c.x, e.y - c.y));
    this.spin = input.targetLocked || this.ui.app.settings.reducedMotion ? 0 : (this.spin + f.dt * 14) % 360; setStyle(this.el, 'display', c.visible ? '' : 'none'); setClass(this.el, 'locked', !!input.targetLocked);
    setStyle(this.el, 'transform', `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) scale(1,${TILT}) rotate(${this.spin.toFixed(0)}deg) scale(${(r / 50).toFixed(3)})`);
    if (a.id !== this.id) { this.id = a.id; (this.el.firstElementChild as SVGElement).animate([{ transform: 'scale(1.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'ease-out' }); }
  }
}

/** Maße der Randmarke in Pixeln: Halbmesser, Beschriftung, Pfeilspitze (wie .bc-f, .bc-d und .bc-p im Stylesheet) */
const SIZE = { half: 21, label: 15, tip: 32 };
/** Marke, die im Bild am Ort steht und sonst als Pfeil am freien Rand klebt – nie unter Leisten, Joystick oder Tasten. */
class Beacon {
  readonly el: HTMLElement; private ptr = h('span.bc-p', { html: pointer() }); private face = h('span.bc-f'); /** kleines Zusatzzeichen: gefallen oder wessen Ping */ private sign = h('span.bc-s'); private far = h('span.bc-d'); private shown = ''; private o: Spot = { x: 0, y: 0 }; private x = NaN; private y = 0;
  constructor(cls: string) { this.el = h('div.beacon', { class: cls }, this.ptr, this.face, this.sign, this.far); setStyle(this.el, 'display', 'none'); setStyle(this.sign, 'display', 'none'); }
  /** `key` steht für den ganzen Anblick; `sign` = kleines Zusatzzeichen */
  glyph(key: string, html: string, color: string, sign = '') { if (this.shown === key) return; this.shown = key; this.face.innerHTML = `<i class="icon">${html}</i>`; this.el.style.setProperty('--c', color); setStyle(this.sign, 'display', sign ? '' : 'none'); this.sign.innerHTML = sign ? iconSvg(sign) : ''; }
  hide() { setStyle(this.el, 'display', 'none'); this.x = NaN; }
  place(ui: Ui, f: HudFrame, x: number, y: number, z: number, onlyEdge: boolean, /** ohne freien Platz lieber schweigen */ shy = false) {
    const { space } = f, me = f.cam.at(f.me.x, 0.9, f.me.z), p = f.cam.at(x, y, z), v = toView(x - f.me.x, z - f.me.z, ui.render.yaw), { half, label, tip } = SIZE;
    const on = p.visible && p.x > 8 && p.y > 8 && p.x < space.w - 8 && p.y < space.h - 8 && !space.blocked(p.x, p.y + 6, 12, 12); if (on && onlyEdge) return this.hide(); setStyle(this.el, 'display', ''); setClass(this.el, 'edge', !on);
    if (on) { this.x = NaN; setStyle(this.el, 'transform', `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`); setText(this.far, ''); return; }
    // Hinter der Kamera kippt die Projektion um; darum zählt die Weltrichtung.
    const dx = v.x, dy = v.y * TILT, o = space.edge(this.o, me.x, me.y, dx, dy, half, label, tip); if ((shy && space.cramped) || (onlyEdge && p.visible && Math.hypot(o.x - p.x, o.y - p.y) < half * 2.6)) return this.hide(); /* steht die Marke fast auf dem Ort selbst, zeigt sie nichts */ const k = Number.isNaN(this.x) ? 1 : 1 - Math.exp(-f.dt * 12); if (k === 1) { this.x = o.x; this.y = o.y; } else { this.x += (o.x - this.x) * k; this.y += (o.y - this.y) * k; }
    setClass(this.el, 'lbl-up', labelAbove(dx, dy)); setStyle(this.el, 'transform', `translate3d(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px,0)`); setStyle(this.ptr, 'transform', `rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(0)}deg)`); setText(this.far, metres(Math.hypot(x - f.me.x, z - f.me.z)));
  }
}
interface Ping { b: Beacon; x: number; z: number; t: number; by: number }
const PING_TIME = 6, PINGS = 4;
export class Beacons implements HudPart {
  readonly el = h('div.beacons'); private allies: Beacon[] = []; private goal = new Beacon('goal'); private pings: Ping[] = []; private seals: Beacon[] = [];
  constructor(private ui: Ui) { this.el.append(this.goal.el); this.refresh(); }
  refresh() { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; SIZE.half = rem * 1.45; SIZE.label = Math.max(15, rem * 1.05); SIZE.tip = rem * 2.35; }
  event(e: SimEvent, f: HudFrame) {
    if (e.type !== 'ping') return; const group = f.party.length > 1, from = memberOf(f.party, e.playerId), color = heroColor(f, e.playerId);
    // Zu mehreren behält jeder nur seine jüngste Marke, sonst stünde das Bild voll
    let p = (group ? this.pings.find((x) => x.by === e.playerId) : undefined) ?? this.pings.find((x) => x.t <= 0); if (!p) { if (this.pings.length < PINGS) { p = { b: new Beacon('ping'), x: 0, z: 0, t: 0, by: 0 }; this.el.append(p.b.el); this.pings.push(p); } else p = this.pings.reduce((m, x) => (x.t < m.t ? x : m)); }
    p.x = e.x; p.z = e.z; p.t = PING_TIME; p.by = e.playerId; p.b.glyph(`ping${e.playerId}${color}${group}`, iconSvg('ping'), color, group && from ? from.glyph : ''); p.b.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  }
  frame(f: HudFrame) {
    const { ui } = this, r = f.s.state.run, g = r.goal, seals = f.seals; // Der Zielpfeil schweigt im Kampf
    for (let i = 0; i < Math.max(seals.length, this.seals.length); i++) {
      let b = this.seals[i]; if (!b) { b = this.seals[i] = new Beacon('oath'); b.glyph('seal', iconSvg('lock'), 'var(--partner)'); this.el.append(b.el); }
      const z = seals[i]; if (z && (z.progress ?? 0) < 1) b.place(ui, f, z.x, 0.1, z.z, true); else b.hide();
    }
    const group = f.party.length > 1;
    for (let i = 0; i < Math.max(f.party.length, this.allies.length); i++) {
      let b = this.allies[i]; if (!b) { b = this.allies[i] = new Beacon('ally'); this.el.append(b.el); } const m = f.party[i]; if (!m || m.actor.dead) { b.hide(); continue; }
      // Zu mehreren bleibt das Klassenzeichen stehen, das Herz tritt klein daneben
      const { actor: a, glyph, color } = m; b.glyph(glyph + a.downed + color + group, engravedSvg(a.downed && !group ? 'heart' : glyph), color, a.downed && group ? 'heart' : ''); setClass(b.el, 'lost', !m.connected); b.place(ui, f, a.x, 0.9, a.z, true);
    }
    if (g && f.calm && r.phase === 'active' && Math.hypot(g.x - f.me.x, g.z - f.me.z) > 9) { this.goal.glyph('goal', iconSvg('star'), 'var(--moon)'); this.goal.place(ui, f, g.x, 0.5, g.z, true, true); } else this.goal.hide();
    for (const q of this.pings) { if (q.t <= 0) continue; q.t -= f.dt; if (q.t <= 0) q.b.hide(); else q.b.place(ui, f, q.x, 0.2, q.z, false); }
  }
}
