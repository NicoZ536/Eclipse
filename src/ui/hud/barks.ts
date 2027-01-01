/** Kurze Rufe der Figuren als schmale dunkle Tafeln über ihrem Kopf. Weichen Leisten, Tasten, Figuren und einander aus. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setAlpha, setFlag, setPlace, setStyle, setVar } from '../core/dom';
import { alive, bodyBox, heroColor, type HudFrame, type HudPart } from './frame';
import { cling, newPerch, perch, underBars, type Perch, type Rect, type Spot } from './space';

interface Caption { el: HTMLElement; id: number; t: number; w: number; h: number; /** ruhiger Platz an der Figur */ at: Perch; /** steht unter den Leisten: Ort im Bild */ bar: Spot | null; /** Deckkraft dort */ lit: number; docked?: boolean; /** Ort im letzten Bild */ x: number; y: number; /** hat dem laufenden großen Titel schon Platz gemacht */ moved?: boolean; /** so lange schon kaum zu lesen, weil der eigene Held dahinter steht, s */ faint: number }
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
    let c = this.list.find((x) => x.id === e.actorId) ?? this.list.find((x) => x.t <= 0); if (!c) { if (this.list.length >= this.max) c = this.list.reduce((m, x) => (x.t < m.t ? x : m)); else { c = { el: h('p.bark'), id: 0, t: 0, w: 0, h: 0, at: newPerch(), bar: null, lit: 0, x: -1e4, y: 0, faint: 0 }; this.list.push(c); this.el.append(c.el); } }
    c.id = e.actorId; c.t = 1.8 + Math.min(5, e.text.length * 0.055); c.el.replaceChildren(h('b', a.name), document.createTextNode(e.text)); const role = a.team === 'foes' ? 'foe' : a.id === f.me.id ? 'own' : 'ally'; for (const k of ['foe', 'own', 'ally']) setFlag(c.el, k, k === role); setFlag(c.el, 'boss', !!(a.boss ?? a.midboss)); if (role === 'ally') setVar(c.el, '--ally', heroColor(f, a.id));
    c.docked = false; setFlag(c.el, 'docked', false); setStyle(c.el, 'display', ''); c.w = c.el.offsetWidth; c.h = c.el.offsetHeight + 7; c.at = newPerch(); c.bar = null; c.faint = 0;
  }
  /** Nur beim Wechsel messen */ private dock(c: Caption, on: boolean) { if (!!c.docked === on) return; c.docked = on; setFlag(c.el, 'docked', on); c.w = c.el.offsetWidth; c.h = c.el.offsetHeight + (on ? 0 : 7); }
  frame(f: HudFrame) {
    const { o } = this, { space } = f;
    if (this.waiting.length && !f.stage) { const due = this.waiting; this.waiting = []; for (const w of due) if (f.now < w.until) this.event(w.e, f); }
    if (!this.speaking) return;
    // Kein Ruf liegt auf Boss, Gefährte oder Sprecher; die Körper zählen nur hier, damit Schadenszahlen weiter auf ihnen stehen dürfen
    const mark = space.used, spots: Rect[] = [], body = (a: Actor) => { const b = bodyBox(f, a); if (b.visible) space.claim(b.x, b.y, b.w, b.h); return b; };
    if (alive(f.boss) && !f.veiled) body(f.boss); for (const m of f.party) if (!m.actor.dead) body(m.actor);
    for (const c of this.list) {
      if (c.t <= 0) continue; c.t -= f.dt; const a = f.byId.get(c.id); if (c.t <= 0 || !a || (a.dead && !a.midboss)) { c.t = 0; setStyle(c.el, 'display', 'none'); continue; }
      // Erscheint ein großer Titel auf einem Ruf, blendet der gleich an einem freien Platz neu ein, statt erst noch darunter zu stehen
      if (!f.stage) c.moved = false; else if (!c.moved && space.rects.some((r) => r.text && r.x0 < c.x + c.w / 2 && r.x1 > c.x - c.w / 2 && r.y0 < c.y && r.y1 > c.y - c.h)) { c.moved = true; c.at = newPerch(); c.bar = null; setAlpha(c.el, 0); }
      const b = body(a), big = !!(a.boss ?? a.midboss); if (a.team === 'foes' && !big) b.h += 24; // über dem Namensschild
      let shown = !c.bar && perch(space, o, c.at, b, c.w, c.h, f.dt, spots); if (shown && c.docked) { this.dock(c, false); shown = perch(space, o, c.at, b, c.w, c.h, 0, spots); } /* wieder bei der Figur: mit Tafel und Namen */ let x = o.x, y = o.y, seen = c.at.seen * c.at.thin; const keep = big || (!!f.s.state.run.prolog && a.team !== 'foes');
      // Findet ein Boss im engen Bild nur Platz auf dem eigenen Helden, stünden seine Worte dort bis zum Ende fast durchsichtig: nach einer Sekunde unter die Leisten
      c.faint = big && shown && c.at.thin < 0.5 ? c.faint + f.dt : 0; const pale = c.faint > 1; if (pale) shown = false;
      if (!shown && keep && (c.bar || c.at.seen <= 0 || pale)) { // erst am alten Platz ausgeblendet, dann: Worte eines Bosses gehen nie verloren, die des Gefährten in der ersten Mission auch nicht: Er steht oft außerhalb des Bildes. Einmal unter den Leisten, bleiben sie dort ruhig stehen
        this.dock(c, big); // ohne Tafel und Namen, damit Boss und Warnflächen durchscheinen
        if (underBars(space, o, c.w, c.h, spots)) { shown = true; if (!c.bar) { c.bar = { x: NaN, y: 0 }; c.lit = 0; c.t += c.faint; /* die verlorene Lesezeit */ } seen = c.lit = Math.min(1, c.lit + f.dt * 8); cling(c.bar, o, 0, 0, Number.isNaN(c.bar.x) ? 1 : 1 - Math.exp(-f.dt * 7)); x = c.bar.x; y = c.bar.y; } else { c.bar = null; if (pale) { this.dock(c, false); c.faint = 0; shown = true; } /* auch dort kein Platz */ }
      }
      if (shown) { space.claim(x, y, c.w + 6, c.h + 4); spots.push({ x0: x, y0: y, x1: c.w + 6, y1: c.h + 4 }); }
      if (seen > 0) { setPlace(c.el, x, y, ' translate(-50%,-100%)'); c.x = x; c.y = y; setFlag(c.el, 'away', !!c.bar || c.at.side > 0 || Math.abs(x - b.x) > c.w / 2 - 10 || Math.abs(y - (b.y - b.h - 7)) > 16); }
      setAlpha(c.el, shown || !c.bar ? Math.min(seen, c.t / 0.25) : 0); // nirgends Platz: lieber still als übereinander
    }
    space.used = mark; for (const s of spots) space.hold(s.x0, s.y0, s.x1, s.y1);
  }
}
