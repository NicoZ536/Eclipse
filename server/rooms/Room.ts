import { randomInt, randomUUID } from 'node:crypto';
import type { ClassId, CompanionId, DifficultyId, EquipSlot, RegionId } from '../../src/contracts/ids';
import { LIMITS, type LeaveReason, type RoomErrorCode, type RoomPhase, type RoomServerMsg, type RoomState, type RunReceipt, type RunResult } from '../../src/contracts/net';
import { MAX_PLAYERS } from '../../src/contracts/app';
import type { MapSpec, QuestSpec } from '../../src/contracts/sim';
import { BAG_FULL } from '../../src/meta/inventory';
import { adoptNav } from '../../src/sim/ai/nav';
import { adoptTerrain } from '../../src/sim/world/rescue';
import type { Transport } from '../../src/net/transport';
import type { HostLink } from '../../src/net/HostLink';
import type { Hero, RoomAccount, RoomBackend, RoomRecord } from './backend';
import { giveCarry, takeCarry, type Carry } from '../../src/sim/world/tunnel';
import { RoomWorld } from './RoomWorld';

/** Eine angemeldete Verbindung, aus Sicht des Raums */
export interface Conn { readonly account: RoomAccount; readonly t: Transport; room: Room | null; send(m: RoomServerMsg): void; refuse(code: RoomErrorCode, message?: string): void }
export interface Seat {
  slot: number; account: { id: string; name: string }; hero: Hero; companion: CompanionId; ready: boolean; joinedAt: number;
  /** null = getrennt oder schweigt */ conn: Conn | null; /** Leitung eines Verstummten: Sie steht noch, und er muss erfahren, was mit seinem Platz geschieht */ away: Conn | null; /** seit wann getrennt (ms), 0 = da */ lostAt: number;
  /** Figur in der laufenden Welt */ link: HostLink | null; /** zuletzt bemerkte Eingabe */ activeAt: number; /** seit wann seine Figur unbetreten und damit geschützt steht (ms) */ outAt: number;
  /** Quittung, bis die nächste Welt betreten ist: Sie kann mit der Verbindung verloren gehen */ receipt: RunReceipt | null;
}
/** Weiterreise durch einen Gang: woher, und was jedes Konto mitnimmt */ interface Tunnel { from: RegionId; bags: Map<string, Carry> }
interface Run { id: string; /** Konten, deren Eintrag noch offen ist */ open: Set<string>; endedAt: number; settling: boolean; savedAt: number; cleared: number; /** Zahl aller Funde beim letzten Zwischenstand */ finds: number; /** je Konto, was er in dieser Expedition tragen darf (Fingerabdrücke) */ gear: Map<string, Set<string>>; /** letzter Zwischenstand je Konto, falls die Welt später nichts mehr hergibt */ last: Map<string, RunResult>; /** alle, die mit aufgebrochen sind, auch wer inzwischen ging */ crew: { account: string; slot: number; name: string; classId: ClassId; id: number }[] }
export interface RoomEnv {
  backend: RoomBackend; now(): number; log(text: string, e?: unknown): void; readonly draining: boolean; closed(r: Room): void;
}
const HUB_SEED = 7, /** Sekunden zwischen Laufende und Abrechnung: Der Sieg klingt aus, Browser laden Offenes hoch */ AFTER = 3, /** so lange wartet ein Aufbruch auf jemanden, der noch vor seiner Abrechnung steht */ GATHER = 60_000, /** so lange darf jemand mit bestehender Verbindung eine Expedition nicht betreten; danach gilt er als fort */ ENTER = 90_000, CHECKPOINT = 30_000, /** kürzester Abstand der Zwischenstände, wenn etwas gefunden wurde */ FOUND = 5000;
const LEFT: Record<LeaveReason, string> = {
  left: 'Du hast den Raum verlassen.', removed: 'Die Raumleitung hat dich aus dem Raum entfernt.', replaced: 'Dein Platz wurde in einem anderen Fenster übernommen.',
  timeout: 'Du warst zu lange weg. Dein Platz ist vergeben.', stopped: 'Der Server wird angehalten. Deine Funde sind gesichert.',
};

/** Ein Raum: vier Plätze, Leitung, gemeinsame Zuflucht und Expedition, Abrechnung je Spieler. */
export class Room {
  seats: Seat[] = []; leader = -1; phase: RoomPhase = 'lobby'; world: RoomWorld | null = null; run: Run | null = null; closed = false; every = 0; /** Anschluss, von dem der Raum geöffnet wurde (`RoomAccount.from`) */ from: string | null = null;
  /** Konten, die die Leitung gewiesen hat: Der Link allein bringt sie nicht zurück. */ readonly barred = new Set<string>();
  private region: RegionId | null = null; private difficulty: DifficultyId | null = null; /** zufälliger Anfang: Nach einem Neustart darf keine neue Welt einer alten gleichen */ private session = randomInt(1, 2 ** 30); /** Aufbrüche, die gerade entstehen */ private starting = 0; /** laufender Aufbau einer Welt, 0 = keiner */ private build = 0; private builds = 0; private worldAt = 0;
  private emptyAt = 0; /** seit wann jemand auf eine Expedition wartet, in der nur noch Getrennte stehen (ms) */ private stuckAt = 0; private activeAt: number; private dirty = false; private bookings = new Set<Promise<unknown>>();
  constructor(readonly code: string, private env: RoomEnv, private offset: number) { this.activeAt = env.now(); }

  // ------------------------------------------------------------ Zustand
  seatOf(accountId: string) { return this.seats.find((s) => s.account.id === accountId) ?? null; }
  get online() { return this.seats.filter((s) => s.conn); }
  get inRun() { return !!this.run || this.starting > 0; }
  /** Millisekunden, seit hier zuletzt etwas geschah */ get idle() { return this.env.now() - this.activeAt; }
  private get lead() { return this.seats.find((s) => s.slot === this.leader) ?? null; }
  /** Klassen, die ein anderer schon spielt; auch Getrennte behalten ihre. */
  taken(accountId: string) { return this.seats.filter((s) => s.account.id !== accountId).map((s) => s.hero.setup.classId); }
  stateFor(slot: number): RoomState {
    return { code: this.code, phase: this.phase, leader: this.leader, you: slot, region: this.region, difficulty: this.difficulty, draining: this.env.draining,
      seats: this.seats.map((s) => ({ slot: s.slot, account: s.account.name, name: s.hero.setup.name, classId: s.hero.setup.classId, level: s.hero.setup.level, ready: s.ready, online: !!s.conn, inWorld: !!s.link?.entered })) };
  }
  /** Meldet den Raumzustand, mehrere Änderungen in einem Zug nur einmal. */
  changed() { if (this.dirty) return; this.dirty = true; queueMicrotask(() => { this.dirty = false; for (const s of this.seats) s.conn?.send({ t: 'room', room: this.stateFor(s.slot) }); }); }
  private notice(text: string, tone: 'info' | 'good' | 'bad' = 'info', but?: Seat) { for (const s of this.seats) if (s !== but) s.conn?.send({ t: 'notice', text, tone }); }
  record(): RoomRecord { return { code: this.code, leader: this.leader, seats: this.seats.map((s) => ({ slot: s.slot, account: s.account, characterId: s.hero.characterId, companion: s.companion, joinedAt: s.joinedAt })), ...(this.barred.size ? { barred: [...this.barred] } : null) }; }

  // ------------------------------------------------------------ Kommen
  /** Vergibt den kleinsten freien Platz. Klasse und Platz sind hier endgültig geprüft: Dazwischen liegt kein Warten mehr. */
  seat(conn: Conn, hero: Hero, companion: CompanionId): RoomErrorCode | null {
    if (this.seats.length >= MAX_PLAYERS) return 'room_full'; if (this.taken(conn.account.id).includes(hero.setup.classId)) return 'class_taken';
    const slot = [0, 1, 2, 3].find((i) => !this.seats.some((s) => s.slot === i))!, seat = this.place(slot, conn.account, hero, companion, this.env.now()); this.resume(seat, conn);
    this.notice(`${hero.setup.name} ist jetzt dabei.`, 'good', seat); return null;
  }
  /** Platz ohne Verbindung (auch beim Wiederherstellen nach einer Erneuerung) */
  place(slot: number, account: { id: string; name: string }, hero: Hero, companion: CompanionId, joinedAt: number): Seat {
    const seat: Seat = { slot, account: { id: account.id, name: account.name }, hero, companion, ready: false, joinedAt, conn: null, away: null, lostAt: this.env.now(), link: null, activeAt: 0, outAt: 0, receipt: null };
    this.seats.push(seat); this.seats.sort((a, b) => a.slot - b.slot); if (!this.emptyAt && !this.online.length) this.emptyAt = this.env.now(); return seat;
  }
  /** Verbindung zu einem vorhandenen Platz: Beitritt, Wiederkehr oder Ende einer Stille */
  resume(seat: Seat, conn: Conn) {
    const now = this.env.now(), empty = !this.online.length; seat.conn = conn; seat.away = null; seat.lostAt = 0; conn.room = this; this.from ??= conn.account.from ?? null; this.touch();
    // Solange niemand da war, hat auch niemand gewartet: Diese Zeit zählt für die Fristen der übrigen nicht. Die davor schon.
    if (empty) { const from = this.emptyAt || now; this.emptyAt = 0; for (const s of this.seats) if (!s.conn) s.lostAt += now - Math.max(from, s.lostAt); }
    if (!this.lead) this.leader = seat.slot;
    conn.send({ t: 'room', room: this.stateFor(seat.slot) }); if (seat.receipt) conn.send({ t: 'booked', receipt: seat.receipt });
    if (seat.link) this.show(seat); else if (seat.ready) this.admit(seat); this.changed();
  }
  private show(seat: Seat) { const l = seat.link!; if (l.entered) seat.outAt = this.env.now(); /* neues Fenster ohne Lücke */ l.attach(seat.conn!.t); seat.conn!.send({ t: 'start', session: l.session, spec: this.world!.state.spec, playerId: l.player.id }); if (this.aim && seat.slot !== this.leader) seat.conn!.send({ t: 'aim', region: this.aim }); }
  /** Holt einen Bereiten in die laufende Zuflucht. */
  private admit(seat: Seat) { if (seat.link || !this.world || this.phase !== 'hub' || this.build) return; seat.link = this.world.add(seat.hero.setup); seat.outAt = this.env.now(); this.balance(); if (seat.conn) this.show(seat); }
  /** Ein Aufbau ist gescheitert, die Zuflucht steht noch: Wer sich inzwischen bereit gemeldet hat, wurde dafür zurückgestellt und tritt jetzt ein. */
  private admitAll() { for (const s of this.seats) if (s.ready) this.admit(s); }
  private balance() { const w = this.world; if (!w) return; const alone = w.links.length === 1 ? this.seats.find((s) => s.link === w.links[0]) : null; w.companion(alone?.link ?? null, alone?.companion ?? 'c_guardian'); }

  // ------------------------------------------------------------ Gehen
  /** Verbindung weg oder verstummt: Der Platz bleibt, die Figur steht geschützt. */
  lost(seat: Seat, /** Die Leitung steht noch, es kommt nur nichts mehr. */ still = false) {
    seat.away = still ? seat.conn : null; if (!seat.conn) return; seat.conn = null; seat.lostAt = this.env.now(); if (seat.link?.entered) seat.outAt = seat.lostAt; seat.link?.detach(); if (!this.online.length) this.emptyAt = seat.lostAt;
    this.notice(`${seat.hero.setup.name} hat die Verbindung verloren. Der Platz bleibt frei.`, 'bad'); this.changed();
  }
  /** `moves`: Er wechselt auf derselben Verbindung in einen anderen Raum. */
  remove(seat: Seat, reason: LeaveReason, moves = false) {
    const conn = seat.conn ?? seat.away, w = this.world, link = seat.link; this.seats = this.seats.filter((s) => s !== seat); seat.conn = seat.away = null;
    if (!moves) conn?.send({ t: 'left', reason, message: LEFT[reason] });
    if (link && w) {
      if (this.run?.open.has(seat.account.id)) void this.book(this.run, seat, this.share(this.run, seat, reason === 'left' ? 'failed' : 'lost')).then((r) => { if (r) conn?.send({ t: 'booked', receipt: r }); });
      w.remove(link); seat.link = null; this.balance();
    }
    if (conn) conn.room = null; if (!this.seats.length) return this.close();
    if (reason !== 'replaced') this.notice(`${seat.hero.setup.name} ${reason === 'removed' ? 'wurde aus dem Raum entfernt' : reason === 'timeout' ? 'ist nicht zurückgekehrt' : 'hat den Raum verlassen'}.`);
    if (this.leader === seat.slot) this.handOver(); if (!this.online.length && !this.emptyAt) this.emptyAt = this.env.now();
    if (w && this.world === w && !w.links.length) this.abandonWorld(); this.changed();
  }
  /** Der Anwesende, der am längsten da ist, im Lauf einer, der mitspielt; ohne Anwesende wartet die Leitung auf den ersten Rückkehrer. Den Wechsel melden die Geräte selbst: Sie sprechen die neue Leitung mit „Du“ an. */
  private handOver() { const l = this.online.sort((a, b) => a.joinedAt - b.joinedAt), next = (this.run && l.find((s) => s.link)) || l[0]; this.leader = next?.slot ?? -1; }
  /** Niemand steht mehr in der Welt, aber jemand wartet noch im Raum. */
  private abandonWorld() { this.world = null; this.run = null; this.build = 0; this.phase = 'lobby'; this.region = this.difficulty = null; if (this.seats.some((s) => s.ready)) void this.toHub(); }
  private close() { if (this.closed) return; this.closed = true; this.world = null; this.env.closed(this); }
  /** Löst den Raum auf; laufende Expeditionen zählen als „getrennt“. Wartet, bis alles verbucht ist. */
  async end(reason: 'timeout' | 'stopped') { try { for (const s of [...this.seats]) this.remove(s, reason); } catch (e) { this.crash('Ende', e); } await Promise.allSettled([...this.bookings]); }
  /** Ein Fehler, den kein Schritt abfängt: Nur dieser Raum endet. Was sich noch verbuchen lässt, wird verbucht; sonst bleibt der Eintrag beim Konto offen, dort gilt der letzte Zwischenstand. */
  crash(what: string, e: unknown) {
    this.env.log(`Raum ${this.code}: ${what} gescheitert`, e); if (this.closed) return; const { run, seats } = this; this.seats = []; this.run = null;
    for (const s of seats) {
      const c = s.conn ?? s.away; s.conn = s.away = null; if (c) { c.room = null; c.send({ t: 'left', reason: 'stopped', message: 'Das Spiel ist abgestürzt. Was ihr gefunden habt, behaltet ihr.' }); }
      if (run && s.link) void this.book(run, s, this.share(run, s, 'lost')).then((r) => { if (r) c?.send({ t: 'booked', receipt: r }); });
    }
    this.close();
  }
  private safely(what: string, p: Promise<void>) { return p.catch((e) => this.crash(what, e)); }
  /** Der Dienst hält an: Offenes verbuchen, die Plätze bleiben für die nächste Fassung. */
  async halt() {
    const { run, world } = this; if (run && world) for (const s of this.seats) if (s.link) void this.book(run, s, this.share(run, s, 'lost')).then((r) => { if (r) s.conn?.send({ t: 'booked', receipt: r }); });
    await Promise.allSettled([...this.bookings]); await Promise.resolve();
  }

  // ------------------------------------------------------------ Wünsche der Spieler
  /** Sind alle Anwesenden bereit, geht es von selbst ans Feuer; wer allein ist, geht mit `hub` vor. */
  setReady(seat: Seat, v: boolean) { if (seat.ready === v) return; if (seat.link) return; this.touch(); seat.ready = v; if (v) { if (this.phase === 'hub') this.admit(seat); else if (this.phase === 'run') seat.conn?.send({ t: 'notice', text: 'Die anderen sind auf einer Expedition. Du kommst dazu, sobald sie zurück sind.', tone: 'info' }); else if (this.leader >= 0 && !this.build && this.online.length > 1 && this.online.every((s) => s.ready)) void this.toHub(); } this.changed(); }
  hub(seat: Seat): RoomErrorCode | null {
    if (seat.slot !== this.leader) return 'not_leader'; if (this.phase !== 'lobby' || this.build) return null; if (this.online.some((s) => s !== seat && !s.ready)) return 'not_ready';
    this.touch(); seat.ready = true; void this.toHub(); return null;
  }
  start(seat: Seat, region: RegionId, difficulty: DifficultyId, quest?: string): { code: RoomErrorCode; message?: string } | null {
    if (seat.slot !== this.leader) return { code: 'not_leader' }; if (this.phase !== 'hub' || this.build || !this.world) return { code: 'not_ready' }; if (this.env.draining) return { code: 'draining' };
    if (!seat.hero.base.regions.includes(region) || !seat.hero.base.difficulties.includes(difficulty)) return { code: 'locked_region' };
    const late = this.env.now() - this.worldAt < GATHER && this.online.find((s) => s.link && !s.link.entered); if (late) return { code: 'not_ready', message: `${late.hero.setup.name} ist noch nicht am Feuer.` };
    const full = this.online.find((s) => s.link && s.hero.gear.all.length - s.hero.gear.worn.length >= BAG_FULL); if (full) return { code: 'not_ready', message: `${full.hero.setup.name} muss erst Platz im Gepäck schaffen.` };
    const open = difficulty === 'wanderer' ? seat.hero.base.quests?.[region] ?? [] : []; // es zählt das Kapitel der Leitung
    this.touch(); this.aimAt(seat, region); void this.toRun(region, difficulty, open.find((q) => q.id === quest) ?? open[0]); return null;
  }
  /** Gewähltes Ziel der Leitung, solange die Zuflucht steht */ private aim: RegionId | null = null;
  aimAt(seat: Seat, region: RegionId) { if (seat.slot !== this.leader || this.phase !== 'hub' || this.aim === region || !seat.hero.base.regions.includes(region)) return; this.aim = region; for (const s of this.seats) if (s !== seat && s.link) s.conn?.send({ t: 'aim', region }); }
  abandon(seat: Seat): RoomErrorCode | null { if (seat.slot !== this.leader) return 'not_leader'; if (this.run && this.world) this.world.world.endRun(false); return null; }
  kick(seat: Seat, slot: number): RoomErrorCode | null { if (seat.slot !== this.leader) return 'not_leader'; const other = this.seats.find((s) => s.slot === slot); if (!other || other === seat) return null; if (this.run && other.link) return 'in_run'; this.barred.add(other.account.id); this.remove(other, 'removed'); return null; }
  /**
   * Trägt dieser Stand etwas, das der Spieler weder mitbrachte noch über `wear` anlegte? Solange er nichts gefunden hat, gilt sein Stand wie in der Zuflucht:
   * Die letzte Änderung vor dem Aufbruch darf noch eintreffen.
   */
  private foreign(seat: Seat, hero: Hero): boolean {
    const run = this.run, own = run?.gear.get(seat.account.id); if (!run || !own || !seat.link) return false;
    if (!this.world!.world.lootOf(seat.link.player.id).items.length) { for (const g of hero.gear.all) own.add(g); return false; } return hero.gear.worn.some((g) => !own.has(g));
  }
  /** Einen eigenen Fund dieser Expedition anlegen. Es zählt nur, was in der Welt des Servers in seiner Beute liegt. */
  async wear(seat: Seat, uid: string, slot: EquipSlot | undefined, rev: number): Promise<Extract<RoomServerMsg, { t: 'worn' }>> {
    const no = (message: string, stale = false) => ({ t: 'worn' as const, uid, ok: false, message, ...(stale ? { stale } : null) }), run = this.run, link = seat.link, w = this.world;
    if (!run || !link || !w || run.settling || w.over || !run.open.has(seat.account.id)) return no('Diese Expedition ist schon zu Ende.');
    const loot = w.world.lootOf(link.player.id), item = loot.items.find((i) => i.uid === uid); if (!item) return no('Diesen Fund hast du nicht bei dir.');
    if (loot.claimed?.includes(uid)) return { t: 'worn', uid, ok: true, rev: seat.hero.rev };
    const r = await this.env.backend.wear(run.id, seat.account.id, { item: structuredClone(item), slot, rev }, { ...link.result(), phase: 'lost' }); if ('stale' in r) return no('Dein Stand wird abgeglichen.', true); if ('error' in r) return no(r.error);
    if (!loot.claimed?.includes(uid)) loot.claimed = [...(loot.claimed ?? []), uid]; // neue Liste: Der Unterschied zum Gesendeten wird am Inhalt erkannt
    const mark = r.hero.gear.all.find((g) => g.startsWith(`${uid}:`)); if (mark) run.gear.get(seat.account.id)?.add(mark);
    if (this.seats.includes(seat) && this.world === w && !this.foreign(seat, r.hero) && r.hero.rev >= seat.hero.rev) { seat.hero = r.hero; w.world.updateSetup(link.player.id, r.hero.setup); this.changed(); }
    return { t: 'worn', uid, ok: true, rev: r.hero.rev };
  }
  /** Neuer Stand oder anderer Charakter. Im Lauf und schon beim Aufbruch bleibt der Charakter derselbe: Auf ihn lautet der Eintrag. */
  setHero(seat: Seat, hero: Hero, companion: CompanionId): RoomErrorCode | null {
    if (hero.characterId !== seat.hero.characterId && this.inRun && seat.link) return 'in_run'; if (this.taken(seat.account.id).includes(hero.setup.classId)) return 'class_taken'; if (hero.characterId === seat.hero.characterId && hero.rev < seat.hero.rev) return null;
    if (this.foreign(seat, hero)) return 'in_run';
    // Ein anderer Stand hat den mit dem angelegten Fund abgelöst: Der Fund liegt wieder lose in der Beute.
    if (this.run && seat.link && hero.claims) { const loot = this.world!.world.lootOf(seat.link.player.id), left = loot.claimed?.filter((u) => hero.claims!.includes(u)); if (left && left.length < loot.claimed!.length) loot.claimed = left; }
    const built = JSON.stringify(seat.hero.base.buildings) !== JSON.stringify(hero.base.buildings), mate = seat.companion !== companion; seat.hero = hero; seat.companion = companion; this.touch();
    if (seat.link) this.world!.world.updateSetup(seat.link.player.id, hero.setup);
    if (this.phase === 'hub' && !this.build && seat.link) { if (built && seat.slot === this.leader) void this.toHub(true); else if (mate && this.world!.links.length === 1) { this.world!.companion(null, companion); this.balance(); } }
    this.changed(); return null;
  }

  // ------------------------------------------------------------ Welten
  /** Erzeugt Karte und Welt; null = überholt. Solange läuft die bisherige Welt weiter. */
  private async make(spec: MapSpec, before?: () => Promise<void>): Promise<RoomWorld | null> {
    const n = (this.build = ++this.builds);
    try { const { map, nav, land } = await this.env.backend.map(spec); if (this.closed || this.build !== n) return null; await before?.(); if (this.closed || this.build !== n) return null; this.build = 0; if (nav) adoptNav(map, nav); if (land) adoptTerrain(map, land); return new RoomWorld(++this.session, spec, map, this.offset); }
    catch (e) { this.env.log(`Raum ${this.code}: Welt nicht erzeugt`, e); if (this.build === n) this.build = 0; this.notice('Die Expedition lässt sich gerade nicht starten. Versucht es noch einmal.', 'bad'); return null; }
  }
  private spec(regionId: RegionId, seed: number, difficulty: DifficultyId, quest?: QuestSpec): MapSpec { return { regionId, seed, difficulty, buildings: { ...(this.lead ?? this.seats[0]!).hero.base.buildings }, ...(quest ? { quest } : {}) }; }
  private enter(w: RoomWorld, who: Seat[], phase: RoomPhase, region: RegionId | null, difficulty: DifficultyId | null) {
    this.world = w; this.worldAt = this.env.now(); this.phase = phase; this.region = region; this.difficulty = difficulty; this.aim = null; for (const s of this.seats) s.link = null;
    for (const s of who) { s.link = w.add(s.hero.setup); s.activeAt = 0; s.outAt = this.worldAt; } this.balance(); w.every = this.every || w.every; this.changed();
  }
  /** Gemeinsame Zuflucht für alle Bereiten. `keep`: Ausbau der Basis, jeder bleibt an seinem Platz. */
  private toHub(keep = false) { return this.safely('Zuflucht', this.buildHub(keep)); }
  private async buildHub(keep: boolean) {
    const w = await this.make(this.spec('hub', HUB_SEED, 'wanderer')), old = this.world; if (!w) { if (!this.build && !this.closed && (!old || !this.run && this.phase === 'run')) { this.world = null; this.phase = 'lobby'; this.region = this.difficulty = null; for (const s of this.seats) s.link = null; this.changed(); } return this.admitAll(); }
    const at = new Map(keep && old ? this.seats.filter((s) => s.link).map((s) => [s, s.link!.player]) : []); this.enter(w, this.seats.filter((s) => s.ready), 'hub', null, null); this.run = null;
    for (const [s, p] of at) if (s.link) { const a = s.link.player, f = w.world.freeSpot(p.x, p.z, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; a.facing = a.pf = p.facing; }
    for (const s of this.seats) if (s.link && s.conn) this.show(s);
  }
  private toRun(region: RegionId, difficulty: DifficultyId, quest?: QuestSpec, tunnel?: Tunnel) { this.starting++; return this.safely('Aufbruch', this.beginRun(region, difficulty, quest, tunnel).finally(() => { this.starting--; })); }
  private async beginRun(region: RegionId, difficulty: DifficultyId, quest?: QuestSpec, tunnel?: Tunnel) {
    const id = randomUUID(), spec: MapSpec = { ...this.spec(region, randomInt(2 ** 31 - 1), difficulty, quest), ...(tunnel ? { tunnel: { from: tunnel.from } } : {}) }; let who: Seat[] = [], off = false; const undo = () => void Promise.allSettled(who.map((s) => this.env.backend.cancelRun(id, s.account.id)));
    // Kündigt sich inzwischen die Erneuerung an, unterbleibt der Aufbruch; ist der Eintrag schon angelegt, wartet sie auf ihn.
    const w = await this.make(spec, async () => { if ((off = this.env.draining)) return; who = this.seats.filter((s) => s.link); await this.env.backend.openRun({ runId: id, region, difficulty, seed: spec.seed, startedAt: Date.now(), players: who.map((s) => ({ accountId: s.account.id, characterId: s.hero.characterId })) }); });
    if (off) this.notice('Der Server startet gleich neu. Neue Expeditionen sind erst danach möglich.'); if (!w || off) { this.admitAll(); return undo(); }
    const run: Run = (this.run = { id, open: new Set(who.map((s) => s.account.id)), endedAt: 0, settling: false, savedAt: this.env.now(), cleared: 0, finds: 0, gear: new Map(who.map((s) => [s.account.id, new Set(s.hero.gear.all)])), last: new Map(), crew: [] }), here = who.filter((s) => this.seats.includes(s));
    try { this.enter(w, here, 'run', region, difficulty); if (tunnel) for (const s of here) { const c = tunnel.bags.get(s.account.id); if (c && s.link) giveCarry(w.world, s.link.player, c); } } catch (e) { this.run = null; undo(); throw e; }
    run.crew = here.flatMap((s) => (s.link ? [{ account: s.account.id, slot: s.slot, name: s.hero.setup.name, classId: s.hero.setup.classId, id: s.link.player.id }] : []));
    for (const s of who) if (!here.includes(s)) { run.open.delete(s.account.id); this.env.backend.cancelRun(id, s.account.id).catch((e) => this.env.log(`Lauf ${id}: Eintrag bleibt`, e)); } // ging im letzten Augenblick
    for (const s of here) if (s.conn) this.show(s);
  }

  // ------------------------------------------------------------ Abrechnung
  /** Verbucht einen Spieler höchstens einmal. Scheitert es, bleibt der Eintrag beim Konto offen und wird dort nachgeholt. */
  private book(run: Run, seat: Seat, result: RunResult | null): Promise<RunReceipt | null> {
    if (!run.open.delete(seat.account.id) || !result) return Promise.resolve(null); const id = seat.account.id;
    const work = this.env.backend.bookRun(run.id, id, result).catch((e) => { this.env.log(`Lauf ${run.id}: Abrechnung offen`, e); return null; }), late = new Promise<null>((ok) => setTimeout(() => ok(null), 10_000).unref?.());
    const p = Promise.race([work, late]); this.bookings.add(work); void work.finally(() => this.bookings.delete(work)); return p;
  }
  /** Laufdaten eines Spielers; `phase` gilt, solange der Lauf nicht beendet ist. Gibt eine beschädigte Welt nichts mehr her, zählt sein letzter Zwischenstand. */
  private share(run: Run, seat: Seat, phase?: 'failed' | 'lost'): RunResult | null {
    try { const r = { ...seat.link!.result(), ...this.deeds(run, seat) }; return phase && !this.world?.over ? { ...r, phase } : r; } catch (e) { this.env.log(`Lauf ${run.id}: Laufdaten unlesbar`, e); return run.last.get(seat.account.id) ?? null; }
  }
  /** Wer wie viel getan hat, für die Tafel „Eure Taten“. Die Zahlen bleiben in der Welt, auch wenn jemand den Raum verlässt. */
  private deeds(run: Run, seat: Seat): Pick<RunResult, 'party'> {
    const w = this.world!; return run.crew.length < 2 ? {} : { party: run.crew.map(({ account, id, ...who }) => ({ ...who, damage: Math.round(w.world.lootOf(id).damage), revives: w.revives.get(id) ?? 0, own: account === seat.account.id })) };
  }
  private settle(run: Run, force?: 'lost') { return this.safely('Abrechnung', this.settleAll(run, force)); }
  private async settleAll(run: Run, force?: 'lost') {
    run.settling = true; const w = this.world!, on = force || w.state.run.phase !== 'victory' ? undefined : w.state.run.onward, bags = on ? new Map(this.seats.filter((s) => s.link).map((s) => [s.account.id, takeCarry(w.world, s.link!.player)])) : null;
    await Promise.all(this.seats.filter((s) => s.link).map(async (s) => {
      const r = await this.book(run, s, this.share(run, s, force)); if (!this.seats.includes(s)) return; // inzwischen gegangen
      if (!r) return s.conn?.send({ t: 'notice', text: 'Die Auswertung ist in deinem Konto gesichert.', tone: 'info' });
      s.receipt = r; s.conn?.send({ t: 'booked', receipt: r });
      const h = await this.env.backend.hero(s.account.id, s.hero.characterId, r.rev).catch(() => null); if (h && typeof h !== 'string' && h.rev >= s.hero.rev) s.hero = h;
    }));
    if (this.closed || this.run !== run) return; this.run = null; if (this.world !== w) return;
    // Durch den Gang: gleich ins zweite Gebiet. Klappt das nicht (volles Gepäck, Erneuerung), geht es wie sonst nach Hause.
    if (on && bags && !this.env.draining && this.seats.some((s) => s.link)) {
      const full = this.seats.find((s) => s.link && s.hero.gear.all.length - s.hero.gear.worn.length >= BAG_FULL); if (full) this.notice(`${full.hero.setup.name} hat kein Gepäck mehr frei. Ihr kehrt erst einmal heim.`);
      else await this.toRun(on, w.state.spec.difficulty, undefined, { from: w.state.spec.regionId, bags });
    }
    if (!this.closed && this.world === w) await this.toHub();
  }
  private finds() { let n = 0; for (const l of this.world?.links ?? []) n += this.world!.world.lootOf(l.player.id).items.length; return n; }
  private save(run: Run) { run.savedAt = this.env.now(); run.cleared = this.world!.state.run.cleared.length; run.finds = this.finds(); for (const s of this.seats) { const r = s.link && run.open.has(s.account.id) ? this.share(run, s) : null; if (r) run.last.set(s.account.id, { ...r, phase: 'lost' }); }
    const list = [...run.last].filter(([accountId]) => run.open.has(accountId)).map(([accountId, result]) => ({ accountId, result })); this.env.backend.checkpoint(run.id, list).catch((e) => this.env.log(`Lauf ${run.id}: Zwischenstand`, e)); }

  // ------------------------------------------------------------ Zeit
  /** Ein Simulationsschritt. Ohne Anwesende steht die Welt still. */
  step() {
    const w = this.world; if (!w || !w.links.some((l) => l.connected)) return false;
    try { w.step(); } catch (e) { this.env.log(`Raum ${this.code}: Welt abgebrochen`, e); this.broken(); }
    return true;
  }
  private broken() { const run = this.run; this.notice('Das Spiel ist abgestürzt. Was ihr gefunden habt, behaltet ihr.', 'bad'); if (run && !run.settling) void this.settle(run, 'lost'); else if (!run) void this.end('stopped'); if (this.world) { this.world.step = () => {}; } }
  /** Mehrmals je Sekunde: Fristen, Laufende, Zwischenstand, Untätigkeit */
  care() {
    const now = this.env.now(), run = this.run, w = this.world, { rejoinRun, rejoinHub, rejoinWaited, emptyRoom, idleRun } = LIMITS;
    for (const s of this.seats) if (s.link && s.link.activeAt > s.activeAt) { s.activeAt = s.link.activeAt; this.activeAt = now; }
    if (run && w && !run.settling) { if (w.over) { run.endedAt ||= now; if (w.state.run.endT >= AFTER || (now - run.endedAt > AFTER * 1000 && !w.links.some((l) => l.connected))) void this.settle(run); } else if (now - run.savedAt > CHECKPOINT || (run.cleared !== w.state.run.cleared.length && now - run.savedAt > 2000) || (now - run.savedAt > FOUND && run.finds !== this.finds())) this.save(run); }
    if (!this.online.length) { const since = this.emptyAt || now; if (now - since > (run ? rejoinRun : emptyRoom) * 1000) void this.end('timeout'); return; }
    if (now - this.activeAt > (run ? idleRun : emptyRoom) * 1000) return void this.end('timeout');
    // Die Leitung eines Getrennten geht früh weiter: Sein Platz bleibt, aber niemand soll seinetwegen festsitzen. Im Lauf nur an einen, der mitspielt. In der Lobby
    // sperrt er niemanden (alle Bereiten brechen von selbst auf) und schickt oft gerade den Link herum: Dort behält er sie, solange sein Platz gilt.
    const lead = this.lead; if (lead && !lead.conn && this.phase !== 'lobby' && now - lead.lostAt > LIMITS.leaderAway * 1000 && (!run || this.online.some((s) => s.link))) { this.handOver(); this.changed(); }
    // Stehen unterwegs nur noch Getrennte und wartet hier jemand auf sie, ruht die Welt: Dann läuft ihre Frist schneller ab, gezählt ab diesem Augenblick.
    if (!run || this.online.some((s) => s.link)) this.stuckAt = 0; else this.stuckAt ||= now; const stuck = this.stuckAt && now - this.stuckAt > rejoinWaited * 1000;
    for (const s of [...this.seats]) { if (stuck && s.link && !s.conn) { this.remove(s, 'timeout'); continue; } const frist = (run && s.link ? rejoinRun : rejoinHub) * 1000; if (s.conn ? run && s.link && !s.link.entered && now - s.outAt > ENTER + frist : now - s.lostAt > frist) this.remove(s, 'timeout'); }
  }
  /** Jemand hat etwas bewirkt. In einer Expedition zählt allein echte Eingabe (`care`), sonst hielte jede Nachricht sie am Leben. */
  private touch() { if (!this.run) this.activeAt = this.env.now(); }
  entered(seat: Seat, session: unknown) { if (seat.link && seat.link.session === session && !seat.link.entered) { seat.link.entered = true; seat.receipt = null; this.touch(); this.changed(); } }
}
