import '../src/sim/content';
import { MissionList } from '../server/rooms/Expeditions';
import type { Mission } from '../server/rooms/Expedition';
import type { ExpeditionEnv, Line, Traveler } from '../server/social/ports';
import type { Hero } from '../server/rooms/backend';
import type { ClassId } from '../src/contracts/ids';
import type { RoomServerMsg } from '../src/contracts/net';
import type { Tint } from '../src/contracts/social';
import { newCharacter, newProfile } from '../src/meta/profile';
import { Writer, encodeInputs } from '../src/net/protocol';
import { emptyInput } from '../src/sim/World';
import { MemoryBackend, type MemoryAccount } from './rooms.memory';
import { Wire, settle } from './wire';
export { settle };

type Msg = RoomServerMsg; type Of<T extends Msg['t']> = Extract<Msg, { t: T }>;
/** Missionen ohne die Verwaltung der Leitungen, mit gestellter Uhr. Was sonst die Leitung prüft (Takt, Länge), entfällt hier; beides zusammen prüft tests/server.mission.test.ts. */
export function serve(o: { max?: number; backend?: MemoryBackend } = {}) {
  let t = 1000, frame = 0, n = 0; const backend = o.backend ?? new MemoryBackend(), errors: string[] = [], state = { draining: false }, ended: Mission[] = [];
  const env: ExpeditionEnv = { backend, max: o.max ?? 8, now: () => t, log: (x, e) => errors.push(`${x} ${e instanceof Error ? e.stack : String(e ?? '')}`), get draining() { return state.draining; }, events: { changed: () => {}, ended: (e) => ended.push(e as Mission) } }, list = new MissionList(env);
  class Player {
    msgs: Msg[] = []; far!: Wire; wire!: Wire; line: Line | null = null; seen = 0; snaps = 0; /** meldet das Betreten von selbst */ enters = true; private w = new Writer(); private seq = 0; hero!: Hero; characterId: string;
    constructor(readonly account: MemoryAccount, readonly slot: number, readonly tint: Tint) { this.characterId = backend.profile(account.id)!.activeCharacter!; }
    async load() { const h = await backend.hero(this.account.id, this.characterId); if (typeof h === 'string') throw new Error(h); this.hero = h; return this; }
    connect() {
      const [far, near] = Wire.pair(), id = this.account.id; this.far = far; this.wire = near; this.msgs = [];
      near.onReliable = (x) => { const m = JSON.parse(x) as Msg; this.msgs.push(m); if (m.t === 'start' && this.enters) queueMicrotask(() => this.send({ t: 'entered', session: m.session })); }; near.onFast = (b) => { this.snaps++; this.seen = new DataView(b.buffer).getUint32(2); };
      far.onReliable = (x) => this.mission?.text(id, JSON.parse(x)); far.onFast = (b) => this.mission?.input(id, b);
      this.line = { account: { id, name: this.account.name, session: id }, t: far, send: (m) => far.sendReliable(JSON.stringify(m)) }; return this;
    }
    drop() { this.wire.close(); this.line = null; this.mission?.lost(this.account.id); }
    back() { this.connect(); for (const m of list.list) m.resume(this.account.id, this.line!); return this; }
    get mission() { return list.of(this.account.id); } get actor() { return this.mission!.seatOf(this.account.id)!.link.player; } get loot() { return this.mission!.world.world.lootOf(this.actor.id); }
    who(): Traveler { return { account: { id: this.account.id, name: this.account.name, session: this.account.id }, hero: this.hero, companion: 'c_healer', slot: this.slot, tint: this.tint, line: this.line }; }
    send(m: object) { this.wire.sendReliable(JSON.stringify(m)); }
    input(i: object = {}) { const s = this.last('start'); if (s) this.wire.sendFast(encodeInputs(this.w, s.session, this.seen, [{ ...emptyInput(), seq: ++this.seq, ...i }])); }
    all<T extends Msg['t']>(type: T) { return this.msgs.filter((m) => m.t === type) as Of<T>[]; } last<T extends Msg['t']>(type: T) { return this.all(type).at(-1); }
    get profile() { return backend.profile(this.account.id)!; } get unseen() { return backend.unseen(this.account.id); }
  }
  const s = {
    list, backend, errors, state, ended, env, now: () => t,
    async player(cls: ClassId, tint: Tint = 0) { const p = newProfile(), k = n++, c = newCharacter(`Held ${'ABCDEFGHIJ'[k]}`, cls); p.characters.push(c); p.activeCharacter = c.id; return (await new Player(backend.register(`konto${k}`, p), k % 4, tint).load()).connect(); },
    async run(sec: number, each?: () => void) { for (let i = 0; i < Math.round(sec * 60); i++) { t += 1000 / 60; list.step(); if (++frame % 15 === 0) { for (const m of list.list) for (const q of m.seats) if (q.line) q.link.acknowledge(m.world.state.tick); list.care(3); await settle(); } each?.(); } await settle(); },
    /** überspringt Zeit ohne Simulation */ async skip(sec: number) { for (let i = 0; i < Math.ceil(sec / 5); i++) { t += 5000; list.care(3); await settle(); } },
    /** Aufbruch in den Wald ohne Gegner */
    async depart(...l: Player[]) { const m = await list.open(l[0]!.who(), l.slice(1).map((p) => p.who()), 'woods', 'wanderer'); if (typeof m === 'string') throw new Error(m); const w = (m as Mission).world.world; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); await s.run(0.3); return { m: m as Mission, w }; },
    async party(...cls: ClassId[]) { const l: Player[] = []; for (const [k, c] of cls.entries()) l.push(await s.player(c, k as Tint)); return { l, ...(await s.depart(...l)) }; },
    /** offene Laufeinträge */ get open() { return [...backend.runs.values()].reduce((k, r) => k + [...r.entries.values()].filter((e) => !e.receipt).length, 0); },
  }; return s;
}
export type Server = ReturnType<typeof serve>; export type Player = Awaited<ReturnType<Server['player']>>;
