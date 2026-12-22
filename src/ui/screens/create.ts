import { CLASS_IDS, type ClassId } from '../../contracts/ids';
import type { AppApi } from '../../contracts/app';
import type { Ui, View } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { btn, iconBtn } from '../core/widgets';
import { engraved, icon, ELEMENT_COLOR } from '../icons/icon';
import { Abilities, Classes, Specs } from '../../sim/registry';
import { newCharacter } from '../../meta/profile';
import { buildSetup } from '../../meta/setup';
import { nbsp } from '../core/format';
import { roomsOpen } from '../account/access';

const NAMES: Record<ClassId, string[]> = { guardian: ['Torvald', 'Brannwen', 'Isolde', 'Harkon'], shade: ['Nyx', 'Corvo', 'Silas', 'Yara'], arcanist: ['Elowen', 'Thalor', 'Mirela', 'Orin'], soulcaller: ['Morwen', 'Caelis', 'Ravia', 'Edric'] };
const DIFF = ['', 'Leicht zu lernen', 'Fordernd', 'Anspruchsvoll'];

/** Von wo aus die Erschaffung geöffnet wurde; „Zurück“ führt genau dorthin. */
let origin: 'title' | 'select' = 'title';
export function createFrom(app: AppApi, from: typeof origin) { origin = from; app.go('create'); }
/** Aus der laufenden Zuflucht geht es dorthin zurück, sonst zur Herkunft. */
export const backTarget = (inWorld: boolean, from: typeof origin, count: number) => (inWorld ? 'game' as const : from === 'select' && count ? 'select' as const : 'title' as const);

export function createScreen(ui: Ui): View {
  const { app } = ui, el = h('div.screen.create'); const from = origin; origin = 'title'; const back = () => app.go(backTarget(!!app.session, from, app.profile.characters.length));
  let id: ClassId = 'guardian', name = '', suggestion = '';
  const suggest = () => { const l = NAMES[id].filter((n) => n !== suggestion); suggestion = l[Math.floor(Math.random() * l.length)]!; };
  const input = h<HTMLInputElement>('input.field', { type: 'text', maxlength: 16, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Name', oninput: () => { name = input.value; }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') input.blur(); } });
  const choose = (c: ClassId) => { id = c; suggest(); input.placeholder = suggestion; ui.render.setBackdrop({ kind: 'select', classId: c, look: buildSetup(app.profile, newCharacter('', c)).look }); draw(); };
  const start = () => { app.createCharacter(name.trim() || suggestion, id); const code = roomsOpen(ui) ? app.invite : null; if (code) { app.joinCoop(code); app.go('lobby'); } else app.enterHub(); };
  const draw = () => {
    const c = Classes.get(id), specs = Specs.all().filter((s) => s.classId === id), kit = [...c.startAbilities, c.ultimate].map((a) => Abilities.get(a));
    redraw(el, [
      h('header.screen-head', iconBtn(ui, 'back', 'Zurück', back), h('h1', 'Wer kehrt zurück?')),
      h('div.class-list', { role: 'radiogroup', 'aria-label': 'Klasse' }, CLASS_IDS.map((x) => { const k = Classes.get(x); return h('button.class-row', { type: 'button', role: 'radio', 'aria-checked': String(x === id), 'data-fk': x, 'data-autofocus': x === id, style: `--c:${k.color}`, onclick: () => { ui.click(); choose(x); } }, h('span.crest', engraved(x)), h('span', h('b', k.name.replace(/^Der |^Die /, '')), h('small', k.role))); })),
      h('aside.class-card', { style: `--c:${c.color}` }, h('div.class-info.scroll', { 'data-keep': 'info-' + id },
        h('div.eyebrow', c.title), h('h2', c.name), h('p', nbsp(c.desc)), h('p.lore', c.lore),
        h('div.pips', { title: DIFF[c.difficulty] }, [1, 2, 3].map((i) => h('i', { class: i <= c.difficulty ? 'on' : '' })), h('span', DIFF[c.difficulty])),
        h('ul.kit', kit.map((a) => h('li', { style: `--e:${ELEMENT_COLOR[a.element]}` }, h('span.rune', { class: a.slot === 'ultimate' ? 'ult' : '' }, engraved(a.icon || a.id, a.element)), h('span', h('b', a.name), h('small', nbsp(a.desc)))))),
        h('div.weapons', c.weapons.map((w) => h('span', { title: w.desc }, icon(w.type), w.name))),
        specs.length ? h('p.specs', h('b', 'Wege: '), specs.map((s) => s.name).join(' · ')) : null),
      h('div.name-row', input, iconBtn(ui, 'dice', 'Anderen Namen vorschlagen', () => { suggest(); name = input.value = suggestion; }), btn(ui, 'Erwachen', start, { tone: 'primary' }))),
    ]);
  };
  choose(id); return { el, back: () => { back(); return true; } };
}
