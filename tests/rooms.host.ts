import { randomInt } from 'node:crypto';
import { COMPANION_IDS, DIFFICULTY_IDS, EQUIP_SLOTS, EXPEDITION_REGIONS, type ClassId, type CompanionId } from '../src/contracts/ids';
import { LIMITS, ROOM_PROTOCOL, type RoomClientMsg, type RoomErrorCode, type RoomServerMsg } from '../src/contracts/net';
import type { Transport } from '../src/net/transport';
import type { Hero, RoomAccount, RoomBackend, RoomRecord } from '../server/rooms/backend';
import { Clock } from '../server/rooms/clock';
import { Room, type Conn } from '../server/rooms/Room';

export interface RoomsOptions {
  /** Kennung des ausgelieferten Baus, leer = nicht prüfen (Entwicklung) */ build: string; maxRooms: number; now(): number; log(text: string, e?: unknown): void;
  /** Auslastung des Hauptfadens 0–1; ohne Angabe misst der eigene Takt */ load?: () => number;
  /** Räume, die von einem Anschluss aus zugleich offen sein dürfen; mindestens einer bleibt immer für andere */ perAddress: number;
  /** legt die Räume laufend ab, damit ein Absturz sie nicht verliert */ save?: (l: RoomRecord[]) => Promise<unknown>;
}
const /** Eingabepakete über der Grenze, die eine stockende Leitung auf einmal nachreichen darf; mehr ist Absicht */ EXCESS = 300, /** Sperre danach */ BAN_MS = 30_000, /** Ist alles belegt, weicht eine Lobby oder Zuflucht, in der so lange nichts geschah */ LOBBY_MS = 600_000, /** Änderungen der Räume gebündelt ablegen */ SAVE_MS = 2000, /** und auch ohne Änderung auffrischen, sie gelten nur begrenzt */ REFRESH_MS = 600_000;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', HELLO_MS = 5000, JOINS = 20, MAX_BACKLOG = 1_000_000, STUCK_MS = 10_000;
const TEXT: Record<RoomErrorCode, string> = {
  outdated: 'Es gibt eine neue Version des Spiels. Lade die Seite neu.', unauthorized: 'Melde dich an, um gemeinsam zu spielen.', no_room: 'Zu diesem Code gibt es keinen Raum. Prüfe den Code oder öffne einen neuen Raum.',
  room_full: 'In diesem Raum sind schon alle vier Plätze besetzt.', class_taken: 'Diese Klasse ist schon vergeben. Wähle einen anderen Wanderer.', server_full: 'Gerade sind zu viele Räume offen. Versuche es in ein paar Minuten noch einmal.',
  draining: 'Der Server startet gleich neu. Neue Expeditionen sind erst danach möglich.', not_leader: 'Das entscheidet die Raumleitung.', not_ready: 'Noch sind nicht alle bereit.', locked_region: 'Dieses Gebiet ist für die Raumleitung noch versiegelt.',
  no_save: 'Dein Wanderer ist noch nicht im Konto gesichert.', no_character: 'Diesen Wanderer gibt es in deinem Konto nicht.', in_run: 'Während einer Expedition geht das nicht.', too_fast: 'Zu viele Versuche. Warte einen Moment.', internal: 'Auf dem Server ist etwas schiefgegangen. Versuche es noch einmal.', barred: 'Die Raumleitung hat dich aus diesem Raum entfernt.',
};
const num = (v: unknown, or = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : or); // nie `Number(v)`: Ein Objekt des Absenders wirft dabei
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 64;

/** Eimer, der sich stetig füllt; false = leer */
class Bucket { private n: number; private at: number; constructor(private size: number, private perSec: number, now: number) { this.n = size; this.at = now; } take(now: number) { this.n = Math.min(this.size, this.n + ((now - this.at) / 1000) * this.perSec); this.at = now; if (this.n < 1) return false; this.n--; return true; } }

class Link implements Conn {
  room: Room | null = null; hello = false; closed = false; heardAt: number; /** letzte Antwort des Browsers auf unser Lebenszeichen */ aliveAt = 0; quiet = false; /** seit wann der Empfänger nichts abnimmt */ stuckAt = 0; /** Wünsche laufen nacheinander: Beitritt, Bereitmeldung und Aufbruch dürfen sich nicht überholen */ queue: Promise<void> = Promise.resolve(); waiting = 0;
  /** neueste noch nicht ausgeführte `hero`-Nachricht; ältere sind überholt */ hero: Extract<RoomClientMsg, { t: 'hero' }> | null = null; /** wartet auf den nächsten Blick in `care` */ wake: (() => void) | null = null;
  readonly texts: Bucket; readonly inputs: Bucket; readonly excess: Bucket; readonly control: Bucket; readonly since: number;
  constructor(readonly t: Transport, readonly account: RoomAccount, now: number) { this.heardAt = this.since = now; this.texts = new Bucket(LIMITS.textRate * 2, LIMITS.textRate, now); this.inputs = new Bucket(LIMITS.inputRate * 2, LIMITS.inputRate, now); this.excess = new Bucket(EXCESS, LIMITS.inputRate, now); this.control = new Bucket(20, 1, now); }
  get seat() { return this.room?.seatOf(this.account.id) ?? null; }
  send(m: RoomServerMsg) { if (this.t.open) this.t.sendReliable(JSON.stringify(m)); }
  refuse(code: RoomErrorCode, message = TEXT[code], taken?: ClassId[]) { this.send({ t: 'refuse', code, message, ...(taken ? { taken } : null) }); }
}

/** Prüfwirt für `Room`: die frühere Verwaltung mit Raumcode. Im Dienst steht an ihrer Stelle die Leitung (server/rooms/Rooms.ts). Entfällt, sobald die Mission ihre eigenen Prüfungen hat.
 * Alle Räume des Dienstes: Verbindungen, Codes, Grenzen, Takt, Last. Kennt weder HTTP noch Datenbank.
 */
export class Rooms {
  readonly rooms = new Map<string, Room>(); private links = new Map<string, Link>(); private all = new Set<Link>(); private joins = new Map<string, Bucket>(); private heroes = new Map<string, Bucket>(); private wears = new Map<string, Bucket>(); /** Konto → gesperrt bis */ private banned = new Map<string, number>(); private o: RoomsOptions; readonly clock: Clock;
  draining = false; private halted = false; private made = 0; private every = 3; private drained: (() => void) | null = null; /** zuletzt abgelegte Räume */ private kept = ''; private keptAt = 0; private lookedAt = 0;
  constructor(private backend: RoomBackend, o: Partial<RoomsOptions> = {}) { this.o = { build: '', maxRooms: 4, perAddress: 2, now: () => performance.now(), log: (t, e) => console.error(t, e ?? ''), ...o }; this.clock = new Clock(() => this.step(), () => this.care()); }
  get stats() { return { rooms: this.rooms.size, max: this.o.maxRooms, players: this.all.size, runs: this.runs, load: this.load }; }
  private get runs() { let n = 0; for (const r of this.rooms.values()) if (r.inRun) n++; return n; }
  private get load() { return this.o.load?.() ?? this.clock.load; }

  // ------------------------------------------------------------ Verbindungen
  /** Übernimmt eine geöffnete, bereits angemeldete Verbindung. */
  accept(t: Transport, account: RoomAccount) {
    const now = this.o.now(), c = new Link(t, account, now); if ((this.banned.get(account.id) ?? 0) > now) { c.refuse('too_fast'); return t.close(); }
    // Je Konto höchstens zwei, die sich noch nicht gemeldet haben: Sonst füllte einer allein alle Verbindungen.
    for (const x of [...this.all].filter((x) => x.account.id === account.id && !x.hello).slice(0, -1)) this.cut(x); this.all.add(c);
    // Was eine Nachricht auch auslöst: Es trifft nur ihren Absender.
    const safe = (f: () => void) => { try { f(); } catch (e) { this.o.log('Nachricht verworfen, Verbindung getrennt', e); this.cut(c); } };
    t.onReliable = (x) => safe(() => this.text(c, x)); t.onFast = (b) => safe(() => this.binary(c, b)); t.onControl = (pong) => safe(() => this.control(c, pong)); t.onClose = () => this.gone(c);
  }
  private gone(c: Link) { if (c.closed) return; c.closed = true; this.all.delete(c); if (this.links.get(c.account.id) === c) this.links.delete(c.account.id); const s = c.seat; if (s && (s.conn === c || s.away === c)) c.room!.lost(s); c.room = null; c.wake?.(); }
  private drop(c: Link) { c.t.close(); this.gone(c); }
  /** Ohne Abschied, für tote Leitungen und Verstöße */ private cut(c: Link) { if (c.t.cut) c.t.cut(); else c.t.close(); this.gone(c); }
  private flood(c: Link) { this.o.log(`Konto ${c.account.id}: Paketflut, ${BAN_MS / 1000} s gesperrt`); this.banned.set(c.account.id, this.o.now() + BAN_MS); c.refuse('too_fast'); this.cut(c); }
  /** Abmelden, Passwortwechsel, Löschen: Diese Anmeldungen gelten nicht mehr, ihre Verbindungen enden. Der Platz bleibt die übliche Frist. */
  dismiss(sessions: ReadonlySet<string>) { for (const c of [...this.all]) if (sessions.has(c.account.session)) { c.refuse('unauthorized'); this.drop(c); } }
  private heard(c: Link) { c.heardAt = this.o.now(); if (!c.quiet) return; c.quiet = false; const r = c.room, s = c.seat; if (r && s && !s.conn) r.resume(s, c); }
  private binary(c: Link, b: Uint8Array) {
    if (c.closed) return; if (b.length > LIMITS.inputBytes) return this.cut(c); const now = this.o.now(); if (!c.inputs.take(now)) { if (!c.excess.take(now)) this.flood(c); return; } if (!c.hello) return; this.heard(c);
    c.seat?.link?.receive(b);
  }
  private control(c: Link, pong: boolean) { const now = this.o.now(); if (c.closed) return; if (!c.control.take(now)) return this.flood(c); if (!pong) return; c.aliveAt = now; if (c.quiet && !c.seat?.link) this.heard(c); }
  private text(c: Link, x: string) {
    if (c.closed || this.halted) return; if (x.length > LIMITS.textBytes || !c.texts.take(this.o.now())) { c.refuse('too_fast'); return this.cut(c); }
    let m: RoomClientMsg; try { m = JSON.parse(x); } catch { return; } if (!m || typeof m !== 'object') return;
    if (!c.hello) return m.t === 'hello' ? this.greet(c, m) : this.cut(c);
    this.heard(c); const seat = c.seat;
    if (m.t === 'ping') { seat?.link?.acknowledge(m.seen); return c.send({ t: 'pong', at: num(m.at) }); }
    if (m.t === 'entered') { if (seat) c.room!.entered(seat, m.session); return; }
    if (m.t === 'cmd') { const d = m.c as { cmd?: unknown } | null, l = seat?.link; if (l?.entered && (d?.cmd === 'dialog' || d?.cmd === 'ping')) { try { l.world.command(l.player.id, m.c); } catch (e) { this.o.log('Befehl verworfen', e); } } return; }
    if (m.t === 'leave') { if (seat) c.room!.remove(seat, 'left'); return; } // sofort: Gleich danach endet meist die Verbindung
    if (m.t === 'hero') { const waits = !!c.hero; c.hero = m; if (waits) return; }
    if (c.waiting > 40) { c.refuse('too_fast'); return this.cut(c); } c.waiting++;
    c.queue = c.queue.then(() => (m.t === 'hero' ? this.hero(c) : this.wish(c, m))).catch((e) => { this.o.log('Raumwunsch', e); c.refuse('internal'); }).finally(() => { c.waiting--; });
  }
  private greet(c: Link, m: Extract<RoomClientMsg, { t: 'hello' }>) {
    if (m.v !== ROOM_PROTOCOL || (this.o.build && m.build && m.build !== this.o.build)) { c.refuse('outdated'); return this.drop(c); }
    const id = c.account.id, old = this.links.get(id), room = [...this.rooms.values()].find((r) => r.seatOf(id)) ?? null; c.hello = true; this.links.set(id, c);
    // Je Konto eine Raumverbindung: Das neue Fenster übernimmt den Platz.
    if (old) { old.send({ t: 'left', reason: 'replaced', message: 'Dein Platz wurde in einem anderen Fenster übernommen.' }); old.closed = true; old.room = null; this.all.delete(old); old.t.close(); }
    c.send({ t: 'welcome', build: this.o.build, accountId: c.account.publicId ?? id, draining: this.draining, seated: !!room }); if (room) room.resume(room.seatOf(id)!, c);
  }

  // ------------------------------------------------------------ Wünsche
  private async wish(c: Link, m: RoomClientMsg): Promise<void> {
    if (c.closed || this.halted) return;
    if (m.t === 'open' || m.t === 'join') return this.enter(c, m);
    const r = c.room, s = c.seat; if (!r || !s) return; const no = (code: RoomErrorCode | null, message?: string) => { if (code) c.refuse(code, message); };
    switch (m.t) {
      case 'ready': return r.setReady(s, !!m.v);
      case 'hub': return no(r.hub(s));
      case 'start': { if (!EXPEDITION_REGIONS.includes(m.region) || !DIFFICULTY_IDS.includes(m.difficulty)) return; const e = r.start(s, m.region, m.difficulty); return e ? no(e.code, e.message) : undefined; }
      case 'aim': return EXPEDITION_REGIONS.includes(m.region) ? r.aimAt(s, m.region) : undefined;
      case 'abandon': return no(r.abandon(s));
      case 'kick': return no(r.kick(s, num(m.slot, -1)));
      case 'wear': {
        if (!isId(m.uid)) return; while (!c.closed && !this.bucket(this.wears, c.account.id, 8, 1).take(this.o.now())) await new Promise<void>((ok) => { c.wake = ok; }); if (c.closed || c.seat !== s) return;
        const a = await r.wear(s, m.uid, EQUIP_SLOTS.find((x) => x === m.slot), num(m.rev)).catch((e) => { this.o.log('Fund anlegen', e); return { t: 'worn' as const, uid: m.uid, ok: false, message: TEXT.internal }; }); return c.send(a);
      }
    }
  }
  private bucket(l: Map<string, Bucket>, id: string, size: number, perSec: number) { let b = l.get(id); if (!b) l.set(id, (b = new Bucket(size, perSec, this.o.now()))); return b; }
  /** Einen Stand zu prüfen ist teuer: fünfmal sofort, dann alle 2 s, und nur der neueste Wunsch. Was danach kommt, wartet so lange, damit niemand mit alten Werten aufbricht. */
  private async hero(c: Link): Promise<void> {
    const id = c.account.id, fresh = (m: NonNullable<Link['hero']>, s: { hero: Hero }) => m.characterId !== s.hero.characterId || num(m.rev) > s.hero.rev;
    if (c.seat && fresh(c.hero!, c.seat)) while (!c.closed && !this.bucket(this.heroes, id, 5, 0.5).take(this.o.now())) await new Promise<void>((ok) => { c.wake = ok; });
    const m = c.hero!, r = c.room, s = c.seat; c.hero = null; if (c.closed || this.halted || !r || !s || !isId(m.characterId)) return;
    const h = fresh(m, s) ? await this.backend.hero(id, m.characterId, num(m.rev)) : s.hero; if (c.closed || c.seat !== s) return;
    if (typeof h === 'string') return c.refuse(h); const code = r.setHero(s, h, companion(m.companion)); if (code) c.refuse(code, undefined, code === 'class_taken' ? r.taken(id) : undefined);
  }
  private async enter(c: Link, m: Extract<RoomClientMsg, { t: 'open' | 'join' }>) {
    const id = c.account.id, code = m.t === 'join' && typeof m.code === 'string' ? m.code.toUpperCase().slice(0, 12) : '';
    if (!this.bucket(this.joins, id, JOINS, JOINS / 60).take(this.o.now())) return c.refuse('too_fast');
    const old = c.room; if (old && old.code === code && c.seat) return; if (old?.inRun && old.seatOf(id)?.link) return c.refuse('in_run', 'Du bist noch auf einer Expedition. Kehre dorthin zurück oder gib sie auf.');
    const check = (make = false): RoomErrorCode | null => (m.t === 'join' ? (this.rooms.has(code) ? null : 'no_room') : this.draining ? 'draining' : !this.capacity(make, old) ? 'server_full' : null);
    const early = check(); if (early) return c.refuse(early); if (m.t === 'open' && this.crowded(c, old)) return c.refuse('server_full', 'Über deine Internetverbindung sind schon genug Räume offen. Tritt einem davon bei.'); if (this.rooms.get(code)?.barred.has(id)) return c.refuse('barred'); if (!isId(m.characterId)) return c.refuse('no_character');
    const h = await this.backend.hero(id, m.characterId); if (c.closed) return; if (typeof h === 'string') return c.refuse(h);
    const late = check(true); if (late) return c.refuse(late); const target = m.t === 'join' ? this.rooms.get(code)! : null; if (target?.barred.has(id)) return c.refuse('barred'); if (!target && this.crowded(c, old)) return c.refuse('server_full');
    // Erst prüfen, dann den alten Platz aufgeben
    const cls = h.setup.classId; if (target && target.taken(id).includes(cls)) return c.refuse('class_taken', undefined, target.taken(id)); if (target && target.seats.length >= 4) return c.refuse('room_full');
    const seat = c.seat; // Ohne „left“ an ihn selbst: Sein Browser hielte das für das Ende auch des neuen Platzes.
    if (seat) c.room!.remove(seat, 'left', true); const r = target ?? this.create(), e = r.seat(c, h as Hero, companion(m.companion)); if (e) c.refuse(e);
  }
  /** Ein Anschluss darf nicht alle Räume belegen. Den eigenen, in dem sonst niemand sitzt, gibt der Wechsel gerade frei. */
  private crowded(c: Link, own: Room | null) { const from = c.account.from; if (!from) return false; let n = 0; for (const r of this.rooms.values()) if (r.from === from && !(r === own && r.seats.length === 1)) n++; return n >= Math.min(this.o.perAddress, Math.max(1, this.o.maxRooms - 1)); }
  /** Platz für einen neuen Raum? Notfalls weicht einer, in dem seit Längerem niemand mehr sitzt oder nichts geschieht; `make` räumt ihn. */
  private capacity(make: boolean, own: Room | null) {
    if (this.load > 0.7) return false; if (this.rooms.size < this.o.maxRooms) return true;
    const idle = [...this.rooms.values()].find((r) => r !== own && !r.inRun && (r.online.length ? r.idle > LOBBY_MS : r.seats.every((s) => this.o.now() - s.lostAt > LIMITS.rejoinHub * 1000))); if (!idle) return false; if (make) void idle.end('timeout'); return true;
  }
  private create(code?: string): Room {
    while (!code || this.rooms.has(code)) code = Array.from({ length: LIMITS.codeLength }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    const self = this, r = new Room(code, { backend: this.backend, now: this.o.now, log: this.o.log, get draining() { return self.draining || self.halted; }, closed: (x) => { this.rooms.delete(x.code); this.checkDrain(); } }, this.made++ % 3); r.every = this.every; this.rooms.set(code, r); return r;
  }

  // ------------------------------------------------------------ Zeit
  start() { this.clock.start(); }
  /** Ein Fehler in einem Raum beendet nur diesen. */
  private each(what: string, f: (r: Room) => void) { for (const r of [...this.rooms.values()]) try { f(r); } catch (e) { r.crash(what, e); } }
  /** Ein Schritt aller Räume; false = keine Welt lief */
  step(): boolean { let ran = false; this.each('Schritt', (r) => { if (r.step()) ran = true; }); return ran; }
  /** Fristen, Stille, Rückstau, Last; alle 250 ms */
  care() {
    const now = this.o.now(), load = this.load; this.each('Fristen', (r) => r.care());
    for (const c of [...this.all]) {
      const w = c.wake; c.wake = null; w?.();
      const /** in einer Welt; beim Betreten beginnt die Zählung neu */ still = now - Math.max(c.heardAt, c.seat?.outAt ?? 0), gone = now - Math.max(c.heardAt, c.aliveAt), backlog = c.t.backlog ?? 0; if ((!c.hello && now - c.since > HELLO_MS) || gone > LIMITS.dead * 1000) { this.cut(c); continue; }
      c.stuckAt = backlog > 65_536 ? c.stuckAt || now : 0; if (backlog > MAX_BACKLOG || (c.stuckAt && now - c.stuckAt > STUCK_MS)) { this.cut(c); continue; }
      if (c.hello && !c.quiet && (c.seat?.link ? still > LIMITS.silence * 1000 : gone > LIMITS.silenceLobby * 1000)) { c.quiet = true; const s = c.seat; if (s?.conn === c) c.room!.lost(s, true); }
    }
    const every = load > 0.85 ? Math.min(6, this.every + 1) : load < 0.6 ? 3 : this.every; if (every !== this.every) { this.every = every; for (const r of this.rooms.values()) { r.every = every; if (r.world) r.world.every = every; } }
    for (const l of [this.joins, this.heroes, this.wears]) if (l.size > 500) l.clear(); for (const [id, t] of this.banned) if (t <= now) this.banned.delete(id); this.checkDrain(); this.keep(now);
  }
  private keep(now: number) {
    if (!this.o.save || this.halted || now - this.lookedAt < SAVE_MS) return; this.lookedAt = now; const l = this.dump(), s = JSON.stringify(l); if (s === this.kept && (!l.length || now - this.keptAt < REFRESH_MS)) return; this.kept = s; this.keptAt = now;
    this.o.save(l).catch((e) => { this.o.log('Räume nicht abgelegt', e); this.kept = ''; });
  }

  // ------------------------------------------------------------ Anhalten und Erneuern
  /** Kündigt die Erneuerung an. Löst sich auf, sobald keine Expedition mehr läuft; danach `halt()`, `dump()` und `close()`. */
  drain(on = true): Promise<void> {
    if (this.draining !== on) { this.draining = on; for (const c of this.all) if (c.hello) c.send({ t: 'draining', v: on }); for (const r of this.rooms.values()) r.changed(); }
    if (!on) return Promise.resolve(); return new Promise((ok) => { const before = this.drained; this.drained = () => { before?.(); ok(); }; this.checkDrain(); });
  }
  private checkDrain() { if (this.draining && this.drained && !this.runs) { const f = this.drained; this.drained = null; f(); } }
  dump(): RoomRecord[] { return [...this.rooms.values()].map((r) => r.record()); }
  /** Stellt Räume nach einer Erneuerung als Lobby wieder her. */
  async restore(list: RoomRecord[]) {
    // Die Uhr begann mit dem Dienst neu; erhalten bleibt, wer vor wem da war.
    const late = Math.max(0, ...list.flatMap((x) => x.seats.map((s) => s.joinedAt))), shift = this.o.now() - late;
    for (const x of list) {
      const heroes = await Promise.all(x.seats.map((s) => this.backend.hero(s.account.id, s.characterId).catch(() => null))), ok = x.seats.flatMap((s, i) => { const h = heroes[i]; return h && typeof h !== 'string' ? [{ s, h }] : []; }); if (!ok.length || this.rooms.has(x.code)) continue;
      const r = this.create(x.code); for (const { s, h } of ok) if (!r.seatOf(s.account.id) && !this.links.get(s.account.id)?.room) r.place(s.slot, s.account, h, companion(s.companion), s.joinedAt + shift); for (const b of x.barred ?? []) r.barred.add(b); r.leader = r.seats.some((s) => s.slot === x.leader) ? x.leader : -1;
    }
  }
  /** Hält alles an und verbucht laufende Expeditionen als „getrennt“. Die Räume bleiben für `dump()` stehen, danach `close()`. */
  async halt() { this.halted = true; this.clock.stop(); await Promise.all([...this.rooms.values()].map((r) => r.halt())); }
  close() { this.clock.stop(); for (const c of [...this.all]) this.drop(c); }
}
const companion = (v: unknown): CompanionId => (COMPANION_IDS.includes(v as CompanionId) ? (v as CompanionId) : COMPANION_IDS[0]!);
