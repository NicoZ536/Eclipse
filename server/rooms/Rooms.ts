import { EQUIP_SLOTS } from '../../src/contracts/ids';
import { LIMITS, ROOM_PROTOCOL, type RoomClientMsg, type RoomErrorCode, type RoomServerMsg } from '../../src/contracts/net';
import { PACK } from '../../src/pack/content/sum';
import type { SocialClientMsg, SocialServerMsg } from '../../src/contracts/social';
import type { Transport } from '../../src/net/transport';
import { Bucket } from '../social/limits';
import type { PartyRecord } from '../social/Parties';
import type { Person, Presence } from '../social/Person';
import type { ExpeditionEnv, Expeditions, Line } from '../social/ports';
import { type SocialStore, Society, companion, isId } from '../social/Society';
import type { RoomAccount, RoomBackend } from './backend';
import { Clock } from './clock';

export interface RoomsOptions {
  /** Kennung des ausgelieferten Baus, leer = nicht prüfen (Entwicklung) */ build: string; /** Kennung des eingespielten Inhalts: Nur wer denselben hat, spielt zusammen */ pack: string; /** veröffentlichte Fassung, die für dieses Konto gilt; leer = nur der eingespielte Inhalt */ release?(accountId: string): string; /** gemeinsame Missionen zugleich */ maxRooms: number; now(): number; /** Uhrzeit für Fristen, die der Browser anzeigt */ date(): number; log(text: string, e?: unknown): void;
  /** Auslastung des Hauptfadens 0–1; ohne Angabe misst der eigene Takt */ load?: () => number; /** öffentliche Adresse der Spielseite, für Einladungslinks; Testspieler haben eine eigene */ page: string | ((accountId: string) => string);
  /** Missionen, die von einem Anschluss aus zugleich laufen dürfen; mindestens eine bleibt immer für andere */ perAddress: number;
  /** legt Gruppen und Links laufend ab, damit ein Absturz sie nicht verliert */ save?: (l: Kept[]) => Promise<unknown>;
}
/** Was eine Erneuerung übersteht */ export type Kept = { code: string; data: PartyRecord };
type Msg = RoomClientMsg | SocialClientMsg; type HeroWish = { characterId: string; companion: unknown; rev: number };
const /** Pakete über der Grenze, die eine stockende Leitung auf einmal nachreichen darf; mehr ist Absicht */ EXCESS = 300, /** Sperre danach */ BAN_MS = 30_000, /** Änderungen der Gruppen gebündelt ablegen */ SAVE_MS = 2000, /** und auch ohne Änderung auffrischen, sie gelten nur begrenzt */ REFRESH_MS = 600_000;
const /** Zwischen zwei Missionen steht man kurz in keiner; erst danach zählt eine neue Fassung */ CHANGE_MS = 5000;
const HELLO_MS = 5000, MAX_BACKLOG = 1_000_000, STUCK_MS = 10_000, /** wartende Wünsche je Leitung */ QUEUE = 40, /** Ortsmeldungen: etwas mehr als erlaubt, weil Funk sie bündelt */ MOVES = [30, 12] as const, MOVE = '{"t":"move"', MOVE_BYTES = 200, /** Auslastung, ab der keine neue Mission mehr beginnt */ BUSY = 0.7;
type Said = Extract<RoomErrorCode, 'outdated' | 'unauthorized' | 'no_save' | 'no_character' | 'too_fast' | 'internal'>;
const TEXT: Record<Said, string> = {
  outdated: 'Es gibt ein Update. Geh zum Titel zurück, dort lädt es von selbst.', unauthorized: 'Melde dich an, um gemeinsam zu spielen.', no_save: 'Dein Wanderer ist noch nicht im Konto gesichert.', no_character: 'Diesen Wanderer gibt es in deinem Konto nicht.',
  too_fast: 'Zu viele Versuche. Warte einen Moment.', internal: 'Auf dem Server ist etwas schiefgegangen. Versuche es noch einmal.',
};
const num = (v: unknown, or = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : or); // nie `Number(v)`: Ein Objekt des Absenders wirft dabei

/** Wünsche einer Leitung, einer nach dem anderen */
class Queue { private tail: Promise<void> = Promise.resolve(); size = 0; push(f: () => unknown, bad: (e: unknown) => void) { this.size++; this.tail = this.tail.then(f).then(() => {}, bad).finally(() => { this.size--; }); return this.tail; } }

class Link implements Line {
  person: Person | null = null; hello = false; closed = false; heardAt: number; /** letzte Antwort des Browsers auf unser Lebenszeichen */ aliveAt = 0; quiet = false; /** seit wann der Empfänger nichts abnimmt */ stuckAt = 0; /** Fassung, mit der sein Browser spielt */ pack = ''; /** seit wann es dafür eine neuere gibt */ oldAt = 0;
  /** Mission, Gruppe, Aufbruch: dürfen sich nicht überholen */ readonly play = new Queue(); /** Freunde und Chat: sollen nicht auf die Mission warten */ readonly talk = new Queue();
  /** neueste, noch nicht ausgeführte Meldungen; ältere sind überholt */ hero: HeroWish | null = null; place: Presence | null = null; /** wartet auf den nächsten Blick in `care` */ private sleepers: (() => void)[] = [];
  readonly texts: Bucket; readonly inputs: Bucket; readonly moves: Bucket; readonly excess: Bucket; readonly control: Bucket; readonly since: number;
  constructor(readonly t: Transport, readonly account: RoomAccount, now: number) { this.heardAt = this.since = now; this.texts = new Bucket(LIMITS.textRate * 2, LIMITS.textRate, now); this.inputs = new Bucket(LIMITS.inputRate * 2, LIMITS.inputRate, now); this.moves = new Bucket(...MOVES, now); this.excess = new Bucket(EXCESS, LIMITS.inputRate, now); this.control = new Bucket(20, 1, now); }
  send(m: RoomServerMsg | SocialServerMsg) { if (this.t.open) this.t.sendReliable(JSON.stringify(m)); }
  refuse(code: Said, message = TEXT[code]) { this.send({ t: 'refuse', code, message }); }
  pause() { return new Promise<void>((ok) => { if (this.closed) ok(); else this.sleepers.push(ok); }); } wake() { for (const f of this.sleepers.splice(0)) f(); }
}

/** Die eine Leitung jedes angemeldeten Spielers: Begrüßung, Grenzen, Stille, Takt, Last. Verteilt an das Zusammenspiel (`Society`) und an die Mission (`Expeditions`); kennt weder HTTP noch Datenbank. */
export class Rooms {
  readonly society: Society; readonly expeditions: Expeditions; readonly clock: Clock; private links = new Map<string, Link>(); private all = new Set<Link>(); /** Konto → gesperrt bis */ private banned = new Map<string, number>(); private o: RoomsOptions;
  draining = false; private halted = false; private every = 3; private drained: (() => void) | null = null; /** zuletzt abgelegte Gruppen */ private kept = ''; private keptAt = 0; private lookedAt = 0;
  constructor(private backend: RoomBackend, store: SocialStore, missions: (env: ExpeditionEnv) => Expeditions, o: Partial<RoomsOptions> = {}) {
    this.o = { build: '', pack: PACK, maxRooms: 4, perAddress: 2, page: '/', now: () => performance.now(), date: Date.now, log: (t, e) => console.error(t, e ?? ''), ...o }; this.clock = new Clock(() => this.step(), () => this.care(), (n) => this.expeditions.late?.(n)); const self = this, { now, log } = this.o;
    this.society = new Society({ backend, store, now, date: this.o.date, log, page: (id) => (typeof this.o.page === 'string' ? this.o.page : this.o.page(id)), expeditions: () => this.expeditions, closed: (p) => this.closed(p) });
    this.expeditions = missions({ backend, now, log, max: this.o.maxRooms, get draining() { return self.draining || self.halted; }, events: { changed: (e) => this.society.changed(e), turned: (e, who) => this.society.turned(e, who), ended: (e) => { this.society.ended(e); this.checkDrain(); } } });
  }
  get stats() { return { rooms: this.expeditions.count, max: this.o.maxRooms, players: this.links.size, runs: this.expeditions.count, hubs: this.society.hubs.list.length, parties: this.society.parties.all.size, load: this.load }; }
  private get load() { return this.o.load?.() ?? this.clock.load; }
  /** Warum gerade keine gemeinsame Mission beginnen kann; allein spielen geht immer */
  private closed(p: Person): string | null {
    const from = p.account.from; let near = 0; if (from) for (const o of this.society.parties.origins.values()) if (o === from) near++;
    if (near >= Math.min(this.o.perAddress, Math.max(1, this.o.maxRooms - 1))) return 'Über deine Internetverbindung laufen schon genug gemeinsame Missionen.';
    return this.draining || this.halted ? 'Der Server startet gleich neu. Gemeinsame Missionen gehen in ein paar Minuten wieder.' : this.expeditions.count >= this.o.maxRooms || this.load > BUSY ? 'Gerade sind zu viele Gruppen unterwegs. Versucht es in ein paar Minuten noch einmal.' : null;
  }

  // ------------------------------------------------------------ Verbindungen
  /** Übernimmt eine geöffnete, bereits angemeldete Verbindung. */
  accept(t: Transport, account: RoomAccount) {
    const now = this.o.now(), c = new Link(t, account, now); if ((this.banned.get(account.id) ?? 0) > now) { c.refuse('too_fast'); return t.close(); }
    // Je Konto höchstens zwei, die sich noch nicht gemeldet haben: Sonst füllte einer allein alle Verbindungen.
    for (const x of [...this.all].filter((x) => x.account.id === account.id && !x.hello).slice(0, -1)) this.cut(x); this.all.add(c);
    // Was eine Nachricht auch auslöst: Es trifft nur ihren Absender.
    const safe = (f: () => void) => { try { f(); } catch (e) { this.o.log('Nachricht verworfen, Verbindung getrennt', e); this.guard('Trennung', () => this.cut(c)); } };
    t.onReliable = (x) => safe(() => this.text(c, x)); t.onFast = (b) => safe(() => this.binary(c, b)); t.onControl = (pong) => safe(() => this.control(c, pong)); t.onClose = () => this.guard('Trennung', () => this.gone(c)); // kommt vom Netz: Ein Fehler hier beendete sonst den ganzen Dienst
  }
  private gone(c: Link) { if (c.closed) return; c.closed = true; this.all.delete(c); if (this.links.get(c.account.id) === c) this.links.delete(c.account.id); c.wake(); if (c.person) this.society.part(c.person, c); }
  private drop(c: Link) { c.t.close(); this.gone(c); }
  /** Ohne Abschied, für tote Leitungen und Verstöße */ private cut(c: Link) { if (c.t.cut) c.t.cut(); else c.t.close(); this.gone(c); }
  private flood(c: Link) { this.o.log(`Konto ${c.account.id}: Paketflut, ${BAN_MS / 1000} s gesperrt`); this.banned.set(c.account.id, this.o.now() + BAN_MS); c.refuse('too_fast'); this.cut(c); }
  /** Abmelden, Passwortwechsel, Löschen: Diese Anmeldungen gelten nicht mehr, ihre Verbindungen enden. Der Platz bleibt die übliche Frist. */
  dismiss(sessions: ReadonlySet<string>) { for (const c of [...this.all]) if (sessions.has(c.account.session)) { c.refuse('unauthorized'); this.drop(c); } }
  private heard(c: Link) { c.heardAt = this.o.now(); if (!c.quiet) return; c.quiet = false; if (c.person?.line === c) this.society.hush(c.person, false); }
  private binary(c: Link, b: Uint8Array) {
    if (c.closed) return; if (b.length > LIMITS.inputBytes) return this.cut(c); const now = this.o.now(); if (!c.inputs.take(now)) { if (!c.excess.take(now)) this.flood(c); return; } if (!c.hello) return; this.heard(c); c.person?.mission?.input(c.account.id, b);
  }
  private control(c: Link, pong: boolean) { const now = this.o.now(); if (c.closed) return; if (!c.control.take(now)) return this.flood(c); if (!pong) return; c.aliveAt = now; if (c.quiet && !c.person?.mission) this.heard(c); }
  private text(c: Link, x: string) {
    if (c.closed || this.halted) return; const now = this.o.now(), move = c.hello && x.length <= MOVE_BYTES && x.startsWith(MOVE); // Ortsmeldungen haben ihren eigenen Eimer: Nach einem Funkloch kommen viele auf einmal, und keine davon ist wichtig.
    if (move) { if (!c.moves.take(now)) { if (!c.excess.take(now)) this.flood(c); return; } } else if (x.length > LIMITS.textBytes || !c.texts.take(now)) { c.refuse('too_fast'); return this.cut(c); }
    let m: Msg; try { m = JSON.parse(x); } catch { return; } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (!c.hello) return m.t === 'hello' ? this.greet(c, m) : this.cut(c);
    this.heard(c); const p = c.person!, id = c.account.id, e = p.mission;
    switch (m.t) {
      case 'move': return this.society.hubs.move(p, m);
      case 'ping': e?.text(id, m); return c.send({ t: 'pong', at: num(m.at) });
      case 'entered': case 'cmd': case 'abandon': case 'leave': return e?.text(id, m); // „leave“ sofort: Gleich danach endet meist die Verbindung
      case 'hero': { if (!isId(m.characterId)) return; const waits = !!c.hero; c.hero = m; return waits ? undefined : this.queue(c, c.play, () => this.hero(c)); }
      case 'presence': { if (!isId(m.characterId)) return; const waits = !!c.place; c.place = m; return waits ? undefined : this.queue(c, c.play, () => this.place(c)); }
      case 'wear': return this.queue(c, c.play, () => this.wear(c, m));
      case 'embark': case 'embark.answer': case 'embark.cancel': case 'embark.now': case 'embark.busy': case 'film': case 'join': case 'invite.answer': case 'invite.use': case 'party.leave': case 'party.remove': return this.queue(c, c.play, () => this.society.play(p, m as SocialClientMsg)); // „join“ heißt hier: in die Mission der Gruppe
      case 'friend': case 'invite': case 'invite.link': case 'chat': case 'quick': case 'chat.read': case 'chat.history': case 'report': return this.queue(c, c.talk, () => this.society.talk(p, m));
    }
  }
  private queue(c: Link, q: Queue, f: () => unknown) { if (q.size > QUEUE) { c.refuse('too_fast'); return this.cut(c); } void q.push(() => (c.closed || this.halted ? undefined : f()), (e) => { this.o.log('Wunsch', e); c.refuse('internal'); }); }
  /** Fassung, mit der dieses Konto jetzt spielt */ private want(id: string) { return this.o.release?.(id) || this.o.pack; }
  /** Passt der Inhalt seines Browsers? Wer noch in einer Mission mit einer älteren Fassung steht, darf in sie zurück. */
  private fits(c: Link, have: string): boolean { c.pack = have; if (have === this.want(c.account.id)) return true; const e = this.expeditions.of(c.account.id); return !!e && (e.pack ?? this.o.pack) === have; }
  /** Seit dem letzten Blick wurde eine Fassung veröffentlicht oder zurückgenommen: Wer nicht mehr passt, bekommt den üblichen Hinweis, aber nie mitten in einer Mission. */
  private aged(c: Link, now: number) { if (c.pack === this.want(c.account.id) || c.person?.mission || this.expeditions.of(c.account.id)) { c.oldAt = 0; return; } c.oldAt ||= now; if (now - c.oldAt > CHANGE_MS) { c.refuse('outdated'); this.drop(c); } }
  private greet(c: Link, m: Extract<RoomClientMsg, { t: 'hello' }>) {
    if (m.v !== ROOM_PROTOCOL || (this.o.build && m.build && m.build !== this.o.build) || !this.fits(c, typeof m.pack === 'string' ? m.pack : '')) { c.refuse('outdated'); return this.drop(c); }
    const id = c.account.id, old = this.links.get(id); c.hello = true; this.links.set(id, c);
    // Je Konto eine Leitung: Das neue Fenster übernimmt.
    if (old) { old.send({ t: 'left', reason: 'replaced', message: 'Du spielst jetzt in einem anderen Fenster weiter.' }); old.closed = true; old.person = null; this.all.delete(old); old.wake(); old.t.close(); }
    c.send({ t: 'welcome', build: this.o.build, accountId: c.account.publicId ?? id, draining: this.draining, now: this.o.date(), seated: !!this.expeditions.of(id) }); const { person, ready } = this.society.join(c); c.person = person;
    // Ohne Kenntnis der Blockierten darf nichts hinaus: Beide Reihen warten auf die Datenbank. Gelingt es nicht, meldet sich der Browser neu.
    const known = ready.catch((e) => { this.o.log('Anmeldung an der Leitung', e); if (!c.closed) { c.refuse('internal'); this.drop(c); } }); void c.play.push(() => known, () => {}); void c.talk.push(() => known, () => {});
  }

  // ------------------------------------------------------------ Charakter und Ort
  /** Wartet, bis der Eimer wieder etwas hergibt: Nichts geht verloren, nur langsamer. */
  private async wait(c: Link, what: 'hero' | 'wear' | 'place') { while (!c.closed && !this.society.limits.take(what, c.account.id)) await c.pause(); }
  /** Einen Stand zu prüfen ist teuer: fünfmal sofort, dann alle 2 s, und nur der neueste Wunsch. Was danach kommt, wartet so lange, damit niemand mit alten Werten aufbricht. */
  private async hero(c: Link) { const p = c.person!, w = c.hero!; if (this.society.stale(p, w.characterId, num(w.rev))) await this.wait(c, 'hero'); const m = c.hero!; c.hero = null; if (!c.closed) await this.wearer(c, m); }
  private async wearer(c: Link, m: HeroWish) { const bad = await this.society.hero(c.person!, m.characterId, companion(m.companion), num(m.rev)); if (bad && !c.closed) c.refuse(bad); return !bad && !c.closed; }
  private async place(c: Link) {
    const p = c.person!; await this.wait(c, 'place'); if (c.closed) return; if (this.society.stale(p, c.place!.characterId, num(c.place!.rev))) await this.wait(c, 'hero'); const m = c.place!; c.place = null; if (c.closed) return;
    // Ohne gesicherten Wanderer gibt es nichts zu zeigen; auf dem Titelbild macht das nichts.
    const ok = await this.wearer(c, { characterId: m.characterId, companion: m.companion, rev: num(m.rev) }); if (c.closed || (!ok && m.where !== 'menu')) return; this.society.place(p, m);
  }
  private async wear(c: Link, m: Extract<RoomClientMsg, { t: 'wear' }>) { if (!isId(m.uid)) return; await this.wait(c, 'wear'); const e = c.person?.mission; if (c.closed || !e) return; const slot = EQUIP_SLOTS.find((x) => x === m.slot); e.text(c.account.id, { t: 'wear', uid: m.uid, ...(slot ? { slot } : null), rev: num(m.rev) }); }

  // ------------------------------------------------------------ Zeit
  start() { this.clock.start(); }
  /** Ein Schritt aller Missionen; false = keine lief */ step(): boolean { return this.expeditions.step(); }
  /** Fristen, Stille, Rückstau, Last; alle 250 ms */
  care() {
    const now = this.o.now(), load = this.load, every = load > 0.85 ? Math.min(6, this.every + 1) : load < 0.6 ? 3 : this.every; this.every = every; this.guard('Fristen der Missionen', () => this.expeditions.care(every)); this.guard('Fristen der Gruppen', () => this.society.care());
    const look = (c: Link) => {
      c.wake(); const m = c.person?.mission, /** in einer Welt; beim Betreten beginnt die Zählung neu */ still = now - Math.max(c.heardAt, c.person?.missionAt ?? 0), gone = now - Math.max(c.heardAt, c.aliveAt), backlog = c.t.backlog ?? 0; if ((!c.hello && now - c.since > HELLO_MS) || gone > LIMITS.dead * 1000) return this.cut(c);
      if (c.hello) { this.aged(c, now); if (c.closed) return; } c.stuckAt = backlog > 65_536 ? c.stuckAt || now : 0; if (backlog > MAX_BACKLOG || (c.stuckAt && now - c.stuckAt > STUCK_MS)) return this.cut(c);
      if (c.hello && !c.quiet && (m ? still > LIMITS.silence * 1000 : gone > LIMITS.silenceLobby * 1000)) { c.quiet = true; if (c.person?.line === c) this.society.hush(c.person, true); }
    };
    for (const c of [...this.all]) this.guard('Fristen einer Leitung', () => look(c));
    for (const [id, t] of this.banned) if (t <= now) this.banned.delete(id); this.checkDrain(); this.keep(now);
  }
  private guard(what: string, f: () => void) { try { f(); } catch (e) { this.o.log(what, e); } }
  private keep(now: number) {
    if (!this.o.save || this.halted || now - this.lookedAt < SAVE_MS) return; this.lookedAt = now; const l = this.dump(), s = JSON.stringify(l); if (s === this.kept && (!l.length || now - this.keptAt < REFRESH_MS)) return; this.kept = s; this.keptAt = now; this.o.save(l).catch((e) => { this.o.log('Gruppen nicht abgelegt', e); this.kept = ''; });
  }

  // ------------------------------------------------------------ Anhalten und Erneuern
  /** Kündigt die Erneuerung an. Löst sich auf, sobald keine Mission mehr läuft; danach `halt()`, `dump()` und `close()`. */
  drain(on = true): Promise<void> {
    if (this.draining !== on) { this.draining = on; for (const c of this.all) if (c.hello) c.send({ t: 'draining', v: on }); }
    if (!on) return Promise.resolve(); return new Promise((ok) => { const before = this.drained; this.drained = () => { before?.(); ok(); }; this.checkDrain(); });
  }
  private checkDrain() { if (this.draining && this.drained && !this.expeditions.count) { const f = this.drained; this.drained = null; f(); } }
  /** Testspieler: Leitungen trennen und ihre Missionen anhalten. Alle anderen merken nichts davon. */
  async endProbe(sum: string) { for (const c of [...this.all]) if (Number(c.account.id) < 0) { if (c.hello) c.refuse('outdated'); this.drop(c); } await this.expeditions.end?.(sum); }
  dump(): Kept[] { return this.society.dump(); }
  /** Stellt Gruppen und Links wieder her. Räume einer älteren Fassung stehen in derselben Ablage und werden übergangen. */
  restore(list: unknown[]) { return this.society.restore(list.filter((r): r is PartyRecord => { const k = (r as { kind?: unknown } | null)?.kind; return k === 'party' || k === 'link'; })); }
  /** Hält alles an und verbucht laufende Missionen als „getrennt“. Die Gruppen bleiben für `dump()` stehen, danach `close()`. */
  async halt() { this.halted = true; this.clock.stop(); await this.expeditions.halt(); }
  close() { this.clock.stop(); for (const c of [...this.all]) this.drop(c); this.society.close(); }
}
