/**
 * Unterhaltung: Umgebung, Gruppe und je Freund ein eigener Verlauf. Am PC eine Tafel unten links, die Welt bleibt zu sehen; am Telefon füllt sie, was die
 * Bildschirmtastatur übrig lässt. Fremder Text kommt nur als Textknoten ins Dokument.
 */
import { viewH } from '../../input/viewport';
import { SOCIAL, type ChatChannel, type ChatLine } from '../../contracts/social';
import type { Ui, View } from '../core/ctx';
import { h, redraw, type Child } from '../core/dom';
import { btn, iconBtn } from '../core/widgets';
import { icon } from '../icons/icon';
import { CHANNEL, chatOn, cleanText, inMission, isMine, showsLine, startChannel, talks } from './logic';
import { crest, gateView, linkLine, nameColor, nameTag, onShift, seenAs, socialKey } from './parts';
import { QUICK, QUICK_PAGES, clockText, whereText } from './words';

/** zuletzt gewählter Kanal, gilt bis zum Neuladen */ let lastChannel: ChatChannel | null = null;
/** Ungesendetes überlebt das Schließen, je Unterhaltung */ const drafts = new Map<string, string>();
const keyOf = (ch: ChatChannel, peer: string) => (ch === 'friend' ? `friend:${peer}` : ch);
/** So viele Zeichen vor der Grenze erscheint die Restzahl */ const WARN = 40;

export function chatPanel(ui: Ui, arg = ''): View {
  const { app } = ui, s = app.social, account = () => app.account.state.name; const [first = '', rest = ''] = arg.split(/:(.*)/s);
  let ch: ChatChannel = first === 'near' || first === 'party' || first === 'friend' ? first : startChannel(s, lastChannel), peer = ch === 'friend' ? rest : '', tray = false, drawn = '', stick = ch !== 'friend' || !!peer, sent: { key: string; text: string } | null = null;
  const body = h('div.soc-log.scroll', { role: 'log', 'aria-live': 'polite', 'aria-label': 'Verlauf', tabindex: '0' }), head = h('header.soc-chathead'), quick = h('div.soc-tray'), hint = h('p.soc-note', { role: 'status' }), count = h('span.soc-count.tnum', { 'aria-hidden': 'true' });
  const field = h<HTMLInputElement>('input.field', { type: 'text', maxlength: SOCIAL.chatLength, 'aria-label': 'Nachricht', autocomplete: 'off', enterkeyhint: 'send', 'data-autofocus': '', name: 'nachricht', onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' && (e.repeat || e.isComposing)) e.preventDefault(); /* die Taste, die das Fenster öffnete, liegt noch */ }, oninput: () => { drafts.set(keyOf(ch, peer), field.value); measure(); } });
  const measure = () => { const left = SOCIAL.chatLength - field.value.length; count.textContent = left <= WARN ? String(left) : ''; };
  const trayBtn = iconBtn(ui, 'hand', 'Schnellnachrichten', () => { tray = !tray; drawTray(); }), post = h('button.icon-btn.soc-send', { type: 'submit', title: 'Senden', 'aria-label': 'Senden' }, icon('arrow'));
  // Der Knopf darf dem Feld den Fokus nicht nehmen: Auf dem Telefon führe die Tastatur sonst nach jeder Zeile zu.
  post.addEventListener('pointerdown', (e) => e.preventDefault());
  const form = h('form.soc-write', { onsubmit: (e: Event) => { e.preventDefault(); submit(); } }, trayBtn, h('div.soc-field', field, count), post), foot = h('div.soc-foot', hint, quick, form);
  const el = h('section.soc-chat', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Unterhaltung' }, head, body, foot);

  const submit = () => {
    const text = cleanText(field.value); if (!text) { if (ui.input.device !== 'touch') ui.close(); return; }
    sent = { key: keyOf(ch, peer), text }; hint.textContent = ''; field.value = ''; drafts.delete(keyOf(ch, peer)); measure(); stick = true; s.say(ch, text, ch === 'friend' ? peer : undefined);
  };
  const go = (to: ChatChannel, who = '') => { ch = to; peer = who; lastChannel = to; tray = false; stick = to !== 'friend' || !!who; body.scrollTop = 0; drawn = ''; hint.textContent = ''; field.value = drafts.get(keyOf(ch, peer)) ?? ''; measure(); if (ch === 'friend' && peer) s.history(peer); read(); draw(); if (ui.input.device !== 'touch') field.focus(); };
  const unreadHere = () => (ch === 'friend' ? (s.state.friends.find((f) => f.id === peer)?.unread ?? 0) > 0 : s.unread[ch] > 0);
  let reading = false; const read = () => { if (reading || (ch === 'friend' && !peer) || !unreadHere() || document.hidden) return; reading = true; try { s.markRead(ch, peer || undefined); } finally { reading = false; } };

  const drawTray = () => {
    quick.hidden = !tray; trayBtn.setAttribute('aria-expanded', String(tray)); trayBtn.hidden = ch === 'friend'; if (!tray || quick.childElementCount) return;
    quick.append(...QUICK_PAGES.flat().map((id) => h('button.soc-quick', { type: 'button', 'data-fk': `q-${id}`, onclick: () => { ui.audio.ui('ui_quick'); if (ch !== 'friend') s.quick(id, ch); tray = false; stick = true; drawTray(); } }, icon(QUICK[id].icon), h('span', QUICK[id].short))));
  };
  const channels = (): Child => (['near', 'party', 'friend'] as const).map((id) => { const n = id === 'friend' ? s.unread.friends : s.unread[id]; return h('button.tab', { type: 'button', role: 'tab', 'aria-selected': String(ch === id), 'data-fk': `ch-${id}`, onclick: () => { ui.audio.ui('ui_tab'); go(id); } }, h('span', CHANNEL[id].label), n && ch !== id ? h('b.badge', { 'aria-label': `${n} ungelesen` }, n > 99 ? '99' : n) : null); });
  const drawHead = () => {
    const f = ch === 'friend' && peer ? s.state.friends.find((x) => x.id === peer) : null;
    redraw(head, f ? [iconBtn(ui, 'back', 'Alle Unterhaltungen', () => go('friend')), h('button.soc-face', { type: 'button', 'data-fk': 'peer', 'aria-label': `${f.name}, Auswahl öffnen`, onclick: () => { ui.click(); ui.open('person', f.id); } }, crest(f, { seen: seenAs(f) }), h('span.soc-who', nameTag(f.name), h('small', whereText(f, Date.now())))), iconBtn(ui, 'close', 'Schließen', () => ui.close(), '', null)]
      : [h('nav.tabs', { role: 'tablist', 'aria-label': 'Kanäle' }, channels()), iconBtn(ui, 'close', 'Schließen', () => ui.close(), '', null)]);
  };
  /** Zeilen desselben Absenders kurz nacheinander stehen unter einem Namen. */
  const bubbles = (list: readonly ChatLine[]): Child => {
    let last: ChatLine | null = null; const now = Date.now();
    return list.map((l) => { const own = isMine(l, s.party, account()), same = !!last && last.from.id === l.from.id && l.at - last.at < 180_000; last = l; const color = own ? undefined : nameColor(ui, l.from.id);
      return h('div.soc-line', { class: `${own ? 'own' : ''}${same ? ' same' : ''}`, style: color ? `--c:${color}` : undefined }, same ? null : h('header', own ? h('b', 'Du') : h('button', { type: 'button', 'aria-label': `${l.from.name}, Auswahl öffnen`, onclick: () => { ui.click(); ui.open('person', l.from.id); } }, h('b', l.from.name)), h('time', clockText(l.at, now))), h('p', { class: l.quick ? 'quick' : '' }, l.quick ? [icon(QUICK[l.quick]?.icon ?? 'chat'), QUICK[l.quick]?.text ?? l.text] : l.text)); });
  };
  const nobody = (text: string, action?: Child) => h('div.soc-quietroom', icon(CHANNEL[ch].icon), h('p', text), action);
  const conversations = (): Child => {
    const list = talks(s.state.friends, (id) => s.lines('friend', id).at(-1)); if (!list.length) return nobody('Mit Freunden kannst du hier schreiben, auch wenn sie gerade nicht spielen.', btn(ui, 'Freund hinzufügen', () => ui.open('friends'), { icon: 'plus', fk: 'to-friends' }));
    return list.map(({ friend: f, last }) => h('button.soc-face.soc-talkrow', { type: 'button', 'data-fk': `talk-${f.id}`, onclick: () => { ui.click(); go('friend', f.id); } }, crest(f, { seen: seenAs(f) }), h('span.soc-who', nameTag(f.name), h('small', last ? `${isMine(last, s.party, account()) ? 'Du: ' : ''}${last.quick ? QUICK[last.quick]?.text ?? '' : last.text}` : whereText(f, Date.now()))), f.unread ? h('b.badge', f.unread > 99 ? '99' : f.unread) : last ? h('time', clockText(last.at, Date.now())) : null));
  };
  const alone = () => (ch === 'near' ? !s.visitors.length && !inMission(app.session) : ch === 'party' ? (s.party?.members.length ?? 0) < 2 : false);
  const draw = () => {
    const gate = gateView(ui, 'Mit einem Konto kannst du anderen schreiben.'), off = !chatOn(app.settings); drawHead();
    if (gate || off) { foot.hidden = true; drawn = ''; return redraw(body, [gate ?? nobody('Nachrichten sind ausgeschaltet. Schnellnachrichten siehst du weiterhin.', btn(ui, 'Einschalten', () => { app.updateSettings((x) => { x.chat = true; }); draw(); }, { fk: 'chat-on' }))]); }
    const list = ch === 'friend' && !peer; foot.hidden = list; drawTray(); field.placeholder = ch === 'friend' ? 'Schreibe etwas' : ch === 'party' ? 'An deine Gruppe' : 'An alle in der Nähe'; if (list) { drawn = ''; return redraw(body, [linkLine(ui), conversations()]); }
    const lines = s.lines(ch, peer || undefined).filter((l) => showsLine(l, s.muted, true)), key = [ch, peer, lines.length, lines.at(-1)?.id, lines[0]?.id, s.status, s.party?.members.length, alone()].join('|'); if (key === drawn) return; drawn = key;
    redraw(body, [linkLine(ui), lines.length ? bubbles(lines) : nobody(ch === 'friend' ? 'Noch habt ihr euch nichts geschrieben.' : alone() ? (ch === 'party' ? 'Du spielst gerade allein. Lade jemanden ein, dann könnt ihr hier schreiben.' : 'Gerade ist niemand in deiner Nähe.') : ch === 'party' ? 'Sag etwas. Nur deine Gruppe liest es.' : 'Sag etwas. Alle in der Nähe können es lesen.', ch === 'party' && alone() ? btn(ui, 'Freunde einladen', () => ui.open('friends'), { icon: 'duo', fk: 'to-friends' }) : null)]); if (stick) body.scrollTop = body.scrollHeight;
  };
  body.addEventListener('scroll', () => { stick = (ch !== 'friend' || !!peer) && body.scrollHeight - body.scrollTop - body.clientHeight < 40; }, { passive: true });

  /** Am Telefon füllt die Tafel genau den sichtbaren Ausschnitt: Safari verkleinert für die Tastatur nur ihn, nicht die Seite. */
  const fit = () => {
    if (!ui.phone) { el.style.height = el.style.top = ''; return; } const v = visualViewport, seen = Math.round(v?.height ?? innerHeight), ht = innerHeight - seen > 1 ? seen : viewH(), typing = innerHeight - ht > 90; el.style.height = `${ht}px`; el.style.top = `${Math.round(v?.offsetTop ?? 0)}px`; el.classList.toggle('typing', typing); if (stick) body.scrollTop = body.scrollHeight;
  };
  visualViewport?.addEventListener('resize', fit); visualViewport?.addEventListener('scroll', fit); const seen = () => read(); document.addEventListener('visibilitychange', seen);
  const off = [onShift(s, () => `${socialKey(s)}${JSON.stringify(s.unread)}${s.visitors.length}${s.lines(ch, peer || undefined).at(-1)?.id}`, () => { read(); draw(); }), s.on('line', () => { read(); draw(); }), s.on('sorry', (e) => { if (e.re !== 'chat' && e.re !== 'say' && e.re !== 'quick') return; hint.textContent = e.message; if (sent && sent.key === keyOf(ch, peer) && !field.value) { field.value = sent.text; measure(); } sent = null; })];
  field.value = drafts.get(keyOf(ch, peer)) ?? (ch === 'near' && rest ? `@${rest} ` : ''); measure(); fit(); if (ch === 'friend' && peer) s.history(peer); read(); draw(); requestAnimationFrame(() => { fit(); if (stick) body.scrollTop = body.scrollHeight; });
  return { el, update: () => { fit(); draw(); }, back: () => { if (!tray) return false; tray = false; drawTray(); return true; },
    dispose: () => { visualViewport?.removeEventListener('resize', fit); visualViewport?.removeEventListener('scroll', fit); document.removeEventListener('visibilitychange', seen); for (const f of off) f(); if (ui.phone) scrollTo(0, 0); } };
}
