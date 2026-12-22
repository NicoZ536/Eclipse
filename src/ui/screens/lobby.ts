import type { LobbyPlayer, NetStatus } from '../../contracts/app';
import type { Ui, View } from '../core/ctx';
import { h, redraw, type Child } from '../core/dom';
import { btn, iconBtn, rule } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { Classes } from '../../sim/registry';

export const NET_TEXT: Record<NetStatus, string> = {
  offline: 'Nicht verbunden', opening: 'Raum wird geöffnet …', waiting: 'Warte auf deinen Mitspieler', connecting: 'Verbindung wird aufgebaut …', connected: 'Verbunden', reconnecting: 'Verbindung unterbrochen – neuer Versuch …', failed: 'Verbindung fehlgeschlagen',
};
export const netTone = (s: NetStatus) => (s === 'connected' ? 'good' : s === 'failed' ? 'bad' : s === 'offline' ? '' : 'wait');
/** Einladungscode aus Link, Leerzeichen und Kleinschreibung herauslösen. */
export const cleanCode = (t: string) => { const m = /(?:[?#&](?:koop|join|code|raum)=)([\w-]+)/i.exec(t); return (m ? m[1]! : t).trim().replace(/\s+/g, '').toUpperCase(); };

export function lobbyScreen(ui: Ui): View {
  const { app } = ui, el = h('div.screen.lobby'); let mode: 'pick' | 'manual' = 'pick';
  const code = h<HTMLInputElement>('input.field.code', { type: 'text', placeholder: 'CODE', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Einladungscode', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') join(); } });
  const paste = h<HTMLTextAreaElement>('textarea.field', { rows: 4, placeholder: 'Text deines Mitspielers hier einfügen', 'aria-label': 'Verbindungstext', spellcheck: 'false' });
  const join = () => { const c = cleanCode(code.value); if (c.length < 3) return ui.toast('Gib den Code deines Mitspielers ein.', 'bad'); app.joinCoop(c); };
  const leave = () => { if (app.lobby.status === 'offline') { if (mode === 'manual') { mode = 'pick'; return draw(); } return app.go('title'); } app.leaveCoop(); mode = 'pick'; draw(); };
  const seat = (p: LobbyPlayer | undefined, local: boolean) => p
    ? h('div.seat', { style: `--c:${Classes.get(p.classId).color}`, class: p.connected || p.local ? '' : 'lost' }, h('span.crest', engraved(p.classId)), h('div', h('b', p.name), h('small', `${Classes.get(p.classId).name} · Stufe ${p.level}${p.host ? ' · Gastgeber' : ''}`)), h('span.seat-state', { class: p.ready ? 'good' : 'dim' }, !p.connected && !p.local ? 'Getrennt' : p.ready ? 'Bereit' : 'Rüstet sich'))
    : h('div.seat.free', h('span.crest', icon('person')), h('div', h('b', local ? 'Du' : 'Freier Platz'), h('small', local ? '' : 'Lade jemanden ans Feuer ein')));
  const share = () => { const l = app.lobby; const data = { title: 'ROGUE DUO – ECLIPSE', text: `Komm ans Feuer. Code: ${l.code}`, url: l.link }; if (navigator.share && l.link) navigator.share(data).catch(() => {}); else void ui.copy(l.link || l.code, 'Einladung kopiert'); };
  const copyBlock = (title: string, text: string) => { const t = h<HTMLTextAreaElement>('textarea.field', { rows: 4, readonly: true, 'aria-label': title }); t.value = text; return h('div.manual-step', h('h3', title), text ? t : h('p.dim', 'Wird erstellt …'), text ? btn(ui, 'Kopieren', () => void ui.copy(text, 'Verbindungstext kopiert'), { icon: 'copy', tone: 'quiet' }) : null); };

  const pick = (): Child => [
    h('div.lobby-cards',
      h('section.card', icon('campfire'), h('h2', 'Feuer entfachen'), h('p.dim', 'Du führst die Reise an. Dein Mitspieler betritt deine Zuflucht.'), btn(ui, 'Raum öffnen', () => app.hostCoop(), { tone: 'primary' })),
      h('section.card', icon('duo'), h('h2', 'Einem Feuer folgen'), h('p.dim', 'Gib den Code ein, den du erhalten hast.'), h('div.code-row', code, btn(ui, 'Beitreten', join, { tone: 'primary' })))),
    h('p.lobby-foot', 'Kein Vermittlungsserver erreichbar? ', h('button.textlink', { type: 'button', onclick: () => { ui.click(); mode = 'manual'; draw(); } }, 'Direkt per Kopiertext verbinden'))];
  const manual = (): Child => h('div.lobby-cards',
    h('section.card', icon('campfire'), h('h2', 'Ich lade ein'), h('p.dim', 'Du erhältst einen Text, schickst ihn deinem Mitspieler und fügst dessen Antwort ein.'), btn(ui, 'Einladungstext erzeugen', () => { paste.value = ''; app.hostManual(); }, { tone: 'primary' })),
    h('section.card', icon('duo'), h('h2', 'Ich wurde eingeladen'), paste, btn(ui, 'Antwort erzeugen', () => { if (paste.value.trim().length < 20) return ui.toast('Füge zuerst den Einladungstext ein.', 'bad'); app.joinManual(paste.value.trim()); paste.value = ''; }, { tone: 'primary' })));
  const room = (): Child => {
    const l = app.lobby, me = l.players.find((p) => p.local), other = l.players.find((p) => !p.local), both = !!me && !!other?.connected, ready = both && l.players.every((p) => p.ready), wait = l.status !== 'connected' && l.manual;
    return h('div.room',
      wait ? (l.role === 'host'
        ? h('div.manual', copyBlock('1. Diesen Text senden', l.manual!.offer), h('div.manual-step', h('h3', '2. Antwort einfügen'), paste, btn(ui, 'Verbinden', () => { if (paste.value.trim()) app.acceptManual(paste.value.trim()); }, { tone: 'primary' })))
        : h('div.manual', copyBlock('Diesen Text zurücksenden', l.manual!.answer), h('p.dim', 'Sobald dein Mitspieler ihn einfügt, seid ihr verbunden.')))
        : l.role === 'host' && l.code ? h('div.invite', h('div.eyebrow', 'Einladungscode'), h('div.big-code', { 'aria-label': l.code.split('').join(' ') }, l.code), h('div.row', btn(ui, 'Teilen', share, { icon: 'share' }), btn(ui, 'Link kopieren', () => void ui.copy(l.link || l.code, 'Link kopiert'), { icon: 'link' }))) : null,
      h('div.seats', seat(me, true), h('div.seat-link', { class: netTone(l.status) }, icon('soulbind')), seat(other, false)),
      l.error ? h('p.bad.center', l.error) : null,
      h('div.actions', me ? btn(ui, me.ready ? 'Doch nicht bereit' : 'Bereit', () => app.setReady(!me.ready), { tone: me.ready ? undefined : 'primary', disabled: !both, icon: me.ready ? undefined : 'check' }) : null,
        l.role === 'host' ? btn(ui, 'Aufbrechen', () => app.enterHub(), { tone: 'primary', disabled: !ready, icon: 'flag' }) : h('p.dim', ready ? 'Der Gastgeber führt euch gleich ans Feuer.' : ''),
        l.status === 'failed' && l.role === 'host' ? btn(ui, 'Erneut versuchen', () => { app.leaveCoop(); app.hostCoop(); }, { icon: 'refresh' }) : null));
  };
  const draw = () => {
    const l = app.lobby, on = l.status !== 'offline';
    redraw(el, [h('header.screen-head', iconBtn(ui, 'back', on ? 'Raum verlassen' : 'Zurück', leave), h('h1', 'Koop'), h('div.net', { class: netTone(l.status) }, icon('signal'), h('span', NET_TEXT[l.status]), l.status === 'connected' && l.ping ? h('small', `${Math.round(l.ping)} ms`) : null)),
      h('div.lobby-body.scroll', { 'data-keep': 'lobby' }, on ? room() : [mode === 'manual' ? manual() : pick(), l.error ? h('p.bad.center', l.error) : null], on ? null : rule(),
        on ? null : h('p.lobby-foot.dim', 'Beute, Stufe und Geschichte gehören jedem selbst. Karte und Schwierigkeit bestimmt der Gastgeber.'))]);
  };
  if (app.invite) code.value = app.invite;
  ui.render.setBackdrop({ kind: 'title' }); draw(); return { el, update: draw, back: () => { leave(); return true; } };
}
