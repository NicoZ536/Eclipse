/** Spalte für Funde, Erfahrung und Segen. Gleiches sammelt sich auf einer Zeile. */
import type { ItemInstance } from '../../contracts/meta';
import type { SimEvent } from '../../contracts/sim';
import { RARITY_COLOR, RESOURCE_NAME } from '../../contracts/ids';
import { Boons } from '../../sim/registry';
import { h, setStyle, setText } from '../core/dom';
import type { Ui } from '../core/ctx';
import { runFinds } from '../core/finds';
import { itemIcon, num } from '../core/format';
import { ELEMENT_COLOR, icon } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { BAG_LIMIT } from '../../meta/actions';
import { judge } from '../panels/hero/better';
import { feedDrop, feedMerges, type FeedEntry } from './logic';
import { aside, type Space } from './space';

/** So lange nach dem Erscheinen zählt ein Tipp noch nicht: Der Daumen war dann schon unterwegs. */
const TAP_REST = 350;
interface Row extends FeedEntry { el: HTMLElement; count: HTMLElement; until: number; label(n: number): string; /** Rang beim Verdrängen: 0 Vorräte, 1 Funde und Segen, 2 Funde, die stärker machen */ rank: 0 | 1 | 2 }
export class Feed implements HudPart {
  readonly el = h('div.feed', { role: 'log' }); private rows: Row[] = []; private tick = 0; private dx = 0;
  constructor(private ui: Ui, private max: number) {}
  private push(space: Space, key: string, amount: number, now: number, glyph: string, color: string, text: string, label: (n: number) => string, hold: number, cls = '', rank: Row['rank'] = 0, open?: () => void) {
    const old = this.rows.find((r) => feedMerges(r, key, now)); if (old) { old.amount += amount; old.t = now; old.until = now + hold; setText(old.count, old.label(old.amount)); return; }
    const count = h('b.fd-n', label(amount)), body = [icon(glyph), count, text ? h('span', text) : null], el = open ? h('button.fd', { type: 'button', class: cls, style: `--r:${color}`, onclick: () => { if (f0 + TAP_REST < performance.now()) open(); } }, body) : h('div.fd', { class: cls, style: `--r:${color}` }, body), f0 = performance.now();
    this.rows.push({ key, amount, t: now, el, count, until: now + hold, label, rank }); this.el.append(el); space.stale = true; while (this.rows.length > this.max) this.drop(feedDrop(this.rows)); this.trim(space);
  }
  /** Auf dem Telefon endet die Spalte vor dem Joystick: Was darunter reichte, weicht dem Neueren; ist selbst für eine Zeile kein Platz (große Schrift, volle Gruppe), rückt sie daneben. */
  private trim(space: Space) {
    if (!this.rows.length || !space.thumbs.length) return; const r = this.el.getBoundingClientRect(); let end = Infinity; for (const t of space.thumbs) if (t.x0 < r.right - this.dx && t.x1 > r.left - this.dx && t.y0 > r.top) end = Math.min(end, t.y0);
    while (this.rows.length > 1 && r.top + this.rows.reduce((h, x) => h + x.el.offsetHeight + 4, 0) > end) this.drop(feedDrop(this.rows));
    const { el } = this.rows[0]!, q = el.getBoundingClientRect(), dx = this.rows.length > 1 ? 0 : aside(space, q.left - this.dx, q.top, q.right - this.dx, q.bottom, q.left - this.dx > space.w / 2 || q.right - this.dx > space.w - 20 ? -8 : 8);
    if (dx !== this.dx) { this.dx = dx; setStyle(this.el, 'transform', dx ? `translateX(${dx}px)` : ''); space.stale = true; }
  }
  private drop(i: number) { const r = this.rows.splice(i, 1)[0]; if (!r) return; r.el.classList.add('out'); setTimeout(() => r.el.remove(), 300); }
  event(e: SimEvent, f: HudFrame) {
    if (e.type === 'reward' && e.playerId === f.me.id && e.xp > 0) this.push(f.space, 'xp', e.xp, f.now, 'star', 'var(--mist)', 'Erfahrung', (n) => `+${num(n)}`, 2.6);
    else if (e.type === 'boon' && e.playerId === f.me.id) { const b = Boons.find(e.boon.id); if (b) this.push(f.space, '', 1, f.now, b.icon, ELEMENT_COLOR[b.element], '', () => b.name, 5, 'item', 1); }
    else if (e.type === 'pickup' && e.playerId === f.me.id) {
      if (e.kind === 'item' && e.item) { this.find(e.item, f); }
      else if (e.kind === 'resource' && e.resource) this.push(f.space, e.resource, e.amount, f.now, e.resource, e.resource === 'gold' ? 'var(--gold)' : 'var(--mist)', RESOURCE_NAME[e.resource], (n) => `+${num(n)}`, 3);
      else if (e.kind === 'potion') this.push(f.space, 'potion', e.amount || 1, f.now, 'potion', 'var(--blood)', 'Heiltrank', (n) => `+${num(n)}`, 3);
    }
  }
  /** Ein Fund, der stärker macht, bleibt länger stehen und führt mit einem Tipp zu sich ins Inventar. */
  private find(it: ItemInstance, f: HudFrame) {
    const { app } = this.ui, c = app.character, v = c && f.s.state.run.phase !== 'hub' ? judge(app.profile, c, it) : null, open = v ? () => { this.ui.click(); this.ui.open('inventory', it.uid); } : undefined;
    this.push(f.space, '', 1, f.now, itemIcon(it), RARITY_COLOR[it.rarity], v === 'up' ? 'stärker' : v ? 'besondere Wirkung' : '', () => it.name, v ? 11 : it.rarity === 'common' || it.rarity === 'uncommon' ? 3.5 : 6, `item ${it.rarity}${v ? ` tap ${v}` : ''}`, v ? 2 : 1, open);
    if (c && c.inventory.length + runFinds(app).length === BAG_LIMIT + 1) this.ui.toast('Dein Gepäck ist übervoll. Gewöhnliche und ungewöhnliche Funde werden nach der Reise zerlegt.', 'bad');
  }
  slow(f: HudFrame) { if (++this.tick % 5 === 0) this.trim(f.space); for (let i = this.rows.length - 1; i >= 0; i--) if (this.rows[i]!.until < f.now) this.drop(i); }
}
