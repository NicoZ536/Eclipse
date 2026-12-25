/** Die Kette hinauf am Portal und in der Abrechnung: Wahl zwischen freiem Aufstieg und Kette des Tages, Bestmarken, Lasten und Tageslohn. */
import { SMITH_IDS } from '../../../contracts/ids';
import type { ProfileSave, RunSummary } from '../../../contracts/meta';
import { burdenOf, CHAIN, DAILY, dayBurdens, dayLeft, dayOf } from '../../../data/chain';
import { MARKS, nextMark } from '../../../data/climb';
import { climbOf, heightOn, paidOn } from '../../../meta/climb';
import { costText } from '../../../meta/actions';
import { Enemies } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { append, h, type Child } from '../../core/dom';
import { clock } from '../../core/format';
import { names as nameList } from '../../core/party';
import { icon } from '../../icons/icon';
import { face, portrait } from '../stations/portrait';

export type Ascent = 'free' | typeof DAILY;
export const links = (n: number): string => `${n} ${n === 1 ? 'Glied' : 'Glieder'}`;
/** Zeit bis zur nächsten Kette in Worten */
export const untilNext = (now: number): string => { const m = Math.ceil(dayLeft(now) / 60_000), hr = Math.floor(m / 60); return hr >= 2 ? `in ${hr} Stunden` : hr ? 'in einer Stunde' : m > 1 ? `in ${m} Minuten` : 'gleich'; };

/** Zwei Karten: Die gewählte ist aufgeschlagen. `now` kommt von außen, damit der Tag beim Start und auf der Karte derselbe ist. */
export function ascentCards(p: ProfileSave, on: Ascent, now: number, pick: (a: Ascent) => void, /** Kette des Tages erst nach dem Kapitel */ daily = true): Child {
  const day = dayOf(now), top = heightOn(p, day), paid = paidOn(p, day), best = climbOf(p).best, mark = nextMark(best), got = MARKS.filter((m) => best >= m.at);
  const card = (id: Ascent, name: string, small: string, who: string, more: Child[]) => { const open = id === on; return h('button.rm-quest', { type: 'button', role: 'radio', 'aria-checked': String(open), 'data-fk': 'asc-' + id, class: id === DAILY ? 'story' : '', onclick: () => { if (!open) pick(id); } }, h('span.rq-who', face(who), icon(id === DAILY ? 'clock' : 'mark')), h('span.rq-head', h('b', name), h('small', small)), open ? h('span.rq-more', more) : null); };
  return h('div.rm-quests', { role: 'radiogroup', 'aria-label': 'Aufstieg wählen' },
    card('free', 'Aufsteigen', 'Jedes Mal ein anderer Weg', 'npc_brannoc', [
      h('span.rq-why', 'Jede Nacht wächst die Kette ein Stück nach. Löst so viele Glieder, wie ihr schafft.'), h('span.rq-how', 'Nach fünf Gliedern kommt ein Rastplatz. Dort könnt ihr heimkehren und alles behalten oder eine neue Strecke wählen.'),
      h('span.rq-facts', h('span', h('small', 'Deine Bestmarke'), ' ', h('b', best ? links(best) : 'noch keine')), mark ? h('span', h('small', `Höhenmarke bei ${mark.at} Gliedern`), ' ', h('b', mark.name)) : null),
      mark ? h('span.rq-how', `${mark.name}: ${mark.text}`) : null, got.length ? h('span.rq-how', `Schon erreicht: ${got.map((m) => m.name).join(', ')}.`) : null]),
    !daily ? null : card(DAILY, 'Kette des Tages', 'Heute für alle derselbe Weg', 'npc_veyra', [
      h('span.rq-why', `Alle steigen heute dieselbe Kette hinauf, immer auf Wanderer. Du kannst es so oft versuchen, wie du willst. Die nächste kommt ${untilNext(now)}.`),
      h('span.rq-how', `Lasten von heute: ${dayBurdens(day).map((b, i) => `${burdenOf(b).name} ab dem ${i ? 'siebten' : 'dritten'} Rastplatz`).join(', ')}.`),
      h('span.rq-facts', h('span', h('small', 'Heute'), ' ', h('b', top ? links(top) : 'noch kein Versuch')), CHAIN.daily.map((d, i) => h('span', h('small', `Lohn für ${links(d.at)}`), ' ', h('b', i < paid ? 'schon erhalten' : costText(d.gift)))))]));
}
/** Die beiden Schmiede: unbekannt nur als Zeichen */
export function smithCards(p: ProfileSave): Child {
  return SMITH_IDS.map((id) => { const won = !!p.story.flags[`boss_${id}`], d = Enemies.find(id); return h('div.rm-boss', { class: won ? 'won' : '' }, h('span.rm-lord', won ? portrait(id, '', true) : icon('skull')), h('div', h('small', won ? 'Besiegt' : 'Steht am Amboss'), h('b', won ? d?.name ?? '' : 'Noch unbekannt'), won ? null : h('span', id === SMITH_IDS[0] ? 'Nach dem vierten Glied' : 'Nach dem neunten Glied'))); });
}
/** Zeile unter der Höhe in der Abrechnung */
export const ascentLine = (c: NonNullable<RunSummary['climb']>): string => [c.record ? 'Neue Bestmarke' : `Deine Bestmarke: ${links(c.best)}`, c.day && (c.top ?? 0) > c.height ? `heute am höchsten: ${links(c.top!)}` : '', c.burdens.length ? `mit ${c.burdens.length === 1 ? 'einer Last' : `${c.burdens.length} Lasten`}` : '', c.from ? `ab dem ${c.from + 1}. Glied dabei` : ''].filter(Boolean).join(', ');
/** Bestenliste von heute: nur mit Konto, denn es zählt nur, was der Server gerechnet hat. Kommt nach, sobald sie da ist; ohne Verbindung fehlt sie. */
export function ladderBox(ui: Ui, day: string): Child {
  const { account } = ui.app; if (account.state.status !== 'active' || !account.ladder) return null; const list = h('div.asc-top');
  void account.ladder(day).then((rows) => { if (!rows) return; append(list, [h('h4', 'Bestenliste von heute'), rows.length ? h('ol', rows.map((r) => h('li', { class: r.own ? 'own' : '' }, h('b.tnum', `${r.place}.`), h('span', nameList(r.names)), h('small.tnum', `${links(r.height)}, ${clock(r.seconds)}`)))) : h('p.dim', 'Heute steht noch keine Gruppe hier.'), h('p.dim', 'Es zählt, wer mit seiner Gruppe gemeinsam am Portal aufbricht.')]); });
  return list;
}
