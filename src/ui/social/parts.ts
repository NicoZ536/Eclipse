/** Bausteine, die Freundesfenster, Spielerauswahl, Hinweise und Unterhaltung teilen. */
import type { Friend, PlayerCard, SocialApi } from '../../contracts/social';
import { Classes } from '../../sim/registry';
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { mateColor } from '../core/party';
import { loadLine, loadRing } from '../core/ring';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { roomGate } from '../account/logic';
import { together } from '../account/access';
import { offerFor, runOffer, serverNow, type Offer } from './logic';

/** da, unterwegs in einer Mission, abwesend */
export type Presence = 'here' | 'away' | 'gone';
export const seenAs = (f: Pick<Friend, 'where'>): Presence => (f.where === 'offline' ? 'gone' : f.where === 'run' ? 'away' : 'here');
export const className = (id: string) => (Classes.find(id as never)?.name ?? '').replace(/^(Der|Die|Das) /, '');
/** Klassenzeichen im Ring; ein kleiner Punkt sagt, ob jemand da ist. */
export const crest = (c: Pick<PlayerCard, 'hero'>, o: { color?: string; seen?: Presence } = {}) => h('span.soc-crest', { style: o.color ? `--c:${o.color}` : undefined, 'data-seen': o.seen }, icon(c.hero?.classId ?? 'person'), o.seen ? h('i.soc-dot') : null);
/** Name in einer Zeile; ab zwölf Zeichen kleiner und umbrechend */
export const nameTag = (name: string, color?: string) => h('b', { class: name.length > 11 ? 'long' : '', style: color ? `color:${color}` : undefined }, name);
export const nameColor = (ui: Ui, id: string) => { const p = ui.app.social.party; return p?.members.some((m) => m.id === id) ? mateColor(p, id) : undefined; };

/** Der eine Knopf neben einem Spieler: Einladen, Eingeladen, Dazukommen */
export function offerButton(ui: Ui, who: Parameters<typeof offerFor>[0] & { name: string }, o: { main?: boolean } = {}): Child {
  const s = ui.app.social; return drawOffer(ui, offerFor(who, s.party, serverNow(s)), who, o);
}
export const runButton = (ui: Ui): Child => drawOffer(ui, runOffer(ui.app.social.party), { id: 'run', name: '' }, { main: true });
function drawOffer(ui: Ui, offer: Offer, who: { id: string; name: string }, o: { main?: boolean }): Child {
  const s = ui.app.social, tone = o.main ? 'primary' as const : undefined, fk = `offer-${who.id}`;
  switch (offer.kind) {
    case 'invite': return btn(ui, 'Einladen', () => s.invite(who.id), { fk, tone, cls: 'soc-act', title: `${who.name} einladen` });
    case 'join': return btn(ui, 'Dazukommen', () => s.joinRun(true), { fk, tone: 'primary', cls: 'soc-act', title: 'Zur Mission der Gruppe dazukommen' });
    case 'waits': return btn(ui, 'Nicht mehr warten', () => s.joinRun(false), { fk, tone: 'quiet', cls: 'soc-act' });
    case 'sent': return h('span.soc-sent', { role: 'status', 'aria-label': `${who.name} ist eingeladen` }, loadRing(), 'Eingeladen');
    default: return offer.why ? h('span.soc-why', offer.why) : null;
  }
}

/** Ohne Konto: worum es geht und der Weg dorthin. Nach dem Anmelden steht das Fenster noch da und zeigt, wozu man kam. */
export function gateView(ui: Ui, what: string): HTMLElement | null {
  const { app } = ui, gate = roomGate(app.account.state), s = app.social.status; if (gate === 'open' && s !== 'guest') return null; if (gate === 'wait' || gate === 'open') return h('div.soc-gate', h('p.soc-wait', { role: 'status' }, loadLine('Dein Konto wird geprüft …')));
  if (gate === 'closed') return h('div.soc-gate', icon('duo'), h('h3', 'Gerade nicht erreichbar'), h('p', 'Der Spielserver antwortet nicht. Allein kannst du ganz normal weiterspielen.'));
  return h('div.soc-gate', icon('duo'), h('h3', 'Gemeinsam ist es schöner'), h('p', what), h('ul', h('li', 'Lade Freunde mitten im Spiel ein'), h('li', 'Triff andere in der Zuflucht'), h('li', 'Schreibt euch, auch wenn gerade nur einer spielt')),
    btn(ui, gate === 'choice' ? 'Spielstand wählen' : 'Anmelden oder Konto anlegen', () => void together(ui, () => {}), { tone: 'primary', icon: 'character', fk: 'soc-signin' }), h('small', 'Dein Spielstand bleibt dabei erhalten.'));
}
/** Alles, was Fenster von Freunden und Gruppe zeigen. Besucher laufen ständig umher; ohne diesen Vergleich zeichnete sich jedes Fenster mehrmals je Sekunde neu, auch unter dem Finger. */
export const socialKey = (s: Pick<SocialApi, 'status' | 'outdated' | 'state' | 'party' | 'invites' | 'embark'>) => JSON.stringify([s.status, s.outdated, s.state, s.party, s.invites, s.embark]);
/** Ruft `draw` nur, wenn sich `key` geändert hat. */
export function onShift(s: SocialApi, key: () => string, draw: () => void): () => void { let was = key(); return s.on('change', () => { const k = key(); if (k === was) return; was = k; draw(); }); }
/** Leise Zeile, solange die Leitung fehlt */
export const linkLine = (ui: Ui): Child => { const { status: s, outdated } = ui.app.social; if (outdated) return h('p.soc-link', { role: 'status' }, 'Es gibt eine neue Fassung. Geht ins Hauptmenü, dort lädt sie sich von selbst.'); return s === 'offline' || s === 'connecting' ? h('p.soc-link', { role: 'status' }, loadLine(s === 'offline' ? 'Keine Verbindung. Es geht von selbst weiter.' : 'Verbinde …')) : null; };
