import '../src/sim/content';
import { Rooms, type RoomsOptions } from '../server/rooms/Rooms';
import { MemoryBackend, type MemoryAccount } from './rooms.memory';
import { ROOM_PROTOCOL, type RoomClientMsg, type RoomServerMsg, type RoomState } from '../src/contracts/net';
import type { ClassId } from '../src/contracts/ids';
import type { Transport } from '../src/net/transport';
import { Writer, encodeInputs } from '../src/net/protocol';
import { emptyInput } from '../src/sim/World';
import { newCharacter, newProfile } from '../src/meta/profile';

/** Leitung ohne Verzögerung; `backlog` täuscht Rückstau vor */
export class Wire implements Transport {
  open = true; backlog = 0; bytes = 0; peer!: Wire; onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  static pair() { const a = new Wire(), b = new Wire(); a.peer = b; b.peer = a; return [a, b] as const; }
  sendReliable(t: string) { if (!this.open) return; this.bytes += t.length; this.peer.onReliable?.(t); } sendFast(d: Uint8Array) { if (!this.open) return; this.bytes += d.length; this.peer.onFast?.(d.slice()); }
  close() { if (!this.open) return; this.open = false; const p = this.peer; if (p.open) { p.open = false; p.onClose?.('geschlossen'); } this.onClose?.('geschlossen'); }
}
export const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((ok) => setImmediate(ok)); };

export function serve(o: Partial<RoomsOptions> = {}, backend = new MemoryBackend()) {
  let t = 1000, frame = 0; const errors: string[] = [], load = { value: 0 }, players: Player[] = [], rooms = new Rooms(backend, { now: () => t, log: (x, e) => errors.push(`${x} ${e instanceof Error ? e.stack : String(e ?? '')}`), load: () => load.value, ...o });
  class Player {
    msgs: RoomServerMsg[] = []; wire: Wire | null = null; far: Wire | null = null; /** beantwortet nichts mehr, die Leitung steht aber */ silent = false; closed = false; snaps = 0; seen = 0; /** Anschluss, von dem er kommt */ from?: string; private w = new Writer(); private seq = 0; characterId: string;
    constructor(readonly account: MemoryAccount) { this.characterId = backend.profile(account.id)!.activeCharacter!; players.push(this); }
    connect(v = ROOM_PROTOCOL, build = '') { const [a, b] = Wire.pair(); this.far = a; this.wire = b; this.closed = this.silent = false; this.msgs = []; b.onReliable = (x) => { const m = JSON.parse(x) as RoomServerMsg; this.msgs.push(m); if (m.t === 'start') this.send({ t: 'entered', session: m.session }); }; b.onFast = (x) => { this.snaps++; this.seen = new DataView(x.buffer).getUint32(2); }; b.onClose = () => { this.closed = true; }; rooms.accept(a, { id: this.account.id, name: this.account.name, session: this.account.id, from: this.from }); this.send({ t: 'hello', v, build }); return this; }
    send(m: RoomClientMsg | object) { this.wire?.sendReliable(JSON.stringify(m)); }
    input(i: object = {}) { const s = this.last('start'); if (s) this.wire!.sendFast(encodeInputs(this.w, s.session, this.seen, [{ ...emptyInput(), seq: ++this.seq, ...i }])); }
    all<T extends RoomServerMsg['t']>(type: T) { return this.msgs.filter((m) => m.t === type) as Extract<RoomServerMsg, { t: T }>[]; } last<T extends RoomServerMsg['t']>(type: T) { return this.all(type).at(-1); }
    get room(): RoomState | undefined { return this.last('room')?.room; } get refused() { return this.last('refuse')?.code; }
    get profile() { return backend.profile(this.account.id)!; }
  }
  return {
    rooms, backend, errors, load, now: () => t,
    player(cls: ClassId, name: string = cls) { const p = newProfile(), c = newCharacter('N' + name, cls); p.characters.push(c); p.activeCharacter = c.id; return new Player(backend.register(name, p)); },
    /** Lässt Zeit vergehen; alle offenen Verbindungen melden sich dabei jede Sekunde. */
    async run(sec: number, each?: () => void) { for (let i = 0; i < Math.round(sec * 60); i++) { t += 1000 / 60; if (frame % 60 === 0) for (const p of players) if (!p.silent) p.send({ t: 'ping', at: t, seen: p.seen }); rooms.step(); if (++frame % 15 === 0) { rooms.care(); await settle(); } each?.(); } await settle(); },
    /** überspringt Zeit ohne Simulation */ async skip(sec: number) { for (let i = 0; i < Math.ceil(sec / 5); i++) { t += 5000; for (const p of players) if (!p.silent) p.send({ t: 'ping', at: t }); rooms.care(); await settle(); } },
    room: () => [...rooms.rooms.values()][0]!, world: () => [...rooms.rooms.values()][0]!.world!.world,
  };
}
export type Server = ReturnType<typeof serve>; export type Player = ReturnType<Server['player']>;
/** Raum mit den genannten Klassen, alle bereit in der Zuflucht */
export async function party(s: Server, ...classes: ClassId[]) {
  const l = classes.map((c) => s.player(c).connect()); l[0]!.send({ t: 'open', characterId: l[0]!.characterId, companion: 'c_healer' }); await settle();
  for (const p of l.slice(1)) { p.send({ t: 'join', code: l[0]!.room!.code, characterId: p.characterId, companion: 'c_guardian' }); await settle(); p.send({ t: 'ready', v: true }); await settle(); }
  l[0]!.send({ t: 'hub' }); await settle(); await s.run(0.2); return l;
}
/** Aufbruch in den Wald ohne Gegner */
export async function depart(s: Server, lead: Player) { lead.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await settle(); const w = s.world(); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); await s.run(0.2); return w; }
