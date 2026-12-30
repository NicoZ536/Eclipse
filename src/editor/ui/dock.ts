import { Tidy } from '../core/bus';
import * as L from '../core/layout';
import type { PanelDef, PanelView } from '../core/module';
import { drag, h, iconButton } from './dom';
import { icon } from './icons';
import { LINE, contextMenu, type MenuItem } from './menu';

interface Live { def: PanelDef; el: HTMLElement; tidy: Tidy; visible: boolean; title: string; watch: ((on: boolean) => void)[]; size: ((w: number, h: number) => void)[] }
/** Fenster des Editors: andocken, teilen, als Reiter stapeln, schweben lassen, groß stellen. Der Inhalt eines Fensters zieht beim Umordnen mit um und wird nie neu gebaut. */
export class Dock {
  readonly el = h('div.ed-dock'); private defs = new Map<string, PanelDef>(); private live = new Map<string, Live>(); layout: L.Layout = { root: L.tabs([], 'center'), floats: [] }; /** groß gestelltes Fenster */ big: string | null = null;
  private hint = h('div.ed-drop'); readonly changed = new Set<() => void>(); private sizes = new ResizeObserver((l) => { for (const e of l) for (const p of this.live.values()) if (p.el === e.target) { const { width, height } = e.contentRect; if (width && height) for (const f of p.size) f(width, height); } });
  add(d: PanelDef) { if (this.defs.has(d.id)) throw new Error(`Das Fenster „${d.id}“ gibt es schon.`); this.defs.set(d.id, d); }
  get panels(): PanelDef[] { return [...this.defs.values()]; } has(id: string) { return this.defs.has(id); } isOpen(id: string) { return L.isOpen(this.layout, id); }
  /** Steckt es in einem schwebenden Fenster? */ floating(id: string) { return this.layout.floats.some((f) => f.tabs.tabs.includes(id)); }
  use(l: L.Layout) { this.layout = l; this.big = null; this.draw(); }
  /** Öffnet ein Fenster oder holt es nach vorn. */
  open(id: string) { const d = this.defs.get(id); if (!d) throw new Error(`Das Fenster „${id}“ gibt es nicht.`); if (this.big && this.big !== id) this.big = null; this.set(this.isOpen(id) ? L.activate(this.layout, id) : L.placeAtEdge(this.layout, id, d.home)); }
  close(id: string) { const p = this.live.get(id); if (this.big === id) this.big = null; this.set(L.tidy(L.without(this.layout, id))); if (p) { for (const f of p.watch) f(false); p.tidy.dispose(); this.sizes.unobserve(p.el); p.el.remove(); this.live.delete(id); } }
  /** Schließt nur, was man sieht; ein Fenster hinter einem anderen Reiter kommt nach vorn. */
  toggle(id: string) { if (this.live.get(id)?.visible) this.close(id); else this.open(id); }
  maximize(id: string | null) { this.big = this.big === id ? null : id; this.draw(); }
  private set(l: L.Layout) { this.layout = l; this.draw(); }

  private panel(id: string): Live {
    let p = this.live.get(id); if (p) return p; const def = this.defs.get(id)!, el = h('div.ed-panel', { 'data-panel': id }), made: Live = (p = { def, el, tidy: new Tidy(), visible: false, title: def.title, watch: [], size: [] }); this.live.set(id, p); this.sizes.observe(el);
    const view: PanelView = { tidy: p.tidy, get visible() { return made.visible; }, onVisible: (f) => { made.watch.push(f); if (made.visible) f(true); }, onResize: (f) => { made.size.push(f); if (el.clientWidth) f(el.clientWidth, el.clientHeight); }, setTitle: (t) => { made.title = t; const s = this.el.querySelector(`[data-tab="${CSS.escape(id)}"] span`); if (s) s.textContent = t; } };
    try { def.mount(el, view); } catch (e) { console.error(`Fenster ${id}`, e); el.replaceChildren(h('p.ed-bad.pad', `Dieses Fenster ließ sich nicht aufbauen: ${e instanceof Error ? e.message : e}`)); } return p;
  }
  private draw() {
    // Beim Umhängen verlieren Listen ihre Rollstellung: merken und zurückgeben
    const marks: [Element, number, number][] = []; for (const p of this.live.values()) for (const e of p.el.querySelectorAll('*')) if (e.scrollTop || e.scrollLeft) marks.push([e, e.scrollTop, e.scrollLeft]); const shown = new Set<string>();
    const group = (g: L.Tabs, loose?: L.Float): HTMLElement => {
      const p = g.active ? this.panel(g.active) : null; if (p) { shown.add(g.active); const m = p.def.min; p.el.style.minWidth = m ? `${m.w}px` : ''; }
      const box: HTMLElement = h('section.ed-group', { 'data-group': g.tabs[0] ?? '' }, h('header.ed-tabs', { role: 'tablist' }, ...g.tabs.map((id) => this.tab(id, g)), h('span.ed-grow'), g.active ? iconButton('maximize', this.big === g.active ? 'Wieder verkleinern (F11)' : 'Groß stellen (F11)', () => this.maximize(g.active), { cls: 'small' }) : null), h('div.ed-body', p?.el));
      if (loose) box.querySelector('header')!.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button, .ed-tab') || e.button) return; const x = loose.x, y = loose.y, w = box.parentElement!; drag(e as PointerEvent, (dx, dy) => { loose.x = Math.max(60 - loose.w, Math.min(innerWidth - 60, x + dx)); loose.y = Math.max(0, Math.min(innerHeight - 60, y + dy)); w.style.left = `${loose.x}px`; w.style.top = `${loose.y}px`; }, () => this.tell()); });
      return box;
    };
    const node = (n: L.Dockable): HTMLElement => {
      if (n.type === 'tabs') return group(n); const box = h(`div.ed-split.${n.dir}`), kids = n.kids.map(node), fit = () => kids.forEach((k, i) => { k.style.flex = `${n.sizes[i]! * 1000} 1 0`; }); fit();
      kids.forEach((k, i) => { if (i) box.append(h('div.ed-bar', { role: 'separator', onpointerdown: (e: PointerEvent) => { if (e.button) return; e.preventDefault(); const whole = n.dir === 'row' ? box.clientWidth : box.clientHeight, a = n.sizes[i - 1]!, b = n.sizes[i]!, least = Math.min(80 / whole, (a + b) / 3); drag(e, (dx, dy) => { const d = Math.max(least - a, Math.min(b - least, (n.dir === 'row' ? dx : dy) / whole)); n.sizes[i - 1] = a + d; n.sizes[i] = b - d; fit(); }, () => this.tell()); } })); box.append(k); }); return box;
    };
    // Das vorderste Fenster liegt über den anderen, ohne umzuziehen: Beim Umhängen ginge der Klick verloren, der es nach vorn holt, und Listen sprängen an den Anfang
    const lofts = new Map<L.Float, HTMLElement>(), stack = () => this.layout.floats.forEach((f, i) => { const w = lofts.get(f); if (w) w.style.zIndex = String(20 + Math.min(9, i)); });
    const root = this.big ? group({ type: 'tabs', tabs: [this.big], active: this.big }) : node(this.layout.root), floats = this.big ? [] : this.layout.floats.map((f) => {
      const w = h('div.ed-float', { style: `left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px` }, group(f.tabs, f), h('i.ed-size', { onpointerdown: (e: PointerEvent) => { e.preventDefault(); const a = f.w, b = f.h; drag(e, (dx, dy) => { f.w = Math.max(220, a + dx); f.h = Math.max(140, b + dy); w.style.width = `${f.w}px`; w.style.height = `${f.h}px`; }, () => this.tell()); } }));
      w.addEventListener('pointerdown', () => { if (this.layout.floats[this.layout.floats.length - 1] !== f) { this.layout.floats.push(...this.layout.floats.splice(this.layout.floats.indexOf(f), 1)); stack(); } }); lofts.set(f, w); return w;
    }); stack();
    this.el.replaceChildren(h('div.ed-root', root), ...floats, this.hint); for (const [e, t, l] of marks) { e.scrollTop = t; e.scrollLeft = l; }
    for (const [id, p] of this.live) { const on = shown.has(id); if (on !== p.visible) { p.visible = on; for (const f of p.watch) f(on); } } this.tell();
  }
  private tell() { for (const f of this.changed) f(); }
  private tab(id: string, g: L.Tabs): HTMLElement {
    const d = this.defs.get(id)!, t = h('div.ed-tab', { role: 'tab', tabindex: '0', 'aria-selected': String(g.active === id), 'data-tab': id, title: d.title, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.set(L.activate(this.layout, id)); } }, onauxclick: (e: MouseEvent) => { if (e.button === 1) { e.preventDefault(); this.close(id); } } }, icon(d.icon), h('span', this.live.get(id)?.title ?? d.title), iconButton('close', 'Fenster schließen', (e) => { e.stopPropagation(); this.close(id); }, { cls: 'x' }));
    t.addEventListener('pointerdown', (e) => { if (e.button || (e.target as Element).closest('button')) return; e.preventDefault(); let going = false, at: ReturnType<Dock['spot']> = null; if (g.active !== id) this.set(L.activate(this.layout, id)); if (this.big) return;
      drag(e, (dx, dy, m) => { if (!going && Math.hypot(dx, dy) < 6) return; going = true; at = this.spot(m.clientX, m.clientY); this.mark(at); }, (canceled, m) => { this.hint.style.display = 'none'; if (!going || canceled || !m) return; this.set(at ? L.place(this.layout, id, at.near, at.side, at.at) : L.float(this.layout, id, m.clientX - 60, m.clientY - 12)); }); });
    contextMenu(t, () => [{ label: 'Groß stellen', icon: 'maximize', run: () => this.maximize(id) }, { label: 'Schweben lassen', icon: 'float', run: () => { const r = t.getBoundingClientRect(); this.set(L.float(this.layout, id, r.left + 40, r.top + 40)); } }, LINE, { label: 'Andere schließen', disabled: g.tabs.length < 2, run: () => { for (const x of g.tabs.filter((y) => y !== id)) this.close(x); } }, { label: 'Schließen', icon: 'close', run: () => this.close(id) }] satisfies MenuItem[]); return t;
  }
  /** Wohin fiele ein gezogener Reiter an dieser Stelle? null = frei schwebend */
  private spot(x: number, y: number): { near: string; side: L.Side; at?: number; rect: DOMRect } | null {
    const box = document.elementsFromPoint(x, y).find((e) => e.classList.contains('ed-group')) as HTMLElement | undefined; if (!box?.dataset.group) return null; const near = box.dataset.group, head = box.querySelector('header')!.getBoundingClientRect(), r = box.getBoundingClientRect();
    if (y < head.bottom) { const l = [...box.querySelectorAll<HTMLElement>('.ed-tab')], i = l.findIndex((t) => { const b = t.getBoundingClientRect(); return x < b.left + b.width / 2; }); return { near, side: 'center', at: i < 0 ? l.length : i, rect: head }; }
    const u = (x - r.left) / r.width, v = (y - r.top) / r.height, m = Math.min(u, 1 - u, v, 1 - v), side: L.Side = m > 0.26 ? 'center' : m === u ? 'left' : m === 1 - u ? 'right' : m === v ? 'top' : 'bottom'; return { near, side, rect: r };
  }
  private mark(s: ReturnType<Dock['spot']>) { const e = this.hint.style; if (!s) { e.display = 'none'; return; } let { left, top, width, height } = s.rect; if (s.side === 'left' || s.side === 'right') { if (s.side === 'right') left += width * 0.65; width *= 0.35; } else if (s.side === 'top' || s.side === 'bottom') { if (s.side === 'bottom') top += height * 0.65; height *= 0.35; } e.display = 'block'; e.left = `${left}px`; e.top = `${top}px`; e.width = `${width}px`; e.height = `${height}px`; }
}
