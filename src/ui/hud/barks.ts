/** Kurze Rufe der Figuren als schmale dunkle Tafeln über ihrem Kopf. Weichen Leisten, Tasten, Figuren und einander aus. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui } from '../core/ctx';
import { h, setAlpha, setFlag, setPlace, setStyle, setVar } from '../core/dom';
import { alive, bodyBox, dip, heroColor, type HudFrame, type HudPart } from './frame';
import { besideBody, cling, underBars, type Rect, type Spot } from './space';

interface Caption { el: HTMLElement; id: number; t: number; w: number; h: number; x: number; y: number; /** gewählte Seite, siehe `besideBody`; `DOCKED` = unter den Leisten */ side: number; docked?: boolean }
const DOCKED = 4;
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
    c.id = e.actorId; c.t = 1.8 + Math.min(5, e.text.length * 0.055); c.el.replaceChildren(h('b', a.name), document.createTextNode(e.text)); const role = a.team === 'foes' ? 'foe' : a.id === f.me.id ? 'own' : 'ally'; for (const k of ['foe', 'own', 'ally']) setFlag(c.el, k, k === role); setFlag(c.el, 'boss', !!(a.boss ?? a.midboss)); if (role === 'ally') setVar(c.el, '--ally', heroColor(f, a.id));
    c.docked = false; setFlag(c.el, 'docked', false); setStyle(c.el, 'display', ''); c.w = c.el.offsetWidth; c.h = c.el.offsetHeight + 7; c.x = NaN; c.side = -1;
  }
  /** Nur beim Wechsel messen */ private dock(c: Caption, on: boolean) { if (!!c.docked === on) return; c.docked = on; setFlag(c.el, 'docked', on); c.h = c.el.offsetHeight + (on ? 0 : 7); }
  frame(f: HudFrame) {
    const { o } = this, { space } = f;
    if (this.waiting.length && !f.stage) { const due = this.waiting; this.waiting = []; for (const w of due) if (f.now < w.until) this.event(w.e, f); }
    if (!this.speaking) return;
    // Kein Ruf liegt auf Boss, Gefährte oder Sprecher; die Körper zählen nur hier, damit Schadenszahlen weiter auf ihnen stehen dürfen
    const mark = space.used, spots: Rect[] = [], body = (a: Actor) => { const b = bodyBox(f, a); if (b.visible) space.claim(b.x, b.y, b.w, b.h); return b; };
    if (alive(f.boss) && !f.veiled) body(f.boss); for (const m of f.party) if (!m.actor.dead) body(m.actor);
    for (const c of this.list) {
      if (c.t <= 0) continue; c.t -= f.dt; const a = f.byId.get(c.id); if (c.t <= 0 || !a || (a.dead && !a.midboss)) { c.t = 0; setStyle(c.el, 'display', 'none'); continue; }
      const b = body(a), big = !!(a.boss ?? a.midboss); if (a.team === 'foes' && !big) b.h += 24; // über dem Namensschild
      let side = c.side === DOCKED ? -1 : besideBody(space, o, b, c.w, c.h, c.side); const fresh = Number.isNaN(c.x);
      if (side < 0 && big && c.side !== DOCKED) this.dock(c, true); // ohne Tafel und Namen, damit Boss und Warnflächen durchscheinen
      const keep = big || (!!f.s.state.run.prolog && a.team !== 'foes'); if (side < 0 && keep && underBars(space, o, c.w, c.h, spots)) side = DOCKED; // Worte eines Bosses gehen nie verloren, die des Gefährten in der ersten Mission auch nicht: Er steht oft außerhalb des Bildes. Einmal dort, bleiben sie ruhig stehen
      if (side >= 0) {
        // sanft ausweichen, damit die Tafel nicht springt; angedockt steht sie fest im Bild
        const k = fresh || side !== c.side ? 1 : 1 - Math.exp(-f.dt * 16); const ax = side === DOCKED ? 0 : b.x, ay = side === DOCKED ? 0 : b.y; cling(c, o, ax, ay, k); const x = ax + c.x, y = ay + c.y; if (side !== c.side && !fresh) dip(c.el, 180); c.side = side;
        space.claim(x, y, c.w + 6, c.h + 4); spots.push({ x0: x, y0: y, x1: c.w + 6, y1: c.h + 4 }); setPlace(c.el, x, y, ' translate(-50%,-100%)'); this.dock(c, side === DOCKED && big); setFlag(c.el, 'away', side > 0 || Math.abs(x - b.x) > c.w / 2 - 10 || Math.abs(y - (b.y - b.h - 7)) > 16);
      }
      setAlpha(c.el, side < 0 ? 0 : Math.min(1, c.t / 0.25)); // nirgends Platz: lieber still als übereinander
    }
    space.used = mark; for (const s of spots) space.hold(s.x0, s.y0, s.x1, s.y1);
  }
}
