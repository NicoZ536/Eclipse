/** Kleine Marken: Status mit Stapeln und Restzeit, Segen des Laufs. Elemente werden wiederverwendet. */
import type { Actor, StatusInstance, BoonRef } from '../../contracts/sim';
import { Boons, Statuses } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, setClass, setScale, setStyle, setText, setVar } from '../core/dom';
import { nbsp, num } from '../core/format';
import { attachTip } from '../core/tip';
import { ELEMENT_COLOR, engravedSvg, iconSvg } from '../icons/icon';
import { roman, shownLife } from './logic';

interface Chip { el: HTMLElement; id: string; icon: HTMLElement; /** Restzeit in Ziffern, nur in der großen Reihe */ time: HTMLElement | null; count: HTMLElement; bar: HTMLElement; st: StatusInstance | null }
export class StatusRow {
  readonly el: HTMLElement; private chips: Chip[] = [];
  constructor(private ui: Ui, private o: { max: number; tips?: boolean; cls?: string }) { this.el = h('div.st-row', { class: o.cls }); }
  private chip(i: number): Chip {
    let c = this.chips[i]; if (c) return c;
    const icon = h('i.icon'), time = this.o.cls === 'hero' ? h('span.st-t') : null, count = h('b.st-n'), bar = h('i.st-b'); const el = h('div.st', icon, bar, count, time);
    c = this.chips[i] = { el, id: '', icon, time, count, bar, st: null }; const own = c;
    if (this.o.tips) attachTip(this.ui, el, () => { const s = own.st, d = s && Statuses.find(s.id); return h('div', h('b', d?.name ?? ''), h('p.dim', nbsp(d?.desc ?? '')), s ? h('p.faint', `Noch ${Math.ceil(s.t)}\u00a0s${s.stacks > 1 ? ` · ${s.stacks} Stapel` : ''}`) : null); });
    this.el.append(el); return c;
  }
  /** Liefert die Zahl der sichtbaren Marken; nur sie bestimmt den Platzbedarf der Reihe. */
  update(list: readonly StatusInstance[]): number {
    let n = 0;
    for (const s of list) {
      if (n >= this.o.max) break; const d = Statuses.find(s.id); if (!d) continue; const c = this.chip(n++); c.st = s;
      if (c.id !== s.id) { c.id = s.id; c.icon.innerHTML = iconSvg(d.icon, d.element); c.el.style.setProperty('--e', ELEMENT_COLOR[d.element]); c.el.className = `st ${d.good ? 'good' : 'bad'}`; }
      setText(c.count, s.stacks > 1 ? String(s.stacks) : ''); setClass(c.el, 'many', s.stacks > 1); if (c.time) setText(c.time, s.dur < 90 && s.t > 0 ? String(Math.ceil(s.t)) : ''); setScale(c.bar, s.dur > 0 ? s.t / s.dur : 1, 100); setStyle(c.el, 'display', '');
    }
    for (let i = n; i < this.chips.length; i++) setStyle(this.chips[i]!.el, 'display', 'none'); return n;
  }
}

/** Inhalt der Kurzinfo eines Segens. */
export const boonText = (b: BoonRef) => { const d = Boons.find(b.id); return d ? h('div.boon-tip', { style: `--e:${ELEMENT_COLOR[d.element]}` }, h('b', d.name, d.maxRank > 1 ? ` ${roman(b.rank)}` : ''), h('p.dim', nbsp(d.desc(b.rank)))) : h('div'); };
export class BoonRow {
  readonly el = h('div.boons'); private key = '';
  constructor(private ui: Ui, private max: number) {}
  update(list: readonly BoonRef[]) {
    let key = ''; for (const b of list) key += b.id + b.rank + '|'; if (key === this.key) return; this.key = key;
    const known = list.filter((b) => Boons.find(b.id)), shown = known.slice(-this.max), rest = known.length - shown.length;
    this.el.replaceChildren(...(rest > 0 ? [h('span.boon-more', `+${rest}`)] : []), ...shown.map((b) => {
      const d = Boons.find(b.id)!, el = h('span.boon', { class: d.rarity, style: `--e:${ELEMENT_COLOR[d.element]}`, html: `<i class="icon">${engravedSvg(d.icon, d.element)}</i>` }, d.maxRank > 1 && b.rank > 1 ? h('b', roman(b.rank)) : null);
      attachTip(this.ui, el, () => boonText(b)); return el;
    }));
  }
  /** kurzes Aufblitzen des neuesten Segens */
  flash() { setClass(this.el, 'new', false); requestAnimationFrame(() => setClass(this.el, 'new', true)); }
}
/** Füllstand 0..1 als skalierter Balken. */
export const fill = setScale;
export const part = (el: HTMLElement, frac: number) => setVar(el, '--f', Math.round(Math.max(0, Math.min(1, frac)) * 1000) / 1000);

/** „Leben / Höchstwert“ oder „Leben + Schild“. Die Zeichenkette entsteht nur, wenn sich eine der Zahlen ändert. */
export class LifeText {
  private a = NaN; private b = NaN; private shield = false;
  constructor(readonly el = h('span.num.tnum')) {}
  show(a: Actor) {
    const max = a.stats.maxHp, x = shownLife(a.hp, max), shield = a.shield >= 1, y = Math.round(shield ? a.shield : max); if (x === this.a && y === this.b && shield === this.shield) return;
    this.a = x; this.b = y; this.shield = shield; this.el.textContent = `${num(x)} ${shield ? '+' : '/'} ${num(y)}`;
  }
}
