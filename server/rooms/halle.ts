/**
 * Eine Halle: alle Missionen einer veröffentlichten Fassung, in einem eigenen Faden. Die Regeln des Spiels stehen je Faden genau einmal in den Registern; darum kann eine alte Fassung hier in Ruhe zu Ende spielen,
 * während nebenan schon die neue läuft, und eine Testfassung berührt das Spiel der anderen nicht. Die Missionen sind dieselben wie ohne Inhalt (./Expeditions); Leitungen und Datenbank bleiben im Hauptfaden (./Halls).
 */
import { type MessagePort, workerData } from 'node:worker_threads';
import { useRules } from '../../src/pack/release/rules';
import type { Transport } from '../../src/net/transport';
import { Fault } from '../fault';
import type { Expedition, ExpeditionEnv, Line, Traveler } from '../social/ports';
import type { Given } from '../threads';
import { MissionList } from './Expeditions';
import type { RoomAccount, RoomBackend } from './backend';
import { Clock } from './clock';

/** Reisender ohne Leitung: Sie reist als Nummer */
export type Sent = Omit<Traveler, 'line'> & { line: number | null };
export interface MissionState { id: string; region: Expedition['region']; difficulty: Expedition['difficulty']; quest?: string; door: Expedition['door']; members: string[]; inside: string[]; /** letzter Auftrag des Hauptfadens, der darin schon steckt */ seen: number }
export type HallCall = { [K in 'join' | 'unjoin' | 'lost' | 'resume' | 'leave' | 'text' | 'film' | 'input' | 'hero']: { do: K; m: string; a: unknown[] } }[keyof Pick<Expedition, 'join' | 'unjoin' | 'lost' | 'resume' | 'leave' | 'text' | 'film' | 'input' | 'hero'>];
/** Hauptfaden → Halle; `n` zählt durch */
export type ToHall = { n: number } & (HallCall | { ask: number; do: 'open' | 'adopt' | 'halt'; a: unknown[] } | { back: number; ok: boolean; v?: unknown; fault?: { status: number; code: string; message: string } } | { care: true; every: number; draining: boolean; lines: { id: number; account?: RoomAccount; open: boolean; backlog: number }[] });
/** Halle → Hauptfaden */
export type FromHall = { ready: true } | { r: number; x: string } | { f: number; b: Uint8Array } | { state: MissionState } | { turned: string; who: string[] } | { ended: string } | { log: string; e?: string } | { call: number; do: keyof RoomBackend; a: unknown[] } | { answer: number; v?: MissionState | string; e?: string } | { beat: true };

class FarLine implements Line {
  readonly t: Transport & { open: boolean; backlog: number };
  constructor(readonly id: number, readonly account: RoomAccount, post: (m: FromHall) => void) { this.t = { open: true, backlog: 0, sendReliable: (x) => post({ r: id, x }), sendFast: (b) => post({ f: id, b }), onOpen: null, onReliable: null, onFast: null, onClose: null, close: () => {} }; }
  send(m: Parameters<Line['send']>[0]) { this.t.sendReliable(JSON.stringify(m)); }
}

export function runHall(port: Pick<MessagePort, 'on' | 'postMessage'>, sections: Record<string, object>) {
  const post = (m: FromHall) => port.postMessage(m), lines = new Map<number, FarLine>(), waits = new Map<number, { ok(v: any): void; no(e: unknown): void }>(); let seen = 0, calls = 0, every = 0, draining = false;
  useRules(sections);
  const call = (what: keyof RoomBackend, a: unknown[]) => new Promise<any>((ok, no) => { const id = ++calls; waits.set(id, { ok, no }); post({ call: id, do: what, a }); });
  const backend = new Proxy({} as RoomBackend, { get: (_t, k) => (...a: unknown[]) => call(k as keyof RoomBackend, a) });
  const stateOf = (e: Expedition): MissionState => ({ id: e.id, region: e.region, difficulty: e.difficulty, ...(e.quest ? { quest: e.quest } : {}), door: e.door, members: [...e.members], inside: e.members.filter((x) => e.inside?.(x)), seen });
  const env: ExpeditionEnv = { backend, max: Infinity, now: () => performance.now(), get draining() { return draining; }, log: (log, e) => post({ log, ...(e === undefined ? {} : { e: e instanceof Error ? (e.stack ?? e.message) : String(e) }) }), events: { changed: (e) => post({ state: stateOf(e) }), turned: (e, who) => post({ turned: e.id, who }), ended: (e) => post({ ended: e.id }) } };
  const list = new MissionList(env), find = (id: string) => [...list.list].find((m) => m.id === id), line = (id: number | null) => (id === null ? null : lines.get(id) ?? null), trip = (s: Sent): Traveler => ({ ...s, line: line(s.line) });
  const clock = new Clock(() => list.step(), () => { list.care(every || 3); post({ beat: true }); }, (n) => list.late(n));
  const answer = (id: number, work: Promise<Expedition | string | void>) => { work.then((v) => post({ answer: id, ...(v === undefined ? {} : { v: typeof v === 'string' ? v : stateOf(v) }) }), (e) => post({ answer: id, e: e instanceof Error ? (e.stack ?? e.message) : String(e) })); };
  port.on('message', (m: ToHall) => {
    seen = m.n;
    if ('care' in m) { every = m.every; draining = m.draining; for (const l of m.lines) { let x = lines.get(l.id); if (!x && l.account) lines.set(l.id, (x = new FarLine(l.id, l.account, post))); if (!x) continue; x.t.backlog = l.backlog; if (!l.open) { x.t.open = false; lines.delete(l.id); } } return; }
    if ('back' in m) { const w = waits.get(m.back); waits.delete(m.back); if (m.ok) w?.ok(m.v); else w?.no(m.fault ? new Fault(m.fault.status, m.fault.code as Fault['code'], m.fault.message) : new Error(String(m.v))); return; }
    if ('ask' in m) { const [a, b, ...rest] = m.a as [Sent, Sent[], ...any[]]; return answer(m.ask, m.do === 'halt' ? list.halt() : m.do === 'open' ? list.open(trip(a), b.map(trip), ...(rest as [any, any, any?])) : list.adopt(trip(a), b.map(trip), rest[0])); }
    const e = find(m.m); if (!e) return; const a = m.a as any[];
    switch (m.do) { // Ein Fehler hier trifft nur diesen Wunsch; die Welt selbst fängt ihre eigenen
      case 'join': if (!e.join(trip(a[0]), a[1])) post({ turned: e.id, who: [a[0].account.id] }); return; case 'resume': { const l = line(a[1]); if (l) e.resume(a[0], l); return; }
      case 'unjoin': return e.unjoin(a[0]); case 'lost': return e.lost(a[0]); case 'leave': return e.leave(a[0]); case 'text': return e.text(a[0], a[1]); case 'film': return e.film(a[0], a[1]); case 'input': return e.input(a[0], a[1]); case 'hero': return e.hero(a[0], a[1], a[2], a[3]);
    }
  });
  clock.start(); post({ ready: true }); return { stop: () => clock.stop(), list };
}
if (workerData?.port) { const { data, port } = workerData as Given<{ sections: Record<string, object> }>; runHall(port, data.sections); }
