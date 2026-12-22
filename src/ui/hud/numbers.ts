/** Schadenszahlen, Trefferwörter und Synergie-Rufe. Fester Vorrat an Elementen, nur Transform und Deckkraft je Bild. */
import type { SimEvent } from '../../contracts/sim';
import type { Element } from '../../contracts/ids';
import { Synergies } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, setStyle, setText } from '../core/dom';
import { short } from '../core/format';
import { ELEMENT_COLOR } from '../icons/icon';
import { headHeight, type HudFrame, type HudPart } from './frame';
import { hitLabel, mergeable } from './logic';

/** seitlicher Flug in px, damit aufeinanderfolgende Zahlen sich nicht verdecken */
const DRIFT = [34, -30, 58, -56, 12, -10];
interface Num { el: HTMLElement; x: number; y: number; z: number; dx: number; t: number; life: number; key: string; sum: number; dot: boolean; size: number; big: boolean }
export class Numbers implements HudPart {
  readonly el = h('div.floaters', { 'aria-hidden': 'true' }); private pool: Num[] = []; private at = 0; private spread = 0;
  constructor(private ui: Ui, private cap: number) {}
  private spawn(cls: string, text: string, x: number, y: number, z: number, size: number, life: number, color = ''): Num {
    let n = this.pool[this.at]; if (!n) { const el = h('span'); this.el.append(el); n = this.pool[this.at] = { el, x: 0, y: 0, z: 0, dx: 0, t: 9, life: 1, key: '', sum: 0, dot: false, size: 1, big: false }; }
    this.at = (this.at + 1) % this.cap; this.spread = (this.spread + 1) % DRIFT.length;
    n.x = x; n.y = y; n.z = z; n.dx = DRIFT[this.spread]!; n.t = 0; n.life = life; n.key = ''; n.sum = 0; n.dot = false; n.size = size; n.big = cls.includes('syn'); n.el.className = `dmg ${cls}`; setStyle(n.el, 'color', color); setText(n.el, text); setStyle(n.el, 'display', ''); return n;
  }
  /** Zahl über einem Akteur; gleichartige schnelle Treffer zählen auf der vorhandenen weiter. */
  private add(key: string, dot: boolean, amount: number, make: (total: number) => Num, label: (total: number) => string) {
    const prev = this.pool.find((p) => p && p.t < p.life && mergeable({ key: p.key, age: p.dot ? p.t : p.t + 0.001, dot: p.dot }, key, dot));
    if (prev && amount > 0) { prev.sum += amount; prev.t = Math.min(prev.t, 0.12); setText(prev.el, label(prev.sum)); return; } const n = make(amount); n.key = key; n.sum = amount; n.dot = dot;
  }
  private color(e: Element) { return e === 'physical' ? '#fff3db' : ELEMENT_COLOR[e]; }
  event(e: SimEvent, f: HudFrame) {
    if (e.type === 'synergy') { const d = Synergies.find(e.id); this.spawn('syn', e.name, e.x, 3.3, e.z, 1.5, 1.7, ELEMENT_COLOR[d?.element ?? 'arcane']); return; }
    if (e.type === 'parry') { this.spawn('word parry', 'Pariert!', e.x, 2, e.z, 1.25, 1); return; }
    if (!this.ui.app.settings.damageNumbers) return; const a = 'dstId' in e ? f.byId.get(e.dstId) : undefined;
    if (!a) return;
    const mine = a.id === f.me.id, top = a.y + 1.35 * a.scale;
    if (e.type === 'miss') { if (mine || a.team === 'foes') this.spawn('word', e.reason === 'dodge' ? 'Ausgewichen' : 'Immun', a.x, top, a.z, 0.9, 0.9); }
    else if (e.type === 'heal') { if (e.amount < 1) return; this.add(`h${a.id}`, true, e.amount, (v) => this.spawn('heal', `+${short(v)}`, a.x, top + 0.2, a.z, mine ? 1 : 0.85, 1), (v) => `+${short(v)}`); }
    else if (e.type === 'hit') {
      const src = f.byId.get(e.srcId); if (!mine && a.team === 'heroes') return; if (!mine && !e.dot && src && src.team === 'foes') return;
      const own = mine || !src || src.id === f.me.id || src.ownerId === f.me.id, s = hitLabel(e, mine, short), cls = s.cls + (own ? '' : ' far'), color = mine || s.cls.startsWith('word') ? '' : this.color(e.element);
      if (e.amount < 0.5) { this.spawn(cls, s.text, a.x, top, a.z, s.size, 0.9); return; }
      this.add(`${a.id}${e.element}${e.crit}${own}`, e.dot, e.amount, () => this.spawn(cls, s.text, a.x, top, a.z, s.size, e.crit ? 1.15 : 0.9, color), (v) => hitLabel({ ...e, amount: v }, mine, short).text);
    }
  }
  frame(f: HudFrame) {
    for (const n of this.pool) {
      if (!n || n.t >= n.life) continue; n.t += f.dt; if (n.t >= n.life) { setStyle(n.el, 'display', 'none'); continue; }
      const p = this.ui.render.worldToScreen(n.x, n.y, n.z), q = n.t / n.life, rise = (1 - (1 - q) ** 3) * (n.big ? 34 : 46), pop = n.t < 0.09 ? 0.6 + (n.t / 0.09) * 0.75 : n.t < 0.2 ? 1.35 - ((n.t - 0.09) / 0.11) * 0.35 : 1;
      setStyle(n.el, 'transform', `translate3d(${(p.x + (n.big ? 0 : n.dx * (0.55 + q * 0.75))).toFixed(1)}px,${(p.y - rise).toFixed(1)}px,0) translate(-50%,-50%) scale(${(pop * n.size).toFixed(2)})`); setStyle(n.el, 'opacity', p.visible ? (q > 0.68 ? ((1 - q) / 0.32).toFixed(2) : '1') : '0');
    }
  }
}

interface Caption { el: HTMLElement; id: number; t: number }
/** Kurze Rufe der Figuren als Papierstreifen über ihrem Kopf. */
export class Barks implements HudPart {
  readonly el = h('div.barks', { 'aria-live': 'polite' }); private list: Caption[] = [];
  constructor(private ui: Ui) {}
  event(e: SimEvent, f: HudFrame) {
    if (e.type !== 'bark' || !e.text) return; const a = f.byId.get(e.actorId); if (!a) return;
    let c = this.list.find((x) => x.id === e.actorId) ?? this.list.find((x) => x.t <= 0); if (!c) { if (this.list.length >= 4) c = this.list.reduce((m, x) => (x.t < m.t ? x : m)); else { c = { el: h('p.bark'), id: 0, t: 0 }; this.list.push(c); this.el.append(c.el); } }
    c.id = e.actorId; c.t = 1.8 + Math.min(5, e.text.length * 0.055); c.el.replaceChildren(h('b', a.name), document.createTextNode(e.text)); c.el.className = `bark ${a.team === 'foes' ? 'foe' : ''} ${a.boss ? 'boss' : ''}`; setStyle(c.el, 'display', '');
  }
  frame(f: HudFrame) {
    const w = innerWidth, ht = innerHeight;
    for (const c of this.list) {
      if (c.t <= 0) continue; c.t -= f.dt; const a = f.byId.get(c.id); if (c.t <= 0 || !a || a.dead) { c.t = 0; setStyle(c.el, 'display', 'none'); continue; }
      const p = this.ui.render.worldToScreen(a.x, headHeight(a) + (a.team === 'foes' ? 0.75 : 0.35), a.z), m = Math.min(150, w * 0.3);
      setStyle(c.el, 'transform', `translate3d(${Math.max(m, Math.min(w - m, p.x)).toFixed(0)}px,${Math.max(ht * 0.3, Math.min(ht * 0.72, p.y)).toFixed(0)}px,0) translate(-50%,-100%)`); setStyle(c.el, 'opacity', c.t < 0.35 ? (c.t / 0.35).toFixed(2) : '1');
    }
  }
}
