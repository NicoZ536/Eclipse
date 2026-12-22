import type { Transport } from './transport';
const CHUNK = 12000;
/** Obergrenzen je Nachricht der Gegenseite: Zeichen auf `r`, Bytes auf `f`. */
export interface TransportLimits { chars: number; bytes: number }
const TRUSTED: TransportLimits = { chars: 8_000_000, bytes: 262_144 };
/** Zwei Datenkanäle über eine Peer-Verbindung: `r` geordnet/garantiert, `f` ungeordnet ohne Wiederholung. */
export class WebRTCTransport implements Transport {
  open = false; onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  /** ICE-Kandidaten für die Vermittlung (null = fertig) */ onCandidate: ((c: RTCIceCandidateInit | null) => void) | null = null;
  readonly pc: RTCPeerConnection; private r: RTCDataChannel; private f: RTCDataChannel; private parts: string[] = []; private size = 0; private early: RTCIceCandidateInit[] = []; private closed = false; private grace = 0;
  /** `patient`: vor dem ersten Öffnen gilt 'failed' nicht als Ende – beim Kopiertext antwortet die Gegenseite oft erst nach Minuten. */
  constructor(ice: RTCIceServer[], private limits: TransportLimits = TRUSTED, private patient = false) {
    this.pc = new RTCPeerConnection({ iceServers: ice });
    // Ausgehandelte Kanäle mit festen IDs: beide Seiten legen sie gleich an.
    this.r = this.pc.createDataChannel('r', { negotiated: true, id: 1, ordered: true }); this.f = this.pc.createDataChannel('f', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 }); this.f.binaryType = 'arraybuffer';
    const check = () => { if (!this.open && this.r.readyState === 'open' && this.f.readyState === 'open') { this.open = true; this.onOpen?.(); } }; this.r.onopen = this.f.onopen = check;
    this.r.onclose = () => this.fail('Kanal geschlossen');
    this.r.onmessage = (e) => this.receive(e.data);
    // Text würde `new Uint8Array` als Länge deuten.
    this.f.onmessage = (e) => { if (e.data instanceof ArrayBuffer && e.data.byteLength <= this.limits.bytes) this.onFast?.(new Uint8Array(e.data)); };
    this.pc.onicecandidate = (e) => this.onCandidate?.(e.candidate ? e.candidate.toJSON() : null);
    this.pc.onconnectionstatechange = () => { const s = this.pc.connectionState; clearTimeout(this.grace); if (s === 'failed') { if (this.open || !this.patient) this.fail('Direktverbindung nicht möglich'); } else if (s === 'disconnected' && (this.open || !this.patient)) this.grace = window.setTimeout(() => this.fail('Verbindung verloren'), 4000); };
  }
  /** Setzt Teilstücke zusammen ('c' = Fortsetzung folgt, 'e' = letztes); überlange Nachrichten beenden die Verbindung. */
  private receive(t: unknown) {
    if (this.closed) return; if (typeof t !== 'string') return this.fail('Ungültige Daten');
    this.parts.push(t.slice(1)); this.size += t.length - 1;
    if (this.size > this.limits.chars || this.parts.length > this.limits.chars / CHUNK + 1) { this.parts = []; return this.fail('Zu große Nachricht'); }
    if (t[0] === 'e') { const m = this.parts.join(''); this.parts = []; this.size = 0; this.onReliable?.(m); }
  }
  async offer() { await this.pc.setLocalDescription(await this.pc.createOffer()); return this.pc.localDescription!.toJSON(); }
  async answer(o: RTCSessionDescriptionInit) { await this.pc.setRemoteDescription(o); await this.flush(); await this.pc.setLocalDescription(await this.pc.createAnswer()); return this.pc.localDescription!.toJSON(); }
  async accept(a: RTCSessionDescriptionInit) { await this.pc.setRemoteDescription(a); await this.flush(); }
  async candidate(c: RTCIceCandidateInit) { if (!this.pc.remoteDescription) { if (this.early.length < 64) this.early.push(c); } else await this.pc.addIceCandidate(c).catch(() => {}); }
  private async flush() { for (const c of this.early.splice(0)) await this.pc.addIceCandidate(c).catch(() => {}); }
  /** Wartet, bis alle Kandidaten in der Beschreibung stehen (Verbindung ohne Server). */
  gathered(): Promise<RTCSessionDescriptionInit> { return new Promise((ok) => { const end = () => ok(this.pc.localDescription!.toJSON()); if (this.pc.iceGatheringState === 'complete') return end(); const t = setTimeout(end, 5000); this.pc.addEventListener('icegatheringstatechange', () => { if (this.pc.iceGatheringState === 'complete') { clearTimeout(t); end(); } }); }); }
  sendReliable(t: string) { if (this.r.readyState !== 'open') return; for (let i = 0; i < t.length || i === 0; i += CHUNK) this.r.send((i + CHUNK >= t.length ? 'e' : 'c') + t.slice(i, i + CHUNK)); }
  sendFast(d: Uint8Array) { if (this.f.readyState === 'open' && this.f.bufferedAmount < 65536) this.f.send(d as Uint8Array<ArrayBuffer>); }
  private fail(reason: string) { if (this.closed) return; this.close(); this.onClose?.(reason); }
  close() { if (this.closed) return; this.closed = true; this.open = false; clearTimeout(this.grace); this.r.onclose = null; try { this.pc.close(); } catch { /* bereits zu */ } }
}
