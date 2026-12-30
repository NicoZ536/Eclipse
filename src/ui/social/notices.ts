/**
 * Hinweise des Zusammenspiels: Einladung, „Kommst du mit?“, Warten auf eine Kampfpause. Sie liegen über Spiel und Fenstern, halten nichts an und nehmen
 * keinen Fokus an sich; getippt wird nur auf ihre Knöpfe, alles daneben geht ans Spiel. Mehr als zwei, im Lauf am Telefon mehr als einer, stehen nie zugleich da; der Rest wartet im Freundesfenster.
 */
import type { Ui } from '../core/ctx';
import { h } from '../core/dom';
import { absence } from '../core/party';
import { loadRing } from '../core/ring';
import { btn, iconBtn } from '../core/widgets';
import { icon } from '../icons/icon';
import { progressRing } from '../hud/svg';
import { accept, comeAlong } from './accept';
import { musterCard } from './board';
import { busyWith, ownMark, showsMuster } from './boardlogic';
import { crewEvents, crewText, type CrewEvent, inMission, inviteText, secondsLeft, serverNow, waitText } from './logic';
import { nameTag } from './parts';
import { SORRY, placeText, regionName } from './words';
import { SOCIAL, type Busy, type PartyState } from '../../contracts/social';

/** So lange nimmt ein frischer Hinweis nichts an: Ein Tipp, der gerade der Welt galt, soll nichts beantworten. */ const CALM_MS = 450;
const MOST = 2;
/** Ring, der mit der Frist abläuft */ const dial = () => h('span.soc-ring', { html: progressRing() });
interface Card { key: string; look: string; el: HTMLElement; until: number; span: number; born: number; ring: HTMLElement | null; /** Frist vorbei und schon gemeldet */ over?: true }

const ARRIVES: readonly string[] = ['formed', 'joined', 'entered', 'back'];
/** Ein Klang je Änderung; Ankunft geht vor. */
export const crewCue = (events: readonly CrewEvent[]) => (events.some((e) => ARRIVES.includes(e.kind)) ? 'ui_join' : events.some((e) => e.kind !== 'lead') ? 'ui_leave' : null);

/**
 * Ist gerade eine Frist abgelaufen? Jede Karte meldet das genau ein Mal: Die Wartetafel des Aufbruchs bleibt nach ihrer Frist noch stehen, bis der Server antwortet.
 * Meldete sie sich jedes Mal, riefen Zeichnen und Nachsehen einander endlos auf, und die Seite stünde still.
 */
export function justOver(cards: readonly Pick<Card, 'until' | 'over'>[], now: number): boolean { let news = false; for (const c of cards) if (c.until <= now && !c.over) { (c as Card).over = true; news = true; } return news; }

export class Notices {
  readonly layer = h('div.layer.layer-soc'); private box = h('div.soc-notices', { role: 'region', 'aria-label': 'Hinweise der Gruppe' }); private live = h('p.soc-live', { role: 'status', 'aria-live': 'polite' }); private cards: Card[] = []; private was: PartyState | null; private timer = 0;
  constructor(private ui: Ui) {
    this.layer.append(this.box, this.live); const s = ui.app.social; this.was = s.party; s.on('change', () => this.sync()); s.on('invite', () => this.sync());
    s.on('sorry', (e) => { if (ui.panel === 'chat' && (e.re === 'chat' || e.re === 'quick')) return; if (ui.panel === 'friends' && e.re === 'friend') return ui.audio.ui('error'); ui.audio.ui('error'); ui.toast(e.message || SORRY[e.code] || 'Das geht gerade nicht.', 'bad'); });
    ui.app.on('screen', () => this.sync()); this.sync();
  }
  /** Wer kam, wer ging, wer fehlt: als Meldung und Klang; ein Klang je Änderung. */
  private crew() {
    const s = this.ui.app.social, events = crewEvents(this.was, s.party); absence.watch(s.party, performance.now() / 1000, s.status !== 'online'); this.was = s.party; if (!events.length) return;
    for (const e of events) if (e.kind !== 'entered') /* das sagt schon die Mission selbst */ this.ui.toast(crewText(e), ARRIVES.includes(e.kind) ? 'good' : 'info'); const cue = crewCue(events); if (cue) this.ui.audio.ui(cue);
  }
  /** Neue Anfrage oder neuer Freund. Was beim Verbinden schon daliegt, meldet sich nicht. */
  private friends() {
    const s = this.ui.app.social; if (s.status !== 'online') { this.known = null; return; } const now = new Set([...s.state.incoming.map((c) => `?${c.id}`), ...s.state.friends.map((f) => f.id)]), was = this.known; this.known = now;
    if (was && [...now].some((id) => !was.has(id))) this.ui.audio.ui('ui_friend');
  }
  private known: Set<string> | null = null;
  sync() {
    this.crew(); this.friends(); const { app } = this.ui, s = app.social, now = serverNow(s), filming = app.screen === 'film', want: { key: string; /** Inhalt: Ändert er sich, wird die Karte an ihrer Stelle neu gezeichnet */ look?: string; until: number; span: number; make(): { el: HTMLElement; ring: HTMLElement | null; say: string } }[] = [], quietly = app.screen === 'loading', m = s.muster; this.layer.classList.toggle('over', filming || quietly);
    if (showsMuster(m, s.party, this.ui.app.screen === 'film')) want.push({ key: `muster-${m.by}-${m.region}-${m.phase}`, look: JSON.stringify([m, s.party?.members.map((x) => [x.id, x.name, x.hero?.classId, x.tint])]), until: m.until || Infinity, span: SOCIAL.embarkTtl, make: () => musterCard(this.ui, m, m.until ? dial() : null) });
    if (!quietly) {
      const e = s.embark; if (e && e.until > now && e.by !== s.party?.you) want.push({ key: `embark-${e.by}-${e.until}`, until: e.until, span: SOCIAL.embarkTtl, make: () => this.embark(e) }); this.occupied(!!e);
      for (const i of s.invites) if (i.until > now) want.push({ key: `invite-${i.id}`, until: i.until, span: SOCIAL.inviteTtl, make: () => this.invite(i) });
      const w = s.waiting; if (w) want.push({ key: `wait-${w.kind}-${w.names.join()}`, until: Infinity, span: 0, make: () => this.wait(w) });
    }
    const keep = want.slice(0, this.ui.phone && inMission(app.session) ? 1 : MOST), was = new Map(this.cards.map((c) => [c.key, c])), fresh = keep.filter((k) => was.get(k.key)?.look !== (k.look ?? '')); this.cards = this.cards.filter((c) => { const on = keep.some((k) => k.key === c.key && c.look === (k.look ?? '')); if (!on) c.el.remove(); return on; });
    for (const f of fresh) { const again = was.get(f.key), { el, ring, say } = f.make(), c: Card = { key: f.key, look: f.look ?? '', el, ring, until: f.until, span: f.span, born: again?.born ?? performance.now() }; el.classList.toggle('again', !!again); el.addEventListener('click', (e) => { if (performance.now() - c.born < CALM_MS) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); this.cards.push(c); if (this.live.textContent !== say) this.live.textContent = say; if (f.until !== Infinity && !again && !f.key.startsWith('muster')) this.ui.audio.ui(f.key.startsWith('embark') ? 'ui_ready' : 'ui_invite'); }
    const els = keep.map((k) => this.cards.find((c) => c.key === k.key)!.el); if (els.length !== this.box.childElementCount || els.some((e, i) => this.box.children[i] !== e)) this.box.replaceChildren(...els); this.ui.root.classList.toggle('noted', keep.length > 0); this.ui.root.classList.toggle('noted-2', keep.length > 1); this.tick(); clearInterval(this.timer); if (this.cards.some((c) => c.until !== Infinity)) this.timer = window.setInterval(() => this.tick(), 250);
  }
  private tick() { this.occupied(!!this.ui.app.social.embark); const now = serverNow(this.ui.app.social); for (const c of this.cards) { if (c.until === Infinity) continue; const left = (c.until - now) / 1000; c.ring?.style.setProperty('--f', String(Math.max(0, Math.min(1, left / c.span)))); const sec = c.el.querySelector('.soc-sec'); if (sec) sec.textContent = String(secondsLeft(c.until, now)); } if (justOver(this.cards, now)) queueMicrotask(() => this.sync()); }

  private card(glyph: string, title: string, sub: string, acts: (HTMLElement | null)[], timed: boolean, /** gesprochen, falls anders als gezeigt */ spoken = `${title}. ${sub}`, /** Dieselbe Frage steht auch im Fenster „Freunde“: Dort läge die Karte über ihr */ listed = true) {
    const ring = timed ? dial() : null;
    return { ring, say: spoken, el: h('div.soc-card', { class: listed ? 'listed' : '', role: 'group', 'aria-label': spoken }, h('span.soc-dial', ring ?? loadRing(), icon(glyph), timed ? h('b.soc-sec.tnum', { 'aria-hidden': 'true' }) : null), h('span.soc-who', nameTag(title), sub ? h('small', sub) : null), h('span.soc-acts', acts)) };
  }
  private invite(i: Parameters<typeof accept>[1]) {
    const t = inviteText(i), { ui } = this, no = iconBtn(ui, 'close', `Einladung von ${i.from.name} ablehnen`, () => ui.app.social.answerInvite(i.id, false));
    return this.card(i.from.hero?.classId ?? 'person', i.from.name, i.region ? `lädt dich ein: ${regionName(i.region)}` : 'lädt dich ein', [no, btn(ui, 'Annehmen', () => void accept(ui, i), { tone: 'primary', cls: 'soc-act', title: `Einladung von ${i.from.name} annehmen` })], true, `${t.title}. ${t.sub}`);
  }
  private embark(e: NonNullable<Ui['app']['social']['embark']>) {
    const { ui } = this, s = ui.app.social; return this.card('portal', 'Kommst du mit?', `${e.name} bricht auf: ${placeText(e.region, e.difficulty, e.quest)}`, [iconBtn(ui, 'close', 'Diesmal nicht', () => s.answerEmbark(false)), btn(ui, 'Mitkommen', () => void comeAlong(ui, e), { tone: 'primary', cls: 'soc-act' })], true);
  }
  /** Wer gefragt ist und gerade liest, zuschaut oder kämpft, lässt es die anderen wissen: Sonst sähe es aus, als schwiege er. */
  private occupied(asked: boolean) {
    const { ui } = this, { app } = ui, s = app.social; if (!asked || ownMark(s.muster, s.party) === 'yes') { this.told = null; return; }
    const what = busyWith({ film: app.screen === 'film', run: inMission(app.session), panel: !!ui.panel, talk: app.uiBusy?.() ?? false }); if (what === this.told) return; this.told = what; s.embarkBusy?.(what);
  }
  private told: Busy | null = null;
  private wait(w: NonNullable<Ui['app']['social']['waiting']>) {
    const { ui } = this; return this.card('duo', w.kind === 'you' ? 'Gleich geht es los' : 'Verstärkung kommt', waitText(w), [w.kind === 'you' ? iconBtn(ui, 'close', 'Nicht mehr warten', () => ui.app.social.joinRun(false)) : null], false, undefined, false);
  }
}
