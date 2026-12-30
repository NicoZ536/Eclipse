import '../src/sim/content';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOM_PROTOCOL, type RoomServerMsg } from '../src/contracts/net';
import type { ClassId, DifficultyId, RegionId } from '../src/contracts/ids';
import type { SocialServerMsg } from '../src/contracts/social';
import { Rooms, type RoomsOptions } from '../server/rooms/Rooms';
import { ServiceBackend } from '../server/rooms/service';
import type { Door, Expedition, ExpeditionEnv, Expeditions, Line, Traveler } from '../server/social/ports';
import { inlineHelper } from '../server/worker/helper';
import type { Helper } from '../server/worker/jobs';
import { settle as tick, Wire } from './wire';
import { envelope, profile } from './server.kit';

/** Leitung, Gruppe, Zuflucht und Chat mit echter Datenbank im Speicher, nachgebauter Mission und gestellter Uhr. */
export const settle = async () => { for (let i = 0; i < 4; i++) await tick(); };
export const START = new Date('2026-06-01T12:00:00Z').getTime();

/** Nachbau der Mission: keine Welt, nur wer darin steht, wer wartet und was die Leitung ihr sagte. */
export class FakeExpedition implements Expedition {
  door: Door = 'open'; members: string[] = []; waiting: Traveler[] = []; seats = new Map<string, Traveler & { on: boolean }>(); log: string[] = []; inputs = 0; readonly id: string;
  constructor(private all: FakeExpeditions, readonly region: RegionId, readonly difficulty: DifficultyId, n: number, readonly quest?: string) { this.id = `m${n}`; }
  /** nächste Ruhe: Wer wartet, betritt die Welt */ calm() { const l = this.waiting.splice(0); for (const w of l) this.enter(w); if (l.length) this.all.env.events.changed(this); }
  enter(w: Traveler) { this.seats.set(w.account.id, { ...w, on: !!w.line }); this.members.push(w.account.id); if (this.members.length >= 4) this.door = 'full'; }
  join(w: Traveler, beside: string) { if (this.door === 'closed' || this.door === 'full') return false; this.log.push(`join ${w.account.name} neben ${this.name(beside)}`); this.waiting = [...this.waiting.filter((x) => x.account.id !== w.account.id), w]; return true; }
  unjoin(id: string) { this.waiting = this.waiting.filter((x) => x.account.id !== id); this.log.push('unjoin'); }
  private name(id: string) { return this.seats.get(id)?.account.name; }
  lost(id: string) { this.log.push(`lost ${this.name(id)}`); const s = this.seats.get(id); if (s) { s.on = false; s.line = null; } } resume(id: string, line: Line) { this.log.push(`resume ${this.name(id)}`); const s = this.seats.get(id); if (s) { s.on = true; s.line = line; line.send({ t: 'notice', text: 'wieder da', tone: 'info' }); } }
  leave(id: string) { if (!this.seats.has(id)) return; this.log.push(`leave ${this.name(id)}`); this.seats.delete(id); this.members = this.members.filter((m) => m !== id); if (this.door === 'full') this.door = 'open'; if (this.members.length) this.all.env.events.changed(this); else this.end(); }
  text(id: string, m: { t: string }) { this.log.push(`${m.t} ${this.name(id)}`); if (m.t === 'leave') this.leave(id); } input() { this.inputs++; } film(id: string, name: string | null) { this.log.push(`film ${this.name(id)} ${name}`); } hero(id: string, h: Traveler['hero']) { this.log.push(`hero ${this.name(id)} ${h.setup.classId}`); }
  end() { this.all.list = this.all.list.filter((x) => x !== this); this.members = []; this.seats.clear(); this.all.env.events.ended(this); }
}
export class FakeExpeditions implements Expeditions {
  list: FakeExpedition[] = []; steps = 0; every = 0; fail: string | null = null; /** hält `open` an, bis freigegeben */ hold: Promise<void> | null = null; private n = 0; opened: { lead: Traveler; others: Traveler[] }[] = [];
  constructor(readonly env: ExpeditionEnv) {}
  get count() { return this.list.length; } get max() { return this.env.max; } of(id: string) { return this.list.find((e) => e.members.includes(id)) ?? null; }
  async open(lead: Traveler, others: Traveler[], region: RegionId, difficulty: DifficultyId, quest?: string) { this.opened.push({ lead, others }); await this.hold; if (this.fail) return this.fail; const e = new FakeExpedition(this, region, difficulty, ++this.n, quest); for (const w of [lead, ...others]) e.enter(w); this.list.push(e); this.env.events.changed(e); return e; }
  async adopt(owner: Traveler, others: Traveler[], h: { spec: { regionId: RegionId; difficulty: DifficultyId; quest?: string } }) { return this.open(owner, others, h.spec.regionId, h.spec.difficulty, h.spec.quest); }
  step() { this.steps++; return this.list.length > 0; } care(every: number) { this.every = every; } async halt() { for (const e of [...this.list]) e.end(); }
}

type Msg = RoomServerMsg | SocialServerMsg;
export function world(o: Partial<RoomsOptions> = {}, use: { helper?: Helper; clock?: { t: number }; /** echte Mission statt des Nachbaus */ missions?: (env: ExpeditionEnv) => Expeditions } = {}) {
  const clock = use.clock ?? { t: 0 }, now = () => 1000 + clock.t, date = () => START + clock.t, helper = use.helper ?? inlineHelper({ db: ':memory:', backups: mkdtempSync(join(tmpdir(), 'eclipse-social-')), backupDays: 1, now: date }), errors: string[] = [], load = { value: 0 }, players: P[] = []; let missions!: FakeExpeditions;
  const rooms = new Rooms(new ServiceBackend(helper), helper, use.missions ?? ((env) => (missions = new FakeExpeditions(env))), { now, date, page: 'https://spiel.example.org/', load: () => load.value, log: (x, e) => errors.push(`${x} ${e instanceof Error ? e.stack : String(e ?? '')}`), ...o });
  class P {
    msgs: Msg[] = []; wire: Wire | null = null; far: Wire | null = null; closed = false; silent = false; from?: string; publicId = ''; session = '';
    constructor(readonly name: string, readonly num: number, readonly characterId: string, readonly cls: ClassId) { this.session = `s${num}`; players.push(this); }
    get id() { return this.publicId; } get person() { return rooms.society.people.get(String(this.num)); }
    async connect(v = ROOM_PROTOCOL, build = '') {
      const [a, b] = Wire.pair(); this.far = a; this.wire = b; this.closed = this.silent = false; this.msgs = []; b.onReliable = (x) => { this.msgs.push(JSON.parse(x)); }; b.onClose = () => { this.closed = true; };
      rooms.accept(a, { id: String(this.num), publicId: this.publicId, name: this.name, session: this.session, from: this.from }); this.send({ t: 'hello', v, build }); await settle(); return this;
    }
    send(m: object) { this.wire?.sendReliable(JSON.stringify(m)); } async say(m: object) { this.send(m); await settle(); return this; }
    all<T extends Msg['t']>(t: T) { return this.msgs.filter((m) => m.t === t) as Extract<Msg, { t: T }>[]; } last<T extends Msg['t']>(t: T) { return this.all(t).at(-1); } clear() { this.msgs = []; return this; }
    get party() { return this.last('party')?.party ?? null; } get state() { return this.last('social')!.state; } get sorry() { return (this.last('sorry') as { code: string } | undefined)?.code; } get lines() { return (this.all('chat') as unknown as { line: { text: string; from: { name: string }; ch: string; quick?: string } }[]).map((m) => m.line); }
    async hub() { return this.say({ t: 'presence', where: 'hub', characterId: this.characterId, companion: 'c_healer' }); } async menu() { return this.say({ t: 'presence', where: 'menu', characterId: this.characterId, companion: 'c_healer' }); }
    async solo(region: RegionId = 'woods', difficulty: DifficultyId = 'wanderer', quest?: string) { return this.say({ t: 'presence', where: 'run', characterId: this.characterId, companion: 'c_healer', region, difficulty, quest }); }
    async drop() { this.wire!.close(); await settle(); }
    /** lädt den Freund ein, und der nimmt an */
    async bring(o: P) { await this.say({ t: 'invite', id: o.id }); const i = o.last('invited')!.invite; await o.say({ t: 'invite.answer', id: i.id, yes: true }); }
    async befriend(o: P) { await this.say({ t: 'friend', do: 'ask', id: o.id }); await o.say({ t: 'friend', do: 'accept', id: this.id }); }
  }
  return {
    rooms, helper, errors, load, clock, date, now, get missions() { return missions; }, get hubs() { return rooms.society.hubs; }, get parties() { return rooms.society.parties; },
    /** Konto mit einem gesicherten Charakter, noch ohne Leitung */
    async account(name: string, cls: ClassId = 'guardian') {
      const num = await helper.create(name, 'hash', 'code'), p = profile(`W${name}`, cls), me = new P(name, num, p.activeCharacter!, cls); await helper.savePut(num, 0, 'client', new TextEncoder().encode(envelope(p)), 'Test'); me.publicId = (await helper.login(num, 'hash', `t${num}`, 'Test')).id; return me;
    },
    /** derselbe Spieler an einem erneuerten Dienst */ again(p: P) { const n = new P(p.name, p.num, p.characterId, p.cls); n.publicId = p.publicId; return n; },
    async player(name: string, cls: ClassId = 'guardian') { return (await this.account(name, cls)).connect(); }, async visitor(name: string, cls: ClassId = 'guardian') { return (await this.player(name, cls)).hub(); },
    /** Zeit vergeht; wer nicht schweigt, gibt Lebenszeichen */
    async run(sec: number) { for (let left = sec * 1000; left > 0; left -= 250) { clock.t += Math.min(250, left); if (Math.floor(clock.t / 1000) !== Math.floor((clock.t - 250) / 1000)) for (const p of players) if (!p.silent) p.send({ t: 'ping', at: clock.t }); rooms.care(); await tick(); } await settle(); },
  };
}
export type World = ReturnType<typeof world>; export type P = Awaited<ReturnType<World['player']>>;
