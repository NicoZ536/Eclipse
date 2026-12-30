import type { DifficultyId, RegionId } from '../../src/contracts/ids';
import type { Handover } from '../../src/contracts/social';
import { Fault } from '../fault';
import type { Expedition, ExpeditionEnv, Expeditions, Line, MissionMsg, Traveler } from '../social/ports';
import type { Thread, Threads } from '../threads';
import type { RoomBackend } from './backend';
import { MissionList, adoptedId } from './Expeditions';
import type { FromHall, HallCall, MissionState, Sent, ToHall } from './halle';

/** Was die Räume vom veröffentlichten Inhalt wissen müssen */
export interface ContentPort {
  /** Fassung, mit der dieses Konto spielt; leer = das gebaute Spiel */ sumFor(accountId: string): string;
  /** Regeln einer Fassung; null = gibt es nicht */ sections(sum: string): Promise<Record<string, object> | null>;
  /** Datenbank mit den Regeln dieser Fassung */ backend(sum: string): RoomBackend;
  /** Gleich steht mehr als eine Halle: Eine laufende Prüfung weicht so lange, sonst reichte der Speicher nicht für alles zugleich */ room?(): void;
  /** Eine Halle ist ausgefallen: diese Missionen mit dem letzten Zwischenstand verbuchen */ lost(missions: string[]): Promise<unknown>;
}
const /** Hallen zugleich: die laufende Fassung, daneben eine alte, die ausklingt, oder eine Testfassung. Jede kostet Speicher. */ HALLS = 2, /** so lange darf eine Halle beim Aufbau brauchen */ BUILD_MS = 20_000, /** so lange ohne Lebenszeichen, dann gilt sie als hängend */ STUCK_MS = 8000, /** leere Hallen bleiben so lange stehen, für die nächste Gruppe */ IDLE_MS = 180_000, /** eine veraltete ohne Missionen */ OLD_MS = 5000;
const TEXT = { update: 'Es gibt ein Update. Geh zum Titel zurück, dort lädt es von selbst.', full: 'Der Server ist gerade voll. Versucht es in ein paar Minuten noch einmal.', world: 'Die Mission lässt sich gerade nicht starten. Versucht es noch einmal.', draining: 'Der Server startet gleich neu. Neue Missionen sind erst danach möglich.', halls: 'Gerade spielen noch andere Gruppen mit einer älteren Fassung zu Ende. Versucht es in ein paar Minuten noch einmal.', crash: 'Das Spiel ist abgestürzt. Was ihr gefunden habt, behaltet ihr.' };

/** Eine Mission in einer Halle, wie die Gruppe sie sieht. Ihr Zustand ist der zuletzt gemeldete. */
class FarMission implements Expedition {
  /** fort: Konto → Auftrag, mit dem es ging. Ältere Meldungen der Halle kennen den Weggang noch nicht. */ private gone = new Map<string, number>(); private waiting = new Set<string>(); readonly seats = new Map<string, Line>();
  constructor(private s: MissionState, readonly pack: string, private hall: Hall) {}
  get id() { return this.s.id; } get region() { return this.s.region; } get difficulty() { return this.s.difficulty; } get quest() { return this.s.quest; } get door() { return this.s.door; }
  get members(): readonly string[] { return this.s.members.filter((m) => !this.gone.has(m)); }
  inside(id: string) { return this.s.inside.includes(id); }
  take(s: MissionState) { this.s = s; for (const [k, n] of this.gone) if (s.seen >= n && !s.members.includes(k)) this.gone.delete(k); for (const m of s.members) this.waiting.delete(m); }
  join(who: Traveler, beside: string) {
    const id = who.account.id; if ((who.line?.pack ?? '') !== this.pack && who.line) return false; if (!this.members.includes(id) && !this.waiting.has(id)) { if (this.door === 'closed' || this.door === 'full') return false; this.waiting.add(id); }
    this.gone.delete(id); this.hall.call({ do: 'join', m: this.id, a: [this.hall.send(who), beside] }); if (who.line) this.seats.set(id, who.line); return true;
  }
  turned(who: string[]) { for (const w of who) this.waiting.delete(w); }
  unjoin(id: string) { if (this.waiting.delete(id)) this.hall.call({ do: 'unjoin', m: this.id, a: [id] }); }
  lost(id: string) { this.hall.call({ do: 'lost', m: this.id, a: [id] }); }
  resume(id: string, line: Line) { this.seats.set(id, line); this.hall.call({ do: 'resume', m: this.id, a: [id, this.hall.line(line)] }); }
  leave(id: string) { this.waiting.delete(id); this.gone.set(id, this.hall.call({ do: 'leave', m: this.id, a: [id] })); this.seats.delete(id); }
  text(id: string, m: MissionMsg) { if (m.t === 'leave') return this.leave(id); this.hall.call({ do: 'text', m: this.id, a: [id, m] }); }
  film(id: string, name: string | null) { this.hall.call({ do: 'film', m: this.id, a: [id, name] }); }
  input(id: string, data: Uint8Array) { this.hall.call({ do: 'input', m: this.id, a: [id, data] }); }
  hero(...a: Parameters<Expedition['hero']>) { this.hall.call({ do: 'hero', m: this.id, a }); }
}

/** Auftrag ohne seine Nummer */ type Without<T> = T extends unknown ? Omit<T, 'n'> : never;
class Hall {
  readonly missions = new Map<string, FarMission>(); building = 0; closed = false; idleAt: number; private n = 0; private asks = new Map<number, { ok(v: any): void; no(e: Error): void }>(); private lines = new Map<Line, { id: number; told: boolean; backlog: number }>(); private byId = new Map<number, Line>(); private beatAt: number; private up = false; private ready: Promise<void>;
  constructor(readonly sum: string, private thread: Thread, private backend: RoomBackend, private env: ExpeditionEnv, private fell: (h: Hall, why: string) => void) {
    this.idleAt = this.beatAt = env.now(); let on!: () => void; this.ready = new Promise((ok) => { on = ok; }); thread.port.on('message', (m: FromHall) => { try { this.hear(m, on); } catch (e) { env.log('Halle', e); } }); void thread.gone.then((why) => { on(); if (!this.closed) this.fall(why ?? 'Ende'); });
  }
  get count() { return this.missions.size + this.building; }
  private post(m: Without<ToHall>): number { const n = ++this.n; if (!this.closed) this.thread.port.postMessage({ ...m, n }); return n; }
  call(c: HallCall): number { return this.post(c); }
  /** Nummer einer Leitung; ihre Vorstellung geht dem Auftrag voraus, der sie nennt. */
  line(l: Line): number { let x = this.lines.get(l); if (!x) { x = { id: this.lines.size + 1 + this.n * 1000, told: true, backlog: 0 }; this.lines.set(l, x); this.byId.set(x.id, l); this.post({ care: true, every: 3, draining: this.env.draining, lines: [{ id: x.id, account: { ...l.account }, open: l.t.open, backlog: 0 }] }); } return x.id; }
  send({ line, ...t }: Traveler): Sent { return { ...t, line: line ? this.line(line) : null }; }
  private ask<T>(what: 'open' | 'adopt' | 'halt', a: unknown[]): Promise<T> { return new Promise((ok, no) => { if (this.closed) return no(new Error('Die Halle ist zu.')); const id = this.n + 1; this.asks.set(id, { ok, no }); this.post({ ask: id, do: what, a }); }); }
  /** Beginnt eine Mission; das Ergebnis steht schon in `missions`, wenn sie sich vorher gemeldet hat. */
  async begin(what: 'open' | 'adopt', who: Traveler[], a: unknown[]): Promise<Expedition | string> {
    this.building++; try { await this.ready; const [first, ...rest] = who.map((t) => this.send(t)), r = await this.ask<MissionState | string>(what, [first, rest, ...a]); if (typeof r === 'string') return r; const m = this.see(r); for (const t of who) if (t.line) m.seats.set(t.account.id, t.line); return m; } finally { this.building--; this.idleAt = this.env.now(); }
  }
  private see(s: MissionState): FarMission { let m = this.missions.get(s.id); if (!m) this.missions.set(s.id, (m = new FarMission(s, this.sum, this))); else m.take(s); return m; }
  private hear(m: FromHall, on: () => void) {
    this.beatAt = this.env.now();
    if ('r' in m) this.byId.get(m.r)?.t.sendReliable(m.x); else if ('f' in m) this.byId.get(m.f)?.t.sendFast(m.b); else if ('state' in m) this.env.events.changed(this.see(m.state));
    else if ('turned' in m) { const e = this.missions.get(m.turned); if (e) { e.turned(m.who); this.env.events.turned?.(e, m.who); } } else if ('ended' in m) { const e = this.missions.get(m.ended); if (e) { this.missions.delete(m.ended); this.idleAt = this.env.now(); this.env.events.ended(e); } }
    else if ('answer' in m) { const w = this.asks.get(m.answer); this.asks.delete(m.answer); if (m.e !== undefined) w?.no(new Error(m.e)); else w?.ok(m.v); } else if ('ready' in m) { this.up = true; on(); } else if ('log' in m) this.env.log(m.log, m.e === undefined ? undefined : Object.assign(new Error(m.e.split('\n')[0]), { stack: m.e }));
    else if ('call' in m) (this.backend[m.do] as (...a: unknown[]) => Promise<unknown>)(...m.a).then((v) => this.post({ back: m.call, ok: true, v }), (e) => this.post({ back: m.call, ok: false, ...(e instanceof Fault ? { fault: { status: e.status, code: e.code, message: e.message } } : { v: e instanceof Error ? e.message : String(e) }) }));
  }
  care(every: number) {
    if (this.closed) return; const out: { id: number; open: boolean; backlog: number }[] = []; for (const [l, x] of this.lines) { const open = l.t.open, backlog = l.t.backlog ?? 0; if (open && backlog === x.backlog) continue; x.backlog = backlog; out.push({ id: x.id, open, backlog }); if (!open) { this.lines.delete(l); this.byId.delete(x.id); } }
    this.post({ care: true, every, draining: this.env.draining, lines: out }); if (this.env.now() - this.beatAt > (this.up ? STUCK_MS : BUILD_MS)) this.thread.stop(), this.fall('keine Antwort');
  }
  private fall(why: string) { if (this.closed) return; this.closed = true; for (const a of this.asks.values()) a.no(new Error(why)); this.asks.clear(); this.fell(this, why); }
  async halt() { if (!this.closed) await Promise.race([this.ask('halt', []), new Promise((ok) => setTimeout(ok, 15_000).unref())]).catch(() => {}); this.close(); }
  close() { this.closed = true; this.thread.stop(); }
}

/** Alle Missionen des Dienstes: Ohne veröffentlichten Inhalt laufen sie wie eh und je im Hauptfaden, mit ihm in der Halle ihrer Fassung. */
export class Halls implements Expeditions {
  private home: MissionList; private halls = new Map<string, Hall>();
  constructor(private env: ExpeditionEnv, private threads: Threads, private content: ContentPort) { this.home = new MissionList(Object.create(env, { backend: { value: content.backend('') } }) as ExpeditionEnv); /* `draining` ist lebendig, darum keine Kopie */ }
  private get far() { return [...this.halls.values()]; }
  get max() { return this.env.max; } get count() { return this.home.count + this.far.reduce((n, h) => n + h.count, 0); }
  of(accountId: string): Expedition | null { const m = this.home.of(accountId); if (m) return m; for (const h of this.far) for (const e of h.missions.values()) if (e.members.includes(accountId)) return e; return null; }
  /** Halle dieser Fassung; Text = warum gerade nicht */
  private async hall(sum: string): Promise<Hall | string> {
    const have = this.halls.get(sum); if (have) return have; for (const h of this.far) if (this.halls.size >= HALLS && !h.count) this.shut(h); if (this.halls.size >= HALLS) return TEXT.halls;
    const sections = await this.content.sections(sum); if (!sections) return TEXT.update; const again = this.halls.get(sum); if (again) return again;
    if (this.halls.size) this.content.room?.(); const h = new Hall(sum, this.threads.start('halle', { sections }), this.content.backend(sum), this.env, (x, why) => void this.fell(x, why)); this.halls.set(sum, h); this.env.log(`Halle ${sum} öffnet`); return h;
  }
  private shut(h: Hall) { this.halls.delete(h.sum); h.close(); this.env.log(`Halle ${h.sum} schließt`); }
  /** Eine Halle ist umgefallen: Ihre Missionen enden wie bei einem Absturz, Funde bis zum letzten Zwischenstand bleiben. Die übrigen Hallen spielen weiter. */
  private async fell(h: Hall, why: string) {
    if (this.halls.get(h.sum) === h) this.halls.delete(h.sum); this.env.log(`Halle ${h.sum} ausgefallen: ${why}`, new Error(why)); const l = [...h.missions.values()]; h.missions.clear(); if (!l.length) return;
    await this.content.lost(l.map((m) => m.id)).catch((e) => this.env.log('Missionen der Halle verbuchen', e)); for (const m of l) { for (const s of m.seats.values()) s.send({ t: 'left', reason: 'stopped', message: TEXT.crash }); this.env.events.ended(m); }
  }
  private async start(who: Traveler[], local: () => Promise<Expedition | string>, far: (h: Hall) => Promise<Expedition | string>): Promise<Expedition | string> {
    const sum = this.content.sumFor(who[0]!.account.id); if (who.some((t) => t.line && t.line.pack !== undefined && t.line.pack !== who[0]!.line?.pack)) return TEXT.update; if (!sum) return local();
    if (who.some((t) => t.line && (t.line.pack ?? '') !== sum)) return TEXT.update; if (this.env.draining) return TEXT.draining; if (this.count >= this.max) return TEXT.full; const taken = who.find((t) => this.of(t.account.id)); if (taken) return `${taken.account.name} ist noch auf einer Mission.`;
    const h = await this.hall(sum).catch((e) => { this.env.log('Halle', e); return TEXT.world; }); if (typeof h === 'string') return h; return far(h).catch((e) => { this.env.log('Aufbruch in der Halle gescheitert', e); return TEXT.world; });
  }
  open(leader: Traveler, others: Traveler[], region: RegionId, difficulty: DifficultyId, quest?: string) { return this.start([leader, ...others], () => this.home.open(leader, others, region, difficulty, quest), (h) => h.begin('open', [leader, ...others], [region, difficulty, quest])); }
  adopt(owner: Traveler, others: Traveler[], x: Handover) { return this.start([owner, ...others], () => this.home.adopt(owner, others, x), (h) => h.begin('adopt', [owner, ...others], [x])); }
  knows(accountId: string, openRun: string) { const id = adoptedId(accountId, openRun); return this.env.backend.knownRun(id, accountId).then((known) => (known ? id : null)); }
  /** nur für Prüfungen (e2e/dienst.ts) */ worlds() { return this.home.worlds(); }
  /** offene Hallen */ get extra() { return this.halls.size; }
  step() { return this.home.step(); } late(steps: number) { this.home.late(steps); }
  care(every: number) {
    this.home.care(every); const now = this.env.now();
    for (const h of this.far) { h.care(every); if (h.count) h.idleAt = now; else if (now - h.idleAt > (this.current(h.sum) ? IDLE_MS : OLD_MS)) this.shut(h); }
  }
  /** Spielt noch irgendjemand Neues mit dieser Fassung? */ private current(sum: string) { return this.content.sumFor('1') === sum || this.content.sumFor('-1') === sum; }
  async end(sum: string) { const h = this.halls.get(sum); if (!h) return; await h.halt(); this.halls.delete(sum); }
  async halt() { await Promise.allSettled([this.home.halt(), ...this.far.map((h) => h.halt())]); this.halls.clear(); }
}
