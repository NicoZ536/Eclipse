import type { CharacterSave } from '../../contracts/meta';
import type { Ui, View } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { btn, iconBtn, longName, rule } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { Classes } from '../../sim/registry';
import { buildSetup } from '../../meta/setup';
import { num, playtime } from '../core/format';
import { createFrom } from './create';
import { classWord } from './classword';
import { together } from '../account/access';

export function selectScreen(ui: Ui): View {
  const { app } = ui, el = h('div.screen.select'); let shown = '';
  const backdrop = (c: CharacterSave) => { const setup = buildSetup(app.profile, c), key = c.id + JSON.stringify(setup.look); if (key === shown) return; shown = key; ui.render.setBackdrop({ kind: 'select', classId: c.classId, look: setup.look }); };
  const draw = () => {
    const c = app.character ?? app.profile.characters[0]; if (!c) return; backdrop(c); const cls = Classes.get(c.classId);
    redraw(el, [
      h('header.screen-head', iconBtn(ui, 'back', 'Zurück', () => app.go('title')), h('h1', 'Wanderer am Feuer')),
      h('div.select-list.scroll', { 'data-keep': 'list' }, app.profile.characters.map((x) => h('button.char-row', { type: 'button', 'aria-pressed': String(x.id === c.id), 'data-fk': x.id, style: `--c:${Classes.get(x.classId).color}`, onclick: () => { ui.click(); app.selectCharacter(x.id); } }, h('span.crest', engraved(x.classId)), h('span', h('b', { class: longName(x.name) }, x.name), h('small', classWord(x.classId))), h('span.lvl', x.level))),
        h('button.char-row.new', { type: 'button', onclick: () => { ui.click(); createFrom(app, 'select'); } }, h('span.crest', icon('plus')), h('span', h('b', 'Neuer Wanderer')))),
      h('aside.char-card', { class: app.invite ? 'invited' : '', style: `--c:${cls.color}` }, h('div.eyebrow', cls.title), h('h2', c.name), h('p.dim', `${cls.name}, Level ${c.level}`), rule(),
        h('dl.sel-facts', [['Spielzeit', playtime(c.playTime)], ['Expeditionen', num(c.stats.runs)], ['Siege', num(c.stats.victories)], ['Bosse besiegt', num(c.stats.bosses)], ['Gegner besiegt', num(c.stats.kills)]].map(([k, v]) => [h('dt', k as string), h('dd', v as string)])),
        h('div.actions', btn(ui, 'Ans Feuer', () => app.enterHub(), { tone: app.invite ? undefined : 'primary', icon: 'campfire', fk: 'enter' }), btn(ui, app.invite ? 'Einladung annehmen' : 'Koop', () => void together(ui, () => { if (app.invite) app.joinCoop(app.invite); app.go('lobby'); }), { tone: app.invite ? 'primary' : undefined, icon: 'duo' }),
          btn(ui, 'Löschen', () => void ui.confirm({ title: `${c.name} löschen?`, text: 'Dieser Wanderer wird mit Level und Ausrüstung endgültig gelöscht. Zuflucht und Vorräte bleiben dir erhalten.', yes: 'Löschen', danger: true }).then((ok) => { if (!ok) return; app.deleteCharacter(c.id); if (!app.profile.characters.length) app.go('title'); }), { tone: 'ghost' }))),
    ]);
  };
  /** Der Gewählte steht zu sehen, auch wenn er weit unten in der Liste sitzt oder das Telefon gedreht wird. */
  const show = () => { const list = el.querySelector<HTMLElement>('.select-list'), row = list?.querySelector<HTMLElement>('[aria-pressed=true]'); if (!list || !row) return; const a = list.getBoundingClientRect(), b = row.getBoundingClientRect(), rim = 26; if (b.bottom > a.bottom - rim && list.scrollHeight > list.clientHeight + 1) list.scrollTop += b.bottom - a.bottom + rim; else if (b.top < a.top) list.scrollTop -= a.top - b.top + rim; };
  const sized = new ResizeObserver(show); sized.observe(el); draw();
  return { el, update: draw, dispose: () => sized.disconnect(), back: () => { app.go('title'); return true; } };
}
