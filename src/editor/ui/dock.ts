import { Tidy } from '../core/bus';
import * as L from '../core/layout';
import type { PanelDef, PanelView } from '../core/module';
import { drag, h, iconButton } from './dom';
import { icon } from './icons';
import { LINE, contextMenu, type MenuItem, openMenu } from './menu';
import { isKey } from '../core/keys';

interface Live { def: PanelDef; el: HTMLElement; tidy: Tidy; visible: boolean; title: string; watch: ((on: boolean) => void)[]; size: ((w: number, h: number) => void)[] }
/** Fenster des Editors: andocken, teilen, als Reiter stapeln, schweben lassen, groß stellen. Der Inhalt eines Fensters zieht beim Umordnen mit um und wird nie neu gebaut. */
export class Dock {
  readonly el = h('div.ed-dock'); private defs = new Map<string, PanelDef>(); private live = new Map<string, Live>(); layout: L.Layout = { root: L.tabs([], 'center'), floats: [] }; /** groß gestelltes Fenster */ big: string | null = null;
  /** Reiterleisten im Bild; jede wird neu eingeteilt, wenn sich ihre Breite ändert */ private heads = new ResizeObserver((l) => { for (const e of l) this.fitTabs(e.target as HTMLElement); });
  private hint = h('div.ed-drop'); readonly changed = new Set<() => void>(); private sizes = new ResizeObserver((l) => { for (const e of l) for (const p of this.live.values()) if (p.el === e.target) { const { width, height } = e.contentRect; if (width && height) for (const f of p.size) f(width, height); } });
  add(d: PanelDef) { if (this.defs.has(d.id)) throw new Error(`Das Fenster „${d.id}“ gibt es schon.`); this.defs.set(d.id, d); }
  /** Nur diese Fenster gibt es gerade (eigenes Spiel); null = alle */ only: ((id: string) => boolean) | null = null;
  get panels(): PanelDef[] { return [...this.defs.values()].filter((d) => this.has(d.id)); } has(id: string) { return this.defs.has(id) && (!this.only || this.only(id)); } isOpen(id: string) { return L.isOpen(this.layout, id); }
  /** Sieht man es gerade? Offene Fenster können hinter einem anderen Reiter oder einem groß gestellten Fenster liegen. */ isShown(id: string) { return this.live.get(id)?.visible ?? false; }
  /** Steckt es in einem schwebenden Fenster? */ floating(id: string) { return this.layout.floats.some((f) => f.tabs.tabs.includes(id)); }
  use(l: L.Layout) { this.layout = L.inside(l, innerWidth, innerHeight); this.big = null; this.draw(); }
  /** Ein Fenster wurde ausdrücklich geöffnet oder nach vorn geholt */ readonly opened = new Set<(d: PanelDef) => void>();
  /** Öffnet ein Fenster oder holt es nach vorn. */
  open(id: string) { const d = this.defs.get(id); if (!d) throw new Error(`Das Fenster „${id}“ gibt es nicht.`); if (!this.has(id)) throw new Error(`„${d.title}“ gehört zu Eclipse und ändert an einem eigenen Spiel nichts.`); if (this.big && this.big !== id) this.big = null; this.set(this.isOpen(id) ? L.activate(this.layout, id) : L.inside(L.placeAtEdge(this.layout, id, d.home), innerWidth, innerHeight)); for (const f of this.opened) f(d); }
  close(id: string) { const p = this.live.get(id); if (this.big === id) this.big = null; this.set(L.tidy(L.without(this.layout, id))); if (p) { for (const f of p.watch) f(false); p.tidy.dispose(); this.sizes.unobserve(p.el); p.el.remove(); this.live.delete(id); } }
  /** Schließt nur, was man sieht; ein Fenster hinter einem anderen Reiter kommt nach vorn. */
  toggle(id: string) { if (this.isShown(id)) this.close(id); else this.open(id); }
  maximize(id: string | null) { this.big = this.big === id ? null : id; this.draw(); }
  private set(l: L.Layout) { this.layout = l; this.draw(); }

  private panel(id: string): Live {
    let p = this.live.get(id); if (p) return p; const def = this.defs.get(id)!, el = h('div.ed-panel', { 'data-panel': id }), made: Live = (p = { def, el, tidy: new Tidy(), visible: false, title: def.title, watch: [], size: [] }); this.live.set(id, p); this.sizes.observe(el);
    const view: PanelView = { tidy: p.tidy, get visible() { return made.visible; }, onVisible: (f) => { made.watch.push(f); if (made.visible) f(true); }, onResize: (f) => { made.size.push(f); if (el.clientWidth) f(el.clientWidth, el.clientHeight); }, setTitle: (t) => { made.title = t; const s = this.el.querySelector(`[data-tab="${CSS.escape(id)}"] span`); if (s) { s.textContent = t; this.fitTabs(s.closest('header')!); } } };
    try { def.mount(el, view); } catch (e) { console.error(`Fenster ${id}`, e); el.replaceChildren(h('p.ed-bad.pad', `Dieses Fenster ließ sich nicht aufbauen: ${e instanceof Error ? e.message : e}`)); } return p;
  }
  private draw() {
    if (!this.big && this.el.clientHeight) this.layout = L.stretch(this.layout, (id) => !!this.defs.get(id)?.tall, Math.min(0.48, 430 / this.el.clientHeight));
    // Beim Umhängen verlieren Listen ihre Rollstellung: merken und zurückgeben
    const marks: [Element, number, number][] = []; for (const p of this.live.values()) for (const e of p.el.querySelectorAll('*')) if (e.scrollTop || e.scrollLeft) marks.push([e, e.scrollTop, e.scrollLeft]); const shown = new Set<string>(), focus = this.el.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null; this.heads.disconnect();
    const group = (g: L.Tabs, loose?: L.Float): HTMLElement => {
      const p = g.active ? this.panel(g.active) : null; if (p) { shown.add(g.active); const m = p.def.min; p.el.style.minWidth = m ? `${m.w}px` : ''; }
      const box: HTMLElement = h('section.ed-group', { 'data-group': g.tabs[0] ?? '' }, h('header.ed-tabs', { role: 'tablist' }, ...g.tabs.map((id) => this.tab(id, g)), h('button.ed-more', { type: 'button', hidden: true, 'aria-haspopup': 'menu', onclick: (e: MouseEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); openMenu(g.tabs.map((id) => ({ label: this.live.get(id)?.title ?? this.defs.get(id)!.title, icon: this.defs.get(id)!.icon, checked: id === g.active, hint: this.defs.get(id)!.hint, run: () => this.set(L.activate(this.layout, id)) })), r.left, r.bottom + 2); } }), h('span.ed-grow'), p?.def.help ? iconButton('help', `So geht es: ${p.def.title}`, () => p.def.help!(), { cls: 'small' }) : null, g.active ? iconButton('maximize', this.big === g.active ? 'Wieder verkleinern (F11)' : 'Groß stellen (F11)', () => this.maximize(g.active), { cls: 'small' }) : null), h('div.ed-body', p?.el));
      if (loose) box.querySelector('header')!.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button, .ed-tab') || e.button) return; const x = loose.x, y = loose.y, w = box.parentElement!; drag(e as PointerEvent, (dx, dy) => { loose.x = Math.max(60 - loose.w, Math.min(innerWidth - 60, x + dx)); loose.y = Math.max(0, Math.min(innerHeight - 60, y + dy)); w.style.left = `${loose.x}px`; w.style.top = `${loose.y}px`; }, () => this.tell()); });
      return box;
    };
    const node = (n: L.Dockable): HTMLElement => {
      if (n.type === 'tabs') return group(n); const box = h(`div.ed-split.${n.dir}`), kids = n.kids.map(node), fit = () => kids.forEach((k, i) => { k.style.flex = `${n.sizes[i]! * 1000} 1 0`; }); fit();
      kids.forEach((k, i) => { if (i) box.append(h('div.ed-bar', { role: 'separator', tabindex: '0', title: 'Ziehen oder Pfeiltasten: Größe ändern · Doppelklick: gleich groß', 'aria-orientation': n.dir === 'row' ? 'vertical' : 'horizontal', ondblclick: () => { n.sizes[i - 1] = n.sizes[i] = (n.sizes[i - 1]! + n.sizes[i]!) / 2; fit(); this.tell(); }, onkeydown: (e: KeyboardEvent) => { const way = e.key === (n.dir === 'row' ? 'ArrowLeft' : 'ArrowUp') ? -1 : e.key === (n.dir === 'row' ? 'ArrowRight' : 'ArrowDown') ? 1 : 0; if (!way) return; e.preventDefault(); e.stopPropagation(); const sum = n.sizes[i - 1]! + n.sizes[i]!, a = Math.min(sum * 0.9, Math.max(sum * 0.1, n.sizes[i - 1]! + way * 0.02)); n.held = true; n.sizes[i - 1] = a; n.sizes[i] = sum - a; fit(); this.tell(); }, onpointerdown: (e: PointerEvent) => { if (e.button) return; e.preventDefault(); const whole = n.dir === 'row' ? box.clientWidth : box.clientHeight, a = n.sizes[i - 1]!, b = n.sizes[i]!, least = Math.min(80 / whole, (a + b) / 3); drag(e, (dx, dy) => { const d = Math.max(least - a, Math.min(b - least, (n.dir === 'row' ? dx : dy) / whole)); n.held = true; n.sizes[i - 1] = a + d; n.sizes[i] = b - d; fit(); }, () => this.tell()); } })); box.append(k); }); return box;
    };
    // Das vorderste Fenster liegt über den anderen, ohne umzuziehen: Beim Umhängen ginge der Klick verloren, der es nach vorn holt, und Listen sprängen an den Anfang
    const lofts = new Map<L.Float, HTMLElement>(), stack = () => this.layout.floats.forEach((f, i) => { const w = lofts.get(f); if (w) w.style.zIndex = String(20 + Math.min(9, i)); });
    const root = this.big ? group({ type: 'tabs', tabs: [this.big], active: this.big }) : node(this.layout.root), floats = this.big ? [] : this.layout.floats.map((f) => {
      const w = h('div.ed-float', { style: `left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px` }, group(f.tabs, f), h('i.ed-size', { onpointerdown: (e: PointerEvent) => { e.preventDefault(); const a = f.w, b = f.h; drag(e, (dx, dy) => { f.w = Math.max(220, a + dx); f.h = Math.max(140, b + dy); w.style.width = `${f.w}px`; w.style.height = `${f.h}px`; }, () => this.tell()); } }));
      w.addEventListener('pointerdown', () => { if (this.layout.floats[this.layout.floats.length - 1] !== f) { this.layout.floats.push(...this.layout.floats.splice(this.layout.floats.indexOf(f), 1)); stack(); } }); lofts.set(f, w); return w;
    }); stack();
    this.el.replaceChildren(h('div.ed-root', root), ...floats, this.hint); for (const [e, t, l] of marks) { e.scrollTop = t; e.scrollLeft = l; } for (const e of this.el.querySelectorAll<HTMLElement>('.ed-tabs')) { this.fitTabs(e); this.heads.observe(e); }
    // Beim Umhängen ginge auch der Fokus verloren: zurück ins selbe Feld oder auf den neu gezeichneten Reiter
    if (focus) { const again = focus.isConnected ? focus : focus.dataset.tab ? this.el.querySelector<HTMLElement>(`[data-tab="${CSS.escape(focus.dataset.tab)}"]`) : null; if (again && again !== document.activeElement) again.focus({ preventScroll: true }); }
    for (const [id, p] of this.live) { const on = shown.has(id); if (on !== p.visible) { p.visible = on; for (const f of p.watch) f(on); } } this.tell();
  }
  /** Reiter stehen immer mit vollem Namen da. Was nicht in die Zeile passt, wartet im Menü am Ende; der gewählte bleibt stets sichtbar. */
  private fitTabs(head: HTMLElement) {
    const l = [...head.querySelectorAll<HTMLElement>('.ed-tab')], more = head.querySelector<HTMLElement>('.ed-more'); if (!more || !head.clientWidth) return; for (const t of l) t.hidden = false; more.hidden = true; let gone = 0;
    const tight = () => head.scrollWidth > head.clientWidth; for (let i = l.length - 1; i >= 0 && tight(); i--) { if (l[i]!.getAttribute('aria-selected') === 'true') continue; l[i]!.hidden = true; more.hidden = false; more.textContent = `+${++gone}`; } const text = gone === 1 ? 'Ein weiteres Fenster' : `${gone} weitere Fenster`; more.title = text; more.setAttribute('aria-label', text);
  }
  /** Setzt den Fokus in das nächste oder vorige sichtbare Fenster. */
  step(way: 1 | -1) { const l = [...this.el.querySelectorAll<HTMLElement>('.ed-tab[aria-selected=true]')]; if (!l.length) return; const box = document.activeElement?.closest('.ed-group'), at = l.findIndex((t) => t.closest('.ed-group') === box); l[(at < 0 ? (way > 0 ? 0 : l.length - 1) : at + way + l.length) % l.length]!.focus(); }
  private tell() { for (const f of this.changed) f(); }
  private tab(id: string, g: L.Tabs): HTMLElement {
    const d = this.defs.get(id)!, t = h('div.ed-tab', { role: 'tab', tabindex: '0', 'aria-selected': String(g.active === id), 'data-tab': id, title: d.hint ?? d.title, ondblclick: (e: MouseEvent) => { if (!(e.target as Element).closest('button')) this.maximize(id); }, onkeydown: (e: KeyboardEvent) => { if (e.target !== e.currentTarget) return; const go = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (go) { e.preventDefault(); e.stopPropagation(); const to = g.tabs[(g.tabs.indexOf(id) + go + g.tabs.length) % g.tabs.length]!; this.set(L.activate(this.layout, to)); this.el.querySelector<HTMLElement>(`[data-tab="${CSS.escape(to)}"]`)?.focus(); } else if (isKey(e, 'Delete')) { e.preventDefault(); e.stopPropagation(); this.close(id); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.set(L.activate(this.layout, id)); } }, onauxclick: (e: MouseEvent) => { if (e.button === 1) { e.preventDefault(); this.close(id); } } }, icon(d.icon), h('span', this.live.get(id)?.title ?? d.title), iconButton('close', 'Fenster schließen', (e) => { e.stopPropagation(); this.close(id); }, { cls: 'x' }));
    t.addEventListener('pointerdown', (e) => { if (e.button || (e.target as Element).closest('button')) return; e.preventDefault(); let going = false, at: ReturnType<Dock['spot']> = null; if (g.active !== id) this.set(L.activate(this.layout, id)); if (this.big) return;
      drag(e, (dx, dy, m) => { if (!going && Math.hypot(dx, dy) < 6) return; going = true; at = this.spot(m.clientX, m.clientY); this.mark(at); }, (canceled, m) => { this.hint.style.display = 'none'; if (!going || canceled || !m) return; this.set(at ? L.place(this.layout, id, at.near, at.side, at.at) : L.inside(L.float(this.layout, id, m.clientX - 60, m.clientY - 12), innerWidth, innerHeight)); }); });
    contextMenu(t, () => [{ label: 'Groß stellen', icon: 'maximize', run: () => this.maximize(id) }, { label: 'Schweben lassen', icon: 'float', run: () => { const r = t.getBoundingClientRect(); this.set(L.inside(L.float(this.layout, id, r.left + 40, r.top + 40), innerWidth, innerHeight)); } }, LINE, { label: 'Andere schließen', disabled: g.tabs.length < 2, run: () => { for (const x of g.tabs.filter((y) => y !== id)) this.close(x); } }, { label: 'Schließen', icon: 'close', run: () => this.close(id) }] satisfies MenuItem[]); return t;
  }
  private tabsOf(id: string): string[] { return L.groupOf(this.layout, id)?.tabs ?? []; }
  /** Wohin fiele ein gezogener Reiter an dieser Stelle? null = frei schwebend */
  private spot(x: number, y: number): { near: string; side: L.Side; at?: number; rect: DOMRect } | null {
    const box = document.elementsFromPoint(x, y).find((e) => e.classList.contains('ed-group')) as HTMLElement | undefined; if (!box?.dataset.group) return null; const near = box.dataset.group, head = box.querySelector('header')!.getBoundingClientRect(), r = box.getBoundingClientRect();
    if (y < head.bottom) { const l = [...box.querySelectorAll<HTMLElement>('.ed-tab')].filter((t) => !t.hidden), i = l.findIndex((t) => { const b = t.getBoundingClientRect(); return x < b.left + b.width / 2; }); return { near, side: 'center', at: this.tabsOf(near).indexOf(l[i < 0 ? l.length - 1 : i]!.dataset.tab!) + (i < 0 ? 1 : 0), rect: head }; }
    const u = (x - r.left) / r.width, v = (y - r.top) / r.height, m = Math.min(u, 1 - u, v, 1 - v), side: L.Side = m > 0.26 ? 'center' : m === u ? 'left' : m === 1 - u ? 'right' : m === v ? 'top' : 'bottom'; return { near, side, rect: r };
  }
  private mark(s: ReturnType<Dock['spot']>) { const e = this.hint.style; if (!s) { e.display = 'none'; return; } let { left, top, width, height } = s.rect; if (s.side === 'left' || s.side === 'right') { if (s.side === 'right') left += width * 0.65; width *= 0.35; } else if (s.side === 'top' || s.side === 'bottom') { if (s.side === 'bottom') top += height * 0.65; height *= 0.35; } e.display = 'block'; e.left = `${left}px`; e.top = `${top}px`; e.width = `${width}px`; e.height = `${height}px`; }
}
