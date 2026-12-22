import { CLASS_IDS } from '../../../contracts/ids';
import type { LobbyState } from '../../../contracts/app';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { nbsp } from '../../core/format';
import { btn } from '../../core/widgets';
import { engraved, icon } from '../../icons/icon';
import { classWord } from '../classword';
import { allReady, canReady, roomHints, roomOpen, seatsOf, type Seat } from './seats';

/** Einladung über das Teilen-Blatt des Geräts, sonst in die Zwischenablage */
export function sendInvite(ui: Ui, l: Pick<LobbyState, 'code' | 'link'>) {
  const text = `Komm ans Feuer. Code: ${l.code}`, url = l.link || undefined;
  if (typeof navigator.share === 'function') navigator.share({ title: 'ROGUE DUO – ECLIPSE', text, url }).catch(() => {}); else void ui.copy(url ? `${text} ${url}` : text, 'Einladung kopiert.');
}
const state = (glyph: string, text: string, cls = '') => h('span.lobby-state', { class: cls }, icon(glyph), text);
function seatView(s: Seat): Child {
  const p = s.player; if (!p) return h('li.lobby-seat.free', h('span.crest', icon('person')), h('div', h('b', 'Freier Platz')));
  return h('li.lobby-seat', { class: `${s.own ? 'own' : ''} ${s.gone ? 'lost' : p.ready ? 'ready' : ''}`, style: `--c:${s.color}` }, h('span.crest', engraved(p.classId)),
    h('div', h('b', p.name, p.host ? h('i.lobby-host', { title: 'Gastgeber', role: 'img', 'aria-label': 'Gastgeber' }, icon('campfire')) : null), h('small', classWord(p.classId), '\u00a0· ', nbsp(`Level ${p.level}`)), s.gone ? state('warn', 'Getrennt', 'bad') : p.ready ? state('check', 'Bereit') : state('clock', 'Rüstet sich')));
}
/** Welche Klassen vergeben und welche noch frei sind; jede gibt es im Raum nur einmal. */
function classRow(seats: Seat[]): Child {
  return h('ul.lobby-classes', { 'aria-label': 'Klassen im Raum' }, CLASS_IDS.map((c) => { const s = seats.find((x) => x.player?.classId === c);
    return h('li', { class: s ? 'taken' : '', style: s ? `--c:${s.color}` : undefined }, engraved(c), h('span', h('b', classWord(c)), h('small', s ? 'vergeben' : 'frei'))); }));
}

export interface RoomActions { /** Wanderer wechseln; null = gerade nicht möglich */ hero: (() => void) | null }
export function roomView(ui: Ui, l: LobbyState, o: RoomActions): Child {
  const { app } = ui, seats = seatsOf(l.players), me = l.players.find((p) => p.local), host = l.role === 'host', alone = seats.every((s) => !s.player || s.own), open = roomOpen(l), set = l.status === 'connected' || l.status === 'waiting' || l.status === 'reconnecting';
  // Sind alle bereit, bricht der Raum von selbst auf. Den Knopf braucht es nur, wenn die Gruppe nach einer Unterbrechung schon bereit zurückkehrt.
  const go = host && allReady(l) && l.status === 'connected', early = host && alone && set;
  return h('div.lobby-room',
    h('div.lobby-ring', h('ul.lobby-seats', { 'aria-label': 'Plätze am Feuer' }, seats.map(seatView)), classRow(seats)),
    h('div.lobby-side',
      l.code ? h('div.lobby-invite', h('small', 'Einladungscode'), h('div.lobby-big', { 'aria-label': l.code.split('').join(' ') }, l.code),
        open ? h('div.row', btn(ui, 'Einladen', () => sendInvite(ui, l), { icon: 'share', tone: alone ? 'primary' : undefined, title: 'Einladung teilen', fk: 'invite' }), btn(ui, 'Link', () => void ui.copy(l.link || l.code, 'Link kopiert.'), { icon: 'link', title: 'Link kopieren', fk: 'link' })) : seats.every((s) => s.player) ? h('small', 'Alle vier Plätze sind besetzt.') : null) : null,
      l.error ? h('p.bad', { role: 'alert' }, l.error) : null, l.note ? h('p.dim', { role: 'status' }, l.note) : null, roomHints(l).map((t) => h('p.dim', nbsp(t))),
      h('div.lobby-acts',
        go ? btn(ui, 'Ans Feuer', () => app.enterHub(), { tone: 'primary', icon: 'campfire', fk: 'go' }) : early ? btn(ui, 'Schon vorgehen', () => app.enterHub(), { icon: 'campfire', fk: 'go' }) : null,
        me && !alone && l.status !== 'reconnecting' ? btn(ui, me.ready ? 'Doch nicht bereit' : 'Bereit', () => app.setReady(!me.ready), { tone: me.ready ? undefined : 'primary', disabled: !canReady(l), icon: me.ready ? undefined : 'check', fk: 'ready' }) : null,
        o.hero && set && l.status !== 'reconnecting' ? btn(ui, 'Wanderer wechseln', o.hero, { tone: 'ghost', icon: 'refresh', cls: 'quiet', fk: 'hero' }) : null)));
}
