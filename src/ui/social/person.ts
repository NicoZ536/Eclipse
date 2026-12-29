/** Kleine Auswahl zu einem Spieler: einladen, Freund werden, winken, schreiben; darunter Ruhe vor ihm. Melden fragt nach dem Grund. */
import type { PlayerCard } from '../../contracts/social';
import type { Ui, View } from '../core/ctx';
import { h, redraw, type Child } from '../core/dom';
import { iconBtn } from '../core/widgets';
import { icon } from '../icons/icon';
import { heroLine, offerFor, quickChannel, serverNow, inMission } from './logic';
import { className, crest, nameColor, onShift, seenAs } from './parts';
import { REPORT, whereText } from './words';

export interface Person extends PlayerCard { friend: boolean; here: boolean }
/** Alles, was über jemanden bekannt ist, gleich woher */
export function findPerson(ui: Ui, id: string): Person | null {
  const s = ui.app.social, v = s.visitors.find((x) => x.id === id), f = s.state.friends.find((x) => x.id === id), m = s.party?.members.find((x) => x.id === id), c = v ?? m ?? f ?? s.state.incoming.find((x) => x.id === id) ?? s.state.outgoing.find((x) => x.id === id);
  return c ? { id: c.id, name: c.name, hero: c.hero, friend: !!f, here: !!v || !!m?.inRun } : null;
}
export function personPanel(ui: Ui, id = ''): View {
  const { app } = ui, s = app.social, el = h('section.window.fit.soc-person', { role: 'dialog', 'aria-modal': 'true' }); let page: 'menu' | 'report' = 'menu', known = findPerson(ui, id);
  const row = (glyph: string, label: string, fn: () => void, o: { sub?: string; tone?: 'main' | 'calm'; off?: boolean; fk?: string } = {}) => h('button.soc-item', { type: 'button', class: o.tone, disabled: o.off, 'data-fk': o.fk ?? label, onclick: () => { ui.click(); fn(); } }, icon(glyph), h('span', h('b', label), o.sub ? h('small', o.sub) : null));
  const done = (text: string, tone: 'info' | 'good' = 'info') => { ui.toast(text, tone); ui.close(); };
  const menu = (p: Person): Child => {
    const offer = offerFor({ id, where: s.state.friends.find((f) => f.id === id)?.where, inParty: false }, s.party, serverNow(s)), mate = s.party?.members.some((m) => m.id === id), asked = s.state.outgoing.some((c) => c.id === id), asks = s.state.incoming.some((c) => c.id === id), muted = s.muted.has(id), lead = mate && s.party!.lead === s.party!.you;
    return [
      mate ? null : offer.kind === 'invite' ? row('duo', 'Zum Mitspielen einladen', () => { s.invite(id); ui.close(); }, { tone: 'main', fk: 'invite' }) : row('duo', offer.kind === 'sent' ? 'Ist eingeladen' : offer.kind === 'none' && offer.why ? offer.why : 'Gerade nicht da', () => {}, { off: true, fk: 'invite' }),
      p.friend ? null : asks ? row('heart', 'Freundschaft annehmen', () => { s.answerFriend(id, true); done(`${p.name} ist jetzt dein Freund.`, 'good'); }) : row('heart', asked ? 'Freundschaft angefragt' : 'Als Freund hinzufügen', () => { s.addFriend({ id }); done(`Anfrage an ${p.name} ist unterwegs.`, 'good'); }, { off: asked, fk: 'add' }),
      p.here ? row('hand', 'Winken', () => { s.quick('hello', quickChannel(s, inMission(app.session))); ui.close(); }) : null,
      p.friend ? row('chat', 'Schreiben', () => ui.open('chat', `friend:${id}`)) : p.here ? row('chat', 'Schreiben', () => ui.open('chat', `near:${p.name}`), { sub: 'Alle in der Nähe lesen mit' }) : null,
      h('div.soc-quiet', row('hush', muted ? 'Wieder hören' : 'Stummschalten', () => { s.mute(id, !muted); done(muted ? `Du hörst ${p.name} wieder.` : `Du siehst nichts mehr von ${p.name}.`); }, { tone: 'calm' }),
        row('lock', 'Blockieren', () => void ui.confirm({ title: `${p.name} blockieren?`, text: 'Ihr seht und hört einander nicht mehr, könnt euch nicht einladen und nicht schreiben. Das lässt sich im Fenster „Freunde“ wieder aufheben.', yes: 'Blockieren', danger: true }).then((ok) => { if (ok) { s.block(id, true); done(`${p.name} ist blockiert.`); } }), { tone: 'calm' }),
        row('flag', 'Melden', () => { page = 'report'; draw(); }, { tone: 'calm' }),
        lead ? row('door', 'Aus der Gruppe entfernen', () => void ui.confirm({ title: `${p.name} entfernen?`, text: `${p.name} verlässt damit eure Gruppe.`, yes: 'Entfernen', danger: true }).then((ok) => { if (ok) { s.removeMember(id); ui.close(); } }), { tone: 'calm' }) : null,
        p.friend ? row('close', 'Freundschaft beenden', () => void ui.confirm({ title: `Freundschaft mit ${p.name} beenden?`, text: 'Auch eure Unterhaltung verschwindet.', yes: 'Beenden', danger: true }).then((ok) => { if (ok) { s.removeFriend(id); ui.close(); } }), { tone: 'calm' }) : null)];
  };
  const report = (p: Person): Child => [h('p.soc-hint', `Was stört dich an ${p.name}? Die letzten Nachrichten gehen mit, damit wir nachsehen können.`), REPORT.map((r) => row('flag', r.label, () => { s.report(id, r.id); done('Danke. Wir sehen uns das an.', 'good'); }, { tone: 'calm', fk: r.id }))];
  const draw = () => {
    known = findPerson(ui, id) ?? known; const p = known; if (!p) return void queueMicrotask(() => { if (ui.panel === 'person') ui.close(); }); el.setAttribute('aria-label', p.name); const f = s.state.friends.find((x) => x.id === id);
    redraw(el, [h('header.soc-head', page === 'report' ? iconBtn(ui, 'back', 'Zurück', () => { page = 'menu'; draw(); }) : crest(p, { color: nameColor(ui, id), seen: f ? seenAs(f) : undefined }), h('span.soc-who', h('h2', page === 'report' ? 'Melden' : p.name), page === 'report' ? null : h('small', heroLine(p, className) || (f ? whereText(f, Date.now()) : '')), page === 'menu' && f && p.hero ? h('small', whereText(f, Date.now())) : null), iconBtn(ui, 'close', 'Schließen', () => ui.close(), '', null)), h('div.soc-items.scroll', { 'data-keep': 'items' }, page === 'report' ? report(p) : menu(p))]);
  };
  const off = onShift(s, () => JSON.stringify([s.state, s.party, [...s.muted], findPerson(ui, id)]), draw); draw(); return { el, update: draw, dispose: off, back: () => { if (page === 'menu') return false; page = 'menu'; draw(); return true; } };
}
