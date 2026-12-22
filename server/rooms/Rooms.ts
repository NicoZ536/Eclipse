import { randomInt } from 'node:crypto';
import { COMPANION_IDS, DIFFICULTY_IDS, EXPEDITION_REGIONS, type ClassId, type CompanionId } from '../../src/contracts/ids';
import { LIMITS, ROOM_PROTOCOL, type RoomClientMsg, type RoomErrorCode, type RoomServerMsg } from '../../src/contracts/net';
import type { Transport } from '../../src/net/transport';
import type { Hero, RoomAccount, RoomBackend, RoomRecord } from './backend';
import { Clock } from './clock';
import { Room, type Conn } from './Room';

export interface RoomsOptions {
  /** Kennung des ausgelieferten Baus, leer = nicht prüfen (Entwicklung) */ build: string; maxRooms: number; now(): number; log(text: string, e?: unknown): void;
  /** Auslastung des Hauptfadens 0–1; ohne Angabe misst der eigene Takt */ load?: () => number;
}
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', HELLO_MS = 5000, JOINS = 20, MAX_BACKLOG = 1_000_000, STUCK_MS = 10_000;
const TEXT: Record<RoomErrorCode, string> = {
  outdated: 'Eine neue Fassung liegt bereit. Lade die Seite neu.', unauthorized: 'Melde dich an, um gemeinsam zu spielen.', no_room: 'Unter diesem Code brennt kein Feuer. Vergleicht den Code oder öffnet einen neuen Raum.',
  room_full: 'An diesem Feuer sitzen schon vier.', class_taken: 'Diese Klasse sitzt schon am Feuer. Wähle einen anderen Wanderer.', server_full: 'Gerade brennen zu viele Feuer. Versuche es in ein paar Minuten noch einmal.',
  draining: 'Der Server erneuert sich gleich. Neue Wege öffnen sich danach.', not_leader: 'Das entscheidet die Raumleitung.', not_ready: 'Noch sind nicht alle bereit.', locked_region: 'Dieses Gebiet ist für die Raumleitung noch versiegelt.',
  no_save: 'Dein Wanderer ist noch nicht im Konto gesichert.', no_character: 'Diesen Wanderer kennt dein Konto nicht.', in_run: 'Während einer Expedition geht das nicht.', too_fast: 'Zu viele Versuche. Warte einen Augenblick.', internal: 'Der Server ist gestolpert. Versuche es noch einmal.',
};
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 64;

/** Eimer, der sich stetig füllt; false = leer */
class Bucket { private n: number; private at: number; constructor(private size: number, private perSec: number, now: number) { this.n = size; this.at = now; } take(now: number) { this.n = Math.min(this.size, this.n + ((now - this.at) / 1000) * this.perSec); this.at = now; if (this.n < 1) return false; this.n--; return true; } }

class Link implements Conn {
  room: Room | null = null; hello = false; closed = false; heardAt: number; quiet = false; /** seit wann der Empfänger nichts abnimmt */ stuckAt = 0; /** Wünsche laufen nacheinander: Beitritt, Bereitmeldung und Aufbruch dürfen sich nicht überholen */ queue: Promise<void> = Promise.resolve(); waiting = 0;
  readonly texts: Bucket; readonly inputs: Bucket; readonly since: number;
  constructor(readonly t: Transport, readonly account: RoomAccount, now: number) { this.heardAt = this.since = now; this.texts = new Bucket(LIMITS.textRate * 2, LIMITS.textRate, now); this.inputs = new Bucket(LIMITS.inputRate * 2, LIMITS.inputRate, now); }
  get seat() { return this.room?.seatOf(this.account.id) ?? null; }
  send(m: RoomServerMsg) { if (this.t.open) this.t.sendReliable(JSON.stringify(m)); }
  refuse(code: RoomErrorCode, message = TEXT[code], taken?: ClassId[]) { this.send({ t: 'refuse', code, message, ...(taken ? { taken } : null) }); }
}

/** Alle Räume des Dienstes: Verbindungen, Codes, Grenzen, Takt, Last. Kennt weder HTTP noch Datenbank. */
export class Rooms {
  readonly rooms = new Map<string, Room>(); private links = new Map<string, Link>(); private all = new Set<Link>(); private joins = new Map<string, Bucket>(); private o: RoomsOptions; readonly clock: Clock;
  draining = false; private made = 0; private every = 3; private drained: (() => void) | null = null;
  constructor(private backend: RoomBackend, o: Partial<RoomsOptions> = {}) { this.o = { build: '', maxRooms: 4, now: () => performance.now(), log: (t, e) => console.error(t, e ?? ''), ...o }; this.clock = new Clock(() => this.step(), () => this.care()); }
  get stats() { return { rooms: this.rooms.size, max: this.o.maxRooms, players: this.all.size, runs: this.runs, load: this.load }; }
  private get runs() { let n = 0; for (const r of this.rooms.values()) if (r.inRun) n++; return n; }
  private get load() { return this.o.load?.() ?? this.clock.load; }

  // ------------------------------------------------------------ Verbindungen
  /** Übernimmt eine geöffnete, bereits angemeldete Verbindung. */
  accept(t: Transport, account: RoomAccount) {
    const c = new Link(t, account, this.o.now()); this.all.add(c);
    t.onReliable = (x) => this.text(c, x); t.onFast = (b) => this.binary(c, b); t.onClose = () => this.gone(c);
  }
  private gone(c: Link) { if (c.closed) return; c.closed = true; this.all.delete(c); if (this.links.get(c.account.id) === c) this.links.delete(c.account.id); const s = c.seat; if (s?.conn === c) c.room!.lost(s); c.room = null; }
  private drop(c: Link) { c.t.close(); this.gone(c); }
  /** Abmelden, Passwortwechsel, Löschen: trennt die Verbindungen des Kontos (oder nur eines Geräts). `leave`: Der Platz ist damit verloren. */
  dismiss(accountId: string, o: { session?: string; keep?: string; leave?: boolean } = {}) {
    for (const c of [...this.all]) if (c.account.id === accountId && (!o.session || c.account.session === o.session) && c.account.session !== o.keep) { const s = c.seat; if (o.leave && s) c.room!.remove(s, 'left'); c.refuse('unauthorized'); this.drop(c); }
    if (o.leave) for (const r of this.rooms.values()) { const s = r.seatOf(accountId); if (s) r.remove(s, 'left'); }
  }
  private heard(c: Link) { c.heardAt = this.o.now(); if (!c.quiet) return; c.quiet = false; const r = c.room, s = c.seat; if (r && s && !s.conn) r.resume(s, c); }
  private binary(c: Link, b: Uint8Array) {
    if (c.closed || !c.hello) return; if (b.length > LIMITS.inputBytes) return this.drop(c); this.heard(c); if (!c.inputs.take(this.o.now())) return;
    c.seat?.link?.receive(b);
  }
  private text(c: Link, x: string) {
    if (c.closed) return; if (x.length > LIMITS.textBytes || !c.texts.take(this.o.now())) { c.refuse('too_fast'); return this.drop(c); }
    let m: RoomClientMsg; try { m = JSON.parse(x); } catch { return; } if (!m || typeof m !== 'object') return;
    if (!c.hello) return m.t === 'hello' ? this.greet(c, m) : this.drop(c);
    this.heard(c); const seat = c.seat;
    if (m.t === 'ping') { seat?.link?.acknowledge(m.seen); return c.send({ t: 'pong', at: Number(m.at) || 0 }); }
    c.room?.touch();
    if (m.t === 'entered') { if (seat) c.room!.entered(seat, m.session); return; }
    if (m.t === 'cmd') { const d = m.c as { cmd?: unknown } | null, l = seat?.link; if (l?.entered && (d?.cmd === 'dialog' || d?.cmd === 'ping')) { try { l.world.command(l.player.id, m.c); } catch (e) { this.o.log('Befehl verworfen', e); } } return; }
    if (m.t === 'leave') { if (seat) c.room!.remove(seat, 'left'); return; } // sofort: Gleich danach endet meist die Verbindung
    if (c.waiting > 40) { c.refuse('too_fast'); return this.drop(c); } c.waiting++;
    c.queue = c.queue.then(() => this.wish(c, m)).catch((e) => { this.o.log('Raumwunsch', e); c.refuse('internal'); }).finally(() => { c.waiting--; });
  }
  private greet(c: Link, m: Extract<RoomClientMsg, { t: 'hello' }>) {
    if (m.v !== ROOM_PROTOCOL || (this.o.build && m.build && m.build !== this.o.build)) { c.refuse('outdated'); return this.drop(c); }
    const id = c.account.id, old = this.links.get(id), room = [...this.rooms.values()].find((r) => r.seatOf(id)) ?? null; c.hello = true; this.links.set(id, c);
    // Je Konto eine Raumverbindung: Das neue Fenster übernimmt den Platz.
    if (old) { old.send({ t: 'left', reason: 'replaced', message: 'Dein Platz wurde in einem anderen Fenster übernommen.' }); old.closed = true; old.room = null; this.all.delete(old); old.t.close(); }
    c.send({ t: 'welcome', build: this.o.build, accountId: id, draining: this.draining, seated: !!room }); if (room) room.resume(room.seatOf(id)!, c);
  }

  // ------------------------------------------------------------ Wünsche
  private async wish(c: Link, m: RoomClientMsg): Promise<void> {
    if (c.closed) return;
    if (m.t === 'open' || m.t === 'join') return this.enter(c, m);
    const r = c.room, s = c.seat; if (!r || !s) return; const no = (code: RoomErrorCode | null, message?: string) => { if (code) c.refuse(code, message); };
    switch (m.t) {
      case 'hero': {
        if (!isId(m.characterId)) return; const h = await this.backend.hero(c.account.id, m.characterId, Number(m.rev) || 0); if (c.closed || c.seat !== s) return;
        if (typeof h === 'string') return no(h); const code = r.setHero(s, h, companion(m.companion)); if (code === 'class_taken') c.refuse(code, undefined, r.taken(c.account.id)); else no(code); return;
      }
      case 'ready': return r.setReady(s, !!m.v);
      case 'hub': return no(r.hub(s));
      case 'start': { if (!EXPEDITION_REGIONS.includes(m.region) || !DIFFICULTY_IDS.includes(m.difficulty)) return; const e = r.start(s, m.region, m.difficulty); return e ? no(e.code, e.message) : undefined; }
      case 'abandon': return no(r.abandon(s));
      case 'kick': return no(r.kick(s, Number(m.slot)));
    }
  }
  private async enter(c: Link, m: Extract<RoomClientMsg, { t: 'open' | 'join' }>) {
    const now = this.o.now(), id = c.account.id, code = m.t === 'join' ? String(m.code).toUpperCase().slice(0, 12) : '';
    let b = this.joins.get(id); if (!b) this.joins.set(id, (b = new Bucket(JOINS, JOINS / 60, now))); if (!b.take(now)) return c.refuse('too_fast');
    const old = c.room; if (old && old.code === code) return; if (old?.inRun && old.seatOf(id)?.link) return c.refuse('in_run', 'Du stehst noch in einer Expedition. Kehre zurück oder gib sie auf.');
    const check = (): RoomErrorCode | null => (m.t === 'join' ? (this.rooms.has(code) ? null : 'no_room') : this.draining ? 'draining' : !this.capacity() ? 'server_full' : null);
    const early = check(); if (early) return c.refuse(early); if (!isId(m.characterId)) return c.refuse('no_character');
    const h = await this.backend.hero(id, m.characterId); if (c.closed) return; if (typeof h === 'string') return c.refuse(h);
    const late = check(); if (late) return c.refuse(late); const target = m.t === 'join' ? this.rooms.get(code)! : null;
    // Erst prüfen, dann den alten Platz aufgeben
    const cls = h.setup.classId; if (target && target.taken(id).includes(cls)) return c.refuse('class_taken', undefined, target.taken(id)); if (target && target.seats.length >= 4) return c.refuse('room_full');
    const seat = c.seat; if (seat) c.room!.remove(seat, 'left'); const r = target ?? this.create(), e = r.seat(c, h as Hero, companion(m.companion)); if (e) c.refuse(e);
  }
  /** Platz für einen neuen Raum? Notfalls weicht einer, in dem seit Längerem niemand mehr sitzt. */
  private capacity() {
    if (this.load > 0.7) return false; if (this.rooms.size < this.o.maxRooms) return true;
    const idle = [...this.rooms.values()].find((r) => !r.online.length && !r.inRun && r.seats.every((s) => this.o.now() - s.lostAt > LIMITS.rejoinHub * 1000)); if (!idle) return false; void idle.end('timeout'); return true;
  }
  private create(code?: string): Room {
    while (!code || this.rooms.has(code)) code = Array.from({ length: LIMITS.codeLength }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    const self = this, r = new Room(code, { backend: this.backend, now: this.o.now, log: this.o.log, get draining() { return self.draining; }, closed: (x) => { this.rooms.delete(x.code); this.checkDrain(); } }, this.made++ % 3); r.every = this.every; this.rooms.set(code, r); return r;
  }

  // ------------------------------------------------------------ Zeit
  start() { this.clock.start(); }
  /** Ein Schritt aller Räume; false = keine Welt lief */
  step(): boolean { let ran = false; for (const r of this.rooms.values()) if (r.step()) ran = true; return ran; }
  /** Fristen, Stille, Rückstau, Last; alle 250 ms */
  care() {
    const now = this.o.now(), load = this.load; for (const r of [...this.rooms.values()]) r.care();
    for (const c of [...this.all]) {
      const still = now - c.heardAt, backlog = c.t.backlog ?? 0; if ((!c.hello && now - c.since > HELLO_MS) || still > LIMITS.dead * 1000) { this.drop(c); continue; }
      c.stuckAt = backlog > 65_536 ? c.stuckAt || now : 0; if (backlog > MAX_BACKLOG || (c.stuckAt && now - c.stuckAt > STUCK_MS)) { this.drop(c); continue; }
      if (c.hello && !c.quiet && still > LIMITS.silence * 1000) { c.quiet = true; const s = c.seat; if (s?.conn === c) c.room!.lost(s); }
    }
    const every = load > 0.85 ? Math.min(6, this.every + 1) : load < 0.6 ? 3 : this.every; if (every !== this.every) { this.every = every; for (const r of this.rooms.values()) { r.every = every; if (r.world) r.world.every = every; } }
    if (this.joins.size > 500) this.joins.clear(); this.checkDrain();
  }

  // ------------------------------------------------------------ Anhalten und Erneuern
  /** Kündigt die Erneuerung an. Löst sich auf, sobald keine Expedition mehr läuft; danach `dump()` und `stop()`. */
  drain(on = true): Promise<void> {
    if (this.draining !== on) { this.draining = on; for (const c of this.all) if (c.hello) c.send({ t: 'draining', v: on }); for (const r of this.rooms.values()) r.changed(); }
    if (!on) return Promise.resolve(); return new Promise((ok) => { const before = this.drained; this.drained = () => { before?.(); ok(); }; this.checkDrain(); });
  }
  private checkDrain() { if (this.draining && this.drained && !this.runs) { const f = this.drained; this.drained = null; f(); } }
  dump(): RoomRecord[] { return [...this.rooms.values()].map((r) => r.record()); }
  /** Stellt Räume nach einer Erneuerung als Lobby wieder her. */
  async restore(list: RoomRecord[]) {
    for (const x of list) {
      const heroes = await Promise.all(x.seats.map((s) => this.backend.hero(s.account.id, s.characterId).catch(() => null))), ok = x.seats.flatMap((s, i) => { const h = heroes[i]; return h && typeof h !== 'string' ? [{ s, h }] : []; }); if (!ok.length || this.rooms.has(x.code)) continue;
      const r = this.create(x.code); for (const { s, h } of ok) if (!r.seatOf(s.account.id) && !this.links.get(s.account.id)?.room) r.place(s.slot, s.account, h, companion(s.companion), s.joinedAt); r.leader = r.seats.some((s) => s.slot === x.leader) ? x.leader : -1;
    }
  }
  /** Geordnetes Ende: `finish` verbucht laufende Expeditionen als „getrennt“; sonst bleiben die Räume für `dump()` stehen und nur die Verbindungen enden. */
  async stop(finish = true) {
    this.clock.stop(); if (finish) await Promise.all([...this.rooms.values()].map((r) => r.end('stopped'))); else await Promise.all([...this.rooms.values()].map((r) => r.settled)); for (const c of [...this.all]) this.drop(c);
  }
}
const companion = (v: unknown): CompanionId => (COMPANION_IDS.includes(v as CompanionId) ? (v as CompanionId) : COMPANION_IDS[0]!);
