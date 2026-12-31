/**
 * Fenster „Freunde“: oben, was auf dich wartet, dann deine Gruppe, dann die Freunde. Ein Tipp auf die Taste im Spiel, ein Tipp auf „Einladen“.
 */
import { SOCIAL, type Friend, type PartyMember, type PlayerCard } from '../../contracts/social';
import type { Ui, View } from '../core/ctx';
import { h, redraw, type Child } from '../core/dom';
import { mateColor } from '../core/party';
import { btn, frame, iconBtn } from '../core/widgets';
import { icon } from '../icons/icon';
import { heroLine, inviteText, presentFriends, secondsLeft, serverNow, signedIn, sortFriends } from './logic';
import { accept, comeAlong } from './accept';
import { className, crest, gateView, linkLine, nameTag, onShift, socialKey, offerButton, runButton, seenAs, type Presence } from './parts';
import { placeText, regionName, whereText } from './words';
import { cleanName, nameProblem } from '../account/logic';

/** Link für alle, die noch keine Freunde sind: teilen, wo das Gerät es kann, sonst kopieren. */
export async function shareLink(ui: Ui) {
  const none = () => { ui.audio.ui('error'); ui.toast('Gerade gibt es keinen Link. Versuche es gleich noch einmal.', 'bad'); }, link = ui.app.social.inviteLink();
  if (typeof navigator.share === 'function' && ui.input.touch) { const url = await link; if (!url) return none(); try { return await navigator.share({ title: 'Rogue Duo – Eclipse', text: 'Komm mit, ich spiele gerade!', url }); } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const url = link.then((u) => { if (!u) throw new Error('kein Link'); return u; }); await ui.copy(url, 'Link kopiert. Er gilt eine Stunde.').catch(none);
}

export function friendsPanel(ui: Ui): View {
  const { app } = ui, host = h('div.soc-main'), tail = h('div.soc-tail'), scroll = h('div.soc-scroll.scroll', { 'data-keep': 'friends' }, host), s = app.social;
  // Das Eingabefeld bleibt stehen, während sich ringsum alles ändert: Sonst schlösse sich beim Tippen die Tastatur.
  const field = h<HTMLInputElement>('input.field', { type: 'text', maxlength: 16, placeholder: 'Name deines Freundes', 'aria-label': 'Name des Freundes', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send', name: 'freund' }), note = h('p.soc-note', { role: 'status' });
  const send = () => { const name = cleanName(field.value), bad = !name ? 'Trag zuerst einen Namen ein.' : nameProblem(name); if (bad) { ui.audio.ui('error'); note.textContent = bad; return field.focus(); } note.textContent = ''; asked = name; s.addFriend({ name }); };
  let asked = '';
  const form = h('form.soc-add', { onsubmit: (e: Event) => { e.preventDefault(); ui.click(); send(); } }, field, h('button.btn', { type: 'submit', 'data-fk': 'soc-add' }, h('span', 'Anfragen')));
  const add = h('section.soc-part', h('h3', 'Freund hinzufügen'), form, note, h('div.soc-share', h('p', 'Oder schick einen Link. Wer ihn öffnet, ist gleich in deiner Gruppe.'), btn(ui, 'Link verschicken', () => void shareLink(ui), { icon: 'share', fk: 'soc-link' })));

  const title = (text: string, count?: Child, act?: Child) => h('h3', text, count ? h('small', count) : null, act);
  /** Bei langer Liste liegt das Namensfeld weit unten: Dieser Knopf führt hin. */
  const toAdd = () => h('button.soc-more', { type: 'button', 'aria-label': 'Freund hinzufügen', 'data-fk': 'to-add', onclick: () => { ui.click(); add.scrollIntoView({ block: 'center' }); field.focus({ preventScroll: true }); } }, icon('plus'), 'Hinzufügen');
  const face = (c: PlayerCard, sub: string, o: { color?: string; seen?: Presence; plain?: boolean } = {}) => {
    const inner = [crest(c, { color: o.color, seen: o.seen }), h('span.soc-who', nameTag(c.name, o.color), h('small', sub))];
    return o.plain ? h('div.soc-face', inner) : h('button.soc-face', { type: 'button', 'data-fk': `who-${c.id}`, 'aria-label': `${c.name}. ${sub}. Auswahl öffnen`, onclick: () => { ui.click(); ui.open('person', c.id); } }, inner);
  };
  const now = () => serverNow(s);

  const invites = (): Child => s.invites.map((i) => { const t = inviteText(i), left = secondsLeft(i.until, now()); return left <= 0 ? null : h('div.soc-row.call', crest(i.from, { color: 'var(--gold)' }), h('span.soc-who', h('b', t.title), h('small', i.region ? placeText(i.region, i.difficulty) : t.sub, h('i.soc-left', { 'data-until': i.until }, ` noch ${left}\u00a0s`))), h('span.soc-acts', btn(ui, 'Annehmen', () => void accept(ui, i), { tone: 'primary', cls: 'soc-act', fk: `yes-${i.id}` }), iconBtn(ui, 'close', `Einladung von ${i.from.name} ablehnen`, () => s.answerInvite(i.id, false)))); });
  const embark = (): Child => { const e = s.embark; if (!e || e.until <= now()) return null; return h('div.soc-row.call', h('span.soc-crest', { style: '--c:var(--gold)' }, icon('portal')), h('span.soc-who', h('b', `${e.name} bricht auf`), h('small', placeText(e.region, e.difficulty, e.quest), h('i.soc-left', { 'data-until': e.until }, ` noch ${secondsLeft(e.until, now())}\u00a0s`))), h('span.soc-acts', btn(ui, 'Mitkommen', () => void comeAlong(ui, e), { tone: 'primary', cls: 'soc-act', fk: 'embark-yes' }), iconBtn(ui, 'close', 'Diesmal nicht', () => s.answerEmbark(false)))); };

  const memberRow = (m: PartyMember): HTMLElement => {
    const p = s.party!, own = m.id === p.you, color = mateColor(p, m.id), sub = own ? heroLine(m, className) : !m.online ? 'Getrennt, der Platz bleibt frei' : m.joining ? 'Kommt gleich dazu' : `${heroLine(m, className)}${m.where === 'run' && m.region ? ` · ${regionName(m.region)}` : ''}`;
    const known = s.state.friends.find((f) => f.id === m.id);
    return h('div.soc-row.mate', { class: own ? 'own' : m.online ? '' : 'gone' }, own ? face({ ...m, name: `${m.name} (du)` }, sub, { color, plain: true }) : face(m, sub, { color, seen: m.online ? 'here' : 'gone' }), own ? null : h('span.soc-acts', known ? talk(known) : null));
  };
  const party = (): Child => {
    const p = s.party, open = p?.invited.filter((i) => i.until > now()) ?? []; if (!p || (p.members.length < 2 && !open.length)) return null; const run = p.run;
    return h('section.soc-part.crew', title('Deine Gruppe', `${p.members.length} von ${SOCIAL.partySize}`), [...p.members].sort((a, b) => Number(b.id === p.you) - Number(a.id === p.you) || a.slot - b.slot).map(memberRow),
      open.map((i) => h('div.soc-row.mate.open', h('span.soc-crest', icon('person')), h('span.soc-who', nameTag(i.name), h('small', 'Eingeladen', h('i.soc-left', { 'data-until': i.until }, ` noch ${secondsLeft(i.until, now())}\u00a0s`))))),
      h('div.soc-crewacts', run && !p.members.find((m) => m.id === p.you)?.inRun ? h('span.soc-run', h('small', `${run.quest ? placeText(run.region, run.difficulty, run.quest) : regionName(run.region)}${run.door === 'quiet' ? '. Es geht hinein, sobald dort Ruhe ist.' : ''}`), runButton(ui)) : null, p.members.length > 1 ? btn(ui, 'Gruppe verlassen', () => void ui.confirm({ title: 'Gruppe verlassen?', text: 'Deine Freunde bleiben deine Freunde. Ihr könnt euch jederzeit wieder einladen.', yes: 'Verlassen' }).then((ok) => { if (ok) s.leaveParty(); }), { tone: 'quiet', fk: 'soc-leave' }) : null));
  };
  const requests = (): Child => (s.state.incoming.length ? h('section.soc-part', title('Anfragen an dich'), s.state.incoming.map((c) => h('div.soc-row', face(c, heroLine(c, className) || 'Möchte dein Freund sein', { plain: true }), h('span.soc-acts', btn(ui, 'Annehmen', () => { s.answerFriend(c.id, true); ui.audio.ui('success'); }, { cls: 'soc-act', tone: 'primary', fk: `ask-${c.id}`, title: `Anfrage von ${c.name} annehmen` }), iconBtn(ui, 'close', `Anfrage von ${c.name} ablehnen`, () => s.answerFriend(c.id, false)))))) : null);
  const talk = (f: Friend) => h('button.icon-btn.soc-talk', { type: 'button', title: `${f.name} schreiben`, 'aria-label': f.unread ? `${f.name} schreiben, ${f.unread} ungelesen` : `${f.name} schreiben`, 'data-fk': `talk-${f.id}`, onclick: () => { ui.click(); ui.open('chat', `friend:${f.id}`); } }, icon('chat'), f.unread ? h('b.badge', f.unread > 99 ? '99' : f.unread) : null);
  const friends = (): Child => {
    const list = sortFriends(s.state.friends), all = s.state.friends; if (!all.length) return h('section.soc-part', title('Freunde'), h('p.soc-none', icon('duo'), 'Noch ist hier niemand. Trag unten einen Namen ein oder verschick einen Link.'));
    return h('section.soc-part', title('Freunde', list.length ? `${presentFriends(list)} von ${list.length} da` : null, all.length > 5 ? toAdd() : null), list.length ? list.map((f) => h('div.soc-row', { class: seenAs(f) }, face(f, whereText(f, Date.now()), { seen: seenAs(f) }), h('span.soc-acts', talk(f), offerButton(ui, f)))) : h('p.soc-none', 'Alle deine Freunde sind schon in der Gruppe.'));
  };
  const rest = (): Child => { const { outgoing, blocked } = s.state; return [
    outgoing.length ? h('section.soc-part', title('Von dir angefragt'), outgoing.map((c) => h('div.soc-row', face(c, 'Wartet auf Antwort', { plain: true }), h('span.soc-acts', btn(ui, 'Zurückziehen', () => s.cancelRequest(c.id), { tone: 'quiet', cls: 'soc-act', fk: `cancel-${c.id}` }))))) : null,
    blocked.length ? h('details.soc-part.soc-blocked', { open: more }, h('summary', { onclick: () => { more = !more; ui.click(); } }, `Blockiert (${blocked.length})`), blocked.map((b) => h('div.soc-row', face({ ...b, hero: null }, 'Kann dich weder einladen noch dir schreiben', { plain: true }), h('span.soc-acts', btn(ui, 'Freigeben', () => s.block(b.id, false), { tone: 'quiet', cls: 'soc-act', fk: `free-${b.id}` }))))) : null]; };
  let more = false, gated: boolean | null = null; /** Fragen, die schon oben stehen */ let calls = '';

  const draw = () => {
    const gate = gateView(ui, 'Mit einem Konto spielt ihr zusammen und schreibt euch, auf jedem Gerät.'); if (gate) { gated = true; scroll.classList.add('gated'); add.remove(); tail.remove(); return redraw(host, [gate]); }
    if (gated !== false) { gated = false; scroll.classList.remove('gated'); scroll.append(add, tail); }
    redraw(host, [linkLine(ui), h('div', { role: 'status', 'aria-live': 'polite' }, invites(), embark()), party(), requests(), friends()]); redraw(tail, [rest()]); const calling = [...s.invites.map((i) => i.id), s.embark?.until ?? ''].join(); if (calling !== calls && calling.length >= calls.length) scroll.scrollTop = 0; calls = calling; /* eine neue Frage steht ganz oben */ add.toggleAttribute('inert', !signedIn(s.status));
    if (asked && s.state.outgoing.some((c) => c.name.toLowerCase() === asked.toLowerCase())) { ui.toast(`Anfrage an ${asked} ist unterwegs.`, 'good'); asked = ''; field.value = ''; }
  };
  const off = [onShift(s, () => socialKey(s), draw), s.on('sorry', (e) => { if (e.re === 'friend' || e.re === 'addFriend') { asked = ''; note.textContent = e.message; } })]; draw();
  let t = 0; const tick = () => { let over = false; for (const e of host.querySelectorAll<HTMLElement>('.soc-left')) { const left = secondsLeft(+e.dataset.until!, now()); e.textContent = ` noch ${left}\u00a0s`; over ||= left <= 0; } if (over) draw(); };
  const el = frame(ui, { title: 'Freunde', icon: 'duo', cls: 'narrow soc-window soc-friends' }, scroll);
  return { el, update: draw, frame: (dt) => { if ((t += dt) > 0.5) { t = 0; tick(); } }, dispose: () => { for (const f of off) f(); } };
}
