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
import { accept } from './accept';
import { crewEvents, crewText, type CrewEvent, inMission, inviteText, secondsLeft, serverNow, waitText } from './logic';
import { nameTag } from './parts';
import { SORRY, placeText, regionName } from './words';
import { SOCIAL, type PartyState } from '../../contracts/social';

/** So lange nimmt ein frischer Hinweis nichts an: Ein Tipp, der gerade der Welt galt, soll nichts beantworten. */ const CALM_MS = 450;
const MOST = 2;
interface Card { key: string; el: HTMLElement; until: number; span: number; born: number; ring: HTMLElement | null }

const ARRIVES: readonly string[] = ['formed', 'joined', 'entered', 'back'];
/** Ein Klang je Änderung; Ankunft geht vor. */
export const crewCue = (events: readonly CrewEvent[]) => (events.some((e) => ARRIVES.includes(e.kind)) ? 'ui_join' : events.some((e) => e.kind !== 'lead') ? 'ui_leave' : null);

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
    for (const e of events) this.ui.toast(crewText(e), ARRIVES.includes(e.kind) ? 'good' : 'info'); const cue = crewCue(events); if (cue) this.ui.audio.ui(cue);
  }
  /** Neue Anfrage oder neuer Freund. Was beim Verbinden schon daliegt, meldet sich nicht. */
  private friends() {
    const s = this.ui.app.social; if (s.status !== 'online') { this.known = null; return; } const now = new Set([...s.state.incoming.map((c) => `?${c.id}`), ...s.state.friends.map((f) => f.id)]), was = this.known; this.known = now;
    if (was && [...now].some((id) => !was.has(id))) this.ui.audio.ui('ui_friend');
  }
  private known: Set<string> | null = null;
  sync() {
    this.crew(); this.friends(); const { app } = this.ui, s = app.social, now = serverNow(s), want: { key: string; until: number; span: number; make(): { el: HTMLElement; ring: HTMLElement | null; say: string } }[] = [], quietly = app.screen === 'loading';
    if (!quietly) {
      const e = s.embark; if (e && e.until > now && !(app.session && app.session.state.run.phase === 'active')) want.push({ key: `embark-${e.by}-${e.until}`, until: e.until, span: SOCIAL.embarkTtl, make: () => (e.by === s.party?.you ? this.asked(e) : this.embark(e)) });
      for (const i of s.invites) if (i.until > now) want.push({ key: `invite-${i.id}`, until: i.until, span: SOCIAL.inviteTtl, make: () => this.invite(i) });
      const w = s.waiting; if (w) want.push({ key: `wait-${w.kind}-${w.names.join()}`, until: Infinity, span: 0, make: () => this.wait(w) });
    }
    const keep = want.slice(0, this.ui.phone && inMission(app.session) ? 1 : MOST), fresh = keep.filter((k) => !this.cards.some((c) => c.key === k.key)); this.cards = this.cards.filter((c) => { const on = keep.some((k) => k.key === c.key); if (!on) c.el.remove(); return on; });
    for (const f of fresh) { const { el, ring, say } = f.make(), c: Card = { key: f.key, el, ring, until: f.until, span: f.span, born: performance.now() }; el.addEventListener('click', (e) => { if (performance.now() - c.born < CALM_MS) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); this.cards.push(c); this.live.textContent = say; if (f.until !== Infinity) this.ui.audio.ui(f.key.startsWith('embark') ? 'ui_ready' : 'ui_invite'); }
    const els = keep.map((k) => this.cards.find((c) => c.key === k.key)!.el); if (els.length !== this.box.childElementCount || els.some((e, i) => this.box.children[i] !== e)) this.box.replaceChildren(...els); this.ui.root.classList.toggle('noted', keep.length > 0); this.ui.root.classList.toggle('noted-2', keep.length > 1); this.tick(); clearInterval(this.timer); if (this.cards.some((c) => c.until !== Infinity)) this.timer = window.setInterval(() => this.tick(), 250);
  }
  private tick() { const now = serverNow(this.ui.app.social); let over = false; for (const c of this.cards) { if (c.until === Infinity) continue; const left = (c.until - now) / 1000; over ||= left <= 0; c.ring?.style.setProperty('--f', String(Math.max(0, Math.min(1, left / c.span)))); const sec = c.el.querySelector('.soc-sec'); if (sec) sec.textContent = String(secondsLeft(c.until, now)); } if (over) queueMicrotask(() => this.sync()); }

  private card(glyph: string, title: string, sub: string, acts: (HTMLElement | null)[], timed: boolean, /** gesprochen, falls anders als gezeigt */ spoken = `${title}. ${sub}`) {
    const ring = timed ? h('span.soc-ring', { html: progressRing() }) : null;
    return { ring, say: spoken, el: h('div.soc-card', { role: 'group', 'aria-label': spoken }, h('span.soc-dial', ring ?? loadRing(), icon(glyph), timed ? h('b.soc-sec.tnum', { 'aria-hidden': 'true' }) : null), h('span.soc-who', nameTag(title), sub ? h('small', sub) : null), h('span.soc-acts', acts)) };
  }
  private invite(i: Parameters<typeof accept>[1]) {
    const t = inviteText(i), { ui } = this, no = iconBtn(ui, 'close', `Einladung von ${i.from.name} ablehnen`, () => ui.app.social.answerInvite(i.id, false));
    return this.card(i.from.hero?.classId ?? 'person', i.from.name, i.region ? `lädt dich ein: ${regionName(i.region)}` : 'lädt dich ein', [no, btn(ui, 'Annehmen', () => void accept(ui, i), { tone: 'primary', cls: 'soc-act', title: `Einladung von ${i.from.name} annehmen` })], true, `${t.title}. ${t.sub}`);
  }
  private embark(e: NonNullable<Ui['app']['social']['embark']>) {
    const { ui } = this, s = ui.app.social; return this.card('portal', 'Kommst du mit?', `${e.name} bricht auf: ${placeText(e.region, e.difficulty, e.quest)}`, [iconBtn(ui, 'close', 'Diesmal nicht', () => s.answerEmbark(false)), btn(ui, 'Mitkommen', () => { s.answerEmbark(true); ui.closeAll(); }, { tone: 'primary', cls: 'soc-act' })], true);
  }
  /** Ich breche selbst auf: Solange die anderen überlegen, läuft die Frist sichtbar ab. */
  private asked(e: NonNullable<Ui['app']['social']['embark']>) { return this.card('portal', 'Gleich geht es los', `Die anderen werden gefragt: ${placeText(e.region, e.difficulty, e.quest)}`, [], true); }
  private wait(w: NonNullable<Ui['app']['social']['waiting']>) {
    const { ui } = this; return this.card('duo', w.kind === 'you' ? 'Gleich geht es los' : 'Verstärkung kommt', waitText(w), [w.kind === 'you' ? iconBtn(ui, 'close', 'Nicht mehr warten', () => ui.app.social.joinRun(false)) : null], false);
  }
}
