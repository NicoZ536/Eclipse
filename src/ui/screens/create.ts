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
import { freeClasses } from '../core/party';
import { classWord } from './classword';
import { takenIn } from './lobby/seats';
import { roomsOpen } from '../account/access';

const NAMES: Record<ClassId, string[]> = { guardian: ['Torvald', 'Brannwen', 'Isolde', 'Harkon'], shade: ['Nyx', 'Corvo', 'Silas', 'Yara'], arcanist: ['Elowen', 'Thalor', 'Mirela', 'Orin'], soulcaller: ['Morwen', 'Caelis', 'Ravia', 'Edric'] };
const DIFF = ['', 'Leicht zu lernen', 'Fordernd', 'Anspruchsvoll'];

/** Von wo aus die Erschaffung geöffnet wurde; „Zurück“ führt genau dorthin. */
type Origin = 'title' | 'select' | /** Titel, unterwegs zum Koop */ 'coop' | /** offener Raum: nur freie Klassen, danach zurück an den Platz */ 'lobby';
let origin: Origin = 'title', wanted: ClassId | null = null;
export function createFrom(app: AppApi, from: Origin, cls: ClassId | null = null) { origin = from; wanted = cls; app.go('create'); }
/** Aus der laufenden Zuflucht geht es dorthin zurück, sonst zur Herkunft. */
export const backTarget = (inWorld: boolean, from: Origin, count: number) => (from === 'lobby' ? 'lobby' as const : inWorld ? 'game' as const : from === 'select' && count ? 'select' as const : 'title' as const);

export function createScreen(ui: Ui): View {
  const { app } = ui, el = h('div.screen.create'); const from = origin, first = wanted; origin = 'title'; wanted = null; const back = () => app.go(backTarget(!!app.session, from, app.profile.characters.length));
  /** Im Raum vergebene Klassen; sie können sich ändern, während hier jemand wählt */ const taken = () => (from === 'lobby' ? takenIn(app.lobby) : []), open = () => freeClasses(CLASS_IDS, taken());
  let id: ClassId = first ?? open()[0] ?? 'guardian', name = '', suggestion = '';
  const suggest = () => { const l = NAMES[id].filter((n) => n !== suggestion); suggestion = l[Math.floor(Math.random() * l.length)]!; };
  const input = h<HTMLInputElement>('input.field', { type: 'text', maxlength: 16, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Name', oninput: () => { name = input.value; }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') input.blur(); } });
  /** Wer allein beginnt, sieht gleich den Film: Er baut sich schon vor, sobald die Wahl kurz steht. */ let soon = 0; const ahead = (c: ClassId) => { clearTimeout(soon); if ((from === 'title' || from === 'select') && !app.invite) soon = window.setTimeout(() => app.prolog?.prepare(c), 700); };
  const choose = (c: ClassId) => { id = c; suggest(); input.placeholder = suggestion; ui.render.setBackdrop({ kind: 'select', classId: c, look: buildSetup(app.profile, newCharacter('', c)).look }); draw(); ahead(c); };
  const start = () => {
    if (taken().includes(id)) { ui.audio.ui('error'); return ui.toast('Diese Klasse ist inzwischen schon vergeben.', 'bad'); }
    const c = app.createCharacter(name.trim() || suggestion, id), code = roomsOpen(ui) ? app.invite : null;
    if (from === 'lobby') { const r = app.coopHero(c.id); app.go('lobby'); if (!r.ok) { ui.audio.ui('error'); ui.toast(r.message ?? 'Dieser Wanderer kann hier nicht mitspielen.', 'bad'); } return; }
    if (from === 'coop' && !code) return app.go('lobby'); if (code) { app.joinCoop(code); app.go('lobby'); } else app.setOut();
  };
  const draw = () => {
    const gone = taken(), c = Classes.get(id), specs = Specs.all().filter((s) => s.classId === id), kit = [...c.startAbilities, c.ultimate].map((a) => Abilities.get(a));
    redraw(el, [
      h('header.screen-head', iconBtn(ui, 'back', 'Zurück', back), h('h1', 'Wer bist du?')),
      h('div.class-list', { role: 'radiogroup', 'aria-label': 'Klasse' }, CLASS_IDS.map((x) => { const k = Classes.get(x), off = gone.includes(x); return h('button.class-row', { type: 'button', role: 'radio', 'aria-checked': String(x === id), disabled: off, 'data-fk': x, 'data-autofocus': x === id, style: `--c:${k.color}`, onclick: () => { ui.click(); choose(x); } }, h('span.crest', engraved(x)), h('span', h('b', classWord(x)), h('small', off ? 'schon vergeben' : k.role))); })),
      h('aside.class-card', { style: `--c:${c.color}` }, h('div.class-info.scroll', { 'data-keep': 'info-' + id },
        h('div.eyebrow', c.title), h('h2', c.name), h('p', nbsp(c.desc)), h('p.lore', c.lore),
        h('div.pips', { title: DIFF[c.difficulty] }, [1, 2, 3].map((i) => h('i', { class: i <= c.difficulty ? 'on' : '' })), h('span', DIFF[c.difficulty])),
        h('ul.kit', kit.map((a) => h('li', { style: `--e:${ELEMENT_COLOR[a.element]}` }, h('span.rune', { class: a.slot === 'ultimate' ? 'ult' : '' }, engraved(a.icon || a.id, a.element)), h('span', h('b', a.name), h('small', nbsp(a.desc)))))),
        h('div.weapons', c.weapons.map((w) => h('span', { title: w.desc }, icon(w.type), w.name))),
        specs.length ? h('p.specs', h('b', 'Pfade: '), specs.map((s) => s.name).join(' · ')) : null),
      app.profile.characters.length ? h('p.create-note', 'Eigener Spielstand: Zuflucht, Vorräte und Geschichte beginnen von vorn.') : null,
      h('div.name-row', h('div.name-field', input, iconBtn(ui, 'dice', 'Anderen Namen vorschlagen', () => { suggest(); name = input.value = suggestion; })), btn(ui, 'Erstellen', start, { tone: 'primary' }))),
    ]);
  };
  let seen = taken().join(); choose(id); return { el, update: () => { const t = taken().join(); if (t !== seen) { seen = t; draw(); } }, back: () => { back(); return true; }, dispose: () => clearTimeout(soon) };
}
