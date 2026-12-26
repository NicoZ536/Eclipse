/** Rechte obere Ecke: Minimap, Menütasten mit Zählern, Auftrag mit Entfernung. */
import { boardLines } from './boardlogic';
import type { Ui } from '../core/ctx';
import { h, setFlag, setStyle, setText } from '../core/dom';
import { bestNews, news, newsKey } from '../core/finds';
import { icon } from '../icons/icon';
import { keyFor, type HudFrame, type HudPart } from './frame';
import { socialBadge } from '../social/logic';
import { chooseLine, meetAt, meetLine, metres, toView } from './logic';
import { pointer } from './svg';

const BUTTONS = [['inventory', 'bag', 'Gepäck'], ['character', 'character', 'Charakter'], ['map', 'map', 'Karte'], ['friends', 'duo', 'Freunde'], ['menu', 'menu', 'Menü']] as const;
export class MenuButtons implements HudPart {
  readonly el = h('nav.hud-menu', { 'aria-label': 'Menüs' }); private badge = new Map<string, HTMLElement>(); private keys = new Map<string, HTMLElement>();
  constructor(private ui: Ui) {
    for (const [id, glyph, name] of BUTTONS) {
      const b = h('b.badge'), k = h('kbd'); this.badge.set(id, b); this.keys.set(id, k);
      this.el.append(h('button.hud-btn', { type: 'button', 'data-id': id, title: name, 'aria-label': name, onclick: () => { ui.click(); if (id === 'inventory') ui.open(id, bestNews(ui.app)?.uid); else ui.open(id === 'menu' ? 'pause' : id); } }, icon(glyph), b, k));
    }
    this.refresh();
  }
  private known = '';
  /** Funde kommen ohne Änderung am Spielstand hinzu: Die Zahl an der Tasche zieht hier nach. */
  slow() { if (this.key() !== this.known) this.refresh(); }
  private key() { return `${newsKey(this.ui.app)}|${socialBadge(this.ui.app.social)}`; }
  refresh() {
    const c = this.ui.app.character, set = (id: string, n: number) => { const b = this.badge.get(id)!; setText(b, n > 99 ? '99' : String(n)); setStyle(b, 'display', n ? '' : 'none'); };
    const bag = news(this.ui.app); this.known = this.key(); set('inventory', bag.count); setFlag(this.badge.get('inventory')!, 'up', bag.up); set('character', c ? c.attributePoints + c.talentPoints : 0); set('map', 0); const calls = socialBadge(this.ui.app.social); set('friends', calls); this.el.querySelector('[data-id=friends]')!.setAttribute('aria-label', calls ? `Freunde, ${calls} neu` : 'Freunde'); set('menu', 0);
    for (const [id] of BUTTONS) { const k = this.keys.get(id)!; setText(k, keyFor(this.ui, id)); setFlag(k, 'tab-key', this.ui.app.settings.keys[id] === 'Tab'); }
  }
}

/** Name eines Mitspielers */ const nameIn = (f: HudFrame) => (id: number) => f.party.find((m) => m.actor.id === id)?.name ?? f.me.name;
/** Was vom Jagdbrett gerade läuft: je eine kurze Zeile unter dem Ziel. */
export class BoardLines implements HudPart {
  readonly el = h('div.board-lines', { role: 'status' }); private rows = [0, 1, 2, 3].map(() => { const e = h('span.bo'); this.el.append(e); return e; });
  slow(f: HudFrame) { const l = boardLines(f.s.state.run), c = chooseLine(f.s.state.run, f.me.id, nameIn(f)); if (c) l.unshift({ text: c, tone: 'open' }); this.rows.forEach((e, i) => { const x = l[i]; setStyle(e, 'display', x ? '' : 'none'); if (!x) return; setText(e, x.text); setFlag(e, 'done', x.tone === 'done'); setFlag(e, 'lost', x.tone === 'failed'); }); setFlag(this.el, 'none', !l.length); }
}
/** Auftrag des Laufs mit Richtung und Entfernung. */
export class Objective implements HudPart {
  readonly el: HTMLElement; private text = h('span.ob-t'); private far = h('span.ob-d.tnum'); private ptr = h('span.ob-p', { html: pointer() }); private way = h('span.ob-w', this.ptr, this.far); private last = ''; private calm = 0; private deg = NaN;
  constructor(private ui: Ui) { this.el = h('div.objective', { role: 'status' }, this.text, this.way); }
  frame(f: HudFrame) { const g = meetAt(f.s.state.run, f.me.id) ?? f.s.state.run.goal; if (!g) return; const v = toView(g.x - f.eye.x, g.z - f.eye.z, this.ui.render.yaw); const deg = Math.round((Math.atan2(v.y, v.x) * 180) / Math.PI / 3) * 3; if (deg !== this.deg) { this.deg = deg; setStyle(this.ptr, 'transform', `rotate(${deg}deg)`); } }
  slow(f: HudFrame) {
    const r = f.s.state.run, g = r.wait ? meetAt(r, f.me.id) /* wer schon da ist, muss nirgends hin */ : r.goal, says = meetLine(r, f.me.id, nameIn(f)) || r.objective, d = g ? Math.hypot(g.x - f.eye.x, g.z - f.eye.z) : 0; setText(this.text, says); setStyle(this.way, 'display', g && d > 3 ? '' : 'none'); setText(this.far, r.prolog ? '' : metres(d)); /* In der ersten Mission zählt das Ziel nur bis zur nächsten Wegbiegung: Die Zahl spränge ständig */ setFlag(this.el, 'none', !says); setFlag(this.el, 'meet', !!r.wait);
    if (r.objective !== this.last) { if (this.last) { this.el.classList.add('fresh'); this.calm = f.now + 2.4; } this.last = r.objective; } else if (this.calm && f.now > this.calm) { this.calm = 0; this.el.classList.remove('fresh'); }
  }
}
