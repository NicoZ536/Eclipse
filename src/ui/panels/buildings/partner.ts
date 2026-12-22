/** Mitspieler in den Gebäudefenstern: Wer ist da, wer darf was, und wie heißt es für zwei, drei oder vier. */
import type { AppApi, LobbyPlayer } from '../../../contracts/app';
import type { ClassId } from '../../../contracts/ids';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { mates, names, readParty } from '../../core/party';
import { engraved } from '../../icons/icon';
import { Classes } from '../../../sim/registry';

type Seen = Pick<Ui, 'app'>;
/**
 * Gehört ein weiterer Mensch zur Gruppe? Die Rolle allein sagt das nicht: Wer einmal Gastgeber war, bleibt es, auch wenn alle anderen längst fort sind.
 * Während einer Unterbrechung zählt ein Mitspieler weiter, seine Zeile in der Lobby bleibt dann stehen.
 */
export const inCoop = (ui: Seen): boolean => { const { session: s, lobby: l } = ui.app; return s?.role === 'client' || l.role === 'client' && ['connected', 'reconnecting'].includes(l.status) || l.players.some((p) => !p.local) || !!s?.state.actors.some((a) => a.kind === 'player' && a.id !== s.localId); };
/** Nur der Gastgeber bestimmt das Ziel. */
export const isGuest = (ui: Seen): boolean => ui.app.session?.role === 'client' || ui.app.lobby.role === 'client';

export interface Fellow { name: string; classId: ClassId; level: number; color: string; connected: boolean }
/** Alle Mitspieler in fester Reihenfolge und Farbe. Die Welt weiß, wer hier steht; nur wer ihr fehlt, kommt aus der Lobby dazu. */
export function fellows(app: Pick<AppApi, 'session' | 'lobby'>): Fellow[] {
  const s = app.session, world = s ? readParty(s.state.actors, s.localId, app.lobby).filter((m) => m.human).map((m) => ({ name: m.actor.name, classId: m.actor.defId as ClassId, level: m.actor.level, color: m.color, connected: m.connected })) : [];
  const absent = mates(app.lobby).filter((p: LobbyPlayer) => !world.some((m) => m.classId === p.classId)); return [...world, ...absent.map((p) => ({ name: p.name, classId: p.classId, level: p.level, color: 'var(--mist)', connected: p.connected }))];
}
/** Satz unter der Reisekarte. Zu zweit bleibt es beim Partner; ab dreien nennt er alle beim Namen. */
export function travelText(list: readonly Fellow[]): string {
  if (list.length < 2) return list[0] && !list[0].connected ? `${list[0].name} ist gerade getrennt.` : 'Dein Partner reist mit dir.';
  const here = list.filter((f) => f.connected), gone = list.filter((f) => !f.connected), away = gone.length ? `${names(gone.map((f) => f.name))} ${gone.length > 1 ? 'sind' : 'ist'} gerade getrennt.` : '';
  return [here.length ? `${names(here.map((f) => f.name))} ${here.length > 1 ? 'reisen' : 'reist'} mit dir.` : '', away].filter(Boolean).join(' ');
}
/** Warum der eigene Begleiter ruht */
export const restText = (n: number) => (n > 1 ? 'In der Gruppe ruht dein Begleiter. Er springt ein, wenn du wieder allein bist.' : 'Zu zweit ruht dein Begleiter. Er springt ein, wenn dein Partner geht.');
/** Wer im Raum führt diese Klasse schon? */
export const holder = (list: readonly Fellow[], c: ClassId) => list.find((f) => f.classId === c);

/** Wappen der Gruppe, ab zwei Mitspielern. Unterschieden durch Klassenzeichen und Farbe, der Name steht dabei. */
export function fellowRow(list: readonly Fellow[]): Child {
  if (list.length < 2) return null;
  return h('ul.bl-fellows', { 'aria-label': 'Deine Gruppe' }, list.map((f) => h('li', { class: f.connected ? '' : 'away', style: `--c:${f.color}`, 'aria-label': `${f.name}, ${Classes.get(f.classId).name}, Level ${f.level}${f.connected ? '' : ', getrennt'}` },
    h('span.crest', engraved(f.classId)), h('span', h('b', f.name), h('small', f.connected ? `Level ${f.level}` : 'Getrennt')))));
}
