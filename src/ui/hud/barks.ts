/** Kurze Rufe der Figuren als schmale dunkle Tafeln über ihrem Kopf. Weichen Leisten, Tasten, Figuren und einander aus. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setClass, setStyle, setVar } from '../core/dom';
import { alive, bodyBox, dip, heroColor, type HudFrame, type HudPart } from './frame';
import { besideBody, type Rect, type Spot } from './space';

interface Caption { el: HTMLElement; id: number; t: number; w: number; h: number; x: number; y: number; /** gewählte Seite, siehe `besideBody` */ side: number }
export class Barks implements HudPart {
  readonly el = h('div.barks', { 'aria-live': 'polite' }); private list: Caption[] = []; private o: Spot = { x: 0, y: 0 }; private max: number;
  constructor(ui: Ui) { this.max = ui.phone ? 2 : 4; }
  /** Rufe, die während eines großen Titels fallen, kommen danach an die Reihe; Veraltetes verfällt. */
  private waiting: { e: Extract<SimEvent, { type: 'bark' }>; until: number }[] = []; private muted = 0;
  mute(sec: number, now: number) { this.muted = now + sec; this.waiting = []; }
  get speaking() { return this.list.some((c) => c.t > 0); }
  event(e: SimEvent, f: HudFrame) {
    if (e.type !== 'bark' || !e.text || f.busy || f.now < this.muted) return;
    if (f.stage) { this.waiting = [...this.waiting.filter((w) => w.e.actorId !== e.actorId), { e, until: f.now + 9 }].slice(-2); return; } const a = f.byId.get(e.actorId); if (!a) return;
    let c = this.list.find((x) => x.id === e.actorId) ?? this.list.find((x) => x.t <= 0); if (!c) { if (this.list.length >= this.max) c = this.list.reduce((m, x) => (x.t < m.t ? x : m)); else { c = { el: h('p.bark'), id: 0, t: 0, w: 0, h: 0, x: 0, y: 0, side: -1 }; this.list.push(c); this.el.append(c.el); } }
    c.id = e.actorId; c.t = 1.8 + Math.min(5, e.text.length * 0.055); c.el.replaceChildren(h('b', a.name), document.createTextNode(e.text)); const role = a.team === 'foes' ? 'foe' : a.id === f.me.id ? 'own' : 'ally'; for (const k of ['foe', 'own', 'ally']) setClass(c.el, k, k === role); setClass(c.el, 'boss', !!a.boss); if (role === 'ally') setVar(c.el, '--ally', heroColor(f, a.id));
    setStyle(c.el, 'display', ''); c.w = c.el.offsetWidth; c.h = c.el.offsetHeight + 7; c.x = NaN; c.side = -1;
  }
  frame(f: HudFrame) {
    const { o } = this, { space } = f;
    if (this.waiting.length && !f.stage) { const due = this.waiting; this.waiting = []; for (const w of due) if (f.now < w.until) this.event(w.e, f); }
    if (!this.speaking) return;
    // Kein Ruf liegt auf Boss, Gefährte oder Sprecher; die Körper zählen nur hier, damit Schadenszahlen weiter auf ihnen stehen dürfen
    const mark = space.used, spots: Rect[] = [], body = (a: Actor) => { const b = bodyBox(f, a); if (b.visible) space.claim(b.x, b.y, b.w, b.h); return b; };
    if (alive(f.boss) && !f.veiled) body(f.boss); for (const m of f.party) if (!m.actor.dead) body(m.actor);
    for (const c of this.list) {
      if (c.t <= 0) continue; c.t -= f.dt; const a = f.byId.get(c.id); if (c.t <= 0 || !a || a.dead) { c.t = 0; setStyle(c.el, 'display', 'none'); continue; }
      const b = body(a); if (a.team === 'foes' && !a.boss) b.h += 24; // über dem Namensschild
      const side = besideBody(space, o, b, c.w, c.h, c.side), fresh = Number.isNaN(c.x);
      if (side >= 0) {
        // sanft nachführen, damit die Tafel beim Ausweichen nicht springt
        const k = fresh || side !== c.side ? 1 : 1 - Math.exp(-f.dt * 16); if (k === 1) { c.x = o.x; c.y = o.y; } else { c.x += (o.x - c.x) * k; c.y += (o.y - c.y) * k; } if (side !== c.side && !fresh) dip(c.el, 180); c.side = side;
        space.claim(c.x, c.y, c.w + 6, c.h + 4); spots.push({ x0: c.x, y0: c.y, x1: c.w + 6, y1: c.h + 4 }); setStyle(c.el, 'transform', `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) translate(-50%,-100%)`); setClass(c.el, 'away', side > 0 || Math.abs(c.x - b.x) > c.w / 2 - 10 || Math.abs(c.y - (b.y - b.h - 7)) > 16);
      }
      setStyle(c.el, 'opacity', side < 0 ? '0' : c.t < 0.25 ? (c.t / 0.25).toFixed(2) : '1'); // nirgends Platz: lieber still als übereinander
    }
    space.used = mark; for (const s of spots) space.hold(s.x0, s.y0, s.x1, s.y1);
  }
}
