/** Attrappen für WebSocket-Vermittlung und RTCPeerConnection: Coop, Signalisierung und WebRTCTransport laufen damit echt, nur ohne Netz. Zeit: vi.useFakeTimers. */
import { vi } from 'vitest';
import '../src/sim/content';
import { Coop, type CoopHooks } from '../src/net/Coop';
import type { ClientSession } from '../src/net/ClientSession';
import { setupFor } from './helpers';

export const net = { up: true, iceDelay: 0, link: true, sockets: 0, online: new Map<string, FakeSocket>(), pcs: [] as FakePC[] };
export const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

export class FakeSocket {
  readyState = 0; onclose: any; onerror: any; onmessage: any; id: string;
  constructor(u: string) {
    net.sockets++; this.id = new URL(u).searchParams.get('id')!;
    setTimeout(() => { if (this.readyState === 3) return; if (!net.up) { this.readyState = 3; this.onerror?.({}); this.onclose?.({}); return; } this.readyState = 1; net.online.get(this.id)?.close(); net.online.set(this.id, this); this.onmessage?.({ data: '{"type":"OPEN"}' }); }, 20);
  }
  send(t: string) { const m = JSON.parse(t); if (m.type === 'HEARTBEAT') return; const d = net.online.get(m.dst); setTimeout(() => d?.onmessage?.({ data: JSON.stringify({ ...m, src: this.id }) }), 20); }
  close() { if (this.readyState === 3) return; this.readyState = 3; if (net.online.get(this.id) === this) net.online.delete(this.id); setTimeout(() => this.onclose?.({}), 0); }
}
export class FakeChannel { readyState = 'connecting'; bufferedAmount = 0; onopen: any; onclose: any; onmessage: any; peer!: FakeChannel; send(data: any) { const p = this.peer; const d = typeof data === 'string' ? data : data.slice().buffer; setTimeout(() => p.readyState === 'open' && p.onmessage?.({ data: d }), 10); } }
export class FakePC extends EventTarget {
  ch: FakeChannel[] = []; localDescription: any = null; remoteDescription: any = null; connectionState = 'new'; iceGatheringState = 'complete'; onicecandidate: any; onconnectionstatechange: any; cands: any[] = []; closed = false; peer: FakePC | null = null; n = net.pcs.push(this) - 1;
  createDataChannel() { const c = new FakeChannel(); this.ch.push(c); return c; }
  async createOffer() { return { type: 'offer', sdp: 'pc' + this.n }; } async createAnswer() { return { type: 'answer', sdp: 'pc' + this.n }; }
  async setLocalDescription(d: any) { if (this.closed) throw new Error('closed'); this.localDescription = { ...d, toJSON: () => d }; setTimeout(() => this.onicecandidate?.({ candidate: { toJSON: () => ({ candidate: 'c' + this.n }) } }), 1); }
  async setRemoteDescription(d: any) { if (this.closed) throw new Error('closed'); this.remoteDescription = d; const o = net.pcs[+d.sdp.slice(2)]!; if (d.type === 'answer') setTimeout(() => (net.link ? this.join(o) : [this, o].forEach((p) => p.state('failed'))), 50); }
  async addIceCandidate(c: any) { this.cands.push(c); }
  state(s: string) { if (this.closed) return; this.connectionState = s; this.onconnectionstatechange?.(); }
  join(o: FakePC) { if (this.closed || o.closed) return; this.peer = o; o.peer = this; for (let i = 0; i < 2; i++) { this.ch[i]!.peer = o.ch[i]!; o.ch[i]!.peer = this.ch[i]!; } for (const p of [o, this]) for (const c of p.ch) { c.readyState = 'open'; c.onopen?.(); } }
  close() { this.closed = true; for (const c of this.ch) c.readyState = 'closed'; const p = this.peer; if (p && !p.closed) setTimeout(() => { for (const c of p.ch) if (c.readyState === 'open') { c.readyState = 'closed'; c.onclose?.(); } }, 20); }
}
export function install() {
  vi.useFakeTimers(); Object.assign(net, { up: true, iceDelay: 0, link: true, sockets: 0 }); net.online.clear(); net.pcs.length = 0; const store = new Map<string, string>();
  vi.stubGlobal('WebSocket', FakeSocket); vi.stubGlobal('RTCPeerConnection', FakePC); vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { origin: 'http://x', pathname: '/', search: '' });
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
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
/** Beitritt aus einem fremden Tab: sessionStorage gehört je einem Tab, die Attrappe teilen sich alle. */
export const joinFromElsewhere = (c: any, code: string) => { const k = 'rogue-duo-eclipse-seat', v = sessionStorage.getItem(k); sessionStorage.removeItem(k); void c.join(code); if (v) sessionStorage.setItem(k, v); };
