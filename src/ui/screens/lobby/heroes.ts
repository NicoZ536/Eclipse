import { CLASS_IDS } from '../../../contracts/ids';
import type { CharacterSave } from '../../../contracts/meta';
import type { LobbyState } from '../../../contracts/app';
import type { ClassId } from '../../../contracts/ids';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { loadLine } from '../../core/ring';
import { nbsp } from '../../core/format';
import { btn, longName } from '../../core/widgets';
import { freeClasses, mates } from '../../core/party';
import { engraved, icon } from '../../icons/icon';
import { Classes } from '../../../sim/registry';
import { createFrom } from '../create';
import { classWord } from '../classword';
import { takenIn } from './seats';

/** Wählbare zuerst, die höchste Stufe vorn. */
export const sortHeroes = (list: readonly CharacterSave[], taken: readonly ClassId[]) => [...list].sort((a, b) => Number(taken.includes(a.classId)) - Number(taken.includes(b.classId)) || b.level - a.level);

export interface HeroPick { /** Klasse ist vergeben, ohne Wahl geht es nicht weiter */ must: boolean; /** Ablehnung der letzten Wahl */ problem: string; /** Wahl unterwegs */ busy: boolean; pick(id: string): void; back(): void }
/** Mit wem geht es in diesen Raum? Eigene Wanderer mit freier Klasse oder ein neuer; vergebene Klassen nennen, wer sie spielt. */
export function heroView(ui: Ui, l: LobbyState, o: HeroPick): Child {
  const { app } = ui, taken = takenIn(l), own = app.character, owner = (c: ClassId) => mates(l).find((p) => p.classId === c)?.name, holder = own && owner(own.classId), free = freeClasses(CLASS_IDS, taken), list = sortHeroes(app.profile.characters, taken), start = list.find((c) => !taken.includes(c.classId));
  const row = (c: CharacterSave) => { const off = taken.includes(c.classId), who = owner(c.classId), now = !o.must && c.id === own?.id;
    return h('button.lobby-hero', { type: 'button', class: now ? 'now' : '', 'data-fk': 'hero-' + c.id, 'data-autofocus': c === start, disabled: off || o.busy, style: `--c:${Classes.get(c.classId).color}`, onclick: () => { ui.click(); if (now) o.back(); else o.pick(c.id); } }, h('span.crest', engraved(c.classId)), h('span', h('b', { class: longName(c.name), title: c.name }, c.name), h('small', classWord(c.classId), '\u00a0· ', nbsp(`Level ${c.level}`)), off ? h('small.lobby-owner', icon('lock'), h('span', who ? `spielt schon ${who}` : 'schon vergeben')) : null), now ? h('small.lobby-tag', { title: 'dabei' }, icon('check'), h('span', 'dabei')) : null); };
  return h('div.lobby-pick',
    h('header', h('h2', o.must ? 'Diese Klasse ist schon vergeben' : 'Wer kommt mit?'), h('p.dim', o.must ? `${holder ? `${holder} spielt sie schon. ` : ''}Jede Klasse gibt es im Raum nur einmal. ${start ? 'Wähle einen anderen Wanderer oder erstelle einen neuen.' : 'Erstelle einen neuen Wanderer.'}` : 'Jede Klasse gibt es im Raum nur einmal.'),
      o.problem ? h('p.bad', { role: 'alert' }, o.problem) : o.busy ? h('p.dim', { role: 'status' }, loadLine('Einen Moment …')) : null),
    h('div.lobby-choice', list.length ? h('section', h('h3', 'Deine Wanderer'), h('div.lobby-heroes', list.map(row))) : null,
      free.length ? h('section', h('h3', 'Neuen Wanderer erstellen'), h('div.lobby-wake', free.map((c, i) => h('button.lobby-hero.new', { type: 'button', 'data-fk': 'wake-' + c, 'data-autofocus': !start && !i, disabled: o.busy, style: `--c:${Classes.get(c).color}`, onclick: () => { ui.click(); createFrom(app, 'lobby', c); } }, h('span.crest', engraved(c)), h('span', h('b', classWord(c))))))) : null),
    h('div.actions', btn(ui, o.must ? 'Raum verlassen' : 'Zurück zum Raum', o.back, { tone: 'ghost' })));
}
