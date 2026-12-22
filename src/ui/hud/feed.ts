/** Spalte für Funde, Erfahrung und Segen. Gleiches sammelt sich auf einer Zeile. */
import type { SimEvent } from '../../contracts/sim';
import { RARITY_COLOR, RESOURCE_NAME } from '../../contracts/ids';
import { Boons } from '../../sim/registry';
import { h, setText } from '../core/dom';
import { itemIcon, num } from '../core/format';
import { ELEMENT_COLOR, icon } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { feedMerges, type FeedEntry } from './logic';
import type { Space } from './space';

interface Row extends FeedEntry { el: HTMLElement; count: HTMLElement; until: number; label(n: number): string }
export class Feed implements HudPart {
  readonly el = h('div.feed', { role: 'log' }); private rows: Row[] = []; private rem = 16; private room = 9;
  constructor(private max: number) {}
  refresh() { this.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  private push(space: Space, key: string, amount: number, now: number, glyph: string, color: string, text: string, label: (n: number) => string, hold: number, cls = '') {
    const old = this.rows.find((r) => feedMerges(r, key, now)); if (old) { old.amount += amount; old.t = now; old.until = now + hold; setText(old.count, old.label(old.amount)); return; }
    const count = h('b.fd-n', label(amount)), el = h('div.fd', { class: cls, style: `--r:${color}` }, icon(glyph), count, text ? h('span', text) : null);
    this.rows.push({ key, amount, t: now, el, count, until: now + hold, label }); this.el.append(el); space.stale = true; while (this.rows.length > Math.min(this.max, this.room)) this.drop(0);
  }
  private drop(i: number) { const r = this.rows.splice(i, 1)[0]; if (!r) return; r.el.classList.add('out'); setTimeout(() => r.el.remove(), 300); }
  event(e: SimEvent, f: HudFrame) {
    this.room = f.touch && f.party.length > 1 && f.space.h / this.rem < 23 ? 2 : 9; // großer Text und mehrere Mitspieler: darunter liegt schon der Joystick
    if (e.type === 'reward' && e.playerId === f.me.id && e.xp > 0) this.push(f.space, 'xp', e.xp, f.now, 'star', 'var(--mist)', 'Erfahrung', (n) => `+${num(n)}`, 2.6);
    else if (e.type === 'boon' && e.playerId === f.me.id) { const b = Boons.find(e.boon.id); if (b) this.push(f.space, '', 1, f.now, b.icon, ELEMENT_COLOR[b.element], '', () => b.name, 5, 'item'); }
    else if (e.type === 'pickup' && e.playerId === f.me.id) {
      if (e.kind === 'item' && e.item) { const it = e.item; this.push(f.space, '', 1, f.now, itemIcon(it), RARITY_COLOR[it.rarity], '', () => it.name, it.rarity === 'common' || it.rarity === 'uncommon' ? 3.5 : 6, `item ${it.rarity}`); }
      else if (e.kind === 'resource' && e.resource) this.push(f.space, e.resource, e.amount, f.now, e.resource, e.resource === 'gold' ? 'var(--gold)' : 'var(--mist)', RESOURCE_NAME[e.resource], (n) => `+${num(n)}`, 3);
      else if (e.kind === 'potion') this.push(f.space, 'potion', e.amount || 1, f.now, 'potion', 'var(--blood)', 'Heiltrank', (n) => `+${num(n)}`, 3);
    }
  }
  slow(f: HudFrame) { for (let i = this.rows.length - 1; i >= 0; i--) if (this.rows[i]!.until < f.now) this.drop(i); }
}
