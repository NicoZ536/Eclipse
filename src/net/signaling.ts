/**
 * Vermittlung der WebRTC-Verbindung. Protokoll: PeerServer (offenes WebSocket-Protokoll des PeerJS-Projekts). Damit funktionieren ohne
 * Codeänderung der eigene Server (server/signaling.mjs), `npx peer` und der öffentliche PeerJS-Dienst.
 */
import { relay } from './relay';

export interface Signal { kind: 'offer' | 'answer' | 'candidate' | 'leave'; data: any }
export interface Signaling {
  readonly id: string; connect(): Promise<void>; send(to: string, s: Signal): void;
  onSignal: ((from: string, s: Signal) => void) | null; onDown: (() => void) | null; close(): void; iceServers(): Promise<RTCIceServer[]>;
}
/** Zwei Anbieter: Fällt einer aus, kennt das Gerät seine öffentliche Adresse trotzdem. */ export const STUN: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
/** Direkte Wege und, falls eingerichtet, das Relay. */ export const iceBase = async (): Promise<RTCIceServer[]> => [...STUN, ...(await relay.servers())];
export const PUBLIC_SIGNALING = 'wss://0.peerjs.com/peerjs';
const TYPE = { offer: 'OFFER', answer: 'ANSWER', candidate: 'CANDIDATE', leave: 'LEAVE' } as const;
export class SignalingError extends Error { constructor(readonly code: 'unreachable' | 'taken' | 'refused', m: string) { super(m); } }

export class PeerSignaling implements Signaling {
  onSignal: Signaling['onSignal'] = null; onDown: Signaling['onDown'] = null; private ws: WebSocket | null = null; private closed = false;
  /** `token`: Wer sich mit demselben erneut anmeldet, behält seine Kennung, auch wenn der Server die alte Verbindung noch für lebendig hält. */
  constructor(private url: string, readonly id: string, readonly token: string = crypto.randomUUID()) {}
  connect(): Promise<void> {
    return new Promise((ok, fail) => {
      const u = `${this.url}${this.url.includes('?') ? '&' : '?'}key=peerjs&id=${encodeURIComponent(this.id)}&token=${this.token}&version=1.5.4`; let done = false, opened = false, beat = 0, ws: WebSocket;
      const bad = (e: SignalingError) => { if (!done) { done = true; clearTimeout(to); ws?.close(); fail(e); } }; const to = setTimeout(() => bad(new SignalingError('unreachable', 'Der Vermittlungsserver antwortet nicht.')), 9000);
      try { ws = new WebSocket(u); } catch { return bad(new SignalingError('refused', 'Ungültige Serveradresse.')); }
      this.ws = ws; ws.onerror = () => bad(new SignalingError('unreachable', 'Der Vermittlungsserver ist nicht erreichbar.'));
      // onDown nur nach einer bestätigten Anmeldung: Fehlversuche meldet bereits das Promise, sonst liefen zwei Wiederholungen parallel.
      ws.onclose = () => { clearInterval(beat); bad(new SignalingError('unreachable', 'Verbindung zum Vermittlungsserver getrennt.')); if (opened && !this.closed && this.ws === ws) this.onDown?.(); };
      ws.onmessage = (m) => {
        let d: any; try { d = JSON.parse(m.data); } catch { return; }
        if (d.type === 'OPEN') { if (done) return; done = opened = true; clearTimeout(to); beat = window.setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); ok(); }
        else if (d.type === 'ID-TAKEN') bad(new SignalingError('taken', 'Dieser Code ist bereits vergeben.')); else if (d.type === 'ERROR') bad(new SignalingError('refused', String(d.payload?.msg ?? 'Der Server hat abgelehnt.')));
        else if (d.type === 'EXPIRE') this.onSignal?.(d.src, { kind: 'leave', data: null });
        else for (const k in TYPE) if (TYPE[k as Signal['kind']] === d.type && d.src) this.onSignal?.(d.src, { kind: k as Signal['kind'], data: d.payload });
      };
    });
  }
  send(to: string, s: Signal) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ type: TYPE[s.kind], dst: to, payload: s.data })); }
  /** Eigener Server kann kurzlebige TURN-Zugänge ausgeben; andere Server antworten nicht, dann genügt STUN. */
  async iceServers(): Promise<RTCIceServer[]> {
    const base = await iceBase(); if (this.url === PUBLIC_SIGNALING) return base;
    try { const r = await fetch(this.url.replace(/^ws/, 'http').replace(/\/peerjs.*$/, '/ice'), { signal: AbortSignal.timeout(2500) }); const j = await r.json(); return Array.isArray(j.iceServers) && j.iceServers.length ? [...base, ...j.iceServers] : base; } catch { return base; }
  }
  close() { this.closed = true; this.ws?.close(); this.ws = null; }
}
