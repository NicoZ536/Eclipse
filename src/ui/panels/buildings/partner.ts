/** Die Gruppe in den Gebäudefenstern: Wer gehört dazu, und wie heißt es für zwei, drei oder vier. */
import type { AppApi } from '../../../contracts/app';
import type { ClassId } from '../../../contracts/ids';
import { h, type Child } from '../../core/dom';
import { mateColor, mates, names } from '../../core/party';
import { engraved, icon } from '../../icons/icon';
import { Classes } from '../../../sim/registry';

/** Ist ein weiterer Mensch dabei? */
export const withOthers = (ui: { app: Pick<AppApi, 'social'> }): boolean => fellows(ui.app).length > 0;
/** `inRun`: ist schon in der Mission der Gruppe */
export interface Fellow { id: string; name: string; classId: ClassId | null; level: number; color: string; connected: boolean; inRun: boolean }
/** Alle Mitspieler in fester Reihenfolge und Farbe */
export function fellows(app: Pick<AppApi, 'social'>): Fellow[] {
  const p = app.social.party; return mates(p).map((m) => ({ id: m.id, name: m.name, classId: m.hero?.classId ?? null, level: m.hero?.level ?? 0, color: mateColor(p!, m.id), connected: m.online, inRun: m.inRun }));
}
/** Satz unter der Reisekarte: Wer da ist, wird beim Aufbruch gefragt. */
export function travelText(list: readonly Fellow[]): string {
  const say = (who: readonly Fellow[], one: string, more: string) => (who.length ? `${names(who.map((f) => f.name))} ${who.length > 1 ? more : one}` : '');
  return [say(list.filter((f) => f.connected && !f.inRun), 'bekommt die Frage, ob es gemeinsam losgeht.', 'werden gefragt, ob sie mitkommen.'), say(list.filter((f) => f.connected && f.inRun), 'ist schon unterwegs.', 'sind schon unterwegs.'), say(list.filter((f) => !f.connected), 'ist gerade getrennt.', 'sind gerade getrennt.')].filter(Boolean).join(' ');
}
/** Was mit dem eigenen Begleiter geschieht, solange andere dabei sind */
export const restText = 'Begleitet dich, solange du allein unterwegs bist.';

/** Wappen der Gruppe, ab zwei Mitspielern. Unterschieden durch Farbe und Namen, das Zeichen nennt die Klasse. */
export function fellowRow(list: readonly Fellow[]): Child {
  if (list.length < 2) return null;
  return h('ul.bl-fellows', { 'aria-label': 'Deine Gruppe' }, list.map((f) => { const what = !f.connected ? 'Getrennt' : f.inRun ? 'Unterwegs' : f.level ? `Level ${f.level}` : 'Noch ohne Wanderer'; return h('li', { class: !f.connected ? 'away' : f.inRun ? 'late' : '', style: `--c:${f.color}`, 'aria-label': `${f.name}, ${f.classId ? `${Classes.get(f.classId).name}, ` : ''}${what}` },
    h('span.crest', f.classId ? engraved(f.classId) : icon('person')), h('span', h('b', f.name), h('small', what))); }));
}
