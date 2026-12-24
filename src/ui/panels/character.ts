/** Charakterfenster mit vier Blättern: Werte, Fähigkeiten, Talente, Ziele. */
import type { CharacterSave } from '../../contracts/meta';
import type { Ui, View } from '../core/ctx';
import { h, redraw, type Child } from '../core/dom';
import { hideTip } from '../core/tip';
import { frame } from '../core/widgets';
import { icon } from '../icons/icon';
import { abilitiesTab } from './hero/abilities';
import { bookTabs } from './hero/nav';
import { goalsTab } from './hero/goals';
import { statsTab } from './hero/attributes';
import { talentsTab } from './hero/talents';

export type HeroTab = 'stats' | 'abilities' | 'talents' | 'goals';
/** Ein Blatt des Fensters. `again` zeichnet das Fenster neu und erhält Scrollstand und Fokus. */
export interface HeroPage { view(): Child; back?(): boolean; dispose?(): void }
const PAGES: Record<HeroTab, (ui: Ui, again: () => void) => HeroPage> = { stats: statsTab, abilities: abilitiesTab, talents: talentsTab, goals: goalsTab };
const isTab = (s: string | undefined): s is HeroTab => !!s && s in PAGES;
let lastTab: HeroTab = 'stats';
/** Wo Punkte zu vergeben sind, dorthin geht es zuerst: Die Zahl am Knopf sagt nicht, auf welchem Blatt sie liegen. */
const unspent = (c: CharacterSave | null): HeroTab | null => (c?.attributePoints ? 'stats' : c?.talentPoints ? 'talents' : null);

export function characterPanel(ui: Ui, arg?: string): View {
  const { app } = ui, host = h('div.hero-host'), nav = h('div.hero-nav'); let tab: HeroTab = isTab(arg) ? arg : unspent(app.character) ?? lastTab, closed = false;
  const draw = () => {
    const c = app.character; if (closed || !c) return; hideTip();
    redraw(nav, [bookTabs(ui, tab, (t) => { if (t === 'bag') return ui.open('inventory'); page.dispose?.(); tab = lastTab = t; page = PAGES[t](ui, draw); draw(); })]);
    host.className = `hero-host page-${tab}`; redraw(host, [page.view()]);
  };
  let page = PAGES[tab](ui, draw);
  const el = frame(ui, { title: 'Charakter', icon: 'character', cls: 'hero hv', tabs: nav }, app.character ? host : h('div.empty', icon('character'), h('p', 'Du hast noch keinen Wanderer.')));
  draw(); return { el, update: draw, back: () => page.back?.() ?? false, dispose: () => { closed = true; page.dispose?.(); } };
}
