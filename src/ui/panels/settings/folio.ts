import type { Ui, View } from '../../core/ctx';
import { h } from '../../core/dom';
import { frame } from '../../core/widgets';
import { icon } from '../../icons/icon';

/** Eine Seite. `sync` gleicht die Anzeige an geänderte Daten an, ohne den DOM neu zu bauen: laufende Ziehgesten bleiben heil. */
export interface Page { el: HTMLElement; sync?(): void; frame?(dt: number): void; dispose?(): void; /** true = Zurück wurde behandelt */ back?(): boolean }
export interface PageDef { id: string; label: string; icon: string; make(ui: Ui): Page }

/** Zuletzt geöffnete Seite je Fenster, damit man dort weitermacht, wo man war. */
const lastPage = new Map<string, string>();

/** Fenster mit Register: im Querformat links, im Hochformat waagerecht verschiebbar. */
export function folio(ui: Ui, o: { title: string; icon: string; cls: string; pages: PageDef[]; start?: string; /** Lesetext: Seite selbst ist fokussierbar und mit Tasten rollbar */ reading?: boolean }): View {
  let page: Page | null = null, current = '';
  const tabs = o.pages.map((p) => h('button.folio-tab', { type: 'button', role: 'tab', 'data-fk': 'page-' + p.id, onclick: () => { if (current === p.id) return; ui.audio.ui('ui_tab'); show(p.id); } }, icon(p.icon), h('span', p.label)));
  const nav = h('nav.folio-nav.scroll.xy', { role: 'tablist', 'aria-label': o.title }, tabs), host = h('div.folio-host');
  const show = (id: string) => {
    const at = Math.max(0, o.pages.findIndex((p) => p.id === id)), def = o.pages[at]!; page?.dispose?.(); current = def.id; lastPage.set(o.cls, current); page = def.make(ui);
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', String(i === at)); t.toggleAttribute('data-autofocus', i === at); });
    host.replaceChildren(h('div.folio-page.scroll', { role: 'tabpanel', 'aria-label': def.label, tabindex: o.reading ? '0' : undefined }, page.el));
    requestAnimationFrame(centre);
  };
  /** Der gewählte Reiter bleibt zu sehen, auch nach dem Drehen oder wenn Safari seine Leiste ein- und ausfährt. */
  const centre = () => { const tab = tabs.find((t) => t.getAttribute('aria-selected') === 'true'); if (tab?.isConnected) nav.scrollTo({ left: tab.offsetLeft - nav.clientWidth / 2 + tab.offsetWidth / 2, top: tab.offsetTop - nav.clientHeight / 2 + tab.offsetHeight / 2 }); };
  const sized = new ResizeObserver(centre); sized.observe(nav);
  show(o.start ?? lastPage.get(o.cls) ?? o.pages[0]!.id);
  return {
    el: frame(ui, { title: o.title, icon: o.icon, cls: 'folio ' + o.cls }, [nav, host]),
    update: () => page?.sync?.(), frame: (dt) => page?.frame?.(dt), dispose: () => { sized.disconnect(); page?.dispose?.(); }, back: () => page?.back?.() ?? false,
  };
}
