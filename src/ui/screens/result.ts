import type { ResourceId } from '../../contracts/ids';
import { RARITY_COLOR, RESOURCE_NAME } from '../../contracts/ids';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { btn, rule } from '../core/widgets';
import { icon } from '../icons/icon';
import { Abilities, Regions } from '../../sim/registry';
import { clock, DIFFICULTY_NAME, itemIcon, num } from '../core/format';
import { itemTip } from '../panels/itemview';
import { attachTip } from '../core/tip';

export function resultScreen(ui: Ui): View {
  const { app } = ui, r = app.summary; const el = h('div.screen.result'); if (!r) return { el };
  const reg = Regions.find(r.regionId), res = [...new Set([...Object.keys(r.kept), ...Object.keys(r.lost)])] as ResourceId[];
  ui.audio.ui(r.levelsGained > 0 ? 'levelup' : 'open'); el.classList.add(r.victory ? 'won' : 'lost');
  const fact = (k: string, v: string) => h('div', h('small', k), h('b', v));
  const unlocked = (id: string) => Abilities.find(id)?.name ?? Regions.find(id as never)?.name ?? DIFFICULTY_NAME[id as keyof typeof DIFFICULTY_NAME] ?? id;
  el.append(h('div.result-box.scroll',
    h('header.result-head', h('div.eclipse-mark', h('i')), h('h1', r.victory ? 'Die Finsternis weicht' : 'Die Finsternis nahm dich'), h('p.dim', `${reg?.name ?? ''} · ${DIFFICULTY_NAME[r.difficulty]}`)),
    h('div.result-facts', fact('Zeit', clock(r.time)), fact('Besiegt', num(r.kills)), fact('Schaden', num(r.damage)), fact('Geheimnisse', num(r.secrets)), fact('Erfahrung', '+' + num(r.xpGained))),
    r.levelsGained ? h('p.level-up', icon('hammerup'), r.levelsGained === 1 ? `Stufe ${app.character?.level ?? ''} erreicht` : `${r.levelsGained} Stufen aufgestiegen`) : null,
    r.unlocked.length ? h('p.level-up', icon('unlock'), 'Freigeschaltet: ' + r.unlocked.map(unlocked).join(', ')) : null,
    rule(),
    h('div.result-cols',
      h('section', h('h3', r.victory ? 'Heimgebrachte Vorräte' : 'Gerettete Vorräte'), res.length ? h('ul.res-list', res.map((k) => h('li', { class: 'res-' + k }, icon(k), h('span', RESOURCE_NAME[k]), h('b', num(r.kept[k] ?? 0)), r.lost[k] ? h('small.bad', `−${num(r.lost[k]!)} verloren`) : null))) : h('p.dim', 'Nichts als Asche an den Händen.')),
      h('section', h('h3', 'Gegenstände'), r.itemsKept.length ? h('div.slot-grid', r.itemsKept.map((it) => { const c = h('button.cell', { type: 'button', style: `--r:${RARITY_COLOR[it.rarity]}`, 'aria-label': it.name }, icon(itemIcon(it))); attachTip(ui, c, () => itemTip(ui, it)); return c; })) : h('p.dim', 'Keine Ausrüstung gefunden.'), r.itemsLost ? h('p.bad.small', `${r.itemsLost} ${r.itemsLost === 1 ? 'Gegenstand ging' : 'Gegenstände gingen'} verloren.`) : null)),
    h('div.actions', btn(ui, 'Ans Feuer zurück', () => app.returnToHub(), { tone: 'primary', icon: 'campfire' }))));
  return { el, back: () => { app.returnToHub(); return true; } };
}
