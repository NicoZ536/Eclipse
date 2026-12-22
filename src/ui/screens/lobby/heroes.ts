import { CLASS_IDS } from '../../../contracts/ids';
import type { CharacterSave } from '../../../contracts/meta';
import type { LobbyState } from '../../../contracts/app';
import type { ClassId } from '../../../contracts/ids';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { nbsp } from '../../core/format';
import { btn } from '../../core/widgets';
import { freeClasses, mates, names } from '../../core/party';
import { engraved, icon } from '../../icons/icon';
import { Classes } from '../../../sim/registry';
import { createFrom } from '../create';
import { classWord } from '../classword';
import { takenIn } from './seats';

/** Wählbare zuerst, die höchste Stufe vorn. */
export const sortHeroes = (list: readonly CharacterSave[], taken: readonly ClassId[]) => [...list].sort((a, b) => Number(taken.includes(a.classId)) - Number(taken.includes(b.classId)) || b.level - a.level);

export interface HeroPick { /** Klasse ist vergeben, ohne Wahl geht es nicht weiter */ must: boolean; /** Ablehnung der letzten Wahl */ problem: string; /** Wahl unterwegs */ busy: boolean; pick(id: string): void; back(): void }
/** Mit wem geht es in diesen Raum? Eigene Wanderer mit freier Klasse oder ein neuer. */
export function heroView(ui: Ui, l: LobbyState, o: HeroPick): Child {
  const { app } = ui, taken = takenIn(l), own = app.character, holder = own ? mates(l).filter((p) => p.classId === own.classId).map((p) => p.name) : [], free = freeClasses(CLASS_IDS, taken), list = sortHeroes(app.profile.characters, taken), fits = list.some((c) => !taken.includes(c.classId));
  const row = (c: CharacterSave) => { const off = taken.includes(c.classId), now = !o.must && c.id === own?.id;
    return h('button.lobby-hero', { type: 'button', class: now ? 'now' : '', 'data-fk': 'hero-' + c.id, disabled: off || o.busy, style: `--c:${Classes.get(c.classId).color}`, onclick: () => { ui.click(); if (now) o.back(); else o.pick(c.id); } }, h('span.crest', engraved(c.classId)), h('span', h('b', c.name), h('small', classWord(c.classId), '\u00a0· ', off ? 'vergeben' : nbsp(`Level ${c.level}`))), off ? h('span.lobby-tag', icon('lock')) : now ? h('small.lobby-tag', icon('check'), 'dabei') : null); };
  return h('div.lobby-pick',
    h('header', h('h2', o.must ? 'Diese Klasse sitzt schon am Feuer' : 'Wer zieht mit?'), h('p.dim', o.must ? `${holder.length ? `${names(holder)} ${holder.length > 1 ? 'sind' : 'ist'} schon da. ` : ''}Jede Klasse gibt es im Raum nur einmal. ${fits ? 'Wähle einen anderen Wanderer oder wecke einen neuen.' : 'Wecke einen neuen Wanderer.'}` : 'Jede Klasse gibt es im Raum nur einmal.'),
      o.problem ? h('p.bad', { role: 'alert' }, o.problem) : o.busy ? h('p.dim', { role: 'status' }, 'Einen Augenblick …') : null),
    h('div.lobby-choice', h('section', h('h3', 'Deine Wanderer'), h('div.lobby-heroes', list.map(row))),
      free.length ? h('section', h('h3', 'Neu wecken'), h('div.lobby-wake', free.map((c) => h('button.lobby-hero.new', { type: 'button', 'data-fk': 'wake-' + c, disabled: o.busy, style: `--c:${Classes.get(c).color}`, onclick: () => { ui.click(); createFrom(app, 'lobby', c); } }, h('span.crest', engraved(c)), h('span', h('b', classWord(c))))))) : null),
    h('div.actions', btn(ui, o.must ? 'Raum verlassen' : 'Zurück zum Raum', o.back, { tone: 'ghost' })));
}
