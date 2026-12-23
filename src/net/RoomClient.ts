import type { LobbyPlayer, LobbyState } from '../contracts/app';
import type { ClassId, CompanionId, DifficultyId, EquipSlot, RegionId } from '../contracts/ids';
import { LIMITS, ROOM_PROTOCOL, SOCKET_PATH, type LeaveReason, type RoomClientMsg, type RoomErrorCode, type RoomServerMsg, type RoomState, type RunReceipt } from '../contracts/net';
import type { LevelMap, MapSpec, PlayerSetup } from '../contracts/sim';
import { ClientSession } from './ClientSession';
import { SocketTransport, type Transport } from './transport';

export interface RoomHooks {
  /** Kennung der laufenden Fassung, leer = Entwicklung */ build: string;
  /** Charakter des Spielers für die Vorhersage */ setup(): PlayerSetup; /** womit er im Raum sitzt */ hero(): { characterId: string; companion: CompanionId; classId: ClassId };
  /** Lädt den Stand hoch, bevor der Server daraus rechnet; Text = warum es nicht ging */ prepare(): Promise<{ rev: number } | { error: string }>;
  changed(): void; toast(text: string, tone: 'info' | 'good' | 'bad'): void;
  /** Eine neue Welt ist da */ world(s: ClientSession): void;
  /** Der Platz ist weg. `inRun`: Eine Abrechnung kommt noch nach. */ gone(reason: LeaveReason | 'lost', message: string, inRun: boolean): void;
  /** Abrechnung; kann mehrfach kommen */ booked(r: RunReceipt): void;
  /** Der Server hat einen Fund doch noch angelegt, obwohl hier schon niemand mehr wartete */ wornLate(uid: string, rev: number): void;
  /** Die Leitung hat am Portal ein Ziel gewählt */ aimed?(region: RegionId): void;
  /** Der Charakterwechsel wurde abgelehnt */ heroRefused(): void;
  /** Gleich entsteht eine Welt: Erst soll das Ladebild stehen. null = sofort bauen */ soon?(spec: MapSpec): Promise<void> | null; /** Sie kommt doch nicht */ lapsed?(): void;
  /** vorgebaute Karte dieser Welt, falls vorhanden */ map?(spec: MapSpec): LevelMap | undefined;
  /** Seite und Dienst passen nicht zusammen: neu laden. false = hat schon einmal nicht geholfen */ outdated(): boolean;
  /** Warum der Dienst keine Verbindung annimmt */ check(): Promise<'ok' | 'unauthorized' | 'offline'>;
}
export interface RoomEnv { connect(): Transport; now(): number; every(ms: number, fn: () => void): () => void; store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null; /** Adresse der Spielseite ohne Zusätze */ page: string }

const HINT = 'rogue-duo-eclipse:raum', BEAT = 250, PING = 1000, /** Stille bis zur Unterbrechung */ SILENCE = 7000, /** Antwortzeit nach dem Aufwachen */ WAKE = 2000, /** Zeit bis zur ersten Antwort */ OPEN = 10_000, RETRY = [300, 1000, 2000, 3000, 5000];
/** so lange sucht das Spiel einen Raum, in dem noch kein Platz bestand */ const SEEK = 20_000, /** so lange eine verlorene Verbindung zum eigenen Platz: Der Raum wartet in einer Expedition kürzer als am Feuer */ keepFor = (run: boolean) => (run ? LIMITS.rejoinRun + 30 : LIMITS.emptyRoom) * 1000, /** so lange wartet ein Abschied auf seine Abrechnung */ FAREWELL = 10_000, /** so lange wartet er höchstens auf das letzte Hochladen; so lange bleibt der Platz im Raum noch besetzt */ BEFORE = 8000, /** so lange wartet ein Fund auf die Antwort des Servers */ WORN = 8000;
export const cleanCode = (t: string) => { const m = /[?&#]koop=([A-Z0-9]+)/i.exec(t); return (m ? m[1]! : t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, LIMITS.codeLength); };
const blank = (): LobbyState => ({ status: 'offline', role: null, code: '', link: '', error: null, ping: 0, players: [], note: null, phase: null, draining: false, needClass: null, refusal: null });

export function browserRoomEnv(): RoomEnv {
  // Alles hängt am Ordner der Spielseite, nie an der Wurzel: Das Spiel liegt im Unterverzeichnis einer anderen Seite.
  const page = location.origin + location.pathname.replace(/[^/]*$/, ''); let store: Storage | null = null; try { store = localStorage; } catch { /* gesperrt */ }
  return { connect: () => new SocketTransport(page.replace(/^http/, 'ws') + SOCKET_PATH), now: () => performance.now(), every: (ms, fn) => { const t = setInterval(fn, ms); return () => clearInterval(t); }, store, page };
}

/** Platz in einem Raum des Spielservers: Einladung, Beitritt, Wiederkehr, Welten. Kennt weder Spielstand noch Bildschirme. */
export type WornReply = Extract<RoomServerMsg, { t: 'worn' }>;
export class RoomClient {
  /** Fund, dessen Anlegen der Server noch bestätigen muss */ private wearing: { uid: string; done(r: WornReply | null): void } | null = null;
  lobby: LobbyState = blank(); /** Welt des Raums */ world: ClientSession | null = null; private room: RoomState | null = null;
  private t: Transport | null = null; private up = false; private greeted = false; private gen = 0; private stopBeat: (() => void) | null = null;
  /** was nach der Begrüßung zu tun ist */ private want: { t: 'open' } | { t: 'join'; code: string } | { t: 'resume' } | null = null; private wantReady = false;
  private heardAt = 0; private beatAt = 0; private pingAt = 0; private openedAt = 0; private wakeBy = 0; private retryAt = 0; private tries = 0; private lostAt = 0; /** Beginn der Unterbrechung; anders als `lostAt` zählt hier auch die Zeit, in der die Seite angehalten war */ private goneAt = 0; private asking = false; /** Der Platz verschwand vor seiner Frist: Der Server hat neu begonnen. */ private restarted = false;
  constructor(private h: RoomHooks, private env: RoomEnv = browserRoomEnv()) {}

  get active() { return this.lobby.role !== null; } get isLeader() { return this.lobby.role === 'host'; }
  /** Sitzt wirklich in einem Raum (auch während einer kurzen Unterbrechung) */ get seated() { return !!this.room; }
  get phase() { return this.room?.phase ?? null; }
  /** Raum, in dem dieses Gerät vor dem Neuladen saß */ get hint() { try { return this.env.store?.getItem(HINT) || null; } catch { return null; } }
  private remember(code: string | null) { try { if (code) this.env.store?.setItem(HINT, code); else this.env.store?.removeItem(HINT); } catch { /* gesperrt: Nach dem Neuladen hilft dann der Link */ } }
  private set(p: Partial<LobbyState>) { this.lobby = { ...this.lobby, ...p }; this.h.changed(); }
  private send(m: RoomClientMsg) { if (this.up) this.t?.sendReliable(JSON.stringify(m)); }

  // ------------------------------------------------------------ Kommen
  open() { this.begin({ t: 'open' }, { role: 'host', status: 'opening' }); }
  join(input: string) {
    const code = cleanCode(input); if (code.length !== LIMITS.codeLength) { this.end(); return this.set({ role: 'client', status: 'failed', code, error: 'Der Einladungscode hat sechs Zeichen.' }); }
    this.begin({ t: 'join', code }, { role: 'client', status: 'connecting', code });
  }
  /** Nach dem Neuladen: Das Konto genügt, um den Platz wiederzufinden; sonst gilt der gemerkte Code. */
  resume() { const code = this.hint; if (code) this.begin({ t: 'resume' }, { role: 'client', status: 'connecting', code, note: 'Dein Platz wird gesucht.' }); }
  private begin(want: NonNullable<RoomClient['want']>, l: Partial<LobbyState>) { this.end(); this.want = want; this.wantReady = this.restarted = false; this.lobby = blank(); this.set(l); this.lostAt = this.beatAt = this.env.now(); this.stopBeat = this.env.every(BEAT, () => this.beat()); void this.dial(); }
  private async dial() {
    const g = ++this.gen; this.retryAt = 0; this.hang();
    // Nur wer neu hereinkommt, lädt vorher hoch; ein bestehender Platz soll sofort wieder stehen.
    if (!this.room && this.want?.t !== 'resume') { const r = await this.h.prepare().catch((e) => { console.error('Raum', e); return { error: 'Dein Stand ließ sich nicht hochladen.' }; }); if (g !== this.gen) return; if ('error' in r) return this.fail(r.error); }
    const t = (this.t = this.env.connect()), hello = () => { if (this.t !== t) return; this.up = true; this.heardAt = this.env.now(); this.send({ t: 'hello', v: ROOM_PROTOCOL, build: this.h.build }); };
    this.openedAt = this.env.now(); t.onOpen = hello; t.onReliable = (x) => { if (this.t === t) this.hear(x); }; t.onFast = (b) => { if (this.t === t) { this.heardAt = this.env.now(); this.wakeBy = 0; this.world?.onFast(b); this.ping(); } }; t.onClose = () => { if (this.t === t) this.dropped(); };
    if (t.open) hello();
  }
  private hang() { if (this.pile) { this.pile = null; this.h.lapsed?.(); } this.wearing?.done(null); const t = this.t; this.t = null; this.up = this.greeted = false; this.wakeBy = 0; this.world?.detach(); t?.close(); }
  /** Verbindung weg: der Platz wartet, das Spiel sucht den Weg von selbst. */
  private dropped() {
    this.paused(); const was = this.greeted, now = this.env.now(); this.hang(); if (!this.want && !this.room) return; if (was || !this.lostAt) { this.lostAt = this.goneAt = now; this.tries = 0; }
    if (now - this.lostAt > (this.room ? keepFor(this.phase === 'run') : SEEK)) return this.room ? this.vanish('Der Spielserver ist nicht erreichbar. Deine Funde sind dort gesichert.', true) : this.fail('Der Spielserver ist nicht erreichbar. Prüfe deine Internetverbindung.');
    this.retryAt = now + RETRY[Math.min(this.tries++, RETRY.length - 1)]!; if (this.room) this.set({ status: 'reconnecting', note: null }); if (was || this.asking) return;
    // Lehnt der Dienst die Verbindung ab, erfährt der Browser den Grund nur über die Konto-Schnittstelle.
    this.asking = true; const g = this.gen; void this.h.check().then((r) => { if (g !== this.gen && this.up) return; if (r === 'unauthorized' && this.active) { const text = 'Melde dich an, um gemeinsam zu spielen.'; if (this.room) this.vanish(text); else this.fail(text); } }).finally(() => { this.asking = false; });
  }
  private fail(error: string, refusal: RoomErrorCode | null = null) { this.want = null; this.remember(null); this.stop(); this.set({ status: 'failed', error, note: null, needClass: null, refusal }); }
  private stop() { this.gen++; this.stopBeat?.(); this.stopBeat = null; this.retryAt = 0; this.hang(); }
  /** Der Platz ist ohne Abschied verloren gegangen. `maybe`: Der Raum besteht vielleicht noch, sein Code bleibt gemerkt. */
  private vanish(message: string, maybe = false) { const run = this.phase === 'run'; this.want = null; if (!maybe) this.remember(null); this.stop(); this.clear(); this.lobby = blank(); this.h.gone('lost', message, run); this.h.changed(); }
  private clear() { this.world = null; this.room = null; }

  // ------------------------------------------------------------ Gehen
  /** Räumt den Platz. Lief eine Expedition, bleibt die Verbindung im Stillen offen, bis ihre Abrechnung da ist. `before`: Hochladen, das vorher ankommen soll, sonst rechnete der Server mit einem älteren Stand ab. */
  leave(before?: Promise<unknown>) {
    const t = this.t, run = this.phase === 'run'; this.remember(null);
    if (t && this.up) {
      this.t = null; this.up = false; let from = this.env.now(); const bye = () => { stop(); t.onClose = null; t.close(); }, stop = run ? this.env.every(500, () => { if (this.env.now() - from > FAREWELL + (before ? BEFORE : 0)) bye(); }) : () => {};
      t.onFast = null; t.onClose = stop; t.onReliable = (x) => { const m = parse(x); if (m?.t === 'booked') { bye(); this.h.booked(m.receipt); } };
      const go = () => { from = this.env.now(); if (t.open) t.sendReliable(JSON.stringify({ t: 'leave' } satisfies RoomClientMsg)); if (!run) bye(); };
      if (before) void Promise.race([before.catch(() => {}), new Promise((ok) => setTimeout(ok, BEFORE))]).then(go); else go();
    }
    this.end(); this.lobby = blank(); this.h.changed();
  }
  private end() { this.want = null; this.world?.detach(); this.stop(); this.clear(); }

  // ------------------------------------------------------------ Wünsche
  setReady(v: boolean) { this.wantReady = v; this.send({ t: 'ready', v }); }
  hub() { this.send({ t: 'hub' }); } start(region: RegionId, difficulty: DifficultyId, quest?: string) { this.send({ t: 'start', region, difficulty, ...(quest ? { quest } : {}) }); } /** Meldet der Gruppe das gewählte Ziel */ aim(region: RegionId) { if (this.seated && this.isLeader) this.send({ t: 'aim', region }); } abandon() { this.send({ t: 'abandon' }); } kick(slot: number) { this.send({ t: 'kick', slot }); }
  /** Der Charakter hat sich geändert und liegt als Fassung `rev` auf dem Server. */
  hero(rev: number) { if (this.room) { const { characterId, companion } = this.h.hero(); this.send({ t: 'hero', characterId, companion, rev }); } }
  /** Bittet den Server, einen Fund dieser Expedition anzulegen. null: keine Antwort, der Ausgang ist offen. */
  wear(uid: string, slot: EquipSlot | undefined, rev: number): Promise<WornReply | null> {
    this.wearing?.done(null); if (!this.up || !this.room) return Promise.resolve(null);
    return new Promise((ok) => { const w = { uid, done: (r: WornReply | null) => { if (this.wearing !== w) return; this.wearing = null; clearTimeout(late); ok(r); } }, late = setTimeout(() => w.done(null), WORN); this.wearing = w; this.send({ t: 'wear', uid, slot, rev }); });
  }
  /** Nach „Klasse belegt“ mit einem anderen Charakter noch einmal */
  again() { if (this.room || !this.lobby.needClass) return; const code = this.lobby.code; this.join(code); }
  /** Klassen der anderen */ get taken(): ClassId[] { return this.lobby.needClass?.taken ?? this.lobby.players.filter((p) => !p.local).map((p) => p.classId); }

  // ------------------------------------------------------------ Nachrichten
  private hear(x: string) {
    this.heardAt = this.env.now(); this.wakeBy = 0; this.ping(); if (this.pile) { this.pile.push(x); return; } const m = parse(x); if (!m) return;
    switch (m.t) {
      case 'pong': { const d = this.env.now() - m.at; if (d >= 0 && d < 60_000) { this.lobby.ping = this.lobby.ping ? this.lobby.ping * 0.7 + d * 0.3 : d; } return; }
      case 'tick': case 'end': return this.world?.onServer(m);
      case 'welcome': return this.greet(m.seated);
      case 'room': return this.update(m.room);
      case 'start': return this.enter(m);
      case 'booked': return this.h.booked(m.receipt);
      case 'worn': if (this.wearing?.uid === m.uid) this.wearing.done(m); else if (m.ok && m.rev) this.h.wornLate(m.uid, m.rev); return;
      case 'notice': return this.h.toast(m.text, m.tone);
      case 'draining': return this.set({ draining: m.v });
      case 'aim': return this.h.aimed?.(m.region);
      case 'refuse': return this.refused(m.code, m.message, m.taken);
      case 'left': { const run = this.phase === 'run', had = this.active; this.want = null; if (m.reason !== 'replaced') this.remember(null); this.stop(); this.clear(); this.lobby = blank(); if (had) this.h.gone(m.reason, m.message, run && m.reason !== 'replaced'); return this.h.changed(); }
    }
  }
  private greet(seated: boolean) {
    this.greeted = true; this.tries = 0; const w = this.want, { characterId, companion } = this.h.hero();
    if (w?.t === 'open') return this.send({ t: 'open', characterId, companion }); if (w?.t === 'join') return this.send({ t: 'join', code: w.code, characterId, companion });
    if (seated) return; const code = this.lobby.code, was = this.room, run = this.phase === 'run';
    // Der Platz ist verfallen. Der Raum besteht vielleicht noch: Dort wieder anfragen, die Expedition von vorhin rechnet das Konto ab.
    // Kam er vor seiner Frist abhanden, lag es nicht an ihm.
    if (was) { this.restarted = this.env.now() - this.goneAt < LIMITS.rejoinHub * 1000; this.clear(); this.h.gone(this.restarted ? 'stopped' : 'timeout', this.restarted ? 'Dein Platz im Raum ist weg. Das Spiel meldet dich dort neu an.' : 'Du warst zu lange weg. Dein Platz ist vergeben.', run); }
    this.want = { t: 'join', code }; this.set({ role: 'client', status: 'connecting', players: [], phase: null }); void this.h.prepare().then((r) => { if ('error' in r) this.fail(r.error); else if (this.up) this.send({ t: 'join', code, characterId: this.h.hero().characterId, companion }); });
  }
  private update(r: RoomState) {
    const first = !this.room, inside = this.room?.code === r.code && this.room.phase !== 'lobby'; this.room = r; this.want = null; this.lostAt = 0; this.restarted = false; this.remember(r.code); if (r.phase === 'lobby') this.world = null;
    const me = r.seats.find((s) => s.slot === r.you), players = r.seats.map((s): LobbyPlayer => ({ name: s.name, classId: s.classId, level: s.level, ready: s.ready, host: s.slot === r.leader, local: s.slot === r.you, connected: s.online, slot: s.slot, account: s.account, inWorld: s.inWorld }));
    this.set({ status: players.length > 1 ? 'connected' : 'waiting', role: r.you === r.leader ? 'host' : 'client', code: r.code, link: `${this.env.page}?koop=${r.code}`, error: null, note: null, needClass: null, players, phase: r.phase, draining: r.draining });
    if (first && this.wantReady && !me?.ready) this.setReady(true);
    // Der Server hat sich erneuert, die gemeinsame Welt ist fort: Wer darin stand, geht von selbst zurück ans Feuer.
    if (inside && r.phase === 'lobby' && me && !me.ready) { if (r.seats.length === 1) this.hub(); else this.setReady(true); }
  }
  /** Was eintrifft, während das Ladebild aufzieht; gelesen wird es, sobald die Welt steht. */ private pile: string[] | null = null;
  private enter(m: Extract<RoomServerMsg, { t: 'start' }>) {
    const w = this.world; if (w && w.sessionNo === m.session && w.localId === m.playerId) return w.attach(this.t!); // dieselbe Welt nach einer Unterbrechung
    const soon = this.h.soon?.(m.spec); if (!soon) return this.build(m); const pile: string[] = (this.pile = []);
    void soon.catch(() => {}).then(() => {
      if (this.pile !== pile) return; this.pile = null; try { this.build(m); } catch (e) { this.world = null; this.h.lapsed?.(); throw e; }
      for (const x of pile) if (this.pile) (this.pile as string[]).push(x); else this.hear(x);
    });
  }
  private build(m: Extract<RoomServerMsg, { t: 'start' }>) {
    const s = (this.world = new ClientSession(m.session, m.spec, m.playerId, this.h.setup(), this.t, this.h.map?.(m.spec))); this.h.world(s);
  }
  private refused(code: RoomErrorCode, message: string, taken?: ClassId[]) {
    if (code === 'outdated') { if (this.lobby.code) this.remember(this.lobby.code); if (!this.h.outdated()) { if (this.room) this.vanish(message); else this.fail(message); } return; }
    if (code === 'unauthorized') return this.room ? this.vanish(message) : this.fail(message);
    if (this.room && !this.want) { if (code === 'class_taken' || code === 'no_character' || code === 'in_run') this.h.heroRefused(); return this.h.toast(message, 'bad'); }
    if (code === 'class_taken') { this.want = null; this.stop(); return this.set({ status: 'connecting', note: message, needClass: { taken: taken ?? [] } }); }
    if (code === 'too_fast' && !this.want) return; this.fail(code === 'no_room' && this.restarted ? 'Der Server musste neu starten, euren Raum gibt es nicht mehr. Öffnet einen neuen.' : message, code);
  }

  // ------------------------------------------------------------ Lebenszeichen
  private ping() { const now = this.env.now(); if (!this.up || now - this.pingAt < PING) return; this.pingAt = now; this.send({ t: 'ping', at: now, seen: this.world?.seen ?? 0 }); }
  /** Die Seite war angehalten: Das war weder Stille der Leitung noch vergebliches Suchen. */
  private paused() {
    const now = this.env.now(), gap = now - this.beatAt; this.beatAt = now; if (gap <= 3000) return; if (this.lostAt) this.lostAt += gap;
    this.heardAt = Math.max(this.heardAt, now - SILENCE + WAKE); if (this.t && !this.up) this.openedAt = Math.max(this.openedAt, now - OPEN + WAKE);
  }
  private beat() {
    this.paused(); const now = this.env.now();
    if (this.retryAt && now >= this.retryAt) return void this.dial(); if (!this.t) return;
    if (this.up ? now - this.heardAt > SILENCE || (this.wakeBy && now > this.wakeBy) : now - this.openedAt > OPEN) return this.dropped(); this.ping();
  }
  /** Seite wieder sichtbar. iOS lässt Verbindungen im Hintergrund einschlafen, ohne es zu melden: nachfragen und notfalls sofort neu verbinden. */
  wake() { if (!this.active || !this.stopBeat) return; this.paused(); const now = this.env.now(); if (this.retryAt) { this.tries = 0; return void this.dial(); } if (this.up) { this.wakeBy = now + WAKE; this.pingAt = 0; this.ping(); } }
}
const parse = (x: string): RoomServerMsg | null => { try { const m = JSON.parse(x) as RoomServerMsg; return m && typeof m === 'object' ? m : null; } catch { return null; } };
