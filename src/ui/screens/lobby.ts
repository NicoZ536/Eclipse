import type { LobbyPlayer, LobbyState, NetStatus } from '../../contracts/app';
import type { ActionResult } from '../../contracts/meta';
import type { Ui, View } from '../core/ctx';
import { h, redraw, setText, type Child } from '../core/dom';
import { loadRing } from '../core/ring';
import { initialFocus, topLayer } from '../core/focusnav';
import { btn, iconBtn } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { heroView } from './lobby/heroes';
import { drainBand, roomView } from './lobby/room';
import { canGo, canKick, canSwap, isBarred, leaderKey, leaderNote, leaveRoomText, onRoomServer, plainError, retryWay, traceOf, type Trace } from './lobby/seats';
import { titleArt } from './title';

export const NET_TEXT: Record<NetStatus, string> = {
  offline: 'Nicht verbunden', opening: 'Raum wird geöffnet', waiting: 'Warte auf Mitspieler', connecting: 'Verbindung wird aufgebaut', connected: 'Verbunden', reconnecting: 'Verbindung unterbrochen', failed: 'Keine Verbindung',
};
export const netTone = (s: NetStatus) => (s === 'connected' ? 'good' : s === 'failed' ? 'bad' : s === 'offline' ? '' : 'wait');
export const CODE_LENGTH = 6;
/** Löst den Einladungscode aus einem eingefügten Link, Text mit Leerzeichen oder Kleinschreibung heraus. */
export const cleanCode = (t: string) => { const m = /[?&#](?:koop|join|code|raum)=([\w-]+)/i.exec(t) ?? /\bcode:?\s+([a-z0-9]{6})\b/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH); };
/** Alles, was die Ansicht verändert; der Ping gehört nicht dazu und wird einzeln nachgeführt. */
export const lobbyKey = (l: LobbyState) => JSON.stringify([l.status, l.role, l.code, l.link, l.error, l.players, l.note, l.needClass, l.phase, l.region, l.draining]);

/** So lange gilt eine Wahl oder der Aufbruch als unterwegs, falls der Raum nicht antwortet. */ const PICK_MS = 5000;
type Sight = 'entrance' | 'failed' | 'heroes' | 'room';
/**
 * Der zuletzt betretene Raum. Nach einer Ablehnung oder einem Abbruch hat das Netz Rolle und Code schon vergessen, „Erneut versuchen“ braucht sie noch.
 * Überdauert diese Ansicht, denn dazwischen liegt oft eine Welt; bewusstes Verlassen löscht ihn.
 */
let trace: Trace | null = null;

export function lobbyScreen(ui: Ui): View {
  const { app } = ui, body = h('div.lobby-sheet'), el = h('div.screen.lobby', titleArt(), body), ping = h('small.tnum'); if (app.lobby.status === 'offline') trace = null; let picking = false, problem = '', asked = '', askedT = 0, drawn = '', going = 0, menu: number | null = null, sight: Sight | null = null, leader = leaderKey(app.lobby);
  const code = h<HTMLInputElement>('input.field.lobby-code', { type: 'text', placeholder: 'CODE', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Einladungscode oder Link', oninput: () => { if (code.value.length > CODE_LENGTH || /[^A-Z0-9]/.test(code.value)) code.value = cleanCode(code.value); }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') join(); } });
  const join = () => { const c = cleanCode(code.value); if (c.length !== CODE_LENGTH) { ui.audio.ui('error'); return ui.toast('Der Einladungscode hat sechs Zeichen.', 'bad'); } code.blur(); app.joinCoop(c); };
  const inRoom = () => app.lobby.status !== 'offline' || !!app.lobby.role;
  const leave = () => { picking = false; trace = null; problem = asked = ''; if (inRoom()) app.leaveCoop(); draw(true); };
  /** Ein versehentliches „Zurück“ soll niemanden aus der Gruppe werfen. */
  const back = () => {
    if (menu !== null) return openMenu(null); if (picking && !app.lobby.needClass) { picking = false; problem = ''; return draw(true); } if (!inRoom()) return app.go('title');
    const l = app.lobby, text = l.status === 'failed' || l.needClass ? null : leaveRoomText(l); if (!text) return leave();
    void ui.confirm({ title: 'Den Raum verlassen?', text, yes: 'Verlassen', no: 'Bleiben', danger: true }).then((ok) => { if (ok) leave(); });
  };

  // ---- Ansichten
  const entrance = (): Child => [
    h('div.lobby-cards',
      h('section.lobby-card', engraved('campfire'), h('h2', 'Eigener Raum'), h('p.dim', 'Du leitest den Raum und lädst bis zu drei Mitspieler in deine Zuflucht ein.'), btn(ui, 'Raum öffnen', () => app.hostCoop(), { tone: app.invite ? undefined : 'primary' })),
      h('section.lobby-card.join', { class: app.invite ? 'invited' : '' }, engraved('duo'), h('h2', app.invite ? 'Du bist eingeladen' : 'Raum beitreten'), h('p.dim', app.invite ? 'Der Code aus deiner Einladung steht schon bereit.' : 'Gib den Code ein oder füge den Link ein.'), h('div.lobby-code-row', code, btn(ui, 'Beitreten', join, { tone: 'primary' })))),
    h('p.lobby-foot', 'Jede Klasse gibt es im Raum nur einmal. Beute, Level und Geschichte behält jeder für sich. Ziel und Schwierigkeit wählt die Raumleitung.')];
  /** Hier hilft kein neuer Versuch, nur ein anderer Raum. */
  const barred = (l: LobbyState): Child => h('div.lobby-lost', engraved('eclipse'), h('h2', 'Dieser Raum ist für dich geschlossen'), h('p', { role: 'alert' }, plainError(l.error)), h('p.dim', 'Alle anderen Räume stehen dir offen.'),
    h('div.actions', btn(ui, 'Eigenen Raum öffnen', () => app.hostCoop(), { tone: 'primary', fk: 'own' }), btn(ui, 'Anderen Code eingeben', () => { leave(); code.value = ''; }, { tone: 'ghost', fk: 'other' })));
  const failed = (l: LobbyState): Child => {
    const way = retryWay(trace), again = () => { if (way === 'host') app.hostCoop(); else if (way) app.joinCoop(way.join); };
    return h('div.lobby-lost', engraved('eclipse'), h('h2', 'Kein Zugang zum Raum'), h('p', { role: 'alert' }, plainError(l.error)), h('div.actions', way ? btn(ui, 'Erneut versuchen', again, { icon: 'refresh', tone: 'primary', fk: 'again' }) : null, btn(ui, 'Zurück', leave, { tone: way ? 'ghost' : undefined })));
  };
  /**
   * Der Aufbruch der Raumleitung ist zugleich ihre Bereitmeldung; einen eigenen Bereit-Knopf hat sie nicht. So hält es der Spielserver (erst `ready`, dann `hub`),
   * und bei der alten Direktverbindung bricht nichts von selbst auf: Dort genügt die Meldung schon, wenn der Gast bereit ist, und die Welt steht danach bereits.
   */
  const go = () => {
    if (!canGo(app.lobby) || going) return; going = window.setTimeout(() => { going = 0; draw(true); }, PICK_MS);
    if (!app.lobby.players.find((p) => p.local)?.ready) app.setReady(true); if (app.screen === 'lobby') app.enterHub(); if (app.screen === 'lobby') draw(true);
  };
  const openMenu = (slot: number | null) => { const was = menu; menu = slot; draw(true); if (ui.input.device !== 'touch') body.querySelector<HTMLElement>(`[data-fk="${slot === null ? 'more-' + was : 'kick'}"]`)?.focus({ preventScroll: true }); };
  /** Zwischen Frage und Antwort kann der Platz schon neu besetzt sein; dann trifft es niemanden. */
  const kick = (p: LobbyPlayer) => {
    void ui.confirm({ title: `${p.name} entfernen?`, text: `${p.name} muss den Raum verlassen. Platz und Klasse werden wieder frei.`, yes: 'Entfernen', no: 'Behalten', danger: true }).then((ok) => {
      openMenu(null); const l = app.lobby, now = l.players.find((x) => x.slot === p.slot); if (!ok || !now || now.classId !== p.classId || now.name !== p.name || now.account !== p.account || !canKick(l, now)) return;
      const r = app.kickPlayer(p.slot!); if (!r.ok) { ui.audio.ui('error'); ui.toast(r.message ?? `${p.name} bleibt vorerst im Raum.`, 'bad'); }
    });
  };
  /** Wer sich umsieht, ist nicht bereit: Sonst bräche der Raum mitten in der Wahl auf. */
  const choose = () => { if (going || !canSwap(app.lobby)) return; picking = true; problem = ''; if (app.lobby.players.find((p) => p.local)?.ready) app.setReady(false); draw(true); };
  /** Den Raum des Spielservers fragt man; bei der Direktverbindung genügt der eigene Wechsel, er meldet sich dort von selbst. */
  const swap = (id: string): ActionResult => { if (onRoomServer(app.lobby)) return app.coopHero(id); app.selectCharacter(id); return { ok: app.character?.id === id }; };
  const pick = (id: string) => {
    if (asked) return; const r = swap(id); if (!r.ok) { problem = r.message ?? 'Dieser Wanderer kann hier nicht mitspielen.'; ui.audio.ui('error'); return draw(true); }
    problem = ''; ui.audio.ui('equip'); if (!app.lobby.needClass) { picking = false; return draw(true); }
    asked = id; clearTimeout(askedT); askedT = window.setTimeout(() => { asked = ''; draw(true); }, PICK_MS); draw(true);
  };
  const heroes = (l: LobbyState): Child => heroView(ui, l, { must: !!l.needClass, problem, busy: !!asked, pick, back: () => { if (l.needClass) leave(); else back(); } });
  const sightOf = (l: LobbyState): Sight => (l.status === 'failed' ? 'failed' : l.status === 'offline' ? 'entrance' : l.needClass || picking ? 'heroes' : 'room');
  const draw = (force = false) => {
    const l = app.lobby, on = l.status !== 'offline', key = lobbyKey(l) + app.profile.characters.length; setText(ping, l.status === 'connected' && l.ping ? `${Math.round(l.ping)} ms` : ''); if (key === drawn && !force) return;
    if (key !== drawn && asked) { asked = ''; clearTimeout(askedT); } if (!on || !canSwap(l)) { picking = false; problem = ''; } trace = traceOf(trace, l); if (going && !canGo(l)) { clearTimeout(going); going = 0; }
    if (menu !== null && !l.players.some((p) => p.slot === menu && canKick(l, p))) menu = null; drawn = key;
    const turn = leaderNote(leader, l); leader = leaderKey(l) ?? (on ? leader : null); if (turn) ui.toast(turn);
    const typing = document.activeElement === code, held = body.contains(document.activeElement), was = sight, now = (sight = sightOf(l));
    const out = iconBtn(ui, 'back', on && !picking ? 'Raum verlassen' : 'Zurück', back); out.dataset.fk = 'back';
    redraw(body, [h('header.screen-head', out, h('h1', 'Gemeinsam'), on ? h('div.lobby-net', { class: netTone(l.status), role: 'status' }, ['opening', 'connecting', 'reconnecting'].includes(l.status) && !l.needClass ? loadRing() : icon('signal'), h('span', isBarred(l) ? 'Kein Zutritt' : NET_TEXT[l.status]), ping) : null), drainBand(l),
      now === 'room' ? h('div.lobby-body', roomView(ui, l, { hero: app.session || !canSwap(l) ? null : choose, go, going: !!going, menu, openMenu, kick }))
        : h('div.lobby-body.scroll', { 'data-keep': now }, now === 'failed' ? (isBarred(l) ? barred(l) : failed(l)) : now === 'heroes' ? heroes(l) : [entrance(), l.error ? h('p.bad.center', { role: 'alert' }, plainError(l.error)) : null])]);
    if (typing) code.focus({ preventScroll: true }); focusAfter(was, now, held);
  };
  /** Fiel das fokussierte Element weg, stehen Tastatur und Gamepad wieder an einer harmlosen Stelle, nie auf dem Aufbruch: Den wählt man selbst. */
  const focusAfter = (was: Sight | null, now: Sight, held: boolean) => {
    if (!was || !held || ui.input.device === 'touch' || body.contains(document.activeElement) || !topLayer(ui.root)?.contains(el)) return;
    const spot = (fk: string) => body.querySelector<HTMLElement>(`[data-fk="${fk}"]:not(:disabled)`), main = body.querySelector<HTMLElement>('.lobby-body');
    (now === 'room' ? (was === 'heroes' ? spot('hero') : null) ?? spot('invite') ?? spot('hero') ?? spot('ready') ?? spot('back') : (main && initialFocus(main)) ?? initialFocus(body))?.focus({ preventScroll: true });
  };
  if (app.invite) code.value = cleanCode(app.invite);
  ui.render.setBackdrop({ kind: 'title' }); draw(); return { el, update: () => draw(), back: () => { back(); return true; }, dispose: () => { clearTimeout(askedT); clearTimeout(going); } };
}
