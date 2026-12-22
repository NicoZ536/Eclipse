/** Kurze Rufe der Figuren als schmale dunkle Tafeln über ihrem Kopf. Weichen Leisten, Tasten und einander aus. */
import type { SimEvent } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle } from '../core/dom';
import { headHeight, lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import type { Spot } from './space';

interface Caption { el: HTMLElement; id: number; t: number; w: number; h: number; x: number; y: number }
export class Barks implements HudPart {
  readonly el = h('div.barks', { 'aria-live': 'polite' }); private list: Caption[] = []; private o: Spot = { x: 0, y: 0 }; private max: number;
  constructor(private ui: Ui) { this.max = ui.phone ? 2 : 4; }
  /** Rufe, die während eines großen Titels fallen, kommen danach an die Reihe; Veraltetes verfällt. */
  private waiting: { e: Extract<SimEvent, { type: 'bark' }>; until: number }[] = []; private muted = 0;
  mute(sec: number, now: number) { this.muted = now + sec; this.waiting = []; }
  get speaking() { return this.list.some((c) => c.t > 0); }
  event(e: SimEvent, f: HudFrame) {
    if (e.type !== 'bark' || !e.text || f.now < this.muted) return;
    if (f.stage) { this.waiting = [...this.waiting.filter((w) => w.e.actorId !== e.actorId), { e, until: f.now + 9 }].slice(-2); return; } const a = f.byId.get(e.actorId); if (!a) return;
    let c = this.list.find((x) => x.id === e.actorId) ?? this.list.find((x) => x.t <= 0); if (!c) { if (this.list.length >= this.max) c = this.list.reduce((m, x) => (x.t < m.t ? x : m)); else { c = { el: h('p.bark'), id: 0, t: 0, w: 0, h: 0, x: 0, y: 0 }; this.list.push(c); this.el.append(c.el); } }
    c.id = e.actorId; c.t = 1.8 + Math.min(5, e.text.length * 0.055); c.el.replaceChildren(h('b', a.name), document.createTextNode(e.text)); c.el.className = `bark ${a.team === 'foes' ? 'foe' : a.id === f.me.id ? 'own' : 'ally'}${a.boss ? ' boss' : ''}`; setStyle(c.el, 'display', ''); c.w = c.el.offsetWidth; c.h = c.el.offsetHeight + 7; c.x = NaN;
  }
  frame(f: HudFrame) {
    const { o } = this;
    if (this.waiting.length && !f.stage) { const due = this.waiting; this.waiting = []; for (const w of due) if (f.now < w.until) this.event(w.e, f); }
    for (const c of this.list) {
      if (c.t <= 0) continue; c.t -= f.dt; const a = f.byId.get(c.id); if (c.t <= 0 || !a || a.dead) { c.t = 0; setStyle(c.el, 'display', 'none'); continue; }
      const p = this.ui.render.worldToScreen(lerpX(a, f.s), headHeight(a) + (a.team === 'foes' ? 0.9 : 0.25), lerpZ(a, f.s)); const away = p.x < f.space.w / 2 ? -0.75 : 0.75; for (const side of [0, away, -away]) { o.x = p.x + side * c.w; o.y = p.y - 7; if (f.space.fit(o, c.w, c.h, 1e4, true)) break; } // zu eng: seitlich versuchen
      // sanft nachführen, damit die Tafel beim Ausweichen nicht springt
      const k = Number.isNaN(c.x) ? 1 : 1 - Math.exp(-f.dt * 16); if (k === 1) { c.x = o.x; c.y = o.y; } else { c.x += (o.x - c.x) * k; c.y += (o.y - c.y) * k; } f.space.claim(c.x, c.y, c.w + 6, c.h + 4);
      setStyle(c.el, 'transform', `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) translate(-50%,-100%)`); setStyle(c.el, 'opacity', c.t < 0.25 ? (c.t / 0.25).toFixed(2) : '1'); setClass(c.el, 'away', Math.abs(c.x - p.x) > c.w / 2 - 10 || Math.abs(c.y - p.y + 7) > 16);
    }
  }
}
