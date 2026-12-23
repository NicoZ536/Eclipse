import { CLASS_IDS } from '../../../contracts/ids';
import type { LobbyPlayer, LobbyState } from '../../../contracts/app';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { nbsp } from '../../core/format';
import { loadLine } from '../../core/ring';
import { btn, iconBtn, longName } from '../../core/widgets';
import { engraved, icon } from '../../icons/icon';
import { classWord } from '../classword';
import { canGo, canKick, canReady, DRAINING, plainNote, roomHints, roomKnown, roomOpen, searching, seatsOf, seatState, type Seat, type SeatState } from './seats';

/** Einladung über das Teilen-Blatt des Geräts, sonst in die Zwischenablage */
export function sendInvite(ui: Ui, l: Pick<LobbyState, 'code' | 'link'>) {
  const text = `Komm in meinen Raum. Code: ${l.code}`, url = l.link || undefined;
  if (typeof navigator.share === 'function') navigator.share({ title: 'ROGUE DUO – ECLIPSE', text, url }).catch(() => {}); else void ui.copy(url ? `${text} ${url}` : text, 'Einladung kopiert.');
}
/** Ankündigung einer Erneuerung, über Eingang und Raum */
export const drainBand = (l: Pick<LobbyState, 'draining'>): Child => (l.draining ? h('p.lobby-band', { role: 'status' }, icon('clock'), h('span', DRAINING)) : null);

export interface RoomActions {
  /** Wanderer wechseln; null = gerade nicht möglich */ hero: (() => void) | null; /** Raumleitung: ans Feuer gehen */ go(): void; /** schon auf dem Weg */ going: boolean;
  /** Platz mit offenem Menü */ menu: number | null; openMenu(slot: number | null): void; kick(p: LobbyPlayer): void;
}
const STATE: Record<SeatState, [glyph: string, text: string]> = { lost: ['warn', 'Getrennt'], away: ['map', 'Unterwegs'], ready: ['check', 'Bereit'], leads: ['campfire', 'Raumleitung'], waits: ['clock', 'Wartet'] };

/** Gesperrt, aber weiter ansteuerbar: So behält der Knopf den Fokus, und ein Doppeldruck trifft nicht seinen Nachbarn. */
const mainBtn = (ui: Ui, label: Child, fn: () => void, off: boolean, o: NonNullable<Parameters<typeof btn>[3]>) => { const b = btn(ui, label, () => { if (!off) fn(); }, { ...o, sound: off ? false : undefined }); if (off) b.setAttribute('aria-disabled', 'true'); return b; };
const moreBtn = (ui: Ui, open: boolean, p: LobbyPlayer, fn: () => void) => { const b = iconBtn(ui, open ? 'close' : 'menu', open ? 'Menü schließen' : `Menü zu ${p.name}`, fn, 'lobby-more'); b.dataset.fk = 'more-' + p.slot; b.setAttribute('aria-expanded', String(open)); return b; };

function seatView(ui: Ui, l: LobbyState, s: Seat, first: boolean, o: RoomActions): Child {
  const p = s.player; if (!p) return h('li.lobby-seat.free', h('span.crest', icon('person')), h('div', h('b', first ? 'Frei. Hier ist Platz für vier.' : 'Frei')));
  const kick = canKick(l, p), open = kick && o.menu === p.slot, st = seatState(p, l), [glyph, word] = STATE[st];
  return h('li.lobby-seat', { class: [s.own ? 'own' : '', st, kick ? 'has-menu' : ''].filter(Boolean).join(' '), style: `--c:${s.color}` }, h('span.crest', engraved(p.classId)),
    open ? h('div.lobby-menu', { role: 'group', 'aria-label': `Menü zu ${p.name}` }, h('b.lobby-name', { class: longName(p.name), title: p.name }, p.name), btn(ui, 'Entfernen', () => o.kick(p), { tone: 'danger', cls: 'quiet', fk: 'kick', title: `${p.name} aus dem Raum entfernen` }))
      : h('div', h('b', h('span.lobby-name', { class: longName(p.name), title: p.name }, p.name), p.host ? h('i.lobby-host', { title: 'Raumleitung', role: 'img', 'aria-label': 'Raumleitung' }, icon('crown')) : null),
        p.account && p.account !== p.name ? h('small.lobby-account', { title: `Konto ${p.account}` }, p.account) : null,
        h('small.lobby-kind', h('span', classWord(p.classId)), h('span', '\u00a0·\u00a0'), h('span', nbsp(`Level ${p.level}`))), roomKnown(l) ? h('span.lobby-state', icon(glyph), h('span', word)) : null),
    kick ? moreBtn(ui, open, p, () => o.openMenu(open ? null : p.slot!)) : null);
}
/** Welche Klassen noch frei sind und wer die übrigen spielt; jede gibt es im Raum nur einmal. Sitzen vier am Feuer, sagen das schon ihre Plätze. */
function classRow(seats: Seat[]): Child {
  return h('ul.lobby-classes', { 'aria-label': 'Klassen im Raum' }, CLASS_IDS.map((c) => { const s = seats.find((x) => x.player?.classId === c);
    return h('li', { class: s ? 'taken' : '' }, engraved(c), h('span', h('b', classWord(c)), h('small', s ? (s.own ? 'du' : s.player!.name) : 'frei'))); }));
}

/** Der Raum. Die Knöpfe stehen fest am unteren Rand, nur Plätze und Hinweise rollen. */
export function roomView(ui: Ui, l: LobbyState, o: RoomActions): Child {
  const { app } = ui, known = roomKnown(l), all = seatsOf(l.players), seats = known ? all : all.filter((s) => s.own), me = l.players.find((p) => p.local), firstFree = seats.findIndex((s) => !s.player), lead = l.role === 'host', note = plainNote(l.note);
  return h('div.lobby-room', h('div.lobby-flow.scroll', { 'data-keep': 'room' },
    h('div.lobby-ring.scroll', { 'data-keep': 'seats' }, h('ul.lobby-seats', { class: known ? '' : 'solo', 'aria-label': 'Plätze im Raum' }, seats.map((s, i) => seatView(ui, l, s, i === firstFree, o))), known && firstFree >= 0 ? classRow(seats) : null),
    h('div.lobby-info.scroll', { 'data-keep': 'info' },
      l.code ? h('div.lobby-invite', h('small', 'Einladungscode'), h('div.lobby-big', { 'aria-label': l.code.split('').join(' ') }, l.code),
        roomOpen(l) ? h('div.row', btn(ui, 'Einladen', () => sendInvite(ui, l), { icon: 'share', title: 'Einladung teilen', fk: 'invite' }), btn(ui, 'Link', () => void ui.copy(l.link || l.code, 'Link kopiert.'), { icon: 'link', title: 'Link kopieren', fk: 'link' })) : known && seats.every((s) => s.player) ? h('small', 'Alle vier Plätze sind besetzt.') : null) : null,
      l.error ? h('p.bad', { role: 'alert' }, l.error) : null, note ? h('p.dim', { role: 'status' }, note) : null, h('div.lobby-hints', { role: 'status' }, known || l.error ? roomHints(l).map((t) => h('p.dim', nbsp(t))) : h('p.dim', loadLine(nbsp(lead ? 'Dein Raum wird geöffnet …' : 'Verbindung zum Raum wird aufgebaut …')))))),
    h('div.lobby-acts',
      known && lead ? mainBtn(ui, o.going ? loadLine('Einen Moment …') : 'Ans Feuer', o.go, !canGo(l) || o.going, { tone: 'primary', icon: o.going ? undefined : 'campfire', fk: 'go' }) : null,
      known && !lead && me && !searching(l) ? mainBtn(ui, me.ready ? 'Doch nicht bereit' : 'Bereit', () => app.setReady(!me.ready), !canReady(l), { tone: me.ready ? undefined : 'primary', icon: me.ready ? undefined : 'check', fk: 'ready' }) : null,
      o.hero && known && !searching(l) ? btn(ui, 'Wanderer wechseln', o.hero, { tone: 'ghost', icon: 'refresh', cls: 'quiet', disabled: o.going, fk: 'hero' }) : null));
}
