/** Schadenszahlen, Trefferwörter und Synergie-Rufe. Fester Vorrat an Elementen, nur Transform und Deckkraft je Bild. */
import type { SimEvent } from '../../contracts/sim';
import type { Element } from '../../contracts/ids';
import { Synergies } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, setAlpha, setPlace, setStyle, setText } from '../core/dom';
import { short } from '../core/format';
import { ELEMENT_COLOR } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { hitLabel, scripted, mergeable } from './logic';
import type { Point } from './project';
import type { Spot } from './space';

/** Plätze neben der Figur in rem (seitlich, tiefer): Zahlen steigen neben ihr auf, der Name darüber bleibt lesbar. Die Reihen liegen so weit auseinander, dass gleichzeitige Treffer einander nicht überdecken. */
const SLOT: readonly (readonly [number, number])[] = [[2.5, 0], [-2.5, 0], [2.8, 1.35], [-2.8, 1.35], [2.5, 2.7], [-2.5, 2.7], [5.6, 0.7], [-5.6, 0.7], [5.6, 2.05], [-5.6, 2.05]];
interface Num { el: HTMLElement; x: number; y: number; z: number; /** Platz in SLOT, -1 = frei über der Figur */ slot: number; dx: number; dy: number; t: number; life: number; key: string; sum: number; dot: boolean; size: number; big: boolean; w: number; h: number; /** Vergrößerung in Hundertsteln und die zugehörige Ausrichtung */ zoom: number; tail: string }
const mix = (e: Element) => (e === 'physical' ? '' : `color-mix(in srgb,${ELEMENT_COLOR[e]} 62%,#efe6cf)`);
export class Numbers implements HudPart {
  readonly el = h('div.floaters', { 'aria-hidden': 'true' }); private pool: Num[] = []; private at = 0; private rem = 16; private o: Spot = { x: 0, y: 0 }; private q: Point = { x: 0, y: 0, visible: false }; private p: Point = { x: 0, y: 0, visible: false }; /** gemessene Breite je Ruf */ private wide = new Map<string, number>();
  constructor(private ui: Ui, private cap: number) { this.refresh(); }
  refresh() { this.wide.clear(); this.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  /** Erster Platz neben dieser Stelle, an dem auch beim Aufsteigen keine andere Zahl liegt (die Figur kann seit dem letzten Treffer gewandert sein); ist alles belegt, weicht die älteste */
  private slot(cam: HudFrame['cam'], x: number, y: number, z: number, w: number, hi: number, side: number): number {
    const at = cam.at(x, y, z, this.q), px = at.x, py = at.y; let best = 0, age = -1, gone: Num[] = [];
    for (let k = 0; k < SLOT.length; k++) {
      const [sx, sy] = SLOT[k]!; if (side && Math.sign(sx) !== side) continue; let old = 9; const under: Num[] = [];
      for (const n of this.pool) { if (!n || n.slot < 0 || n.t >= n.life) continue; const o = cam.at(n.x, n.y, n.z, this.q), gap = py + sy * this.rem - o.y - n.dy, tall = (hi + n.h) / 2; if (Math.abs(px + sx * this.rem - o.x - n.dx) < (w + n.w) / 2 && gap < tall && gap + this.rem * 1.5 * (1 - (1 - n.t / n.life) ** 3) > -tall) { old = Math.min(old, n.t); under.push(n); } }
      if (old > age) { age = old; best = k; gone = under; } if (old === 9) break;
    } for (const n of gone) n.t = n.life - 1e-4; /* verschwindet mit dem nächsten Bild */ return best;
  }
  private spawn(cam: HudFrame['cam'], cls: string, text: string, x: number, y: number, z: number, size: number, life: number, color = '', side = 0): Num {
    let n = this.pool[this.at]; if (!n) { const el = h('span'); this.el.append(el); n = this.pool[this.at] = { el, x: 0, y: 0, z: 0, slot: -1, dx: 0, dy: 0, t: 9, life: 1, key: '', sum: 0, dot: false, size: 1, big: false, w: 0, h: 0, zoom: 0, tail: '' }; }
    this.at = (this.at + 1) % this.cap; n.t = 9; n.big = cls.includes('syn'); n.h = this.rem * 1.2 * size; if (!n.big) n.w = text.length * this.rem * 0.68 * size + 4; n.slot = n.big ? -1 : this.slot(cam, x, y, z, n.w, n.h, side); const at = SLOT[n.slot];
    n.x = x; n.y = y; n.z = z; n.dx = (at?.[0] ?? 0) * this.rem; n.dy = (at?.[1] ?? 0) * this.rem; n.t = 0; n.life = life; n.key = ''; n.sum = 0; n.dot = false; n.size = size; n.el.className = `dmg ${cls}`; setStyle(n.el, 'color', color); setText(n.el, text); setStyle(n.el, 'display', '');
    if (n.big) n.w = this.measure(text, n.el) * size; return n;
  }
  /** Rufe wiederholen sich: Nur beim ersten Mal muss der Browser dafür umbrechen. */
  private measure(text: string, el: HTMLElement) { let w = this.wide.get(text); if (!w) { w = el.offsetWidth; if (document.fonts?.status !== 'loading') this.wide.set(text, w); } return w; }
  /** Zahl neben einem Akteur; gleichartige schnelle Treffer zählen auf der vorhandenen weiter. */
  private add(key: string, dot: boolean, amount: number, make: (total: number) => Num, label: (total: number) => string) {
    const prev = this.pool.find((p) => p && p.t < p.life && mergeable({ key: p.key, age: p.dot ? p.t : p.t + 0.001, dot: p.dot }, key, dot));
    if (prev && amount > 0) { prev.sum += amount; prev.t = Math.min(prev.t, 0.12); setText(prev.el, label(prev.sum)); return; } const n = make(amount); n.key = key; n.sum = amount; n.dot = dot;
  }
  /** Prallt alles ab (Bosswandlung, Schild, Pelz): ein Wort je Figur, kein Schauer */
  private once(cam: HudFrame['cam'], id: number, cls: string, text: string, x: number, y: number, z: number, size: number) { const key = `0${id}${text}`; if (!this.pool.some((p) => p && p.key === key && p.t < 0.6)) this.spawn(cam, cls, text, x, y, z, size, 0.9).key = key; }
  event(e: SimEvent, f: HudFrame) {
    if (f.busy) return;
    if (e.type === 'synergy') { const d = Synergies.find(e.id); this.spawn(f.cam, 'syn', e.name, e.x, 2.9, e.z, 1, 1.7, ELEMENT_COLOR[d?.element ?? 'arcane']); return; }
    if (e.type === 'parry') { this.spawn(f.cam, 'word parry', 'Pariert', e.x, 1.2, e.z, 1.15, 1); return; }
    if (!this.ui.app.settings.damageNumbers) return; const a = 'dstId' in e ? f.byId.get(e.dstId) : undefined; if (!a) return;
    const mine = a.id === f.me.id, top = a.y + 1.15 * a.scale;
    if (e.type === 'miss') { if (mine || a.team === 'foes') this.once(f.cam, a.id, 'word', e.reason === 'dodge' ? 'Ausgewichen' : 'Immun', a.x, top, a.z, 0.9); }
    else if (e.type === 'heal') { if (e.amount < 1) return; this.add(`h${a.id}`, true, e.amount, (v) => this.spawn(f.cam, 'heal', `+${short(v)}`, a.x, top, a.z, mine ? 1 : 0.85, 1, '', mine ? 1 : 0), (v) => `+${short(v)}`); }
    else if (e.type === 'hit' && !scripted(e, a.stats.maxHp)) {
      const src = f.byId.get(e.srcId); if (!mine && a.team === 'heroes') return; if (!mine && !e.dot && src && src.team === 'foes') return;
      const own = mine || !src || src.id === f.me.id || src.ownerId === f.me.id, s = hitLabel(e, mine, short), cls = s.cls + (own ? '' : ' far'), color = mine || e.crit || s.cls.startsWith('word') ? '' : mix(e.element);
      if (e.amount < 0.5) { if (!e.dot) this.once(f.cam, a.id, cls, s.text, a.x, top, a.z, s.size); return; }
      this.add(`${a.id}${e.element}${e.crit}${own}`, e.dot, e.amount, () => this.spawn(f.cam, cls, s.text, a.x, top, a.z, s.size, e.crit ? 1.1 : 0.85, color, mine ? -1 : 0), (v) => hitLabel({ ...e, amount: v }, mine, short).text);
    }
  }
  frame(f: HudFrame) {
    this.pass(f, true); const mark = f.space.used; this.pass(f, false); f.space.used = mark; /* Zahlen weichen auch einander aus, wenn eine Tafel sie verschiebt; für alle übrigen zählen sie nicht */
  }
  /** Rufe suchen sich ihren Platz vor den Zahlen. */
  private pass(f: HudFrame, big: boolean) {
    const { o } = this, calm = this.ui.app.settings.reducedMotion;
    for (const n of this.pool) {
      if (!n || n.big !== big || n.t >= n.life) continue; n.t += f.dt; if (n.t >= n.life) { setStyle(n.el, 'display', 'none'); continue; }
      const p = f.cam.at(n.x, n.y, n.z, this.p), q = n.t / n.life, rise = (1 - (1 - q) ** 3) * this.rem * (big ? 1 : 1.5); o.x = p.x + (big ? 0 : n.dx * (0.8 + q * 0.35)); o.y = p.y - rise + n.dy + n.h / 2;
      const free = f.space.fit(o, n.w, n.h, big ? 1e4 : this.rem * 4, true); if (free) f.space.claim(o.x, o.y, n.w, n.h);
      // kurz und weich eintreten, ohne nachzuschwingen
      const pop = n.t < 0.12 && !calm ? 1.25 - (n.t / 0.12) * 0.25 : 1, a = Math.min(1, n.t / 0.06 + 0.4) * (q > 0.68 ? (1 - q) / 0.32 : 1);
      const zoom = Math.round(pop * n.size * 100); if (zoom !== n.zoom) { n.zoom = zoom; n.tail = ` scale3d(${zoom / 100},${zoom / 100},1)`; } /* mittig rückt sie das Stylesheet (`translate`): Nur px und 3D-Funktionen liest Safari auf dem kurzen Weg */
      const seen = p.visible && free ? a : 0; if (seen >= 0.005) setPlace(n.el, o.x, o.y - n.h / 2, n.tail); /* im Gedränge ist ein gutes Drittel gerade unsichtbar: Die braucht der Browser nicht zu verschieben */ setAlpha(n.el, seen);
    }
  }
}
