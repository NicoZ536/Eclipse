/** Spalte für Funde, Erfahrung und Segen. Gleiches sammelt sich auf einer Zeile. */
import type { ItemInstance } from '../../contracts/meta';
import type { SimEvent } from '../../contracts/sim';
import { RARITY_COLOR, RESOURCE_NAME } from '../../contracts/ids';
import { Boons } from '../../sim/registry';
import { h, setStyle, setText } from '../core/dom';
import type { Ui } from '../core/ctx';
import { findStanding, gearKey, runFinds } from '../core/finds';
import { itemIcon, num } from '../core/format';
import { ELEMENT_COLOR, icon } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { traitLines } from '../../meta/actions';
import type { Verdict } from '../panels/hero/better';
import { BagWatch, feedDrop, feedMerges, type FeedEntry } from './logic';
import { aside, pastKey, under, type Space } from './space';

/** So lange nach dem Erscheinen zählt ein Tipp noch nicht: Der Daumen war dann schon unterwegs. */
const TAP_REST = 350;
interface Row extends FeedEntry { el: HTMLElement; count: HTMLElement; until: number; label(n: number): string; /** Rang beim Verdrängen: 0 Vorräte, 1 Funde und Segen, 2 Funde, die stärker machen */ rank: 0 | 1 | 2; /** Fund dieser Zeile und das Urteil, das sie zeigt */ find?: { item: ItemInstance; v: Verdict } }
export class Feed implements HudPart {
  readonly el = h('div.feed', { role: 'log' }); private rows: Row[] = []; private dx = 0; private dy = 0; private gear = ''; private bag = new BagWatch();
  constructor(private ui: Ui, private max: number) {}
  /** Zeile bauen; `open` macht sie zum Knopf. */
  private face(glyph: string, count: HTMLElement, text: string, cls: string, color: string, open?: () => void, marks = ''): HTMLElement {
    const f0 = performance.now(), body = [icon(glyph), count, text ? h('span', text) : null, marks ? h('small', marks) : null]; if (marks) cls += ' marked'; return open ? h('button.fd', { type: 'button', class: cls, style: `--r:${color}`, onclick: () => { if (f0 + TAP_REST < performance.now()) open(); } }, body) : h('div.fd', { class: cls, style: `--r:${color}` }, body);
  }
  private push(space: Space, key: string, amount: number, now: number, glyph: string, color: string, text: string, label: (n: number) => string, hold: number, cls = '', rank: Row['rank'] = 0, open?: () => void, marks = '') {
    const old = this.rows.find((r) => feedMerges(r, key, now)); if (old) { old.amount += amount; old.t = now; old.until = now + hold; setText(old.count, old.label(old.amount)); return; }
    const count = h('b.fd-n', label(amount)), el = this.face(glyph, count, text, cls, color, open, marks);
    this.rows.push({ key, amount, t: now, el, count, until: now + hold, label, rank }); this.el.append(el); space.stale = true; while (this.rows.length > this.max) this.drop(feedDrop(this.rows));
  }
  /** Auf dem Telefon endet die Spalte vor dem Joystick: Was darunter reichte, weicht dem Neueren; ist selbst für eine Zeile kein Platz (große Schrift, volle Gruppe), rückt sie daneben. */
  private trim(space: Space) {
    if (!this.rows.length) return; const r = this.el.getBoundingClientRect(); this.clear(space, r); if (!space.thumbs.length) return; let end = space.h - space.safe.b /* neben dem Joystick reicht sie höchstens bis zum Bildrand */; for (const t of space.thumbs) if (t.x0 < r.right - this.dx && t.x1 > r.left - this.dx && t.y0 > r.top) end = Math.min(end, t.y0); for (const q of space.rects) if (q.chat && q.x0 < r.right && q.x1 > r.left && q.y0 > r.top) end = Math.min(end, q.y0); /* Nachrichten behalten ihren Platz */
    while (this.rows.length > 1 && r.top + this.rows.reduce((h, x) => h + x.el.offsetHeight + 4, 0) > end) this.drop(feedDrop(this.rows));
    const { el } = this.rows[0]!, q = el.getBoundingClientRect(), dx = this.rows.length > 1 ? 0 : aside(space, q.left - this.dx, q.top, q.right - this.dx, q.bottom, q.left - this.dx > space.w / 2 || q.right - this.dx > space.w - 20 ? -8 : 8);
    const dy = under(space.rects, { x0: r.left - this.dx + dx, x1: r.right - this.dx + dx /* dort, wo sie gleich steht */, y0: r.top - this.dy, y1: r.bottom - this.dy });
    if (dx !== this.dx || dy !== this.dy) { this.dx = dx; this.dy = dy; setStyle(this.el, 'transform', dx || dy ? `translate(${dx}px,${dy}px)` : ''); space.stale = true; }
  }
  /** Zeilen auf Höhe der Taste zum Ansprechen rücken daneben, sonst läge sie auf dem Namen des Fundes. */
  private clear(space: Space, box: DOMRect) {
    const side = space.talk && space.talk.x0 + space.talk.x1 < space.w ? 'marginLeft' : 'marginRight', spans = this.rows.map(({ el }) => el.getBoundingClientRect());
    this.rows.forEach(({ el }, i) => { const by = pastKey(space.talk, space.w, box.left - this.dx, box.right - this.dx, spans[i]!.top, spans[i]!.bottom); setStyle(el, side, by ? `${by}px` : ''); });
  }
  measured(f: HudFrame) { this.trim(f.space); }
  private drop(i: number) { const r = this.rows.splice(i, 1)[0]; if (!r) return; r.el.classList.add('out'); setTimeout(() => r.el.remove(), 300); }
  event(e: SimEvent, f: HudFrame) {
    if (e.type === 'reward' && e.playerId === f.me.id && e.xp > 0) this.push(f.space, 'xp', e.xp, f.now, 'star', 'var(--mist)', 'Erfahrung', (n) => `+${num(n)}`, 2.6);
    else if (e.type === 'boon' && e.playerId === f.me.id) { const b = Boons.find(e.boon.id); if (b) this.push(f.space, `boon ${b.id}` /* ein Segen mit zwei Rängen kommt als zwei Ereignisse */, 1, f.now, b.icon, ELEMENT_COLOR[b.element], '', () => b.name, 5, 'item', 1); }
    else if (e.type === 'pickup' && e.playerId === f.me.id) {
      if (e.kind === 'item' && e.item) { this.find(e.item, f); }
      else if (e.kind === 'resource' && e.resource) this.push(f.space, e.resource, e.amount, f.now, e.resource, e.resource === 'gold' ? 'var(--gold)' : 'var(--mist)', RESOURCE_NAME[e.resource], (n) => `+${num(n)}`, 3);
      else if (e.kind === 'potion') this.push(f.space, 'potion', e.amount || 1, f.now, 'potion', 'var(--blood)', 'Heiltrank', (n) => `+${num(n)}`, 3);
    }
  }
  /** Ein Fund, der stärker macht, bleibt länger stehen und führt mit einem Tipp zu sich ins Inventar. */
  private find(it: ItemInstance, f: HudFrame) {
    const { app } = this.ui, c = app.character, s = findStanding(app, it), v = s === 'own' ? null : s, n = this.rows.length, last = this.rows[n - 1];
    this.push(f.space, '', 1, f.now, itemIcon(it), RARITY_COLOR[it.rarity], this.word(v), () => it.name, v ? 11 : it.rarity === 'common' || it.rarity === 'uncommon' ? 3.5 : 6, this.look(it, v), v ? 2 : 1, this.way(it, v), this.marks(it)); const row = this.rows.at(-1); if (row && row !== last) row.find = { item: it, v };
    if (c && this.bag.due(`${f.s.state.spec.seed}`, c.inventory.length + runFinds(app).length)) this.ui.toast('Dein Gepäck ist übervoll. Gewöhnliche und ungewöhnliche Funde werden nach der Expedition zerlegt.', 'bad');
  }
  /** Prägungen in der Fundmeldung, ab Selten: „III: Großwild, Bresche“ */
  private marks(it: ItemInstance) { return it.rarity === 'common' || it.rarity === 'uncommon' ? '' : `${traitLines(it)[0]?.tier}: ${traitLines(it).map((t) => t.name.replaceAll(' ', '\u00a0')).join(', ')}`; }
  private word(v: Verdict) { return v === 'up' ? 'stärker' : v ? 'besondere Wirkung' : ''; }
  private look(it: ItemInstance, v: Verdict) { return `item ${it.rarity}${v ? ` tap ${v}` : ''}`; }
  private way(it: ItemInstance, v: Verdict) { return v ? () => { this.ui.click(); this.ui.open('inventory', it.uid); } : undefined; }
  /** Umgerüstet: Angelegtes braucht keine Meldung mehr, die übrigen gelten gegenüber dem, was der Held jetzt trägt. */
  private regear(space: Space) {
    const key = gearKey(this.ui.app); if (key === this.gear) return; this.gear = key;
    for (let i = this.rows.length - 1; i >= 0; i--) {
      const r = this.rows[i]!, x = r.find; if (!x) continue; const v = findStanding(this.ui.app, x.item); if (v === 'own') { this.drop(i); continue; } if (v === x.v) continue;
      x.v = v; r.rank = v ? 2 : 1; const el = this.face(itemIcon(x.item), r.count, this.word(v), this.look(x.item, v), RARITY_COLOR[x.item.rarity], this.way(x.item, v), this.marks(x.item)); r.el.replaceWith(el); r.el = el; space.stale = true;
    }
  }
  slow(f: HudFrame) { this.regear(f.space); if (f.stage && this.ui.phone) for (const r of this.rows) r.until += 0.1; /* ein großer Titel verdeckt die Spalte: Sie wartet */ for (let i = this.rows.length - 1; i >= 0; i--) if (this.rows[i]!.until < f.now) this.drop(i); }
}
