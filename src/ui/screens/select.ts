import type { CharacterSave } from '../../contracts/meta';
import type { Ui, View } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { btn, iconBtn, rule } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { Classes } from '../../sim/registry';
import { buildSetup } from '../../meta/setup';
import { playtime } from '../core/format';
import { createFrom } from './create';
import { together } from '../account/access';

export function selectScreen(ui: Ui): View {
  const { app } = ui, el = h('div.screen.select'); let shown = '';
  const backdrop = (c: CharacterSave) => { const setup = buildSetup(app.profile, c), key = c.id + JSON.stringify(setup.look); if (key === shown) return; shown = key; ui.render.setBackdrop({ kind: 'select', classId: c.classId, look: setup.look }); };
  const draw = () => {
    const c = app.character ?? app.profile.characters[0]; if (!c) return; backdrop(c); const cls = Classes.get(c.classId);
    redraw(el, [
      h('header.screen-head', iconBtn(ui, 'back', 'Zurück', () => app.go('title')), h('h1', 'Wanderer am Feuer')),
      h('div.select-list.scroll', { 'data-keep': 'list' }, app.profile.characters.map((x) => h('button.char-row', { type: 'button', 'aria-pressed': String(x.id === c.id), 'data-fk': x.id, style: `--c:${Classes.get(x.classId).color}`, onclick: () => { ui.click(); app.selectCharacter(x.id); } }, h('span.crest', engraved(x.classId)), h('span', h('b', x.name), h('small', `${Classes.get(x.classId).name}`)), h('span.lvl', x.level))),
        h('button.char-row.new', { type: 'button', onclick: () => { ui.click(); createFrom(app, 'select'); } }, h('span.crest', icon('plus')), h('span', h('b', 'Neuer Wanderer')))),
      h('aside.char-card', { style: `--c:${cls.color}` }, h('div.eyebrow', cls.title), h('h2', c.name), h('p.dim', `${cls.name}, Level ${c.level}`), rule(),
        h('dl.sel-facts', [['Spielzeit', playtime(c.playTime)], ['Expeditionen', c.stats.runs], ['Siege', c.stats.victories], ['Bosse besiegt', c.stats.bosses], ['Gegner besiegt', c.stats.kills]].map(([k, v]) => [h('dt', k as string), h('dd', v as string)])),
        h('div.actions', btn(ui, 'Ans Feuer', () => app.enterHub(), { tone: 'primary', icon: 'campfire', fk: 'enter' }), btn(ui, app.invite ? 'Einladung annehmen' : 'Koop', () => void together(ui, () => { if (app.invite) app.joinCoop(app.invite); app.go('lobby'); }), { icon: 'duo' }),
          btn(ui, 'Verabschieden', () => void ui.confirm({ title: `${c.name} verabschieden?`, text: 'Dieser Wanderer verlässt das Feuer für immer. Ausrüstung und Level gehen verloren, Zuflucht und Vorräte bleiben.', yes: 'Verabschieden', danger: true }).then((ok) => { if (!ok) return; app.deleteCharacter(c.id); if (!app.profile.characters.length) app.go('title'); }), { tone: 'ghost' }))),
    ]);
  };
  draw(); return { el, update: draw, back: () => { app.go('title'); return true; } };
}
