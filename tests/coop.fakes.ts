/** Attrappen für WebSocket-Vermittlung und RTCPeerConnection: Coop, Signalisierung und WebRTCTransport laufen damit echt, nur ohne Netz. Zeit: vi.useFakeTimers. */
import { vi } from 'vitest';
import '../src/sim/content';
import { Coop, type CoopHooks } from '../src/net/Coop';
import type { ClientSession } from '../src/net/ClientSession';
import { setupFor } from './helpers';

export const net = { up: true, iceDelay: 0, link: true, /** Router lassen nur herein, wohin man in den letzten 30 s selbst gesendet hat; ICE sendet 15 s ab dem letzten neuen Kandidaten */ nat: false, /** Seiten, die iOS angehalten hat: Der Server hält sie noch für verbunden */ frozen: new Set<string>(), locks: new Set<string>(), sockets: 0, online: new Map<string, FakeSocket>(), pcs: [] as FakePC[] };
export const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

export class FakeSocket {
  readyState = 0; onclose: any; onerror: any; onmessage: any; id: string; token: string;
  constructor(u: string) {
    net.sockets++; this.id = new URL(u).searchParams.get('id')!; this.token = new URL(u).searchParams.get('token')!;
    setTimeout(() => { if (this.readyState === 3) return; if (!net.up) { this.readyState = 3; this.onerror?.({}); this.onclose?.({}); return; } this.readyState = 1; const old = net.online.get(this.id); if (old && old.token !== this.token) { this.onmessage?.({ data: '{"type":"ID-TAKEN"}' }); return this.close(); } old?.close(); net.online.set(this.id, this); this.onmessage?.({ data: '{"type":"OPEN"}' }); }, 20);
  }
  send(t: string) { const m = JSON.parse(t); if (m.type === 'HEARTBEAT') return; if (net.frozen.has(m.dst)) return; const d = net.online.get(m.dst); if (!d && m.type === 'OFFER') setTimeout(() => this.readyState === 1 && this.onmessage?.({ data: JSON.stringify({ type: 'EXPIRE', src: m.dst }) }), 20); setTimeout(() => d?.onmessage?.({ data: JSON.stringify({ ...m, src: this.id }) }), 20); }
  close() { if (this.readyState === 3) return; this.readyState = 3; if (net.online.get(this.id) === this) net.online.delete(this.id); setTimeout(() => this.onclose?.({}), 0); }
}
export class FakeChannel { readyState = 'connecting'; bufferedAmount = 0; onopen: any; onclose: any; onmessage: any; peer!: FakeChannel; send(data: any) { const p = this.peer; const d = typeof data === 'string' ? data : data.slice().buffer; setTimeout(() => p.readyState === 'open' && p.onmessage?.({ data: d }), 10); } }
export class FakePC extends EventTarget {
  ch: FakeChannel[] = []; localDescription: any = null; remoteDescription: any = null; connectionState = 'new'; iceGatheringState = 'complete'; onicecandidate: any; onconnectionstatechange: any; cands: any[] = []; closed = false; peer: FakePC | null = null; sent = 0; n = net.pcs.push(this) - 1;
  constructor(readonly cfg?: RTCConfiguration) { super(); }
  createDataChannel() { const c = new FakeChannel(); this.ch.push(c); return c; }
  private get sdp() { return `pc${this.n}\r\na=mid:0\r\na=candidate:77${this.n} 1 udp 1677729535 ${net.nat ? '203.0.113' : '192.168.0'}.${this.n} 4000 typ ${net.nat ? 'srflx' : 'host'}\r\n`; }
  async createOffer() { return { type: 'offer', sdp: this.sdp }; } async createAnswer() { return { type: 'answer', sdp: this.sdp }; }
  async setLocalDescription(d: any) { if (this.closed) throw new Error('closed'); this.localDescription = { ...d, toJSON: () => d }; setTimeout(() => this.onicecandidate?.({ candidate: { toJSON: () => ({ candidate: 'c' + this.n }) } }), 1); }
  async setRemoteDescription(d: any) { if (this.closed) throw new Error('closed'); this.remoteDescription = d; this.sent = Date.now(); const o = this.other()!; if (net.nat) { this.reach(); setTimeout(() => !this.peer && this.state('failed'), 30_000); return; } if (d.type === 'answer') setTimeout(() => (net.link ? this.join(o) : [this, o].forEach((p) => p.state('failed'))), 50); }
  private other() { return net.pcs[parseInt(this.remoteDescription?.sdp.slice(2))]; }
  /** NAT-Modell: Beide müssen einander kennen und ihr Router den Weg noch offen halten. */
  private reach() { const o = this.other(); setTimeout(() => { if (!this.peer && o?.remoteDescription && Date.now() - o.sent < 45_000 && Date.now() - this.sent < 45_000) this.join(o); }, 50); }
  async addIceCandidate(c: any) { const known = this.cands.some((x) => x.candidate === c.candidate); this.cands.push(c); if (net.nat && !known) { this.sent = Date.now(); this.reach(); } }
  state(s: string) { if (this.closed) return; this.connectionState = s; this.onconnectionstatechange?.(); }
  join(o: FakePC) { if (this.closed || o.closed) return; this.peer = o; o.peer = this; for (let i = 0; i < 2; i++) { this.ch[i]!.peer = o.ch[i]!; o.ch[i]!.peer = this.ch[i]!; } for (const p of [o, this]) for (const c of p.ch) { c.readyState = 'open'; c.onopen?.(); } }
  close() { this.closed = true; for (const c of this.ch) c.readyState = 'closed'; const p = this.peer; if (p && !p.closed) setTimeout(() => { for (const c of p.ch) if (c.readyState === 'open') { c.readyState = 'closed'; c.onclose?.(); } }, 20); }
}
export function install() {
  vi.useFakeTimers(); Object.assign(net, { up: true, iceDelay: 0, link: true, nat: false, sockets: 0 }); net.online.clear(); net.frozen.clear(); net.locks.clear(); net.pcs.length = 0; const store = new Map<string, string>();
  vi.stubGlobal('WebSocket', FakeSocket); vi.stubGlobal('RTCPeerConnection', FakePC); vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { origin: 'http://x', pathname: '/', search: '' });
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  vi.stubGlobal('navigator', { locks: { request: async (k: string, _o: unknown, run: (l: object | null) => unknown) => { if (net.locks.has(k)) return void run(null); net.locks.add(k); await run({}); net.locks.delete(k); } } });
  vi.stubGlobal('fetch', () => new Promise((ok) => setTimeout(() => ok({ json: async () => ({ iceServers: [] }) }), net.iceDelay)));
}
export function uninstall() { vi.useRealTimers(); vi.unstubAllGlobals(); }

/** Coop mit Protokoll der Rückmeldungen; private Felder sind über `any` prüfbar. */
export function makeCoop(name: string, hooks: Partial<CoopHooks> = {}) {
  const log: string[] = [], started: ClientSession[] = [];
  const coop: any = new Coop({ setup: () => setupFor('guardian', { name }), signalingUrl: () => 'ws://own/peerjs', changed() {}, inWorld: () => false, allReady: () => void log.push('allReady'), clientStart: (s) => { started.push(s); s.enter(); }, lostRun: () => void log.push('lostRun'), partnerGone: (w) => void log.push(`partnerGone ${w}`), toast: (t) => void log.push(t), ...hooks });
  return Object.assign(coop, { log, started }) as any;
}
export async function duo(h: Partial<CoopHooks> = {}, c: Partial<CoopHooks> = {}) {
  const host = makeCoop('Host', h), guest = makeCoop('Gast', c); void host.host(); await wait(100); void guest.join(host.lobby.code); await wait(1000); return { host, guest, code: host.lobby.code as string };
}
/** Tab verschwindet ohne Abschied. */
export const kill = (c: any) => { clearInterval(c.timer); c.gen++; c.t?.pc.close(); };
/** Browser verwirft den Tab des Hosts: Programm und Verbindungen weg, sessionStorage bleibt. */
export const discardTab = (c: any) => { kill(c); clearTimeout(c.reopenT); const s = c.sig; c.sig = null; s?.close(); net.locks.clear(); };
/** Beitritt aus einem fremden Tab: sessionStorage gehört je einem Tab, die Attrappe teilen sich alle. */
export const joinFromElsewhere = (c: any, code: string) => { const keys = ['rogue-duo-eclipse-seat', 'rogue-duo-eclipse-room'], old = keys.map((k) => sessionStorage.getItem(k)); for (const k of keys) sessionStorage.removeItem(k); void c.join(code); keys.forEach((k, i) => { if (old[i]) sessionStorage.setItem(k, old[i]!); }); };
