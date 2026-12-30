import { RoomWorld } from '../../../../../server/rooms/RoomWorld';
import type { ClassId } from '../../../../contracts/ids';
import { ROOM_PROTOCOL, type RoomClientMsg } from '../../../../contracts/net';
import { type LevelMap, type MapSpec, type PlayerInput, type PlayerSetup, type SimEvent, TICK } from '../../../../contracts/sim';
import { Rng } from '../../../../core/rng';
import { newCharacter, newProfile } from '../../../../meta/profile';
import { buildSetup } from '../../../../meta/setup';
import { ClientSession } from '../../../../net/ClientSession';
import type { HostLink } from '../../../../net/HostLink';
import { Line, type LineStatus } from '../../../../net/Line';
import { emptyInput } from '../../../../sim/World';
import { makeLevel } from '../../../../sim/world/maker';
import { type Kind, KINDS, type LineSettings, type Msg, PERFECT } from '../line';
import { type DriveId, drive } from './drive';
import { decode } from './read';
import { type Gap, Past, compareWorlds } from './sync';
import { Wire } from './wire';

/** Zuerst der Host selbst, dann die Mitspieler */ const CAST: { name: string; cls: ClassId }[] = [{ name: 'Host', cls: 'guardian' }, { name: 'Anna', cls: 'arcanist' }, { name: 'Ben', cls: 'shade' }, { name: 'Clara', cls: 'soulcaller' }];
/** Das Spiel im Bild überschreibt diese Methoden an seiner Welt; der Prüfstand ruft immer die echten. */ const { update: ClientUpdate, drain: ClientDrain } = ClientSession.prototype;
export const MOST = CAST.length - 1;
/** Nachrichten und Ereignisse, die der Strom zurückreicht */ const LOG = 4000, NOTES = 400, /** Messwerte alle so viele Schritte (10 je Sekunde), so viele davon bleiben (5 min) */ EVERY = 6, SAMPLES = 3000, /** Verschiebung der eigenen Figur, die man sieht (m) */ JOLT = 0.03, /** Der Dienst trennt Verbindungen, von denen er so lange nichts hört (contracts/net LIMITS.dead), ms */ DEAD = 60_000;
export interface Note { t: number; player: number; tone: 'info' | 'good' | 'warn' | 'bad'; text: string }
export type Traffic = Record<Kind, { up: number; down: number; n: number }>;
const noTraffic = (): Traffic => Object.fromEntries(Object.keys(KINDS).map((k) => [k, { up: 0, down: 0, n: 0 }])) as Traffic;
/** Ein Messpunkt je Mitspieler */
export interface Sample { t: number; /** Rundreise laut Spiel, ms */ ping: number; /** mittlere Laufzeit der Nachrichten seit dem letzten Punkt, ms */ latency: number; jitter: number; /** Bild hinter dem Host, ms */ lag: number; own: number; others: number; worst: number; up: number; down: number; traffic: Record<Kind, number>; /** Bytes, die noch auf Bandbreite warten */ backlog: number; jolts: number }
export interface Tally { sent: number; bytes: { up: number; down: number }; lost: number; again: number; damaged: number; bad: number; swapped: number; drops: number; /** Dauer der Unterbrechungen, ms */ away: number[]; jolts: number; joltMetres: number; traffic: Traffic; hostEvents: number; seenEvents: number }
const noTally = (): Tally => ({ sent: 0, bytes: { up: 0, down: 0 }, lost: 0, again: 0, damaged: 0, bad: 0, swapped: 0, drops: 0, away: [], jolts: 0, joltMetres: 0, traffic: noTraffic(), hostEvents: 0, seenEvents: 0 });
type Private = { me: { x: number; z: number }; hist: { seq: number; x: number; z: number }[]; reconcile(s: unknown): void };

/** Ein Mitspieler: seine Leitung, seine Welt, seine Messwerte */
export class Seat {
  settings: LineSettings = { ...PERFECT }; drive: DriveId = 'mixed'; hand: Partial<PlayerInput> | null = null; line!: Line; link!: HostLink; wire: Wire | null = null; client: ClientSession | null = null; tally = noTally(); samples: Sample[] = []; gaps: Gap[] = []; own = 0;
  /** Funkloch bis, Verbindungsaufbau gesperrt bis (ms) */ hole = 0; blocked = 0; lostAt = 0; heardAt = 0; status: LineStatus = 'off'; /** Eingabe liefert das Spiel im Bild, nicht der Prüfstand */ shown = false; out: SimEvent[] = []; /** noch nicht ausgewertete Nachrichten */ fresh: Msg[] = [];
  constructor(readonly slot: number, readonly name: string, readonly cls: ClassId, readonly setup: PlayerSetup) {}
}
export interface BenchOptions { spec: MapSpec; /** Mitspieler außer dem Host */ players: number; seed?: number; foes: number; /** Eingriffe des Projekts in die Karte */ prepare?(m: LevelMap, s: MapSpec): void; /** Gegner dieses Gebiets */ kinds?: string[] }

/**
 * Prüfstand: ein Host und bis zu drei Mitspieler in diesem Fenster, aus denselben Klassen wie im Spiel. Der Host ist die Raumwelt des Spielservers (`RoomWorld`, `HostLink`),
 * jeder Mitspieler eine echte Leitung (`Line`) mit echter Welt (`ClientSession`). Nachgebildet sind nur das Netz dazwischen (`Wire`) und die Begrüßung des Dienstes.
 */
export class Bench {
  readonly room: RoomWorld; readonly seats: Seat[] = []; readonly hero: { id: number }; hostDrive: DriveId = 'walk'; hostHand: Partial<PlayerInput> | null = null; /** ms; beginnt nicht bei null, denn null heißt für die Leitung „nie“ */ time = 10_000; tick = 0; foes: number; /** Figuren sterben nicht, damit ein langer Lauf vergleichbar bleibt */ immortal = true;
  readonly log: Msg[] = []; readonly notes: Note[] = []; private nr = 0; private rng: Rng; private beats = new Set<{ every: number; next: number; fn: () => void }>(); private past = new Past(); private foeNr = 0; private rate = { t: 0, bytes: 0, kbs: 0 };
  constructor(readonly o: BenchOptions) {
    this.rng = new Rng(o.seed ?? 1); this.foes = o.foes; const map = makeLevel(o.spec); o.prepare?.(map, o.spec); this.room = new RoomWorld(1, o.spec, map); const w = this.room.world; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); // Räume bleiben leer: Gegner stellt der Prüfstand
    this.hero = w.addPlayer(setupOf(0)); for (let i = 0; i < o.players; i++) this.join();
  }
  get world() { return this.room.world; } get spec() { return this.o.spec; } get kbs() { return this.rate.kbs; }
  note(player: number, tone: Note['tone'], text: string) { this.notes.push({ t: this.time, player, tone, text }); if (this.notes.length > NOTES) this.notes.shift(); }

  // ------------------------------------------------------------ Mitspieler
  /** Der nächste freie Platz; jeder behält Namen und Klasse. */
  join(): Seat {
    const slot = [1, 2, 3].find((n) => !this.seats.some((s) => s.slot === n)); if (!slot) throw new Error(`Mehr als ${MOST} Mitspieler gibt es im Spiel nicht.`); const c = CAST[slot]!, seat = new Seat(slot, c.name, c.cls, setupOf(slot)), late = this.tick > 0; seat.link = this.room.add(seat.setup, late ? { tint: slot as 1, beside: this.hero.id } : { tint: slot as 1 }); this.seats.push(seat); this.seats.sort((a, b) => a.slot - b.slot);
    const say = (tone: Note['tone'], text: string) => this.note(slot, tone, text);
    seat.line = new Line({
      build: '', account: () => null, setup: () => seat.setup, toast: (t, tone) => say(tone, t), up: () => {}, heard: () => {}, wornLate: () => {}, booked: () => {}, outdated: () => false, check: () => Promise.resolve('ok'), map: () => copyMap(this.world.map),
      changed: () => { const s = seat.line.status; if (s === seat.status) return; const was = seat.status; seat.status = s; if (s === 'online') { if (seat.lostAt) { const ms = this.time - seat.lostAt; seat.tally.away.push(ms); seat.lostAt = 0; say('good', `Wieder verbunden nach ${sec(ms)}`); } else say('good', 'Verbunden'); } else if (was === 'online' && s !== 'off') { seat.tally.drops++; seat.lostAt ||= this.time; say('bad', 'Verbindung verloren, das Spiel sucht von selbst neu'); } else if (s === 'offline') say('warn', 'Seit über 8 s nicht erreichbar'); },
      world: (s) => { seat.client = s; this.watch(seat, s); s.enter(); say('info', 'Welt aufgebaut'); }, gone: (_r, text) => { say('bad', text); seat.client = null; }, refused: (_c, text) => say('bad', text),
    }, { connect: () => this.dial(seat), now: () => this.time, every: (ms, fn) => { const b = { every: ms, next: this.time + ms, fn }; this.beats.add(b); return () => { this.beats.delete(b); }; }, store: null, page: '' });
    seat.line.start(); return seat;
  }
  leave(slot: number) { const s = this.seat(slot); s.line.stop(); s.wire?.end('gegangen'); this.room.remove(s.link); this.seats.splice(this.seats.indexOf(s), 1); this.note(slot, 'info', `${s.name} ist gegangen`); }
  seat(slot: number): Seat { const s = this.seats.find((x) => x.slot === slot); if (!s) throw new Error('Diesen Mitspieler gibt es nicht.'); return s; }
  /** Zählt, wie oft und wie weit der Host die eigene Figur zurechtrückt */
  private watch(seat: Seat, s: ClientSession) { const c = s as unknown as Private, f = c.reconcile.bind(c); c.reconcile = (snap) => { const { x, z } = c.me; f(snap); const d = Math.hypot(c.me.x - x, c.me.z - z); if (d > JOLT) { seat.tally.jolts++; seat.tally.joltMetres += d; if (d > 0.5) this.note(seat.slot, 'warn', `Eigene Figur um ${d.toFixed(1).replace('.', ',')} m versetzt`); } }; }

  // ------------------------------------------------------------ Dienst
  /** Baut eine Leitung auf und bedient ihr anderes Ende wie der Spielserver (server/rooms/Rooms, Expedition). */
  private dial(seat: Seat): Wire['client'] {
    const w = (seat.wire = new Wire({ now: () => this.time, random: () => this.rng.next(), settings: () => seat.settings, hole: () => this.holeOf(seat), player: seat.slot, nr: () => ++this.nr, readable: (d) => decode(d) !== null, log: (m) => { this.log.push(m); if (this.log.length > LOG) this.log.splice(0, LOG / 8); const t = seat.tally; t.sent++; t.bytes[m.dir] += m.bytes; t.traffic[m.kind][m.dir] += m.bytes; t.traffic[m.kind].n++; this.rate.bytes += m.bytes; seat.fresh.push(m); },
      failed: (m, dir, e) => { this.note(seat.slot, 'bad', `${KINDS[m.kind]} ${dir === 'up' ? 'beim Host' : 'beim Mitspieler'} gescheitert: ${e.message}`); if (dir === 'up') w.end('Nachricht verworfen'); /* so hält es der Dienst: Wer Unlesbares schickt, fliegt */ } }, this.time < seat.blocked)), end = w.server;
    let hello = false; const send = (o: object) => end.sendReliable(JSON.stringify(o)); seat.heardAt = this.time;
    end.onReliable = (x) => {
      seat.heardAt = this.time; let m: RoomClientMsg; try { m = JSON.parse(x) as RoomClientMsg; } catch { return; } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (!hello && m.t !== 'hello') return w.end('ohne Begrüßung');
      switch (m.t) {
        case 'hello': if (m.v !== ROOM_PROTOCOL) { send({ t: 'refuse', code: 'outdated', message: 'Andere Fassung' }); return w.end('andere Fassung'); } hello = true; send({ t: 'welcome', build: '', accountId: seat.name, draining: false, seated: true, now: Math.round(this.time) }); seat.link.attach(end); return send({ t: 'start', session: 1, spec: this.world.state.spec, playerId: seat.link.player.id });
        case 'ping': seat.link.acknowledge(m.seen); return send({ t: 'pong', at: m.at });
        case 'entered': if (m.session === 1) seat.link.entered = true; return;
        case 'cmd': if (seat.link.entered && (m.c?.cmd === 'dialog' || m.c?.cmd === 'ping')) this.world.command(seat.link.player.id, m.c); return;
        case 'leave': send({ t: 'left', reason: 'left', message: 'Du hast die Mission verlassen.' }); return seat.link.detach();
      }
    };
    end.onFast = (b) => { seat.heardAt = this.time; if (hello) seat.link.receive(b); }; end.onClose = () => { if (seat.wire === w) seat.link.detach(); }; return w.client;
  }
  private holeOf(seat: Seat): number { const { holeEvery: e, holeFor: f } = seat.settings; let until = seat.hole; if (e > 0 && f > 0) { const p = (this.time - 10_000) / 1000, k = Math.floor(p / e), at = k * e + e - f; if (p >= at && p < at + f && k >= 0) until = Math.max(until, 10_000 + (at + f) * 1000); } return until; }

  // ------------------------------------------------------------ Eingriffe
  /** Funkloch: Die Verbindung bleibt, aber nichts kommt durch. */
  silence(slot: number, seconds: number) { const s = this.seat(slot); s.hole = this.time + seconds * 1000; this.note(slot, 'warn', `Funkloch für ${sec(seconds * 1000)}`); }
  /** Trennt die Verbindung; neu verbinden geht erst nach `seconds`. */
  cut(slot: number, seconds: number) { const s = this.seat(slot); s.blocked = this.time + seconds * 1000; this.note(slot, 'warn', seconds ? `Verbindung getrennt, Dienst ${sec(seconds * 1000)} nicht erreichbar` : 'Verbindung getrennt'); s.wire?.end('getrennt'); }
  spoil(slot: number, dir: 'up' | 'down') { const w = this.seat(slot).wire; if (!w || w.closed) throw new Error('Gerade steht keine Verbindung.'); w.spoil[dir]++; this.note(slot, 'warn', `Nächste Nachricht ${dir === 'up' ? 'an den Host' : 'an den Mitspieler'} wird beschädigt`); }
  point(slot: number, x: number, z: number) { const c = this.seat(slot).client; if (!c) throw new Error('Dieser Mitspieler steht noch in keiner Welt.'); c.command({ cmd: 'ping', x, z }); this.note(slot, 'info', 'Zeigt auf eine Stelle'); }

  // ------------------------------------------------------------ Zeit
  step() {
    const w = this.world, s = w.state; this.time += TICK * 1000; this.tick++; for (const b of [...this.beats]) if (this.time >= b.next && this.beats.has(b)) { b.next = this.time + b.every; b.fn(); }
    this.stock(); w.inputs.set(this.hero.id, { ...emptyInput(), ...drive(this.hostDrive, s, this.hero.id, this.tick, 0, this.hostHand) }); if (this.immortal) for (const a of s.actors) if (a.team === 'heroes' && !a.dead) { a.hp = a.stats.maxHp; a.downed = false; }
    const heard: number[] = [], drain = w.drain; w.drain = () => { const e = drain.call(w); heard.push(e.filter((x) => x.type === 'hit').length); return e; }; try { this.room.step(); } finally { w.drain = drain; } this.past.note(s); const hits = heard.reduce((a, b) => a + b, 0);
    for (const q of this.seats) {
      if (q.link.entered) q.tally.hostEvents += hits; if (q.wire && !q.wire.closed && this.time - q.heardAt > DEAD) q.wire.end('Dienst trennt: 60 s Stille'); const c = q.client;
      if (c) { if (q.shown) { /* das Spiel im Bild treibt diese Welt an */ } else this.play(q, TICK, { ...emptyInput(), ...drive(q.drive, c.state, c.localId, this.tick, q.slot, q.hand) }); this.match(q); }
      q.wire?.advance();
    }
    if (this.tick % EVERY === 0) for (const q of this.seats) this.sample(q); if (this.time - this.rate.t >= 1000) { this.rate.kbs = this.rate.bytes / 1024 / ((this.time - this.rate.t) / 1000); this.rate.t = this.time; this.rate.bytes = 0; }
  }
  /** Ein Bild der Welt eines Mitspielers */
  play(q: Seat, dt: number, input: PlayerInput) { const c = q.client!; ClientUpdate.call(c, dt, input); const e = ClientDrain.call(c); for (const x of e) if (x.type === 'hit') q.tally.seenEvents++; if (q.shown) q.out.push(...e); }
  /** Hält die gewünschte Zahl Gegner rund um die Gruppe */
  private stock() {
    const w = this.world, s = w.state, foes = s.actors.filter((a) => a.team === 'foes' && !a.dead); if (foes.length > this.foes) { for (const f of foes.slice(this.foes)) w.removeActor(f.id); return; } if (foes.length === this.foes || this.tick % 20 || s.run.phase === 'victory' || s.run.phase === 'failed') return;
    const heroes = [this.hero.id, ...this.seats.map((q) => q.link.player.id)].map((id) => w.actor(id)).filter((a) => !!a), at = heroes[this.foeNr % heroes.length]!, an = this.foeNr * 2.4, ids = this.o.kinds?.length ? this.o.kinds : FOES; w.spawnEnemy(ids[this.foeNr++ % ids.length] as never, at.x + Math.sin(an) * 7, at.z + Math.cos(an) * 7, { level: 1 }).mem.alert = true;
  }
  /** Eigene Figur: Verglichen wird der Ort nach derselben Eingabe, denn die Vorhersage ist dem Host um den Weg der Leitung voraus. */
  private match(q: Seat) { const c = q.client as unknown as Private, seq = (q.link as unknown as { consumed: number }).consumed, h = c.hist.find((x) => x.seq === seq), p = q.link.player; if (h && q.link.entered && q.link.connected) q.own = Math.hypot(h.x - p.x, h.z - p.z); }
  private sample(q: Seat) {
    const c = q.client, fresh = q.fresh, done = fresh.filter((m) => !Number.isNaN(m.took)), took = done.map((m) => m.took), mid = took.length ? took.reduce((a, b) => a + b, 0) / took.length : NaN, traffic = Object.fromEntries(Object.keys(KINDS).map((k) => [k, 0])) as Record<Kind, number>; let up = 0, down = 0;
    for (const m of fresh) if (!m.seen) { m.seen = true; traffic[m.kind] += m.bytes; if (m.dir === 'up') up += m.bytes; else down += m.bytes; } const t = q.tally; q.fresh = fresh.filter((m) => { if (m.state === 'moving' || (Number.isNaN(m.took) && (m.state === 'again' || m.state === 'damaged') && !q.wire?.closed)) return true; if (m.state === 'lost' || m.state === 'cut') t.lost++; else if (m.state === 'again') t.again++; else if (m.state === 'damaged') t.damaged++; else if (m.state === 'bad') { t.damaged++; t.bad++; this.note(q.slot, 'warn', `Unlesbare Nachricht (${KINDS[m.kind]}) ${m.dir === 'up' ? 'beim Host' : 'beim Mitspieler'}${m.error ? '' : ' verworfen'}`); } if (m.swapped) t.swapped++; return false; });
    q.gaps = c?.ready ? compareWorlds(this.world.state, c.state, this.past, c.localId, q.own) : []; const near = q.gaps.filter((g) => !g.own && !g.far && Number.isFinite(g.off)).map((g) => g.off), perS = 60 / EVERY / 1024;
    q.samples.push({ t: this.time, ping: q.line.online ? q.line.ping : NaN, latency: mid, jitter: took.length > 1 ? Math.sqrt(took.reduce((a, b) => a + (b - mid) ** 2, 0) / took.length) : NaN, lag: c?.ready ? (this.world.state.time - c.state.time) * 1000 : NaN, own: c?.ready ? q.own : NaN, others: near.length ? near.reduce((a, b) => a + b, 0) / near.length : NaN, worst: near.length ? Math.max(...near) : NaN, up: up * perS, down: down * perS, traffic: Object.fromEntries(Object.entries(traffic).map(([k, v]) => [k, v * perS])) as Record<Kind, number>, backlog: q.wire && !q.wire.closed ? q.wire.backlog('up') + q.wire.backlog('down') : 0, jolts: t.joltMetres }); if (q.samples.length > SAMPLES) q.samples.splice(0, SAMPLES / 10);
  }
  dispose() { for (const s of this.seats) { s.line.stop(); s.wire?.end('beendet'); } this.beats.clear(); }
}
const FOES = ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'], setups = new Map<number, PlayerSetup>();
function setupOf(slot: number): PlayerSetup { let s = setups.get(slot); if (!s) setups.set(slot, (s = buildSetup(newProfile(), newCharacter(CAST[slot]!.name, CAST[slot]!.cls)))); return structuredClone(s); }
/** Jeder Mitspieler hat seine eigene Karte, wie auf eigenen Geräten: Die Welt schreibt lose Dinge hinein. */
function copyMap(m: LevelMap): LevelMap { return structuredClone(m); }
export const sec = (ms: number) => `${(ms / 1000).toFixed(ms < 9950 ? 1 : 0).replace('.', ',')} s`;
