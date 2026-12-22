import type { LobbyPlayer, LobbyState } from '../contracts/app';
import type { GameCommand, PlayerSetup } from '../contracts/sim';
import type { LocalSession } from '../app/LocalSession';
import { ClientSession } from './ClientSession';
import { HostLink } from './HostLink';
import { PROTOCOL, REJOIN_WINDOW, type ClientMsg, type HostMsg } from './protocol';
import { PUBLIC_SIGNALING, PeerSignaling, SignalingError, iceBase } from './signaling';
import { WebRTCTransport, type TransportLimits } from './WebRTCTransport';
import { sanitizeSetup } from './validate';
import { holdRoom, readRoom, readSeat, writeRoom, writeSeat, type Room, type Seat } from './room';
import { hasPublicAddress, readSlip, writeSlip } from './slip';

export type EndMsg = Extract<HostMsg, { t: 'end' }>;
/** Nachrichten mit Zusatzfeldern der Lobby. `resumed: false` = Der Platz war weg, eine alte Welt läuft nicht weiter. */
type LobbyMsg = { t: 'welcome'; token: string; resumed?: boolean } | { t: 'lobby'; players: LobbyPlayer[]; note?: string };
type ToClient = Exclude<HostMsg, { t: 'welcome' | 'lobby' }> | LobbyMsg;

export interface CoopHooks {
  setup(): PlayerSetup; signalingUrl(): string; changed(): void;
  /** Host: Es läuft bereits eine Welt, die Bereitmeldung des Gasts genügt */ inWorld(): boolean;
  /** Der Gast kann eingebunden werden (nur Host) */ allReady(): void;
  /** Host hat eine neue Welt gestartet (nur Client) */ clientStart(s: ClientSession): void;
  /** Ergebnis eines Laufs, dessen Welt hier nach dem Neuladen der Seite nicht mehr existiert (nur Client) */ lostRun(m: EndMsg): void;
  /** Mitspieler endgültig weg; `inWorld`: Er war in die laufende Welt eingebunden */ partnerGone(inWorld: boolean): void;
  toast(text: string, tone: 'info' | 'good' | 'bad'): void;
}
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIX = 'rogue-duo-eclipse-';
/** Grenzen für Nachrichten des Gasts */ const GUEST: TransportLimits = { chars: 60_000, bytes: 2048 };
const MAX_PENDING = 6, MAX_CANDIDATES = 32, MANUAL_HOST = 75_000, MANUAL_GUEST = 600_000;
/** So lange wählt der Gast von selbst erneut (ms, ohne Zeiten, in denen seine Seite angehalten war) */ const SEARCH = 180_000, REDIAL = 3000;
/** Stille bis zur Unterbrechung (ms) */ const SILENCE = 7000;
const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHA[b % ALPHA.length]).join('');
export const cleanCode = (t: string) => { const m = /[?&#]koop=([A-Z0-9]+)/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); };
const blank = (): LobbyState => ({ status: 'offline', role: null, code: '', link: '', error: null, ping: 0, players: [], manual: null, note: null });
const linkTo = (code: string) => `${location.origin}${location.pathname}?koop=${code}`;

/** Woran ein Wählversuch des Gasts gescheitert ist: niemand da · kein direkter Weg · Vermittlung nicht erreichbar · Vermittlung unterwegs weggebrochen */
type Miss = 'host' | 'link' | 'server' | 'down';
const NO_PATH = 'Keine Direktverbindung zustande gekommen. ', NO_PATH_HELP = 'lassen eure Netze keine Direktverbindung zu; dann hilft ein gemeinsames WLAN oder ein Hotspot.';
/** Hinweis, während es von selbst weitergeht */
const AGAIN: Record<Exclude<Miss, 'down'>, string> = {
  host: 'Unter diesem Code ist gerade niemand da. Bitte deinen Gastgeber, zu Eclipse zurückzukehren. Das Spiel versucht es von selbst weiter.',
  link: 'Dein Gastgeber ist da, aber die Direktverbindung steht noch nicht. Das Spiel versucht es von selbst weiter.',
  server: 'Der Vermittlungsserver antwortet gerade nicht. Das Spiel versucht es von selbst weiter.',
};
/** Meldung, wenn es dabei bleibt */
const GONE: Record<Miss, string> = {
  host: 'Unter diesem Code ist niemand da. Bitte deinen Gastgeber, Eclipse zu öffnen, und versuche es erneut. Vergleicht auch den Code.', link: `${NO_PATH}Klappt es auch beim nächsten Versuch nicht, ${NO_PATH_HELP}`,
  server: 'Der Vermittlungsserver ist nicht erreichbar. Prüfe deine Internetverbindung und versuche es erneut.', down: 'Der Vermittlungsserver hat die Verbindung getrennt. Bitte versuche es erneut.',
};
const LOCAL_ONLY = 'Deine öffentliche Adresse ließ sich nicht ermitteln. Dieser Text verbindet euch wahrscheinlich nur im selben WLAN.';
const over = (s: ClientSession) => s.state.run.phase === 'victory' || s.state.run.phase === 'failed';

/** Lobby und Lebenszyklus einer Zweierverbindung: Einladung, Beitritt, Wiederverbindung, Start der Welten. */
export class Coop {
  lobby: LobbyState = blank(); private gen = 0; private ready = false; private timer = 0; private lostAt = 0; private lastHeard = 0; private beatAt = 0;
  /** Kopiertext: Die Gegenseite schweigt, die Verbindung bleibt aber offen */ private quiet = false;
  private sig: PeerSignaling | null = null; private reopenT = 0; private manualT = 0;
  /** aktive Verbindung */ private t: WebRTCTransport | null = null; /** im Aufbau oder noch ohne gültiges 'hello' */ private pendingT = new Map<string, WebRTCTransport>();
  /** ICE-Kandidaten, die eintreffen, bevor der Transport steht */ private early = new Map<string, RTCIceCandidateInit[]>();
  // Host
  private partner: { setup: PlayerSetup; ready: boolean; token: string } | null = null; private link: HostLink | null = null; private sessionNo = 0;
  /** letztes Laufergebnis des Mitspielers; geht bei seiner Rückkehr erneut hinaus */ private last: { token: string; m: EndMsg } | null = null;
  /** Platz des Mitspielers aus der Zeit vor dem Neuladen */ private known: string | null = null; private savedAt = 0; private free: (() => void) | null = null; /** Kennung der gültigen Einladung per Kopiertext */ private slip = '';
  // Client
  private client: ClientSession | null = null; private seat: Seat | null = null; private pingT = 0; private retryT = 0; private busy = false; private abortDial: (() => void) | null = null; /** verbleibende Zeit fürs automatische Wählen; 1 = abgelaufen, noch ein Versuch, 0 = wählt nicht */ private seek = 0; private misses = 0;
  private worlds = new WeakMap<ClientSession, { seat: Seat | null; settled: boolean; end: EndMsg | null }>();
  constructor(private h: CoopHooks) {}
  get active() { return this.lobby.role !== null; } get isHost() { return this.lobby.role === 'host'; } get hasPartner() { return !!this.partner; }
  /** Der Mitspieler gehört zur laufenden Welt (auch während einer kurzen Unterbrechung) */ get partnerInWorld() { return !!this.link; }
  /** Als Gast wirklich mit einem Host verbunden oder auf dem Weg zurück zu ihm */ get isGuest() { return this.lobby.role === 'client' && (this.lobby.status === 'connected' || this.lobby.status === 'reconnecting'); }
  private set(p: Partial<LobbyState>) { this.lobby = { ...this.lobby, ...p }; this.h.changed(); }
  private url() { return this.h.signalingUrl() || (import.meta.env?.VITE_SIGNALING_URL as string | undefined) || PUBLIC_SIGNALING; }
  private startTimer() { clearInterval(this.timer); this.beatAt = Date.now(); this.timer = window.setInterval(() => this.heartbeat(), 250); }

  // ------------------------------------------------------------ Host
  async host() {
    this.leave(); const g = this.gen; this.set({ status: 'opening', role: 'host', error: null }); this.refresh(); this.startTimer(); let error = 'Kein freier Einladungscode gefunden.';
    for (let i = 0; i < 4; i++) {
      const code = makeCode(), s = new PeerSignaling(this.url(), PREFIX + code);
      try { await s.connect(); if (g !== this.gen) return s.close(); this.listen(s); this.set({ status: 'waiting', code, link: linkTo(code) }); this.saveRoom(); void this.hold(code); return; }
      catch (e) { if (g !== this.gen) return; if (e instanceof SignalingError && e.code === 'taken') continue; error = e instanceof Error ? e.message : String(e); break; }
    }
    this.set({ status: 'failed', error: `${error} Ihr könnt euch auch ohne Server per Kopiertext verbinden.` });
  }
  /** Code eines Raums, den dieser Tab vor dem Neuladen offen hatte */ get room() { return this.active ? null : readRoom()?.code ?? null; }
  /** Nach dem Neuladen der Seite: Einladung unter demselben Code wieder öffnen, damit der schon verschickte Link gilt. */
  async resume() {
    const r = readRoom(); if (!r) return; this.leave(); const g = this.gen; writeRoom(r); this.set({ status: 'opening', role: 'host', error: null, code: r.code, link: linkTo(r.code), note: 'Deine Einladung wird wieder geöffnet. Der verschickte Link gilt weiter.' }); this.refresh(); this.startTimer();
    if (!(await this.hold(r.code))) { if (g === this.gen) { this.leave(); this.h.toast('Dein Raum ist in einem anderen Fenster geöffnet.', 'info'); } return; }
    if (g !== this.gen) return; this.known = r.partner; this.sessionNo = Math.max(this.sessionNo, r.session); const s = new PeerSignaling(this.url(), PREFIX + r.code, r.sig); this.listen(s); this.reopen(s, 0);
  }
  private async hold(code: string) { const g = this.gen, free = await holdRoom(code); if (g !== this.gen) { free?.(); return false; } this.free = free; return !!free; }
  private saveRoom() { if (!this.isHost || !this.sig) return; this.savedAt = Date.now(); const r: Room = { code: this.lobby.code, sig: this.sig.token, partner: this.partner?.token ?? this.known, session: this.sessionNo }; writeRoom(r); }
  private listen(s: PeerSignaling) { this.sig = s; s.onSignal = (from, m) => void this.hostSignal(from, m); s.onDown = () => this.reopen(s); }
  /** Vermittlung weggebrochen: für Beitritt und Wiederverbindung erneut anmelden; die Spielverbindung läuft weiter. */
  private reopen(s: PeerSignaling, wait = 2000) {
    clearTimeout(this.reopenT); this.reopenT = window.setTimeout(() => {
      this.reopenT = 0; if (this.sig !== s) return;
      s.connect().then(() => { if (this.sig === s && this.lobby.status === 'opening') this.set({ status: 'waiting', note: null }); }, () => {
        if (this.sig !== s) return; if (this.lobby.status === 'opening') this.set({ note: 'Der Vermittlungsserver antwortet gerade nicht. Deine Einladung öffnet sich wieder, sobald er erreichbar ist.' }); this.reopen(s, Math.min(20000, Math.max(2000, wait * 2)));
      });
    }, wait);
  }
  /** Seite wieder sichtbar: nicht erst auf die nächste Wartezeit warten. */
  wake() { this.retryT = 0; if (this.sig && this.reopenT) this.reopen(this.sig, 0); }
  private async hostSignal(from: string, m: { kind: string; data: any }) {
    if (m.kind === 'candidate') { const wait = this.early.get(from); if (!wait) await this.pendingT.get(from)?.candidate(m.data); else if (wait.length < MAX_CANDIDATES) wait.push(m.data); return; }
    if (m.kind !== 'offer') return;
    // Der Gast schickt seine Kandidaten sofort hinterher, der Abruf der ICE-Server dauert aber einen Netzumlauf.
    const g = this.gen, wait: RTCIceCandidateInit[] = []; this.early.delete(from); this.early.set(from, wait); if (this.early.size > MAX_PENDING) this.early.delete(this.early.keys().next().value!);
    const ice = await this.sig!.iceServers(); if (g !== this.gen || this.early.get(from) !== wait) return; this.early.delete(from);
    const t = this.make(ice, (c) => c && this.sig?.send(from, { kind: 'candidate', data: c }), true); this.pendingT.get(from)?.close(); this.pendingT.delete(from); this.pendingT.set(from, t);
    if (this.pendingT.size > MAX_PENDING) { const [k, old] = this.pendingT.entries().next().value!; old.close(); this.pendingT.delete(k); }
    for (const c of wait) void t.candidate(c);
    try { this.sig?.send(from, { kind: 'answer', data: await t.answer(m.data) }); } catch { t.close(); this.release(t); }
  }
  async hostManual() { this.leave(); this.set({ status: 'opening', role: 'host', manual: { offer: '', answer: '' }, error: null }); this.refresh(); this.startTimer(); await this.inviteManual(null); }
  /** Erstellt den Einladungstext; `error`: Der vorige Versuch ist gescheitert, sein Text ist verbraucht. */
  private async inviteManual(error: string | null) {
    this.pendingT.get('manual')?.close(); this.pendingT.delete('manual'); const g = this.gen, ice = await iceBase(); if (g !== this.gen) return; const t = this.make(ice, null, true, true); this.pendingT.set('manual', t); if (error) this.set({ status: 'failed', error, manual: { offer: '', answer: '' }, note: null }); const id = (this.slip = crypto.randomUUID().slice(0, 13));
    try { await t.offer(); const d = await t.gathered(); if (this.pendingT.get('manual') === t) this.set({ status: error ? 'failed' : 'waiting', manual: { offer: writeSlip(d, id), answer: '' }, note: hasPublicAddress(d.sdp!) ? null : LOCAL_ONLY }); }
    catch { if (this.pendingT.get('manual') === t) this.set({ status: 'failed', error: 'Der Browser konnte keinen Einladungstext erstellen.' }); }
  }
  async acceptManual(text: string) {
    // Erst prüfen, dann anwenden: Ein falscher Text würde die gültige Einladung verbrauchen.
    const t = this.pendingT.get('manual'), a = readSlip(text, 'answer', this.slip), no = (error: string) => { if (this.active) this.set({ error }); };
    if (a?.type === 'offer') return no(a.id === this.slip ? 'Das ist dein eigener Einladungstext. Füge hier die Antwort ein, die dein Mitspieler dir schickt.' : 'Das ist ein Einladungstext. Hier gehört die Antwort deines Mitspielers hinein.');
    if (a?.id && a.id !== this.slip) return no('Diese Antwort gehört zu einer älteren Einladung. Schicke deinem Mitspieler den Einladungstext von oben und füge seine neue Antwort ein.');
    try { if (!a) throw new Error(); await t!.accept(a); } catch { return no('Dieser Antworttext ist ungültig oder abgelaufen.'); }
    if (this.pendingT.get('manual') !== t) return; this.set({ status: 'connecting', error: null });
    clearTimeout(this.manualT); this.manualT = window.setTimeout(() => { if (this.pendingT.get('manual') === t) void this.inviteManual(`${NO_PATH}Sende deinem Mitspieler den neuen Einladungstext oder versucht es mit dem Einladungscode. Klappt beides nicht, ${NO_PATH_HELP}`); }, MANUAL_HOST);
  }

  // ------------------------------------------------------------ Client
  async join(input: string) {
    const code = cleanCode(input); this.leave(); this.set({ role: 'client', code, status: 'connecting', error: null }); this.refresh(); if (code.length !== 6) return this.set({ status: 'failed', error: 'Der Einladungscode hat sechs Zeichen.' });
    if (this.seat?.code !== code) { const s = readSeat(); this.seat = s?.code === code ? s : null; }
    this.seek = SEARCH; this.misses = 0; this.startTimer(); await this.dial(false);
  }
  /** Ein Wählversuch. `again`: Rückkehr zu einem bekannten Host; dann zählt nur das Zeitfenster in `heartbeat`. */
  private async dial(again: boolean) {
    if (this.busy) return; this.busy = true; const g = this.gen, s = new PeerSignaling(this.url(), `${PREFIX}g-${crypto.randomUUID().slice(0, 13)}`); let t: WebRTCTransport | null = null, done = false, answered = false, to = 0, hint = 0;
    const stop = () => { done = true; clearTimeout(to); clearTimeout(hint); s.close(); if (g === this.gen) { this.busy = false; this.abortDial = null; } };
    const miss = (why: Miss | { error: string }) => { if (done) return; stop(); t?.close(); if (g === this.gen && !again) this.missed(why); };
    this.abortDial = () => { stop(); t?.close(); };
    try {
      await s.connect(); if (done) return; s.onDown = () => { if (!answered) miss('down'); }; const ice = await s.iceServers(), host = PREFIX + this.lobby.code; if (done) return;
      t = this.make(ice, (c) => c && s.send(host, { kind: 'candidate', data: c }), false); to = window.setTimeout(() => miss(answered ? 'link' : 'host'), again ? 9000 : 16000);
      if (!again) hint = window.setTimeout(() => { if (!answered) this.set({ note: AGAIN.host }); }, 6000);
      s.onSignal = (from, m) => { if (from !== host) return; if (m.kind === 'answer') { answered = true; t!.accept(m.data).catch(() => miss({ error: 'Die Antwort des Hosts war unbrauchbar.' })); } else if (m.kind === 'candidate') void t!.candidate(m.data); else if (m.kind === 'leave' && !t!.open) miss('host'); };
      const open = t.onOpen, close = t.onClose; t.onOpen = () => { if (done) return t!.close(); stop(); open?.(); }; t.onClose = (r) => { if (done) close?.(r); else miss('link'); }; s.send(host, { kind: 'offer', data: await t.offer() });
    } catch (e) { miss(e instanceof SignalingError && e.code === 'unreachable' ? 'server' : { error: e instanceof Error ? e.message : String(e) }); }
  }
  /** Beitritt gescheitert: Der Host ist oft nur kurz im Messenger. Begrenzt weiter versuchen; ohne Weg oder Server lohnen nur wenige Versuche. */
  private missed(why: Miss | { error: string }) {
    if (typeof why === 'string' && this.seek > 1 && (why === 'host' || why === 'down' || ++this.misses < 3)) { this.retryT = Date.now(); if (why !== 'down') this.set({ note: AGAIN[why] }); return; }
    this.seek = 0; this.set({ status: 'failed', error: typeof why === 'string' ? GONE[why] : why.error, note: null });
  }
  async joinManual(offer: string) {
    this.leave(); this.seat = null; this.set({ role: 'client', status: 'connecting', manual: { offer: '', answer: '' }, error: null }); this.refresh(); this.startTimer();
    const g = this.gen, ice = await iceBase(); if (g !== this.gen) return; const t = this.make(ice, null, false, true); this.pendingT.set('manual', t); const mine = () => this.pendingT.get('manual') === t;
    const fail = (error: string) => { if (!mine()) return; t.close(); this.release(t); this.set({ status: 'failed', error }); };
    const o = readSlip(offer, 'offer'); if (o?.type === 'answer') return fail('Das ist ein Antworttext. Hier gehört der Einladungstext deines Mitspielers hinein.');
    try {
      if (!o) throw new Error(); await t.answer(o); const d = await t.gathered(); if (!mine()) return; this.set({ manual: { offer: '', answer: writeSlip(d, o.id) }, note: hasPublicAddress(d.sdp!) ? null : LOCAL_ONLY });
      this.manualT = window.setTimeout(() => fail('Dein Mitspieler hat die Antwort nicht rechtzeitig übernommen. Lass dir einen neuen Einladungstext geben.'), MANUAL_GUEST);
    } catch { fail('Dieser Einladungstext ist ungültig.'); }
  }
  /** Übernimmt vor der Abrechnung ein schon gemeldetes Laufende, das in der Welt noch nicht angekommen ist. */
  complete(s: ClientSession) { const w = this.worlds.get(s); if (w?.end && !over(s)) s.finish(w.end); }
  isSettled(s: ClientSession) { return !!this.worlds.get(s)?.settled; }
  /** Merkt sich die Abrechnung auch über das Neuladen der Seite hinweg: je Welt genau einmal. */
  markSettled(s: ClientSession) { const w = this.worlds.get(s); if (!w) return; w.settled = true; this.markSaved(s); }
  /** Nur für den Fall eines Neuladens: Die Abrechnung ist gesichert, die offene Seite rechnet selbst noch ab. */
  markSaved(s: ClientSession) { const seat = this.worlds.get(s)?.seat; if (seat) this.seatSettled(seat, s.sessionNo); }
  private seatSettled(seat: Seat, session: number) { seat.settled = Math.max(seat.settled, session); if (seat === this.seat) writeSeat(seat); }

  // ------------------------------------------------------------ gemeinsam
  private release(t: WebRTCTransport) { for (const [k, x] of this.pendingT) if (x === t) this.pendingT.delete(k); }
  /** Verbindung endet, bevor der Mitspieler angenommen ist. Beim Kopiertext braucht der Host dann einen neuen Einladungstext. */
  private discard(t: WebRTCTransport) { const manual = this.isHost && this.pendingT.get('manual') === t; t.close(); this.release(t); if (manual) { clearTimeout(this.manualT); void this.inviteManual('Die Verbindung ist abgebrochen, bevor dein Mitspieler beitreten konnte. Sende ihm den neuen Einladungstext.'); } }
  private make(ice: RTCIceServer[], cand: ((c: RTCIceCandidateInit | null) => void) | null, asHost: boolean, manual = false): WebRTCTransport {
    const t = new WebRTCTransport(ice, asHost ? GUEST : undefined, manual), g = this.gen; t.onCandidate = cand; let budget = 0, since = Date.now();
    t.onReliable = (x) => {
      if (g !== this.gen) return; if (t === this.t) this.heard();
      if (asHost) { if (Date.now() - since > 1000) { since = Date.now(); budget = 0; } if (++budget > 120) return; }
      let m: any; try { m = JSON.parse(x); } catch { return; } if (!m || typeof m !== 'object') return; if (asHost) this.fromClient(t, m); else if (t === this.t) this.fromHost(m);
    };
    t.onFast = (b) => { if (g !== this.gen || t !== this.t) return; this.heard(); asHost ? this.link?.receive(b) : this.client?.onFast(b); };
    t.onClose = () => { if (g !== this.gen) return; if (t === this.t) this.lost(); else this.discard(t); };
    if (!asHost) t.onOpen = () => { if (g !== this.gen) return; clearTimeout(this.manualT); this.release(t); this.t = t; this.lastHeard = Date.now(); this.sendHost({ t: 'hello', v: PROTOCOL, token: this.seat?.token ?? null, setup: this.h.setup(), ready: this.ready }); };
    return t;
  }
  /** Lebenszeichen der Gegenseite. Beendet eine Stille beim Kopiertext; die Welt wird dann wie nach einer Wiederverbindung angeknüpft. */
  private heard() {
    this.lastHeard = Date.now(); if (!this.quiet) return; this.quiet = false; this.set({ status: 'connected' }); if (this.link) { this.link.attach(this.t!); this.announce(); } this.refresh(); this.h.toast('Die Verbindung steht wieder.', 'good');
  }
  private sendHost(m: ClientMsg) { this.t?.sendReliable(JSON.stringify(m)); } private sendClient(m: ToClient, t = this.t) { t?.sendReliable(JSON.stringify(m)); }

  private refuse(t: WebRTCTransport, reason: string) { this.sendClient({ t: 'refuse', reason }, t); setTimeout(() => { if (t !== this.t) this.discard(t); }, 500); }
  private partnerSetup(raw: unknown) { if (!this.partner) return; try { this.partner.setup = sanitizeSetup(raw); } catch { return; } this.link?.host.world.updateSetup(this.link.player.id, this.partner.setup); this.refresh(); }
  private fromClient(t: WebRTCTransport, m: ClientMsg) {
    if (m.t === 'hello') {
      if (t === this.t) { if (this.partner) { this.partner.ready = !!m.ready; this.partnerSetup(m.setup); this.check(); } return; }
      if (m.v !== PROTOCOL) return this.refuse(t, 'Unterschiedliche Spielversionen. Bitte beide die Seite neu laden.');
      if (this.partner && m.token !== this.partner.token) return this.refuse(t, 'Dieses Duo ist bereits vollständig.');
      let setup: PlayerSetup; try { setup = sanitizeSetup(m.setup); } catch { return this.refuse(t, 'Ungültige Charakterdaten.'); }
      // Ein noch verbundenes altes Fenster (z. B. duplizierter Tab) muss gehen, sonst holen sich beide den Platz endlos gegenseitig zurück.
      const back = !!this.partner, known = !back && this.known !== null && m.token === this.known, old = this.t; this.release(t); this.t = t; clearTimeout(this.manualT); this.lostAt = 0; this.lastHeard = Date.now();
      if (old?.open) this.refuse(old, 'Dein Platz wurde in einem anderen Fenster übernommen.'); else old?.close();
      this.partner = { setup, ready: !!m.ready, token: this.partner?.token ?? (known ? this.known! : crypto.randomUUID()) }; this.known = null; this.saveRoom();
      if (this.last && this.last.token === m.token) this.sendClient(this.last.m);
      this.sendClient({ t: 'welcome', token: this.partner.token, resumed: back }); this.set({ status: 'connected', error: null, note: null });
      this.h.toast(back || known ? `${setup.name} ist zurück.` : `${setup.name} ist beigetreten.`, 'good');
      if (this.link) { this.link.host.world.updateSetup(this.link.player.id, setup); this.link.attach(t); this.announce(); } this.refresh(); return this.check();
    }
    if (t !== this.t || !this.partner) return;
    if (m.t === 'ready') { this.partner.ready = !!m.v; this.refresh(); this.check(); }
    else if (m.t === 'setup') this.partnerSetup(m.setup);
    else if (m.t === 'cmd') { if (this.link && (m.c?.cmd === 'dialog' || m.c?.cmd === 'ping')) this.link.host.world.command(this.link.player.id, m.c); }
    // Der Lauf kann schon vorbei sein und der Host nicht mehr rechnen: Ergebnis dann ohne weiteren Tick nachreichen.
    else if (m.t === 'entered') { if (this.link && m.session === this.link.session) { this.link.entered = true; const end = this.link.summary(); if (end) this.sendClient(end); } }
    else if (m.t === 'ping') this.sendClient({ t: 'pong', at: m.at }); else if (m.t === 'bye') this.dropPartner('hat das Duo verlassen');
  }
  private fromHost(m: ToClient) {
    if (m.t === 'welcome') {
      if (this.seat?.token !== m.token) this.seat = { code: this.lobby.code, token: m.token, settled: 0 }; writeSeat(this.seat); this.lostAt = this.seek = 0; this.set({ status: 'connected', error: null, note: null });
      // Du warst zu lange fort oder die Seite des Hosts wurde neu geladen.
      if (m.resumed === false && this.client) { this.client = null; this.h.toast('Eure gemeinsame Welt besteht nicht mehr. Ihr seid weiter ein Duo.', 'info'); this.h.partnerGone(true); }
    } else if (m.t === 'refuse') { const had = !!this.client, r = String(m.reason); this.forget(); this.leave(); this.set({ status: 'failed', error: r }); if (had) { this.h.partnerGone(true); this.h.toast(r, 'bad'); } }
    else if (m.t === 'lobby') { this.set({ players: m.players.map((p) => ({ ...p, local: !p.host })) }); if (m.note) this.h.toast(String(m.note), 'info'); }
    else if (m.t === 'start') {
      if (this.client?.sessionNo === m.session) return this.client.attach(this.t!);
      const c = (this.client = new ClientSession(m.session, m.spec, m.playerId, this.h.setup(), this.t)); this.worlds.set(c, { seat: this.seat, settled: m.session <= (this.seat?.settled ?? 0), end: null }); this.h.clientStart(c);
    } else if (m.t === 'end') this.runEnded(m);
    else if (m.t === 'pong') this.set({ ping: Date.now() - m.at }); else if (m.t === 'bye') { const had = !!this.client; this.forget(); this.leave(); this.h.partnerGone(had); this.h.toast('Der Host hat das Spiel beendet.', 'bad'); }
    else this.client?.onHost(m);
  }
  private runEnded(m: EndMsg) {
    const c = this.client, w = c && this.worlds.get(c);
    if (!c) { if (this.seat && m.session > this.seat.settled) { this.seatSettled(this.seat, m.session); this.h.lostRun(m); } return; }
    if (!w || w.settled || m.session !== c.sessionNo) return; w.end = m; if (over(c)) c.finish(m); else c.onHost(m);
  }
  /** Der Host kennt den Platz nicht mehr. */ private forget() { this.seat = null; writeSeat(null); }
  setReady(v: boolean) { this.ready = v; if (this.isHost) { this.refresh(); this.check(); } else this.sendHost({ t: 'ready', v }); }
  /** Charakter/Ausrüstung geändert. Beim Gast geht es über seine jüngste Welt, damit auch deren Vorhersage stimmt. */
  setupChanged() { if (!this.active) return; if (this.isHost) return this.refresh(); const setup = this.h.setup(); if (this.client) this.client.command({ cmd: 'setup', setup }); else this.sendHost({ t: 'setup', setup }); }
  private check() { if (this.isHost && this.partner?.ready && this.t?.open && !this.link && (this.ready || this.h.inWorld())) this.h.allReady(); }
  /** Host: kurze Mitteilung an den Gast */ notify(note: string) { if (this.isHost) this.sendClient({ t: 'lobby', players: this.lobby.players, note }); }
  private refresh() {
    if (this.lobby.role === null) return; const s = this.h.setup(), row = (x: PlayerSetup, ready: boolean, host: boolean, local: boolean, connected: boolean): LobbyPlayer => ({ name: x.name, classId: x.classId, level: x.level, ready, host, local, connected });
    const players = [row(s, this.ready, this.isHost, true, true)]; if (this.partner) players.push(row(this.partner.setup, this.partner.ready, false, false, !!this.t?.open && !this.quiet)); this.set({ players }); if (this.isHost && this.t?.open) this.sendClient({ t: 'lobby', players });
  }
  /** Host: neue Welt gestartet; bindet den Mitspieler ein. */
  bind(s: LocalSession) { this.keepResult(); this.link?.detach(); this.link = null; if (!this.isHost || !this.partner) return; this.link = new HostLink(s, ++this.sessionNo, this.partner.setup); this.saveRoom(); if (this.t?.open) { this.link.attach(this.t); this.announce(); } }
  private announce() { const l = this.link!; this.sendClient({ t: 'start', session: l.session, spec: l.host.state.spec, playerId: l.player.id }); }
  /** Host verlässt die Welt eines beendeten Laufs: Endstand aufheben und dem Gast vor allem Weiteren schicken. */
  private keepResult() { const m = this.link?.summary(); if (!m || !this.partner) return; this.last = { token: this.partner.token, m }; if (this.t?.open) this.sendClient(m); }

  private heartbeat() {
    const now = Date.now(), slept = now - this.beatAt, manual = !!this.lobby.manual; this.beatAt = now; if (this.seek > 0) this.seek = Math.max(1, this.seek - Math.min(1000, slept));
    if (this.isHost && this.sig && now - this.savedAt > 10_000) this.saveRoom();
    if (this.t?.open) {
      if (!this.isHost && now - this.pingT > 1000) { this.pingT = now; this.sendHost({ t: 'ping', at: now }); }
      // War diese Seite selbst angehalten, sagt die Stille nichts über die Gegenseite.
      if (manual && slept > 2000) this.lastHeard = now; const still = now - this.lastHeard;
      if (still > (manual ? REJOIN_WINDOW * 1000 : SILENCE)) { this.t.close(); this.lost(); } else if (manual && still > SILENCE && !this.quiet) this.hush();
    } else if (this.lostAt) {
      if (now - this.lostAt > REJOIN_WINDOW * 1000) { if (this.isHost) this.dropPartner('ist nicht zurückgekehrt'); else if (this.client) this.giveUp('Die Verbindung konnte nicht wiederhergestellt werden.');
        // Noch keine gemeinsame Welt: Der Gastgeber ist wohl länger im Messenger, also weiter wie beim ersten Beitritt.
        else { this.lostAt = 0; this.seek = SEARCH; this.misses = 0; this.set({ status: 'connecting', note: AGAIN.host }); this.refresh(); } }
      else if (!this.isHost && now - this.retryT > REDIAL) { this.retryT = now; void this.dial(true); }
    } else if (this.t) this.lost(); // geschlossen, ohne dass es gemeldet wurde
    else if (this.seek > 0 && !this.busy && now - this.retryT > REDIAL) void this.dial(false);
  }
  /** Gast: Der Host bleibt weg, die gemeinsame Welt endet. */
  private giveUp(error: string) { const had = !!this.client; this.leave(); this.set({ status: 'failed', error }); this.h.partnerGone(had); }
  /** Kopiertext: Niemand kann neu vermitteln. Statt nach kurzer Stille zu schließen, bleibt die Verbindung offen, falls die Gegenseite nur die App gewechselt hat. */
  private hush() {
    if (this.isHost && !this.partner) return; this.quiet = true; this.link?.detach(); this.set({ status: 'reconnecting' }); this.refresh();
    this.h.toast('Dein Mitspieler meldet sich nicht. Die Verbindung bleibt noch eine Minute offen.', 'bad');
  }
  private lost() {
    if (this.lostAt || !this.active) return; this.t = null; this.quiet = false; if (this.isHost && !this.partner) return;
    if (this.lobby.manual) { // endgültig: Per Kopiertext wählt niemand neu
      if (this.isHost) return this.dropPartner('ist nicht mehr verbunden. Für ein neues Duo braucht ihr einen neuen Einladungstext');
      const why = 'Die Verbindung ist abgebrochen. Per Kopiertext lässt sie sich nicht erneuern; lass dir einen neuen Einladungstext geben.'; this.h.toast(why, 'bad'); return this.giveUp(why);
    }
    this.lostAt = Date.now(); this.link?.detach(); this.client?.detach(); this.set({ status: 'reconnecting' }); this.refresh(); this.h.toast('Verbindung unterbrochen – Wiederverbindung läuft …', 'bad');
  }
  private dropPartner(why: string) {
    const n = this.partner?.setup.name ?? 'Dein Partner', t = this.t, bound = !!this.link; this.keepResult(); this.t = null; t?.close(); this.lostAt = 0; this.quiet = false; this.partner = this.known = null; this.link?.dispose(); this.link = null; this.saveRoom();
    this.set({ status: this.sig ? 'waiting' : 'offline' }); this.refresh(); this.h.toast(`${n} ${why}.`, 'info'); this.h.partnerGone(bound);
  }
  command(c: GameCommand) { this.sendHost({ t: 'cmd', c }); }
  /** Bewusstes Verlassen: Auch die Einladung erlischt. Beim bloßen Schließen oder Verwerfen der Seite läuft das nicht. */
  leave() {
    if (this.isHost) this.keepResult(); const t = this.t;
    if (t) { t.sendReliable(JSON.stringify({ t: 'bye' })); setTimeout(() => t.close(), 150); }
    // Den Platz erst aufgeben, wenn der Host den Abschied vermutlich hört; sonst hält er ihn für die Rückkehr frei.
    if (!this.isHost && t?.open && Date.now() - this.lastHeard < 3000) this.forget();
    this.gen++; this.abortDial?.(); for (const p of this.pendingT.values()) p.close(); this.pendingT.clear(); this.early.clear(); this.sig?.close(); clearInterval(this.timer); clearTimeout(this.reopenT); clearTimeout(this.manualT); this.link?.dispose(); writeRoom(null); this.free?.();
    this.sig = this.t = this.link = this.client = this.partner = this.abortDial = this.known = this.free = null; this.ready = this.busy = this.quiet = false; this.lostAt = this.seek = this.reopenT = 0; this.slip = ''; this.lobby = blank(); this.h.changed();
  }
}
