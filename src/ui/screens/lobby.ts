import type { LobbyState, NetStatus } from '../../contracts/app';
import type { Ui, View } from '../core/ctx';
import { h, redraw, setText, type Child } from '../core/dom';
import { btn, iconBtn } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { heroView } from './lobby/heroes';
import { roomView } from './lobby/room';
import { leaveRoomText } from './lobby/seats';
import { titleArt } from './title';

export const NET_TEXT: Record<NetStatus, string> = {
  offline: 'Nicht verbunden', opening: 'Raum wird geöffnet', waiting: 'Warte auf Mitspieler', connecting: 'Verbindung wird aufgebaut', connected: 'Verbunden', reconnecting: 'Verbindung unterbrochen', failed: 'Keine Verbindung',
};
export const netTone = (s: NetStatus) => (s === 'connected' ? 'good' : s === 'failed' ? 'bad' : s === 'offline' ? '' : 'wait');
export const CODE_LENGTH = 6;
/** Löst den Einladungscode aus einem eingefügten Link, Text mit Leerzeichen oder Kleinschreibung heraus. */
export const cleanCode = (t: string) => { const m = /[?&#](?:koop|join|code|raum)=([\w-]+)/i.exec(t) ?? /\bcode:?\s+([a-z0-9]{6})\b/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH); };
/** Alles, was die Ansicht verändert; der Ping gehört nicht dazu und wird einzeln nachgeführt. */
export const lobbyKey = (l: LobbyState) => JSON.stringify([l.status, l.role, l.code, l.link, l.error, l.players, l.note, l.needClass, l.phase, l.draining]);

/** So lange gilt eine Wahl als unterwegs, falls der Raum nicht antwortet. */ const PICK_MS = 5000;

export function lobbyScreen(ui: Ui): View {
  const { app } = ui, body = h('div.lobby-sheet'), el = h('div.screen.lobby', titleArt(), body), ping = h('small.tnum'); let picking = false, problem = '', asked = '', askedT = 0, drawn = '';
  const code = h<HTMLInputElement>('input.field.lobby-code', { type: 'text', placeholder: 'CODE', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Einladungscode oder Link', oninput: () => { if (code.value.length > CODE_LENGTH || /[^A-Z0-9]/.test(code.value)) code.value = cleanCode(code.value); }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') join(); } });
  const join = () => { const c = cleanCode(code.value); if (c.length !== CODE_LENGTH) { ui.audio.ui('error'); return ui.toast('Der Einladungscode hat sechs Zeichen.', 'bad'); } code.blur(); app.joinCoop(c); };
  const inRoom = () => app.lobby.status !== 'offline' || !!app.lobby.role;
  const leave = () => { picking = false; problem = asked = ''; if (inRoom()) app.leaveCoop(); draw(true); };
  /** Ein versehentliches „Zurück“ soll niemanden aus der Gruppe werfen. */
  const back = () => {
    if (picking && !app.lobby.needClass) { picking = false; problem = ''; return draw(true); } if (!inRoom()) return app.go('title');
    const l = app.lobby, text = l.status === 'failed' || l.needClass ? null : leaveRoomText(l); if (!text) return leave();
    void ui.confirm({ title: 'Den Raum verlassen?', text, yes: 'Verlassen', no: 'Bleiben', danger: true }).then((ok) => { if (ok) leave(); });
  };

  // ---- Ansichten
  const entrance = (): Child => [
    h('div.lobby-cards',
      h('section.lobby-card', engraved('campfire'), h('h2', 'Feuer entfachen'), h('p.dim', 'Du führst die Reise an. Bis zu drei andere betreten deine Zuflucht.'), btn(ui, 'Raum öffnen', () => app.hostCoop(), { tone: app.invite ? undefined : 'primary' })),
      h('section.lobby-card.join', { class: app.invite ? 'invited' : '' }, engraved('duo'), h('h2', app.invite ? 'Du bist eingeladen' : 'Einem Feuer folgen'), h('p.dim', app.invite ? 'Der Code aus deiner Einladung steht schon bereit.' : 'Gib den Code ein oder füge den Link ein.'), h('div.lobby-code-row', code, btn(ui, 'Beitreten', join, { tone: 'primary' })))),
    h('p.lobby-foot', 'Jede Klasse sitzt nur einmal am Feuer. Beute, Level und Geschichte gehören jedem selbst, Karte und Schwierigkeit bestimmt der Gastgeber.')];
  const failed = (l: LobbyState): Child => {
    const again = () => { const c = l.code; if (l.role === 'host') app.hostCoop(); else if (c.length === CODE_LENGTH) app.joinCoop(c); else leave(); };
    return h('div.lobby-lost', engraved('eclipse'), h('h2', 'Der Weg verliert sich'), h('p', l.error ?? 'Die Verbindung kam nicht zustande.'), h('div.actions', btn(ui, 'Erneut versuchen', again, { icon: 'refresh', tone: 'primary' }), btn(ui, 'Zurück', leave, { tone: 'ghost' })));
  };
  /** Wer sich umsieht, ist nicht bereit: Sonst bräche der Raum mitten in der Wahl auf. */
  const choose = () => { picking = true; problem = ''; if (app.lobby.players.find((p) => p.local)?.ready) app.setReady(false); draw(true); };
  const pick = (id: string) => {
    if (asked) return; const r = app.coopHero(id); if (!r.ok) { problem = r.message ?? 'Mit diesem Wanderer geht es hier nicht.'; ui.audio.ui('error'); return draw(true); }
    problem = ''; ui.audio.ui('equip'); if (!app.lobby.needClass) { picking = false; return draw(true); }
    asked = id; clearTimeout(askedT); askedT = window.setTimeout(() => { asked = ''; draw(true); }, PICK_MS); draw(true);
  };
  const heroes = (l: LobbyState): Child => heroView(ui, l, { must: !!l.needClass, problem, busy: !!asked, pick, back: () => { if (l.needClass) leave(); else back(); } });
  const draw = (force = false) => {
    const l = app.lobby, on = l.status !== 'offline', key = lobbyKey(l) + app.profile.characters.length; setText(ping, l.status === 'connected' && l.ping ? `${Math.round(l.ping)} ms` : ''); if (key === drawn && !force) return;
    if (key !== drawn && asked) { asked = ''; clearTimeout(askedT); } if (!on) { picking = false; problem = ''; } drawn = key; const typing = document.activeElement === code;
    redraw(body, [h('header.screen-head', iconBtn(ui, 'back', on && !picking ? 'Raum verlassen' : 'Zurück', back), h('h1', 'Koop'), on ? h('div.lobby-net', { class: netTone(l.status), role: 'status' }, icon('signal'), h('span', NET_TEXT[l.status]), ping) : null),
      h('div.lobby-body.scroll', { 'data-keep': 'lobby' }, l.status === 'failed' ? failed(l) : !on ? [entrance(), l.error ? h('p.bad.center', { role: 'alert' }, l.error) : null] : l.needClass || picking ? heroes(l) : roomView(ui, l, { hero: app.session ? null : choose }))]);
    if (typing) code.focus({ preventScroll: true });
  };
  if (app.invite) code.value = cleanCode(app.invite);
  ui.render.setBackdrop({ kind: 'title' }); draw(); return { el, update: () => draw(), back: () => { back(); return true; }, dispose: () => clearTimeout(askedT) };
}
