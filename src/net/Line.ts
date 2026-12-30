import type { EquipSlot } from '../contracts/ids';
import { contentSum } from '../pack/release/mark';
import { LIMITS, ROOM_PROTOCOL, SOCKET_PATH, type LeaveReason, type RoomClientMsg, type RoomErrorCode, type RoomServerMsg, type RunReceipt } from '../contracts/net';
import type { LevelMap, MapSpec, PlayerSetup } from '../contracts/sim';
import type { SocialClientMsg, SocialServerMsg } from '../contracts/social';
import { ClientSession } from './ClientSession';
import { SocketTransport, type Transport } from './transport';

export interface LineHooks {
  /** Kennung der laufenden Fassung, leer = Entwicklung */ build: string;
  /** öffentliche Kennung des angemeldeten Kontos; null = noch unbekannt, dann gilt jede */ account(): string | null;
  /** Charakter des Spielers für die Vorhersage */ setup(): PlayerSetup;
  /** Verbindung oder Platz in der Mission haben sich geändert */ changed(): void; toast(text: string, tone: 'info' | 'good' | 'bad'): void;
  /** Der Server hat geantwortet, alles Bisherige über Gruppe und Zuflucht ist neu zu melden. `now`: seine Uhr, falls er sie nennt */ up(now?: number): void;
  /** Freunde, Gruppe, Zuflucht, Chat, Übergabe */ heard(m: SocialServerMsg): void;
  /** Eine neue Welt ist da */ world(s: ClientSession): void;
  /** Der Platz in der Mission ist weg. `booked`: Eine Abrechnung kommt noch nach. */ gone(reason: LeaveReason | 'lost', message: string, booked: boolean): void;
  /** Der Gang in das zweite Gebiet blieb zu */ stay?(): void;
  /** Abrechnung; kann mehrfach kommen. `here`: Sie gehört zur Welt, die gerade gezeigt wird */ booked(r: RunReceipt, here: boolean): void;
  /** Der Server hat einen Fund doch noch angelegt, obwohl hier schon niemand mehr wartete */ wornLate(uid: string, rev: number): void;
  /** Dorthin geht es wohl gleich */ aimed?(m: Extract<RoomServerMsg, { t: 'aim' }>): void;
  /** Der Server lehnte einen Wunsch ab; der Platz bleibt */ refused?(code: RoomErrorCode, message: string): void;
  /** Gleich entsteht eine Welt: Erst soll das Ladebild stehen. null = sofort bauen */ soon?(spec: MapSpec): Promise<void> | null; /** Sie kommt doch nicht */ lapsed?(): void;
  /** schon vorhandene Karte dieser Welt */ map?(spec: MapSpec): LevelMap | undefined;
  /** Seite und Dienst passen nicht zusammen: neu laden, wenn es gerade niemanden stört. false = jetzt nicht */ outdated(): boolean;
  /** Warum der Dienst keine Verbindung annimmt */ check(): Promise<'ok' | 'unauthorized' | 'offline'>;
}
export interface LineEnv { connect(): Transport; now(): number; every(ms: number, fn: () => void): () => void; store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null; /** Adresse der Spielseite ohne Zusätze */ page: string }
/** off: nicht gewollt (kein Konto) · connecting: gleich da · online · offline: länger nicht erreichbar, sucht weiter · resting: Ein anderes Fenster spielt mit diesem Konto */
export type LineStatus = 'off' | 'connecting' | 'online' | 'offline' | 'resting';

const BEAT = 250, /** Zeit bis zur ersten Antwort */ OPEN = 10_000, /** Antwortzeit nach dem Aufwachen */ WAKE = 2000, RETRY = [300, 1000, 2000, 3000, 5000], /** ohne Mission eilt es nicht: Danach fragt das Spiel nur noch selten */ RARE = [10_000, 20_000, 30_000];
/** In der Mission zählt jede Sekunde, sonst genügt ein seltener Blick. ping: Abstand der Lebenszeichen, silence: Stille bis zur Unterbrechung */ const BUSY = { ping: 1000, silence: 7000 }, EASY = { ping: 5000, silence: 16_000 };
/** so lange gilt eine Unterbrechung als kurz und wird nicht gemeldet */ const SHORT = 8000, /** so lange wartet der Platz in der Mission */ KEEP = (LIMITS.rejoinRun + 30) * 1000, /** Pause nach einer Absage, die sich nicht von selbst löst */ REST = 60_000;
/** so lange wartet ein Abschied höchstens auf das letzte Hochladen */ const BEFORE = 8000, /** … und ein Fund auf die Antwort des Servers */ WORN = 8000, /** so lange nach dem Abschied kann noch ein Beginn eintreffen, der davor abging */ LATE = 3000;
/** Was zur Welt gehört und warten muss, bis sie steht. Alles andere (Chat, Gruppe) gilt sofort. */ const OF_WORLD = /^\{"t":"(tick|end|start|booked|worn|left)"/;
const parse = (x: string): RoomServerMsg | SocialServerMsg | null => { try { const m = JSON.parse(x) as RoomServerMsg; return m && typeof m === 'object' ? m : null; } catch { return null; } };
export type WornReply = Extract<RoomServerMsg, { t: 'worn' }>;

export function browserLineEnv(): LineEnv {
  // Alles hängt am Ordner der Spielseite, nie an der Wurzel: Das Spiel liegt im Unterverzeichnis einer anderen Seite.
  const page = location.origin + location.pathname.replace(/[^/]*$/, ''); let store: Storage | null = null; try { store = localStorage; } catch { /* gesperrt */ }
  return { connect: () => new SocketTransport(page.replace(/^http/, 'ws') + SOCKET_PATH), now: () => performance.now(), every: (ms, fn) => { const t = setInterval(fn, ms); return () => clearInterval(t); }, store, page };
}

/**
 * Die eine Leitung zum Spielserver: steht vom Anmelden bis zum Abmelden, verbindet sich von selbst neu und trägt alles, was andere Spieler betrifft.
 * Kennt den Platz in der gemeinsamen Mission und ihre Welt, aber weder Spielstand noch Bildschirme noch die Regeln von Gruppe und Chat.
 */
export class Line {
  status: LineStatus = 'off'; ping = 0; draining = false; /** Der Dienst hat eine neuere Fassung: Verbunden wird erst wieder nach dem Neuladen, und das geschieht im Hauptmenü */ stale = false; /** Welt der gemeinsamen Mission */ world: ClientSession | null = null;
  /** Hat einen Platz in einer Mission, auch während einer kurzen Unterbrechung */ seated = false;
  private t: Transport | null = null; private up = false; private gen = 0; private stopBeat: (() => void) | null = null; /** Die Welt ist vorbei, nur die Abrechnung fehlt noch */ private ended = false;
  private heardAt = 0; private beatAt = 0; private pingAt = 0; private openedAt = 0; private wakeBy = 0; private retryAt = 0; private tries = 0; private asking = false;
  /** Beginn der laufenden Unterbrechung, 0 = keine; Zeit, in der die Seite angehalten war, zählt nicht */ private lostAt = 0;
  /** Verlassene Welt, deren Abschied der Server vielleicht nicht gehört hat */ private quit = 0; private quitting = false; /** wann der Abschied hinausging, 0 = noch nicht */ private quitAt = 0;
  /** Was eintrifft, während das Ladebild aufzieht; gelesen wird es, sobald die Welt steht. */ private pile: string[] | null = null;
  /** Fund, dessen Anlegen der Server noch bestätigen muss */ private wearing: { uid: string; done(r: WornReply | null): void } | null = null;
  constructor(private h: LineHooks, private env: LineEnv = browserLineEnv()) {}

  get online() { return this.status === 'online'; } get running() { return !!this.stopBeat; }
  private set(s: LineStatus) { if (this.status === s) return; this.status = s; this.h.changed(); }
  /** false = gerade keine Leitung */
  send(m: RoomClientMsg | SocialClientMsg): boolean { if (!this.up || !this.t?.open) return false; this.t.sendReliable(JSON.stringify(m)); return true; }

  // ------------------------------------------------------------ An und aus
  /** Ein Konto ist angemeldet. Steht die Leitung schon oder ruht sie wegen eines anderen Fensters, bleibt es dabei. */
  start() { if (this.stopBeat) return; this.lostAt = this.beatAt = this.env.now(); this.tries = 0; this.stopBeat = this.env.every(BEAT, () => this.beat()); this.set('connecting'); this.dial(); }
  /** Abgemeldet oder ein anderes Konto: Alles, was daran hing, ist fort. */
  stop() { if (!this.stopBeat) return; this.stopBeat(); this.stopBeat = null; this.gen++; this.retryAt = this.lostAt = this.quit = 0; this.hang(); this.vacate(); this.draining = this.stale = false; this.set('off'); }
  private vacate() { this.world?.detach(); this.world = null; this.seated = this.ended = false; }
  private dial() {
    this.retryAt = 0; this.hang(); this.gen++; let t: Transport; try { t = this.t = this.env.connect(); } catch { return this.dropped(); /* gesperrt: Anmelden und Spielen dürfen daran nicht scheitern */ } const hello = () => { if (this.t !== t || this.up) return; this.up = true; this.heardAt = this.env.now(); const pack = contentSum(); this.send({ t: 'hello', v: ROOM_PROTOCOL, build: this.h.build, ...(pack ? { pack } : {}) }); };
    this.openedAt = this.env.now(); t.onOpen = hello; t.onReliable = (x) => { if (this.t === t) this.hear(x); }; t.onFast = (b) => { if (this.t === t) { this.heardAt = this.env.now(); this.wakeBy = 0; this.world?.onFast(b); this.sign(); } }; t.onClose = () => { if (this.t === t) this.dropped(); };
    if (t.open) hello();
  }
  private hang() { if (this.pile) { this.pile = null; this.h.lapsed?.(); } this.wearing?.done(null); const t = this.t; this.t = null; this.up = false; this.wakeBy = 0; this.world?.detach(); t?.close(); }
  /** Verbindung weg: Der Platz wartet, das Spiel sucht den Weg von selbst. */
  private dropped(wait?: number) {
    this.paused(); const now = this.env.now(); this.hang(); if (!this.stopBeat) return; if (!this.lostAt) { this.lostAt = now; this.tries = 0; }
    if (this.seated && now - this.lostAt > KEEP) this.lose('lost', 'Der Spielserver ist nicht erreichbar. Deine Funde sind dort gesichert.');
    const waits = this.seated ? RETRY : [...RETRY, ...RARE]; this.retryAt = now + (wait ?? waits[Math.min(this.tries++, waits.length - 1)]!); this.set(now - this.lostAt > SHORT || wait ? 'offline' : 'connecting'); if (this.asking || this.tries < 2) return;
    // Lehnt der Dienst die Verbindung ab, erfährt der Browser den Grund nur über die Konto-Schnittstelle.
    this.asking = true; const g = this.gen; void this.h.check().then((r) => { if (r !== 'unauthorized' || g !== this.gen || !this.stopBeat || this.up) return; if (this.seated) this.lose('lost', 'Melde dich an, um gemeinsam zu spielen.'); this.retryAt = this.env.now() + REST; this.set('offline'); }).finally(() => { this.asking = false; });
  }
  /** Der Platz in der Mission ist ohne Abschied verloren gegangen. */
  private lose(reason: LeaveReason | 'lost', message: string) { const mine = reason !== 'replaced'; this.vacate(); this.h.gone(reason, message, mine); this.h.changed(); }
  /** Ein anderes Fenster hat übernommen. Erst wenn der Spieler hierher zurückkehrt, holt sich dieses die Leitung wieder; von selbst nähmen sie sie einander endlos weg. */
  private rest() { this.gen++; this.retryAt = 0; this.hang(); this.set('resting'); }

  // ------------------------------------------------------------ Mission
  /** Verlässt die Mission; die Leitung bleibt. `before`: Hochladen, das vorher ankommen soll, sonst rechnete der Server mit einem älteren Stand ab. */
  leave(before?: Promise<unknown>) {
    if (!this.seated) return; if (this.pile) { this.pile = null; this.h.lapsed?.(); } this.wearing?.done(null); const no = (this.quit = this.world?.sessionNo ?? -1); this.vacate(); this.quitting = true; this.quitAt = 0;
    const go = () => { if (this.quit !== no) return; this.quitting = false; if (this.send({ t: 'leave' })) this.quitAt = this.env.now(); };
    if (before) void Promise.race([before.catch(() => {}), new Promise((ok) => setTimeout(ok, BEFORE))]).then(go); else go(); this.h.changed();
  }
  /** Bittet den Server, einen Fund dieser Mission anzulegen. null: keine Antwort, der Ausgang ist offen. */
  wear(uid: string, slot: EquipSlot | undefined, rev: number): Promise<WornReply | null> {
    this.wearing?.done(null); if (!this.up || !this.seated) return Promise.resolve(null);
    return new Promise((ok) => { const w = { uid, done: (r: WornReply | null) => { if (this.wearing !== w) return; this.wearing = null; clearTimeout(late); ok(r); } }, late = setTimeout(() => w.done(null), WORN); this.wearing = w; this.send({ t: 'wear', uid, slot, rev }); });
  }

  // ------------------------------------------------------------ Nachrichten
  private hear(x: string) {
    this.heardAt = this.env.now(); this.wakeBy = 0; this.sign(); if (this.pile && OF_WORLD.test(x)) { this.pile.push(x); return; } const m = parse(x); if (!m) return;
    switch (m.t) {
      case 'pong': { const d = this.env.now() - m.at; if (d >= 0 && d < 60_000) this.ping = this.ping ? this.ping * 0.7 + d * 0.3 : d; return; }
      case 'tick': return this.world?.onServer(m);
      case 'end': if (m.session === this.world?.sessionNo) this.ended = true; return this.world?.onServer(m);
      case 'welcome': return this.greet(m);
      case 'start': return this.enter(m);
      case 'booked': { const here = this.ended; if (here) this.vacate(); this.h.booked(m.receipt, here); if (here) this.h.changed(); return; }
      case 'worn': if (this.wearing?.uid === m.uid) this.wearing.done(m); else if (m.ok && m.rev) this.h.wornLate(m.uid, m.rev); return;
      case 'notice': return this.h.toast(m.text, m.tone);
      case 'stay': return this.h.stay?.();
      case 'draining': this.draining = m.v; return this.h.changed();
      case 'aim': return this.h.aimed?.(m);
      case 'refuse': return this.refused(m.code, m.message);
      case 'left': if (m.reason === 'replaced') { if (this.seated) this.lose('replaced', m.message); return this.rest(); } this.quit = 0; if (this.seated) this.lose(m.reason, m.message); return;
      case 'room': return; // Räume mit Lobby gibt es nicht mehr
      default: this.h.heard(m);
    }
  }
  private greet(m: Extract<RoomServerMsg, { t: 'welcome' }>) {
    const own = this.h.account(); if (own && m.accountId && m.accountId !== own) { /* In einem anderen Fenster hat sich jemand anders angemeldet: Dessen Gruppe und Freunde gehören nicht hierher. */ if (this.seated) this.lose('lost', 'In einem anderen Fenster ist ein anderes Konto angemeldet.'); return this.rest(); }
    this.tries = this.lostAt = 0; this.stale = false; this.draining = m.draining; this.set('online');
    if (!m.seated) { this.quit = 0; if (this.seated && !this.ended) this.lose('timeout', 'Dein Platz in der Mission ist verfallen. Deine Funde sind verbucht.'); else if (this.seated) this.vacate(); } else if (!this.quit) this.seated = true;
    this.h.up(m.now); this.h.changed();
  }
  private enter(m: Extract<RoomServerMsg, { t: 'start' }>) {
    if (this.quit === m.session || (this.quit === -1 && !(this.quitAt && this.env.now() - this.quitAt > LATE))) { if (!this.quitting) this.send({ t: 'leave' }); return; } // der Abschied ging mit der Leitung verloren
    this.quit = 0; const w = this.world; if (w && w.sessionNo === m.session && w.localId === m.playerId) return w.attach(this.t!); // dieselbe Welt nach einer Unterbrechung
    w?.detach(); this.world = null; this.seated = true; this.ended = false; const soon = this.h.soon?.(m.spec); if (!soon) return this.build(m); const pile: string[] = (this.pile = []);
    void soon.catch(() => {}).then(() => {
      if (this.pile !== pile) return; this.pile = null; try { this.build(m); } catch (e) { this.world = null; this.h.lapsed?.(); throw e; }
      for (const x of pile) if (this.pile) (this.pile as string[]).push(x); else this.hear(x);
    });
  }
  private build(m: Extract<RoomServerMsg, { t: 'start' }>) { const s = (this.world = new ClientSession(m.session, m.spec, m.playerId, this.h.setup(), this.t, this.h.map?.(m.spec))); if (m.crew?.length) s.crew = m.crew; this.h.world(s); this.h.changed(); }
  private refused(code: RoomErrorCode, message: string) {
    if (code === 'outdated') { if (this.seated) this.lose('lost', message); if (this.h.outdated()) return; const news = !this.stale; this.stale = true; this.dropped(REST); if (news) this.h.changed(); return; } // neu geladen wird erst im Hauptmenü, die Mission eines Einzelnen läuft weiter
    if (code === 'unauthorized') { if (this.seated) this.lose('lost', message); return this.dropped(REST); }
    if (code === 'server_full' && !this.online) return this.dropped(); this.h.refused?.(code, message);
  }

  // ------------------------------------------------------------ Lebenszeichen
  private get pace() { return this.seated ? BUSY : EASY; }
  private sign() { const now = this.env.now(); if (!this.up || now - this.pingAt < this.pace.ping) return; this.pingAt = now; this.send({ t: 'ping', at: now, seen: this.world?.seen ?? 0 }); }
  /** Die Seite war angehalten: Das war weder Stille der Leitung noch vergebliches Suchen. */
  private paused() {
    const now = this.env.now(), gap = now - this.beatAt; this.beatAt = now; if (gap <= 3000) return; if (this.lostAt) this.lostAt += gap;
    this.heardAt = Math.max(this.heardAt, now - this.pace.silence + WAKE); if (this.t && !this.up) this.openedAt = Math.max(this.openedAt, now - OPEN + WAKE);
  }
  private beat() {
    this.paused(); const now = this.env.now(); if (this.status === 'resting') return;
    if (this.retryAt && now >= this.retryAt) return this.dial(); if (!this.t) return;
    // Offen, aber noch ohne Begrüßung: Auch das ist keine Leitung
    if (this.up ? now - this.heardAt > this.pace.silence || (this.wakeBy && now > this.wakeBy) || (!this.online && now - this.openedAt > OPEN) : now - this.openedAt > OPEN) return this.dropped(); this.sign();
  }
  /** Seite wieder sichtbar oder Netz wieder da. iOS lässt Verbindungen im Hintergrund einschlafen, ohne es zu melden: nachfragen und notfalls sofort neu verbinden. */
  wake() {
    if (!this.stopBeat) return; this.paused(); const now = this.env.now(); if (this.status === 'resting') { this.lostAt = now; this.tries = 0; this.set('connecting'); return this.dial(); }
    if (this.retryAt) { this.tries = 0; return this.dial(); } if (this.up) { this.wakeBy = now + WAKE; this.pingAt = 0; this.sign(); }
  }
}
