import type { LobbyPlayer, LobbyState, NetStatus } from '../../contracts/app';
import type { Ui, View } from '../core/ctx';
import { h, redraw, setText, type Child } from '../core/dom';
import { btn, iconBtn } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { Classes } from '../../sim/registry';
import { titleArt } from './title';

export const NET_TEXT: Record<NetStatus, string> = {
  offline: 'Nicht verbunden', opening: 'Raum wird geöffnet', waiting: 'Warte auf deinen Mitspieler', connecting: 'Verbindung wird aufgebaut', connected: 'Verbunden', reconnecting: 'Verbindung unterbrochen', failed: 'Keine Verbindung',
};
export const netTone = (s: NetStatus) => (s === 'connected' ? 'good' : s === 'failed' ? 'bad' : s === 'offline' ? '' : 'wait');
export const CODE_LENGTH = 6;
/** Löst den Einladungscode aus einem eingefügten Link, Text mit Leerzeichen oder Kleinschreibung heraus. */
export const cleanCode = (t: string) => { const m = /[?&#](?:koop|join|code|raum)=([\w-]+)/i.exec(t) ?? /\bcode:?\s+([a-z0-9]{6})\b/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH); };
/** Alles, was die Ansicht verändert; der Ping gehört nicht dazu und wird einzeln nachgeführt. */
export const lobbyKey = (l: LobbyState) => JSON.stringify([l.status, l.role, l.code, l.link, l.error, l.players, l.manual, l.note]);

export function lobbyScreen(ui: Ui): View {
  const { app } = ui, body = h('div.lobby-sheet'), el = h('div.screen.lobby', titleArt(), body), ping = h('small.tnum'); let mode: 'pick' | 'manual' = 'pick', drawn = '';
  const code = h<HTMLInputElement>('input.field.lobby-code', { type: 'text', placeholder: 'CODE', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Einladungscode oder Link', oninput: () => { if (code.value.length > CODE_LENGTH || /[^A-Z0-9]/.test(code.value)) code.value = cleanCode(code.value); }, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') join(); } });
  const paste = h<HTMLTextAreaElement>('textarea.field', { rows: 3, placeholder: 'Text deines Mitspielers hier einfügen', 'aria-label': 'Verbindungstext', spellcheck: 'false', autocapitalize: 'off' });
  const join = () => { const c = cleanCode(code.value); if (c.length !== CODE_LENGTH) { ui.audio.ui('error'); return ui.toast('Der Einladungscode hat sechs Zeichen.', 'bad'); } code.blur(); app.joinCoop(c); };
  const pasted = (min = 20) => { const t = paste.value.trim(); if (t.length >= min) { paste.value = ''; return t; } ui.audio.ui('error'); ui.toast('Füge zuerst den Text deines Mitspielers ein.', 'bad'); return null; };
  /** Raum schließen und zu Auswahl oder Kopiertext wechseln */
  const leaveTo = (m: typeof mode) => { mode = m; if (app.lobby.status !== 'offline' || app.lobby.role) app.leaveCoop(); drawn = ''; draw(); };
  const back = () => { if (app.lobby.status !== 'offline' || mode === 'manual') leaveTo('pick'); else app.go('title'); };
  const send = (text: string, url: string | undefined, done: string) => { if (typeof navigator.share === 'function') navigator.share({ title: 'ROGUE DUO – ECLIPSE', text, url }).catch(() => {}); else void ui.copy(url ? `${text} ${url}` : text, done); };

  const seat = (p: LobbyPlayer | undefined, own: boolean): Child => {
    if (!p) return h('div.lobby-seat.free', { class: own ? 'own' : '' }, h('span.crest', icon('person')), h('div', h('b', own ? 'Du' : 'Freier Platz'), h('small', own ? '' : 'Lade jemanden ans Feuer ein.')));
    const c = Classes.find(p.classId), gone = !p.connected && !p.local;
    return h('div.lobby-seat', { class: `${own ? 'own' : ''} ${gone ? 'lost' : p.ready ? 'ready' : ''}` }, h('span.crest', engraved(p.classId)), h('div', h('b', p.name), h('small', c?.name ?? ''), h('small', `Level ${p.level} · ${p.host ? 'Gastgeber' : 'Gast'}`)), h('span.lobby-state', { class: gone ? 'bad' : p.ready ? 'good' : 'dim' }, icon(gone ? 'warn' : p.ready ? 'check' : 'clock'), gone ? 'Getrennt' : p.ready ? 'Bereit' : 'Rüstet sich'));
  };

  // ---- Ansichten
  const pick = (): Child => [
    h('div.lobby-cards',
      h('section.lobby-card', engraved('campfire'), h('h2', 'Feuer entfachen'), h('p.dim', 'Du führst die Reise an. Dein Mitspieler betritt deine Zuflucht.'), btn(ui, 'Raum öffnen', () => app.hostCoop(), { tone: app.invite ? undefined : 'primary' })),
      h('section.lobby-card.join', { class: app.invite ? 'invited' : '' }, engraved('duo'), h('h2', app.invite ? 'Du bist eingeladen' : 'Einem Feuer folgen'), h('p.dim', app.invite ? 'Der Code aus deiner Einladung steht schon bereit.' : 'Gib den Code ein oder füge den Link ein.'), h('div.lobby-code-row', code, btn(ui, 'Beitreten', join, { tone: 'primary' })))),
    h('p.lobby-foot', 'Kein Vermittlungsserver erreichbar? ', h('button.lobby-textlink', { type: 'button', onclick: () => { ui.click(); leaveTo('manual'); } }, 'Direkt per Kopiertext verbinden')),
    h('p.lobby-foot.dim', 'Beute, Level und Geschichte gehören jedem selbst. Karte und Schwierigkeit bestimmt der Gastgeber.')];
  const manual = (): Child => h('div.lobby-cards',
    h('section.lobby-card', engraved('campfire'), h('h2', 'Ich lade ein'), h('p.dim', 'Schick deinem Mitspieler einen Text. Er antwortet mit einem zweiten, den du hier einfügst.'), btn(ui, 'Einladungstext erzeugen', () => { paste.value = ''; app.hostManual(); }, { tone: 'primary' })),
    h('section.lobby-card.join', engraved('duo'), h('h2', 'Ich wurde eingeladen'), paste, btn(ui, 'Antwort erzeugen', () => { const t = pasted(); if (t) app.joinManual(t); }, { tone: 'primary' })));
  /** Nach einer gescheiterten Verbindung per Kopiertext liegt beim Gastgeber schon ein neuer Einladungstext bereit; er darf nicht verloren gehen. */
  const failed = (l: LobbyState): Child => {
    const byText = !!l.manual, again = () => { const c = l.code; if (byText) { if (l.role === 'host') app.hostManual(); else leaveTo('manual'); } else if (l.role === 'host') app.hostCoop(); else if (c.length === CODE_LENGTH) app.joinCoop(c); else leaveTo('pick'); };
    if (byText && l.role === 'host' && l.manual!.offer) return h('div.lobby-room', h('p.bad.center', { role: 'alert' }, l.error ?? 'Die Verbindung kam nicht zustande.'), exchange(l), note(l), h('div.actions', btn(ui, 'Zurück', () => leaveTo('pick'), { tone: 'ghost' })));
    return h('div.lobby-lost', engraved('eclipse'), h('h2', 'Der Weg verliert sich'), h('p', l.error ?? 'Die Verbindung kam nicht zustande.'), h('div.actions',
      btn(ui, byText && l.role !== 'host' ? 'Neuen Text einfügen' : 'Erneut versuchen', again, { icon: 'refresh', tone: 'primary' }), byText ? null : btn(ui, 'Per Kopiertext verbinden', () => leaveTo('manual'), { icon: 'copy' }), btn(ui, 'Zurück', () => leaveTo('pick'), { tone: 'ghost' })));
  };
  const textBlock = (title: string, text: string): Child => { const t = h<HTMLTextAreaElement>('textarea.field', { rows: 3, readonly: true, 'aria-label': title, onfocus: () => t.select() }); t.value = text; return h('div.lobby-step', h('h3', title), text ? t : h('p.dim', 'Wird erstellt …'), text ? h('div.row', btn(ui, 'Kopieren', () => void ui.copy(text, 'Verbindungstext kopiert.'), { icon: 'copy', tone: 'primary' }), typeof navigator.share === 'function' ? btn(ui, 'Teilen', () => send(text, undefined, ''), { icon: 'share' }) : null) : null); };
  const exchange = (l: LobbyState): Child => l.role === 'host'
    ? h('div.lobby-manual', textBlock('1. Diesen Text senden', l.manual!.offer), h('div.lobby-step', h('h3', '2. Antwort einfügen'), paste, btn(ui, 'Verbinden', () => { const t = pasted(); if (t) app.acceptManual(t); }, { tone: l.manual!.offer ? 'primary' : undefined, disabled: !l.manual!.offer })))
    : h('div.lobby-manual.single', textBlock('Diesen Text zurücksenden', l.manual!.answer), h('p.dim', 'Sobald dein Mitspieler ihn einfügt, seid ihr verbunden. Lass dieses Fenster so lange offen.'));
  const invite = (l: LobbyState): Child => l.code ? h('div.lobby-invite', h('div', h('small', 'Einladungscode'), h('div.lobby-big', { 'aria-label': l.code.split('').join(' ') }, l.code)), h('div.row', btn(ui, 'Einladung teilen', () => send(`Komm ans Feuer. Code: ${l.code}`, l.link || undefined, 'Einladung kopiert.'), { icon: 'share', tone: 'primary' }), btn(ui, 'Link kopieren', () => void ui.copy(l.link || l.code, 'Link kopiert.'), { icon: 'link' }))) : null;
  const note = (l: LobbyState): Child => (l.note ? h('p.dim.center', { role: 'status' }, l.note) : null);
  const room = (l: LobbyState): Child => {
    const me = l.players.find((p) => p.local), other = l.players.find((p) => !p.local), both = !!me && !!other?.connected, ready = both && l.players.every((p) => p.ready), linked = l.status === 'connected' || l.status === 'reconnecting';
    // Sind beide bereit, bricht der Raum von selbst auf. Den Knopf braucht es nur, wenn das Duo nach einer Unterbrechung schon bereit zurückkehrt.
    const hint = l.status === 'reconnecting' ? (l.manual ? 'Per Kopiertext lässt sich eine verlorene Verbindung nicht erneuern. Kehrt sie nicht zurück, öffnet einen neuen Raum.' : 'Das Spiel sucht den Weg von selbst. Der Platz bleibt eine Minute lang frei.')
      : !both ? '' : ready ? (l.role === 'host' ? '' : 'Gleich sitzt ihr am Feuer deines Gastgebers.') : me!.ready ? `Warte auf ${other!.name}. Dann geht es von selbst weiter.` : 'Seid ihr beide bereit, geht es von selbst weiter.';
    return h('div.lobby-room', linked ? null : l.manual ? exchange(l) : l.role === 'host' ? invite(l) : null,
      h('div.lobby-seats', seat(me, true), h('div.lobby-link', { class: netTone(l.status) }, icon('soulbind')), seat(other, false)),
      l.error ? h('p.bad.center', { role: 'alert' }, l.error) : null, note(l),
      l.status === 'connected' ? h('div.actions', me ? btn(ui, me.ready ? 'Doch nicht bereit' : 'Bereit', () => app.setReady(!me.ready), { tone: me.ready ? undefined : 'primary', disabled: !both, icon: me.ready ? undefined : 'check', fk: 'ready' }) : null,
        ready && l.role === 'host' ? btn(ui, 'Ans Feuer', () => app.enterHub(), { tone: 'primary', icon: 'campfire' }) : null) : null,
      hint ? h('p.dim.center', hint) : null,
      l.role === 'host' && l.status !== 'opening' ? h('p.lobby-note', icon('eye'), h('span', 'Du trägst die Welt für euch beide: Lass diese Seite im Vordergrund und den Bildschirm an.')) : null);
  };
  const draw = () => {
    const l = app.lobby, on = l.status !== 'offline', key = lobbyKey(l) + mode; setText(ping, l.status === 'connected' && l.ping ? `${Math.round(l.ping)} ms` : ''); if (key === drawn) return; drawn = key;
    const typing = document.activeElement === paste ? paste : document.activeElement === code ? code : null;
    redraw(body, [h('header.screen-head', iconBtn(ui, 'back', on ? 'Raum verlassen' : 'Zurück', back), h('h1', mode === 'manual' && !on ? 'Koop per Kopiertext' : 'Koop'), on ? h('div.lobby-net', { class: netTone(l.status), role: 'status' }, icon('signal'), h('span', NET_TEXT[l.status]), ping) : null),
      h('div.lobby-body.scroll', { 'data-keep': 'lobby' }, l.status === 'failed' ? failed(l) : on ? room(l) : [mode === 'manual' ? manual() : pick(), l.error ? h('p.bad.center', { role: 'alert' }, l.error) : null])]);
    typing?.focus({ preventScroll: true });
  };
  if (app.invite) code.value = cleanCode(app.invite);
  ui.render.setBackdrop({ kind: 'title' }); draw(); return { el, update: draw, back: () => { back(); return true; } };
}
