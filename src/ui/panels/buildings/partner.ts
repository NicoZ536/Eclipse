/** Mitspieler in den Gebäudefenstern: Wer ist da, wer darf was, und wie heißt es für zwei, drei oder vier. */
import type { AppApi, LobbyPlayer } from '../../../contracts/app';
import type { ClassId } from '../../../contracts/ids';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { mates, names, readParty, seatColor } from '../../core/party';
import { follows, leaderName } from '../../core/room';
import { engraved } from '../../icons/icon';
import { Classes } from '../../../sim/registry';

type Seen = Pick<Ui, 'app'>;
/** Steht ein Raum hinter diesem Fenster, auch wenn noch niemand dazukam? Im Raum läuft die Welt auf dem Spielserver, dort heißt jede Sitzung `client`. */
export const inCoop = (ui: Seen): boolean => { const { session: s, lobby: l } = ui.app; return s?.role === 'client' || (!!l.role && l.status !== 'failed') || fellows(ui.app).length > 0; };
/** Jemand anderes führt: Er bestimmt das Ziel. */
export const isGuest = (ui: Seen): boolean => follows(ui.app.session, ui.app.lobby);
/** Ist ein weiterer Mensch dabei? Allein im eigenen Raum bleibt alles wie sonst; wer folgt, ist nie allein. */
export const withOthers = (ui: Seen): boolean => fellows(ui.app).length > 0 || isGuest(ui);
/** Hält der Spielserver den Raum? Nur dort lässt sich der Wanderer im Raum wechseln. */
export const onServer = (ui: Seen): boolean => !!ui.app.lobby.role && !!ui.app.lobby.phase;
/** „Nyx wählt das Ziel.“ */
export const chooserText = (ui: Seen): string => { const n = leaderName(ui.app.lobby); return `${n[0]!.toUpperCase()}${n.slice(1)} wählt das Ziel.`; };

export interface Fellow { name: string; classId: ClassId; level: number; color: string; connected: boolean; /** sitzt im Raum, steht aber noch nicht in dieser Welt; fehlt die Angabe, wird nichts behauptet */ missing?: boolean }
/** Alle Mitspieler in fester Reihenfolge und Farbe. Die Welt weiß, wer hier steht; nur wer ihr fehlt, kommt aus der Lobby dazu. */
export function fellows(app: Pick<AppApi, 'session' | 'lobby'>): Fellow[] {
  const s = app.session, world = s ? readParty(s.state.actors, s.localId, app.lobby).filter((m) => m.human).map((m) => ({ name: m.actor.name, classId: m.actor.defId as ClassId, level: m.actor.level, color: m.color, connected: m.connected })) : [];
  const absent = mates(app.lobby).filter((p: LobbyPlayer) => !world.some((m) => m.classId === p.classId)); return [...world, ...absent.map((p) => ({ name: p.name, classId: p.classId, level: p.level, color: seatColor(app.lobby, p), connected: p.connected, missing: p.inWorld === false }))];
}
/** Satz unter der Reisekarte. Zu zweit bleibt es beim Partner; ab dreien nennt er alle beim Namen. */
export function travelText(list: readonly Fellow[]): string {
  if (!list.length) return 'Dein Partner reist mit dir.';
  const say = (who: readonly Fellow[], one: string, more: string) => (who.length ? `${names(who.map((f) => f.name))} ${who.length > 1 ? more : one}` : '');
  return [say(list.filter((f) => f.connected && !f.missing), 'reist mit dir.', 'reisen mit dir.'), say(list.filter((f) => f.connected && f.missing), 'ist noch nicht am Feuer.', 'sind noch nicht am Feuer.'), say(list.filter((f) => !f.connected), 'ist gerade getrennt.', 'sind gerade getrennt.')].filter(Boolean).join(' ');
}
/** Warum der eigene Begleiter ruht */
export const restText = (n: number) => (n > 1 ? 'In der Gruppe macht dein Begleiter Pause. Er kommt wieder mit, wenn du allein bist.' : 'Zu zweit macht dein Begleiter Pause. Er kommt wieder mit, wenn dein Mitspieler geht.');
/** Wer im Raum führt diese Klasse schon? */
export const holder = (list: readonly Fellow[], c: ClassId) => list.find((f) => f.classId === c);

/** Wappen der Gruppe, ab zwei Mitspielern. Unterschieden durch Klassenzeichen und Farbe, der Name steht dabei. */
export function fellowRow(list: readonly Fellow[]): Child {
  if (list.length < 2) return null;
  return h('ul.bl-fellows', { 'aria-label': 'Deine Gruppe' }, list.map((f) => h('li', { class: !f.connected ? 'away' : f.missing ? 'late' : '', style: `--c:${f.color}`, 'aria-label': `${f.name}, ${Classes.get(f.classId).name}, Level ${f.level}${!f.connected ? ', getrennt' : f.missing ? ', noch nicht am Feuer' : ''}` },
    h('span.crest', engraved(f.classId)), h('span', h('b', f.name), h('small', !f.connected ? 'Getrennt' : f.missing ? 'Fehlt noch' : `Level ${f.level}`)))));
}
