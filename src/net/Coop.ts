import type { LobbyPlayer, LobbyState } from '../contracts/app';
import type { GameCommand, PlayerSetup } from '../contracts/sim';
import type { LocalSession } from '../app/LocalSession';
import { ClientSession } from './ClientSession';
import { HostLink } from './HostLink';
import { PROTOCOL, REJOIN_WINDOW, type ClientMsg, type HostMsg } from './protocol';
import { PUBLIC_SIGNALING, PeerSignaling, SignalingError, type Signaling } from './signaling';
import { WebRTCTransport, type TransportLimits } from './WebRTCTransport';
import { sanitizeSetup } from './validate';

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
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIX = 'rogue-duo-eclipse-', STUN: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
/** Grenzen für Nachrichten des Gasts */ const GUEST: TransportLimits = { chars: 60_000, bytes: 2048 };
const MAX_PENDING = 6, MAX_CANDIDATES = 32, MANUAL_HOST = 30_000, MANUAL_GUEST = 600_000;
const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHA[b % ALPHA.length]).join('');
export const cleanCode = (t: string) => { const m = /[?&#]koop=([A-Z0-9]+)/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); };
const pack = (d: RTCSessionDescriptionInit) => btoa(JSON.stringify({ v: PROTOCOL, ...d })), unpack = (t: string): RTCSessionDescriptionInit => { const o = JSON.parse(atob(t.trim())); if (o.v !== PROTOCOL || !o.sdp) throw new Error(); return { type: o.type, sdp: o.sdp }; };
const blank = (): LobbyState => ({ status: 'offline', role: null, code: '', link: '', error: null, ping: 0, players: [], manual: null });

/** Platz beim Host. Liegt je Tab in sessionStorage, damit er das Neuladen der Seite übersteht; `settled` = zuletzt abgerechnete Welt. */
interface Seat { code: string; token: string; settled: number }
const SEAT = 'rogue-duo-eclipse-seat';
const readSeat = (): Seat | null => { try { const s = JSON.parse(sessionStorage.getItem(SEAT) ?? 'null'); return typeof s?.code === 'string' && typeof s.token === 'string' ? { code: s.code, token: s.token, settled: Number(s.settled) || 0 } : null; } catch { return null; } };
const writeSeat = (s: Seat | null) => { try { if (s?.code) sessionStorage.setItem(SEAT, JSON.stringify(s)); else sessionStorage.removeItem(SEAT); } catch { /* gesperrter Speicher: Platz gilt nur bis zum Neuladen */ } };
const over = (s: ClientSession) => s.state.run.phase === 'victory' || s.state.run.phase === 'failed';

/** Lobby und Lebenszyklus einer Zweierverbindung: Einladung, Beitritt, Wiederverbindung, Start der Welten. */
export class Coop {
  lobby: LobbyState = blank(); private gen = 0; private ready = false; private timer = 0; private lostAt = 0; private lastHeard = 0;
  private sig: Signaling | null = null; private reopenT = 0; private manualT = 0;
  /** aktive Verbindung */ private t: WebRTCTransport | null = null; /** im Aufbau oder noch ohne gültiges 'hello' */ private pendingT = new Map<string, WebRTCTransport>();
  /** ICE-Kandidaten, die eintreffen, bevor der Transport steht */ private early = new Map<string, RTCIceCandidateInit[]>();
  // Host
  private partner: { setup: PlayerSetup; ready: boolean; token: string } | null = null; private link: HostLink | null = null; private sessionNo = 0;
  /** letztes Laufergebnis des Mitspielers; geht bei seiner Rückkehr erneut hinaus */ private last: { token: string; m: EndMsg } | null = null;
  // Client
  private client: ClientSession | null = null; private seat: Seat | null = null; private pingT = 0; private retryT = 0; private busy = false; private abortDial: (() => void) | null = null;
  private worlds = new WeakMap<ClientSession, { seat: Seat | null; settled: boolean; end: EndMsg | null }>();
  constructor(private h: CoopHooks) {}
  get active() { return this.lobby.role !== null; } get isHost() { return this.lobby.role === 'host'; } get hasPartner() { return !!this.partner; }
  /** Der Mitspieler gehört zur laufenden Welt (auch während einer kurzen Unterbrechung) */ get partnerInWorld() { return !!this.link; }
  /** Als Gast wirklich mit einem Host verbunden oder auf dem Weg zurück zu ihm */ get isGuest() { return this.lobby.role === 'client' && (this.lobby.status === 'connected' || this.lobby.status === 'reconnecting'); }
  private set(p: Partial<LobbyState>) { this.lobby = { ...this.lobby, ...p }; this.h.changed(); }
  private url() { return this.h.signalingUrl() || (import.meta.env?.VITE_SIGNALING_URL as string | undefined) || PUBLIC_SIGNALING; }
  private startTimer() { clearInterval(this.timer); this.timer = window.setInterval(() => this.heartbeat(), 250); }

  // ------------------------------------------------------------ Host
  async host() {
    this.leave(); const g = this.gen; this.set({ status: 'opening', role: 'host', error: null }); this.refresh(); this.startTimer(); let error = 'Kein freier Einladungscode gefunden.';
    for (let i = 0; i < 4; i++) {
      const code = makeCode(), s = new PeerSignaling(this.url(), PREFIX + code);
      try { await s.connect(); if (g !== this.gen) return s.close(); this.sig = s; s.onSignal = (from, m) => void this.hostSignal(from, m); s.onDown = () => this.reopen(s); this.set({ status: 'waiting', code, link: `${location.origin}${location.pathname}?koop=${code}` }); return; }
      catch (e) { if (g !== this.gen) return; if (e instanceof SignalingError && e.code === 'taken') continue; error = e instanceof Error ? e.message : String(e); break; }
    }
    this.set({ status: 'failed', error: `${error} Du kannst euch auch ohne Server per Kopiertext verbinden.` });
  }
  /** Vermittlung weggebrochen: für spätere Wiederverbindung erneut anmelden; die Spielverbindung läuft weiter. */
  private reopen(s: Signaling, wait = 2000) {
    clearTimeout(this.reopenT); this.reopenT = window.setTimeout(() => { if (this.sig === s) s.connect().catch(() => { if (this.sig === s) this.reopen(s, Math.min(20000, wait * 2)); }); }, wait);
  }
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
    this.pendingT.get('manual')?.close(); const t = this.make(STUN, null, true, true); this.pendingT.set('manual', t); if (error) this.set({ status: 'failed', error, manual: { offer: '', answer: '' } });
    try { await t.offer(); const d = await t.gathered(); if (this.pendingT.get('manual') === t) this.set({ status: error ? 'failed' : 'waiting', manual: { offer: pack(d), answer: '' } }); }
    catch { if (this.pendingT.get('manual') === t) this.set({ status: 'failed', error: 'Der Browser konnte keinen Einladungstext erstellen.' }); }
  }
  async acceptManual(text: string) {
    const t = this.pendingT.get('manual'); try { await t!.accept(unpack(text)); } catch { if (this.active) this.set({ error: 'Dieser Antworttext ist ungültig oder abgelaufen.' }); return; }
    if (this.pendingT.get('manual') !== t) return; this.set({ status: 'connecting', error: null });
    clearTimeout(this.manualT); this.manualT = window.setTimeout(() => { if (this.pendingT.get('manual') === t) void this.inviteManual('Keine Direktverbindung zustande gekommen. Sende deinem Mitspieler den neuen Einladungstext; in strengen Netzen hilft nur der Weg über den Einladungscode.'); }, MANUAL_HOST);
  }

  // ------------------------------------------------------------ Client
  async join(input: string) {
    const code = cleanCode(input); this.leave(); this.set({ role: 'client', code, status: 'connecting', error: null }); this.refresh(); if (code.length !== 6) return this.set({ status: 'failed', error: 'Der Einladungscode hat sechs Zeichen.' });
    if (this.seat?.code !== code) { const s = readSeat(); this.seat = s?.code === code ? s : null; }
    this.startTimer(); await this.dial(false);
  }
  private async dial(again: boolean) {
    if (this.busy) return; this.busy = true; const g = this.gen, s = new PeerSignaling(this.url(), `${PREFIX}g-${crypto.randomUUID().slice(0, 13)}`); let t: WebRTCTransport | null = null, done = false, to = 0;
    const stop = () => { done = true; clearTimeout(to); s.close(); if (g === this.gen) { this.busy = false; this.abortDial = null; } };
    const giveUp = (msg: string) => { if (done) return; stop(); t?.close(); if (g === this.gen && !again) this.set({ status: 'failed', error: msg }); };
    this.abortDial = () => { stop(); t?.close(); };
    try {
      await s.connect(); if (done) return; const ice = await s.iceServers(), host = PREFIX + this.lobby.code; if (done) return;
      t = this.make(ice, (c) => c && s.send(host, { kind: 'candidate', data: c }), false); to = window.setTimeout(() => giveUp('Kein Spieler unter diesem Code erreichbar. Code prüfen; hinter strengen Netzwerken wird ein TURN-Server benötigt.'), again ? 9000 : 16000);
      s.onSignal = (from, m) => { if (from !== host) return; if (m.kind === 'answer') t!.accept(m.data).catch(() => giveUp('Die Antwort des Hosts war unbrauchbar.')); else if (m.kind === 'candidate') void t!.candidate(m.data); else if (m.kind === 'leave' && !t!.open) giveUp('Unter diesem Code wartet niemand.'); };
      const open = t.onOpen; t.onOpen = () => { if (done) return t!.close(); stop(); open?.(); }; s.send(host, { kind: 'offer', data: await t.offer() });
    } catch (e) { giveUp(e instanceof Error ? e.message : String(e)); }
  }
  async joinManual(offer: string) {
    this.leave(); this.seat = null; this.set({ role: 'client', status: 'connecting', manual: { offer: '', answer: '' }, error: null }); this.refresh(); this.startTimer();
    const t = this.make(STUN, null, false, true); this.pendingT.set('manual', t); const mine = () => this.pendingT.get('manual') === t;
    const fail = (error: string) => { if (!mine()) return; t.close(); this.release(t); this.set({ status: 'failed', error }); };
    try {
      await t.answer(unpack(offer)); const d = await t.gathered(); if (!mine()) return; this.set({ manual: { offer: '', answer: pack(d) } });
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
      if (g !== this.gen) return; if (t === this.t) this.lastHeard = Date.now();
      if (asHost) { if (Date.now() - since > 1000) { since = Date.now(); budget = 0; } if (++budget > 120) return; }
      let m: any; try { m = JSON.parse(x); } catch { return; } if (!m || typeof m !== 'object') return; if (asHost) this.fromClient(t, m); else if (t === this.t) this.fromHost(m);
    };
    t.onFast = (b) => { if (g !== this.gen || t !== this.t) return; this.lastHeard = Date.now(); asHost ? this.link?.receive(b) : this.client?.onFast(b); };
    t.onClose = () => { if (g !== this.gen) return; if (t === this.t) this.lost(); else this.discard(t); };
    if (!asHost) t.onOpen = () => { if (g !== this.gen) return; clearTimeout(this.manualT); this.release(t); this.t = t; this.lastHeard = Date.now(); this.sendHost({ t: 'hello', v: PROTOCOL, token: this.seat?.token ?? null, setup: this.h.setup(), ready: this.ready }); };
    return t;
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
      const back = !!this.partner, old = this.t; this.release(t); this.t = t; clearTimeout(this.manualT); this.lostAt = 0; this.lastHeard = Date.now();
      if (old?.open) this.refuse(old, 'Dein Platz wurde in einem anderen Fenster übernommen.'); else old?.close();
      this.partner = { setup, ready: !!m.ready, token: this.partner?.token ?? crypto.randomUUID() };
      if (this.last && this.last.token === m.token) this.sendClient(this.last.m);
      this.sendClient({ t: 'welcome', token: this.partner.token, resumed: back }); this.set({ status: 'connected', error: null });
      this.h.toast(back ? `${setup.name} ist zurück.` : `${setup.name} ist beigetreten.`, 'good');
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
      if (this.seat?.token !== m.token) this.seat = { code: this.lobby.code, token: m.token, settled: 0 }; writeSeat(this.seat); this.lostAt = 0; this.set({ status: 'connected', error: null });
      if (m.resumed === false && this.client) { this.client = null; this.h.toast('Du warst zu lange fort. Eure gemeinsame Welt ist für dich beendet.', 'info'); this.h.partnerGone(true); }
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
    const players = [row(s, this.ready, this.isHost, true, true)]; if (this.partner) players.push(row(this.partner.setup, this.partner.ready, false, false, !!this.t?.open)); this.set({ players }); if (this.isHost && this.t?.open) this.sendClient({ t: 'lobby', players });
  }
  /** Host: neue Welt gestartet; bindet den Mitspieler ein. */
  bind(s: LocalSession) { this.keepResult(); this.link?.detach(); this.link = null; if (!this.isHost || !this.partner) return; this.link = new HostLink(s, ++this.sessionNo, this.partner.setup); if (this.t?.open) { this.link.attach(this.t); this.announce(); } }
  private announce() { const l = this.link!; this.sendClient({ t: 'start', session: l.session, spec: l.host.state.spec, playerId: l.player.id }); }
  /** Host verlässt die Welt eines beendeten Laufs: Endstand aufheben und dem Gast vor allem Weiteren schicken. */
  private keepResult() { const m = this.link?.summary(); if (!m || !this.partner) return; this.last = { token: this.partner.token, m }; if (this.t?.open) this.sendClient(m); }

  private heartbeat() {
    const now = Date.now(); if (this.t?.open) { if (!this.isHost && now - this.pingT > 1000) { this.pingT = now; this.sendHost({ t: 'ping', at: now }); } if (now - this.lastHeard > 7000) { this.t.close(); this.lost(); } }
    else if (this.lostAt) {
      if (now - this.lostAt > REJOIN_WINDOW * 1000) { if (this.isHost) this.dropPartner('ist nicht zurückgekehrt'); else { const had = !!this.client; this.leave(); this.set({ status: 'failed', error: 'Die Verbindung konnte nicht wiederhergestellt werden.' }); this.h.partnerGone(had); } }
      else if (!this.isHost && !this.lobby.manual && now - this.retryT > 3000) { this.retryT = now; void this.dial(true); }
    } else if (this.t) this.lost(); // geschlossen, ohne dass es gemeldet wurde
  }
  private lost() { if (this.lostAt || !this.active) return; this.t = null; this.lostAt = Date.now(); this.link?.detach(); this.client?.detach(); if (this.isHost && !this.partner) { this.lostAt = 0; return; } this.set({ status: 'reconnecting' }); this.refresh(); this.h.toast('Verbindung unterbrochen – Wiederverbindung läuft …', 'bad'); }
  private dropPartner(why: string) {
    const n = this.partner?.setup.name ?? 'Dein Partner', t = this.t, bound = !!this.link; this.keepResult(); this.t = null; t?.close(); this.lostAt = 0; this.partner = null; this.link?.dispose(); this.link = null;
    this.set({ status: this.sig ? 'waiting' : 'offline' }); this.refresh(); this.h.toast(`${n} ${why}.`, 'info'); this.h.partnerGone(bound);
  }
  command(c: GameCommand) { this.sendHost({ t: 'cmd', c }); }
  leave() {
    if (this.isHost) this.keepResult(); const t = this.t;
    if (t) { t.sendReliable(JSON.stringify({ t: 'bye' })); setTimeout(() => t.close(), 150); }
    // Den Platz erst aufgeben, wenn der Host den Abschied vermutlich hört; sonst hält er ihn für die Rückkehr frei.
    if (!this.isHost && t?.open && Date.now() - this.lastHeard < 3000) this.forget();
    this.gen++; this.abortDial?.(); for (const p of this.pendingT.values()) p.close(); this.pendingT.clear(); this.early.clear(); this.sig?.close(); clearInterval(this.timer); clearTimeout(this.reopenT); clearTimeout(this.manualT); this.link?.dispose();
    this.sig = this.t = this.link = this.client = this.partner = this.abortDial = null; this.ready = this.busy = false; this.lostAt = 0; this.lobby = blank(); this.h.changed();
  }
}
