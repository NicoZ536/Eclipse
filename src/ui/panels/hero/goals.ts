/** Blatt „Ziele“: Weg durch die Regionen und alle Ziele nach Kategorie. */
import { EXPEDITION_REGIONS } from '../../../contracts/ids';
import { DIFFICULTY_NAME, goalList, type GoalEntry } from '../../../meta/actions';
import { Regions } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { num } from '../../core/format';
import { bar } from '../../core/widgets';
import { engraved, icon } from '../../icons/icon';
import type { HeroPage } from '../character';
import { sortGoals } from './tree';

/** Zielsymbole ohne eigene Zeichnung auf vorhandene Glyphen abbilden. */
const GLYPH: Record<string, string> = { boss: 'crown', level: 'hammerup', shield: 'fortify', time: 'clock', revive: 'life_return', legendary: 'star', mythic: 'eclipse', set: 'duo', armor: 'chest', lore: 'scroll', secret: 'eye', building: 'campfire', forge: 'smithy' };
let category = '';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const card = (g: GoalEntry) => h('li.quest', { class: g.done ? 'done' : '', tabindex: 0 }, h('span.goal-icon', engraved(GLYPH[g.icon] ?? g.icon), g.done ? h('i.goal-check', icon('check')) : null),
  h('div', h('h4', g.name), h('p', g.desc), g.done ? null : h('div.goal-bar', bar(g.progress / g.target), h('span', `${num(g.progress)} / ${num(g.target)}`)), h('p.goal-reward', g.done ? `Erhalten: ${g.reward}` : g.reward)));

export function goalsTab(ui: Ui, again: () => void): HeroPage {
  const { app } = ui;
  const road = () => { const s = app.profile.story; return h('ol.road', EXPEDITION_REGIONS.map((id, i) => {
    const r = Regions.find(id), open = s.unlockedRegions.includes(id), won = r?.boss ? s.bosses[r.boss] : undefined;
    return h('li', { class: won ? 'won' : open ? 'open' : 'far' }, h('span.road-mark', ROMAN[i]), h('div', h('b', open || won ? r?.name ?? id : 'Noch verborgen'), h('small', won ? `Bezwungen, ${DIFFICULTY_NAME[won]}` : open ? 'Der Weg steht offen' : 'Der Weg ist versiegelt')));
  })); };
  const view = () => {
    const list = goalList(app.profile, app.character!), cats = [...new Map(list.map((g) => [g.category as string, g.categoryName]))]; if (!cats.some(([id]) => id === category)) category = cats[0]?.[0] ?? '';
    return [
      h('section.road-col.scroll', { 'data-keep': 'road' }, h('h3', 'Dein Weg'), road(), h('dl.mini-stats', h('dt', 'Aufzeichnungen'), h('dd', num(app.profile.story.lore.length)), h('dt', 'Ziele erreicht'), h('dd', `${list.filter((g) => g.done).length} von ${list.length}`))),
      h('section.goal-col', h('div.groups.cats', { role: 'radiogroup', 'aria-label': 'Kategorie' }, cats.map(([id, name]) => { const of = list.filter((g) => g.category === id); return h('button', { type: 'button', role: 'radio', 'aria-checked': String(id === category), 'data-fk': 'cat-' + id, onclick: () => { ui.click(); category = id; again(); } }, h('span', name), h('small', `${of.filter((g) => g.done).length}/${of.length}`)); })),
        h('ul.quests.scroll', { 'data-keep': 'goals-' + category }, sortGoals(list.filter((g) => g.category === category)).map(card))),
    ];
  };
  return { view };
}
