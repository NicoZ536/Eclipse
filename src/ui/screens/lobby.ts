import type { LobbyPlayer, LobbyState, NetStatus } from '../../contracts/app';
import type { Ui, View } from '../core/ctx';
import { h, redraw, setText, type Child } from '../core/dom';
import { btn, iconBtn } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { Classes } from '../../sim/registry';
import { titleArt } from './title';

export const NET_TEXT: Record<NetStatus, string> = {
  offline: 'Nicht verbunden', opening: 'Raum wird geöffnet', waiting: 'Warte auf Mitspieler', connecting: 'Verbindung wird aufgebaut', connected: 'Verbunden', reconnecting: 'Verbindung unterbrochen', failed: 'Keine Verbindung',
};
export const netTone = (s: NetStatus) => (s === 'connected' ? 'good' : s === 'failed' ? 'bad' : s === 'offline' ? '' : 'wait');
export const CODE_LENGTH = 6;
/** Löst den Einladungscode aus einem eingefügten Link, Text mit Leerzeichen oder Kleinschreibung heraus. */
export const cleanCode = (t: string) => { const m = /[?&#](?:koop|join|code|raum)=([\w-]+)/i.exec(t) ?? /\bcode:?\s+([a-z0-9]{6})\b/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH); };
/** Alles, was die Ansicht verändert; der Ping gehört nicht dazu und wird einzeln nachgeführt. */
export const lobbyKey = (l: LobbyState) => JSON.stringify([l.status, l.role, l.code, l.link, l.error, l.players, l.phase, l.draining, l.needClass, l.note]);

export function lobbyScreen(ui: Ui): View {
  const { app } = ui, body = h('div.lobby-sheet'), el = h('div.screen.lobby', titleArt(), body), ping = h('small.tnum'); let drawn = '';
  const code = h<HTMLInputElement>('input.field.code', { type: 'text', placeholder: 'CODE', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Einladungscode oder Link', oninput: () => { if (code.value.length > CODE_LENGTH || /[^A-Z0-9]/.test(code.value)) code.value = cleanCode(code.value); }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') join(); } });
  const join = () => { const c = cleanCode(code.value); if (c.length !== CODE_LENGTH) { ui.audio.ui('error'); return ui.toast('Der Einladungscode hat sechs Zeichen.', 'bad'); } code.blur(); app.joinCoop(c); };
  const reset = () => { if (app.lobby.status !== 'offline' || app.lobby.role) app.leaveCoop(); drawn = ''; draw(); };
  const back = () => { if (app.lobby.status !== 'offline') reset(); else app.go('title'); };
  const send = (text: string, url: string | undefined, done: string) => { if (typeof navigator.share === 'function') navigator.share({ title: 'ROGUE DUO – ECLIPSE', text, url }).catch(() => {}); else void ui.copy(url ? `${text} ${url}` : text, done); };

  const seat = (p: LobbyPlayer | undefined): Child => {
    if (!p) return h('div.seat.free', h('span.crest', icon('person')), h('div', h('b', 'Frei'), h('small', 'Ein Feuer wärmt vier.')));
    const c = Classes.find(p.classId), gone = !p.connected && !p.local, lead = app.lobby.role === 'host' && !p.local && app.lobby.phase !== 'run';
    return h('div.seat', { class: `${p.local ? 'own' : ''} ${gone ? 'lost' : p.ready ? 'ready' : ''}` }, h('span.crest', engraved(p.classId)), h('div', h('b', p.name), h('small', c?.name ?? ''), h('small', `Level ${p.level}${p.host ? ' · führt' : ''}`)), h('span.seat-state', { class: gone ? 'bad' : p.ready ? 'good' : 'dim' }, icon(gone ? 'warn' : p.ready ? 'check' : 'clock'), gone ? 'Getrennt' : p.inWorld ? 'Unterwegs' : p.ready ? 'Bereit' : 'Rüstet sich'),
      lead && p.slot !== undefined ? h('button.textlink', { type: 'button', onclick: () => { ui.click(); void ui.confirm({ title: `${p.name} vom Feuer weisen?`, text: 'Der Platz wird frei.', yes: 'Entfernen', danger: true }).then((ok) => { if (ok) { const q = app.kickPlayer(p.slot!); if (!q.ok) ui.toast(q.message!, 'bad'); } }); } }, 'Entfernen') : null);
  };

  // ---- Ansichten
  const pick = (): Child => [
    h('div.lobby-cards',
      h('section.card', engraved('campfire'), h('h2', 'Feuer entfachen'), h('p.dim', 'Du führst die Reise an. Bis zu drei Gefährten betreten deine Zuflucht.'), btn(ui, 'Raum öffnen', () => app.hostCoop(), { tone: app.invite ? undefined : 'primary' })),
      h('section.card.join', { class: app.invite ? 'invited' : '' }, engraved('duo'), h('h2', app.invite ? 'Du bist eingeladen' : 'Einem Feuer folgen'), h('p.dim', app.invite ? 'Der Code aus deiner Einladung steht schon bereit.' : 'Gib den Code ein oder füge den Link ein.'), h('div.code-row', code, btn(ui, 'Beitreten', join, { tone: 'primary' })))),
    h('p.lobby-foot.dim', 'Beute, Level und Geschichte gehören jedem selbst. Karte und Schwierigkeit bestimmt die Raumleitung.')];
  const failed = (l: LobbyState): Child => {
    const again = () => { if (l.role === 'host') app.hostCoop(); else if (l.code.length === CODE_LENGTH) app.joinCoop(l.code); else reset(); };
    return h('div.lobby-lost', engraved('eclipse'), h('h2', 'Der Weg verliert sich'), h('p', l.error ?? 'Die Verbindung kam nicht zustande.'), h('div.actions', btn(ui, 'Erneut versuchen', again, { icon: 'refresh', tone: 'primary' }), btn(ui, 'Zurück', reset, { tone: 'ghost' })));
  };
  /** Die eigene Klasse sitzt schon im Raum: mit einem anderen Wanderer weiter. */
  const choose = (l: LobbyState): Child => {
    const taken = l.needClass!.taken; return h('div.room', h('p.center', l.note ?? 'Diese Klasse sitzt schon am Feuer.'), h('div.actions', app.profile.characters.map((c) => btn(ui, `${c.name}, ${Classes.find(c.classId)?.name ?? ''}`, () => { const q = app.coopHero(c.id); if (!q.ok) ui.toast(q.message!, 'bad'); }, { disabled: taken.includes(c.classId) })), btn(ui, 'Neuen Wanderer wecken', () => app.go('create'), { icon: 'plus' })));
  };
  const invite = (l: LobbyState): Child => l.code ? h('div.invite', h('div', h('small', 'Einladungscode'), h('div.big-code', { 'aria-label': l.code.split('').join(' ') }, l.code)), h('div.row', btn(ui, 'Einladung teilen', () => send(`Komm ans Feuer. Code: ${l.code}`, l.link || undefined, 'Einladung kopiert.'), { icon: 'share', tone: 'primary' }), btn(ui, 'Link kopieren', () => void ui.copy(l.link || l.code, 'Link kopiert.'), { icon: 'link' }))) : null;
  const note = (l: LobbyState): Child => (l.note ? h('p.dim.center', { role: 'status' }, l.note) : null);
  const room = (l: LobbyState): Child => {
    if (l.needClass) return choose(l); const me = l.players.find((p) => p.local), others = l.players.filter((p) => !p.local), late = others.find((p) => p.connected && !p.ready), lead = l.role === 'host', linked = l.status === 'connected' || l.status === 'waiting';
    const hint = l.status === 'reconnecting' ? 'Das Spiel sucht den Weg von selbst. Dein Platz bleibt frei.' : !linked ? '' : l.phase === 'run' ? 'Die anderen sind auf einer Expedition. Du stößt dazu, sobald sie heimkehren.' : late ? `Warte auf ${late.name}.` : lead ? '' : me?.ready ? 'Gleich sitzt ihr gemeinsam am Feuer.' : '';
    return h('div.room', linked && l.players.length < 4 ? invite(l) : null, h('div.seats', [0, 1, 2, 3].map((i) => seat(l.players.find((p) => (p.slot ?? (p.local ? 0 : 1)) === i)))),
      l.error ? h('p.bad.center', { role: 'alert' }, l.error) : null, note(l), l.draining ? h('p.dim.center', 'Der Server erneuert sich gleich. Neue Expeditionen warten.') : null,
      linked && me ? h('div.actions', lead && l.phase === 'lobby' ? btn(ui, 'Ans Feuer', () => app.enterHub(), { tone: 'primary', icon: 'campfire', disabled: !!late, fk: 'hub' }) : btn(ui, me.ready ? 'Doch nicht bereit' : 'Bereit', () => app.setReady(!me.ready), { tone: me.ready ? undefined : 'primary', icon: me.ready ? undefined : 'check', fk: 'ready' })) : null,
      hint ? h('p.dim.center', hint) : null);
  };
  const draw = () => {
    const l = app.lobby, on = l.status !== 'offline', key = lobbyKey(l); setText(ping, l.status === 'connected' && l.ping ? `${Math.round(l.ping)} ms` : ''); if (key === drawn) return; drawn = key;
    const typing = document.activeElement === code ? code : null;
    redraw(body, [h('header.screen-head', iconBtn(ui, 'back', on ? 'Raum verlassen' : 'Zurück', back), h('h1', 'Koop'), on ? h('div.net', { class: netTone(l.status), role: 'status' }, icon('signal'), h('span', NET_TEXT[l.status]), ping) : null),
      h('div.lobby-body.scroll', { 'data-keep': 'lobby' }, l.status === 'failed' ? failed(l) : on ? room(l) : [pick(), l.error ? h('p.bad.center', { role: 'alert' }, l.error) : null])]);
    typing?.focus({ preventScroll: true });
  };
  if (app.invite) code.value = cleanCode(app.invite);
  ui.render.setBackdrop({ kind: 'title' }); draw(); return { el, update: draw, back: () => { back(); return true; } };
}
