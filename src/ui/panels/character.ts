/** Charakterfenster mit vier Blättern: Werte, Fähigkeiten, Talente, Ziele. */
import type { Ui, View } from '../core/ctx';
import { h, redraw, type Child } from '../core/dom';
import { hideTip } from '../core/tip';
import { frame, iconBtn, tabs } from '../core/widgets';
import { icon } from '../icons/icon';
import { abilitiesTab } from './hero/abilities';
import { goalsTab } from './hero/goals';
import { statsTab } from './hero/attributes';
import { talentsTab } from './hero/talents';

export type HeroTab = 'stats' | 'abilities' | 'talents' | 'goals';
/** Ein Blatt des Fensters. `again` zeichnet das Fenster neu und erhält Scrollstand und Fokus. */
export interface HeroPage { view(): Child; back?(): boolean; dispose?(): void }
const PAGES: Record<HeroTab, (ui: Ui, again: () => void) => HeroPage> = { stats: statsTab, abilities: abilitiesTab, talents: talentsTab, goals: goalsTab };
const isTab = (s: string | undefined): s is HeroTab => !!s && s in PAGES;
let lastTab: HeroTab = 'stats';

export function characterPanel(ui: Ui, arg?: string): View {
  const { app } = ui, host = h('div.hero-host'), nav = h('div.hero-nav'); let tab: HeroTab = isTab(arg) ? arg : lastTab, closed = false;
  const draw = () => {
    const c = app.character; if (closed || !c) return; hideTip();
    redraw(nav, [tabs(ui, [
      { id: 'stats', label: 'Werte', icon: 'character', badge: c.attributePoints }, { id: 'abilities', label: 'Fähigkeiten', icon: 'book' },
      { id: 'talents', label: 'Talente', icon: 'star', badge: c.talentPoints }, { id: 'goals', label: 'Ziele', icon: 'trophy' },
    ], tab, (t) => { if (t === tab) return; page.dispose?.(); tab = lastTab = t; page = PAGES[t](ui, draw); draw(); })]);
    host.className = `hero-host page-${tab}`; redraw(host, [page.view()]);
  };
  let page = PAGES[tab](ui, draw);
  const el = frame(ui, { title: 'Charakter', icon: 'character', cls: 'hero hv', tabs: nav, tools: iconBtn(ui, 'bag', 'Gepäck', () => ui.open('inventory')) }, app.character ? host : h('div.empty', icon('character'), h('p', 'Du hast noch keinen Wanderer.')));
  draw(); return { el, update: draw, back: () => page.back?.() ?? false, dispose: () => { closed = true; page.dispose?.(); } };
}
