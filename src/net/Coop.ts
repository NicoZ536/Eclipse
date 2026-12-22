import type { LobbyPlayer, LobbyState } from '../contracts/app';
import type { GameCommand, MapSpec, PlayerSetup } from '../contracts/sim';
import type { LocalSession } from '../app/LocalSession';
import { ClientSession } from './ClientSession';
import { HostLink } from './HostLink';
import { PROTOCOL, REJOIN_WINDOW, type ClientMsg, type HostMsg } from './protocol';
import { PUBLIC_SIGNALING, PeerSignaling, SignalingError, type Signaling } from './signaling';
import { WebRTCTransport } from './WebRTCTransport';
import { sanitizeSetup } from './validate';

export interface CoopHooks {
  setup(): PlayerSetup; signalingUrl(): string; changed(): void;
  /** beide bereit (nur Host) */ allReady(): void;
  /** Host hat eine neue Welt gestartet (nur Client) */ clientStart(s: ClientSession): void;
  /** Mitspieler endgültig weg */ partnerGone(): void; toast(text: string, tone: 'info' | 'good' | 'bad'): void;
}
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIX = 'rogue-duo-eclipse-';
const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHA[b % ALPHA.length]).join('');
export const cleanCode = (t: string) => { const m = /[?&#]koop=([A-Z0-9]+)/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); };
const pack = (d: RTCSessionDescriptionInit) => btoa(JSON.stringify({ v: PROTOCOL, ...d })), unpack = (t: string): RTCSessionDescriptionInit => { const o = JSON.parse(atob(t.trim())); if (o.v !== PROTOCOL || !o.sdp) throw new Error(); return { type: o.type, sdp: o.sdp }; };
const blank = (): LobbyState => ({ status: 'offline', role: null, code: '', link: '', error: null, ping: 0, players: [], manual: null });

/** Lobby und Lebenszyklus einer Zweierverbindung: Einladung, Beitritt, Wiederverbindung, Start der Welten. */
export class Coop {
  lobby: LobbyState = blank(); private sig: Signaling | null = null; private t: WebRTCTransport | null = null; private pendingT = new Map<string, WebRTCTransport>(); private token: string | null = null; private partner: { setup: PlayerSetup; ready: boolean; token: string } | null = null; private ready = false;
  private link: HostLink | null = null; private client: ClientSession | null = null; private sessionNo = 0; private lostAt = 0; private lastHeard = 0; private timer = 0; private pingT = 0; private retryT = 0; private busy = false; private gen = 0;
  constructor(private h: CoopHooks) {}
  get active() { return this.lobby.role !== null; } get isHost() { return this.lobby.role === 'host'; } get hasPartner() { return !!this.partner; }
  private set(p: Partial<LobbyState>) { this.lobby = { ...this.lobby, ...p }; this.h.changed(); }
  private url() { return this.h.signalingUrl() || (import.meta.env?.VITE_SIGNALING_URL as string | undefined) || PUBLIC_SIGNALING; }
  private startTimer() { clearInterval(this.timer); this.timer = window.setInterval(() => this.heartbeat(), 250); }

  // ------------------------------------------------------------ Host
  async host() {
    this.leave(); const g = this.gen; this.set({ status: 'opening', role: 'host', error: null }); this.refresh(); this.startTimer();
    for (let i = 0; i < 4; i++) {
      const code = makeCode(), s = new PeerSignaling(this.url(), PREFIX + code);
      try { await s.connect(); if (g !== this.gen) return s.close(); this.sig = s; s.onSignal = (from, m) => void this.hostSignal(from, m); s.onDown = () => this.reopen(s); this.set({ status: 'waiting', code, link: `${location.origin}${location.pathname}?koop=${code}` }); return; }
      catch (e) { if (g !== this.gen) return; if (e instanceof SignalingError && e.code === 'taken') continue; this.set({ status: 'failed', error: `${e instanceof Error ? e.message : e} Du kannst euch auch ohne Server per Kopiertext verbinden.` }); return; }
    }
  }
  /** Vermittlung weggebrochen: für spätere Wiederverbindung erneut anmelden; die Spielverbindung läuft weiter. */
  private reopen(s: Signaling, wait = 2000) { const g = this.gen; setTimeout(() => { if (g !== this.gen || this.sig !== s) return; s.connect().catch(() => this.reopen(s, Math.min(20000, wait * 2))); }, wait); }
  private async hostSignal(from: string, m: { kind: string; data: any }) {
    if (m.kind === 'offer') {
      if (this.t?.open && !this.partner) return; const t = this.make(await this.sig!.iceServers(), (c) => c && this.sig?.send(from, { kind: 'candidate', data: c }), true);
      this.pendingT.get(from)?.close(); this.pendingT.set(from, t); if (this.pendingT.size > 6) { const k = this.pendingT.keys().next().value!; this.pendingT.get(k)?.close(); this.pendingT.delete(k); }
      try { this.sig?.send(from, { kind: 'answer', data: await t.answer(m.data) }); } catch { t.close(); this.pendingT.delete(from); }
    } else if (m.kind === 'candidate') await this.pendingT.get(from)?.candidate(m.data);
  }
  async hostManual() {
    this.leave(); const g = this.gen; this.set({ status: 'opening', role: 'host', manual: { offer: '', answer: '' }, error: null }); this.refresh(); this.startTimer();
    const t = this.make([{ urls: 'stun:stun.l.google.com:19302' }], null, true); this.pendingT.set('manual', t); await t.offer(); const d = await t.gathered(); if (g === this.gen) this.set({ status: 'waiting', manual: { offer: pack(d), answer: '' } });
  }
  async acceptManual(text: string) { try { await this.pendingT.get('manual')!.accept(unpack(text)); this.set({ status: 'connecting', error: null }); } catch { this.set({ error: 'Dieser Antworttext ist ungültig oder abgelaufen.' }); } }

  // ------------------------------------------------------------ Client
  async join(input: string) {
    const code = cleanCode(input); this.leave(); this.set({ role: 'client', code, status: 'connecting', error: null }); this.refresh(); if (code.length !== 6) return this.set({ status: 'failed', error: 'Der Einladungscode hat sechs Zeichen.' });
    this.startTimer(); await this.dial(false);
  }
  private async dial(again: boolean) {
    if (this.busy) return; this.busy = true; const g = this.gen, s = new PeerSignaling(this.url(), `${PREFIX}g-${crypto.randomUUID().slice(0, 13)}`); let t: WebRTCTransport | null = null;
    const giveUp = (msg: string) => { t?.close(); s.close(); this.busy = false; if (g === this.gen && !again) this.set({ status: 'failed', error: msg }); };
    try {
      await s.connect(); if (g !== this.gen) { s.close(); this.busy = false; return; } const ice = await s.iceServers(), host = PREFIX + this.lobby.code;
      t = this.make(ice, (c) => c && s.send(host, { kind: 'candidate', data: c }), false); const to = setTimeout(() => giveUp('Kein Spieler unter diesem Code erreichbar. Code prüfen; hinter strengen Netzwerken wird ein TURN-Server benötigt.'), again ? 9000 : 16000);
      s.onSignal = (from, m) => { if (from !== host) return; if (m.kind === 'answer') void t!.accept(m.data); else if (m.kind === 'candidate') void t!.candidate(m.data); else if (m.kind === 'leave' && !t!.open) { clearTimeout(to); giveUp('Unter diesem Code wartet niemand.'); } };
      const open = t.onOpen; t.onOpen = () => { clearTimeout(to); this.busy = false; s.close(); if (g !== this.gen) return t!.close(); open?.(); }; s.send(host, { kind: 'offer', data: await t.offer() });
    } catch (e) { giveUp(e instanceof Error ? e.message : String(e)); }
  }
  async joinManual(offer: string) {
    this.leave(); const g = this.gen; this.set({ role: 'client', status: 'connecting', manual: { offer: '', answer: '' }, error: null }); this.refresh(); this.startTimer();
    try { const t = this.make([{ urls: 'stun:stun.l.google.com:19302' }], null, false); await t.answer(unpack(offer)); const d = await t.gathered(); if (g === this.gen) this.set({ manual: { offer: '', answer: pack(d) } }); } catch { this.set({ status: 'failed', error: 'Dieser Einladungstext ist ungültig.' }); }
  }

  // ------------------------------------------------------------ gemeinsam
  private make(ice: RTCIceServer[], cand: ((c: RTCIceCandidateInit | null) => void) | null, asHost: boolean): WebRTCTransport {
    const t = new WebRTCTransport(ice), g = this.gen; t.onCandidate = cand; let budget = 0, since = Date.now();
    t.onReliable = (x) => { if (g !== this.gen) return; this.lastHeard = Date.now(); if (asHost) { if (Date.now() - since > 1000) { since = Date.now(); budget = 0; } if (++budget > 120 || x.length > 60000) return; } let m: any; try { m = JSON.parse(x); } catch { return; } asHost ? this.fromClient(t, m) : this.fromHost(m); };
    t.onFast = (b) => { if (g !== this.gen || t !== this.t) return; this.lastHeard = Date.now(); asHost ? this.link?.receive(b) : this.client?.onFast(b); };
    t.onClose = () => { if (g === this.gen && t === this.t) this.lost(); };
    if (!asHost) t.onOpen = () => { if (g !== this.gen) return; this.t = t; this.lastHeard = Date.now(); this.sendHost({ t: 'hello', v: PROTOCOL, token: this.token, setup: this.h.setup(), ready: this.ready }); };
    return t;
  }
  private sendHost(m: ClientMsg) { this.t?.sendReliable(JSON.stringify(m)); } private sendClient(m: HostMsg, t = this.t) { t?.sendReliable(JSON.stringify(m)); }

  private fromClient(t: WebRTCTransport, m: ClientMsg) {
    if (m.t === 'hello') {
      if (m.v !== PROTOCOL) { this.sendClient({ t: 'refuse', reason: 'Unterschiedliche Spielversionen. Bitte beide die Seite neu laden.' }, t); return; }
      if (this.partner && m.token !== this.partner.token) { this.sendClient({ t: 'refuse', reason: 'Dieses Duo ist bereits vollständig.' }, t); return; }
      let setup: PlayerSetup; try { setup = sanitizeSetup(m.setup); } catch { this.sendClient({ t: 'refuse', reason: 'Ungültige Charakterdaten.' }, t); return; }
      const back = !!this.partner; this.t?.close(); this.t = t; this.lostAt = 0; this.lastHeard = Date.now(); this.partner = { setup, ready: m.ready, token: this.partner?.token ?? crypto.randomUUID() };
      this.sendClient({ t: 'welcome', token: this.partner.token }); this.set({ status: 'connected', error: null }); this.refresh();
      this.h.toast(back ? `${setup.name} ist zurück.` : `${setup.name} ist beigetreten.`, 'good'); if (this.link) { this.link.attach(t); this.announce(); } return;
    }
    if (t !== this.t || !this.partner) return;
    if (m.t === 'ready') { this.partner.ready = !!m.v; this.refresh(); this.check(); }
    else if (m.t === 'setup') { try { this.partner.setup = sanitizeSetup(m.setup); this.link?.host.world.updateSetup(this.link.player.id, this.partner.setup); this.refresh(); } catch { /* verworfen */ } }
    else if (m.t === 'cmd') { if (this.link && (m.c?.cmd === 'dialog' || m.c?.cmd === 'ping')) this.link.host.world.command(this.link.player.id, m.c); }
    else if (m.t === 'entered') { if (this.link && m.session === this.link.session) this.link.entered = true; }
    else if (m.t === 'ping') this.sendClient({ t: 'pong', at: m.at }); else if (m.t === 'bye') this.dropPartner('hat das Duo verlassen');
  }
  private fromHost(m: HostMsg) {
    if (m.t === 'welcome') { this.token = m.token; this.lostAt = 0; this.set({ status: 'connected', error: null }); }
    else if (m.t === 'refuse') { const r = m.reason; this.leave(); this.set({ status: 'failed', error: r }); }
    else if (m.t === 'lobby') this.set({ players: m.players.map((p) => ({ ...p, local: !p.host })) });
    else if (m.t === 'start') { if (this.client && this.client.sessionNo === m.session) this.client.attach(this.t!); else { this.client = new ClientSession(m.session, m.spec, m.playerId, this.h.setup(), this.t); this.h.clientStart(this.client); } }
    else if (m.t === 'pong') this.set({ ping: Date.now() - m.at }); else if (m.t === 'bye') { this.leave(); this.h.partnerGone(); this.h.toast('Der Host hat das Spiel beendet.', 'bad'); }
    else this.client?.onHost(m);
  }
  setReady(v: boolean) { this.ready = v; if (this.isHost) { this.refresh(); this.check(); } else this.sendHost({ t: 'ready', v }); }
  /** Charakter/Ausrüstung geändert */ setupChanged() { if (this.active) { if (this.isHost) this.refresh(); else if (!this.client) this.sendHost({ t: 'setup', setup: this.h.setup() }); } }
  private check() { if (this.isHost && this.ready && this.partner?.ready && this.t?.open && !this.link) this.h.allReady(); }
  private refresh() {
    if (this.lobby.role === null) return; const s = this.h.setup(), row = (x: PlayerSetup, ready: boolean, host: boolean, local: boolean, connected: boolean): LobbyPlayer => ({ name: x.name, classId: x.classId, level: x.level, ready, host, local, connected });
    const players = [row(s, this.ready, this.isHost, true, true)]; if (this.partner) players.push(row(this.partner.setup, this.partner.ready, false, false, !!this.t?.open)); this.set({ players }); if (this.isHost && this.t?.open) this.sendClient({ t: 'lobby', players });
  }
  /** Host: neue Welt gestartet; bindet den Mitspieler ein. */
  bind(s: LocalSession) { this.link?.detach(); this.link = null; if (!this.isHost || !this.partner) return; this.link = new HostLink(s, ++this.sessionNo, this.partner.setup); if (this.t?.open) { this.link.attach(this.t); this.announce(); } }
  private announce() { const l = this.link!; this.sendClient({ t: 'start', session: l.session, spec: l.host.state.spec, playerId: l.player.id }); }

  private heartbeat() {
    const now = Date.now(); if (this.t?.open) { if (!this.isHost && now - this.pingT > 1000) { this.pingT = now; this.sendHost({ t: 'ping', at: now }); } if (now - this.lastHeard > 7000) { this.t.close(); this.lost(); } }
    else if (this.lostAt) {
      if (now - this.lostAt > REJOIN_WINDOW * 1000) { if (this.isHost) this.dropPartner('ist nicht zurückgekehrt'); else { this.leave(); this.set({ status: 'failed', error: 'Die Verbindung konnte nicht wiederhergestellt werden.' }); this.h.partnerGone(); } }
      else if (!this.isHost && !this.lobby.manual && now - this.retryT > 3000) { this.retryT = now; void this.dial(true); }
    }
  }
  private lost() { if (this.lostAt || !this.active) return; this.t = null; this.lostAt = Date.now(); this.link?.detach(); this.client?.detach(); if (this.isHost && !this.partner) { this.lostAt = 0; return; } this.set({ status: 'reconnecting' }); this.refresh(); this.h.toast('Verbindung unterbrochen – Wiederverbindung läuft …', 'bad'); }
  private dropPartner(why: string) { const n = this.partner?.setup.name ?? 'Dein Partner'; this.t?.close(); this.t = null; this.lostAt = 0; this.partner = null; this.link?.dispose(); this.link = null; this.set({ status: this.sig ? 'waiting' : 'offline' }); this.refresh(); this.h.toast(`${n} ${why}.`, 'info'); this.h.partnerGone(); }
  /** Client-Welt verlassen, Verbindung bleibt */ clearClient() { this.client = null; }
  command(c: GameCommand) { this.sendHost({ t: 'cmd', c }); }
  leave() { this.gen++; const m = JSON.stringify({ t: 'bye' }); this.t?.sendReliable(m); const t = this.t; if (t) setTimeout(() => t.close(), 150); for (const p of this.pendingT.values()) if (p !== t) p.close(); this.pendingT.clear(); this.sig?.close(); clearInterval(this.timer); this.link?.detach(); this.sig = this.t = this.link = this.client = this.partner = null; this.token = null; this.ready = this.busy = false; this.lostAt = 0; this.lobby = blank(); this.h.changed(); }
}
