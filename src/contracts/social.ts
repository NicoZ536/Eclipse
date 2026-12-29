/** Vertrag für das Zusammenspiel: Freunde, Gruppe, gemeinsame Zuflucht, Chat, Dazukommen. Ablauf und Regeln in docs/ZUSAMMENSPIEL.md. */
import type { ClassId, CompanionId, DifficultyId, RegionId } from './ids';
import type { DoorSpec, FigureLook, RunPlayerLoot, RunState } from './sim';

export const SOCIAL = {
  /** Spieler je Zuflucht-Instanz */ hubSize: 16, /** Spieler je Gruppe und Mission */ partySize: 4, friends: 100, /** offene Anfragen je Konto, gestellte wie erhaltene */ requests: 50, /** Tage, nach denen eine unbeantwortete Anfrage verfällt */ requestDays: 14, blocked: 200,
  /** Zeichen je Nachricht */ chatLength: 200, /** aufbewahrte Nachrichten je Freundespaar */ dmKeep: 100, /** Tage */ dmDays: 30,
  /** Sekunden, die eine Einladung gilt */ inviteTtl: 60,
  /** Sekunden für „Kommst du mit?“: so lange wie die Frist für Gespräche und Segen (`CHOOSE`), damit auch antworten kann, wer gerade liest. Wer aufbricht, darf vorher los. */ embarkTtl: 45, /** Einladungslink */ linkTtl: 3600,
  /** Ortsmeldungen je Sekunde, höchstens */ moveRate: 10, /** bis zu diesem Abstand lassen sich andere in der Zuflucht ansprechen (m) */ reach: 3,
  /** Platz in der Gruppe nach Verbindungsverlust (s) */ partyGrace: 180, /** Platz in der Zuflucht (s) */ hubGrace: 15,
  /** So weit (m) darf um keinen Spieler ein lebender Gegner stehen, damit jemand dazukommen kann: etwas mehr als der Bildausschnitt */ quietRange: 24,
  /** Gemeinsame Filme (s). So lange nach der ersten Meldung sammelt sich die Runde mindestens */ filmSettle: 1.5, /** So lange wartet, wer schon geladen hat, höchstens auf die anderen */ filmStart: 12, /** … und am Ende höchstens auf Nachzügler */ filmEnd: 8, /** Wer später als so lange nach dem Beginn kommt, sieht ihn für sich */ filmLate: 8,
} as const;

/** Farbsatz einer Figur: 0 ist der gewohnte, 1–3 unterscheiden gleiche Klassen. */
export type Tint = 0 | 1 | 2 | 3;
export type Whereabouts = 'offline' | 'menu' | 'hub' | 'run';

/** So kennt man einen anderen Spieler. `id` ist die öffentliche Kontokennung. */
export interface PlayerCard { id: string; /** Kontoname */ name: string; hero: { name: string; classId: ClassId; level: number } | null }
export interface Friend extends PlayerCard { where: Whereabouts; region: RegionId | null; /** gleiche Zuflucht-Instanz */ near: boolean; /** in deiner Gruppe */ inParty: boolean; /** zuletzt online (ms), 0 = unbekannt */ lastSeen: number; /** ungelesene Nachrichten */ unread: number }
export interface SocialState { friends: Friend[]; /** Anfragen an dich */ incoming: PlayerCard[]; /** deine offenen Anfragen */ outgoing: PlayerCard[]; blocked: { id: string; name: string }[] }

export interface PartyMember extends PlayerCard { /** 0–3: Reihenfolge und Farbe der Anzeige */ slot: number; tint: Tint; online: boolean; where: Whereabouts; region: RegionId | null; /** steht in der Mission der Gruppe */ inRun: boolean; /** kommt dazu, sobald Ruhe ist */ joining: boolean }
export interface PartyState {
  id: string; /** Kennung des eigenen Platzes */ you: string; /** hat die Gruppe begonnen und darf entfernen; geht er, rückt der Dienstälteste nach */ lead: string; members: PartyMember[];
  /** Laufende Mission der Gruppe. `solo`: Ein Mitglied spielt noch allein im Browser, der Beitritt zieht die Mission auf den Server um. */
  run: { region: RegionId; difficulty: DifficultyId; /** Kennung des Auftrags; fehlt in freien Expeditionen */ quest?: string; owner: string; solo: boolean; /** quiet: wartet auf eine Kampfpause · closed: Der Boss ist gefallen, niemand kommt mehr dazu */ door: 'open' | 'quiet' | 'full' | 'closed' } | null;
  /** Einladungen, die noch offen sind */ invited: { id: string; name: string; until: number }[];
}
/** Einladung an dich. `region`: Es geht gleich in eine laufende Mission. */
export interface Invite { id: string; from: PlayerCard; region: RegionId | null; difficulty: DifficultyId | null; /** Serverzeit, bis wann sie gilt */ until: number }

/** Womit ein Gefragter gerade beschäftigt ist: Fenster, Gespräch, Film, eigene Mission */
export type Busy = 'panel' | 'talk' | 'film' | 'run';
/** lead: bricht auf · ask: überlegt noch · yes: kommt mit · no: bleibt hier · lost: getrennt · load: lädt die Karte · here: steht in der Welt */
export type MusterMark = 'lead' | 'ask' | 'yes' | 'no' | 'lost' | 'load' | 'here';
/** Wartetafel des Aufbruchs. `ask`: Die anderen werden gefragt · `load`: Es geht los, bis jeder in der Welt steht. Name, Klasse und Farbe stehen in der Gruppe. */
export interface Muster { phase: 'ask' | 'load'; /** wer aufbricht */ by: string; region: RegionId; difficulty: DifficultyId; quest?: string; /** Serverzeit (ms), 0 = keine Frist */ until: number; members: { id: string; mark: MusterMark; busy?: Busy }[] }

/** Wie weit jemand mit einem Film ist. soon: Er folgt auf das Ergebnis, das er noch liest · load: baut sich vor · ready: könnte beginnen · run: läuft · end: am Schluss, das Danach ist bereit · away: sieht gerade nicht hin · out: vorbei */
export type FilmAt = 'soon' | 'load' | 'ready' | 'run' | 'end' | 'away' | 'out';
/** skip: Alle haben zugestimmt · end: Alle sind am Schluss, oder die Frist ist um */
export type FilmVerdict = 'skip' | 'end';

/** Ein anderer Spieler in deiner Zuflucht-Instanz. Die Umgebung sieht jeder nach eigenem Ausbau; geteilt wird nur, wer wo steht. */
export interface Visitor extends PlayerCard { hero: NonNullable<PlayerCard['hero']>; look: FigureLook; tint: Tint; x: number; z: number; /** Blickrichtung */ f: number; friend: boolean; inParty: boolean }
/** Ortsmeldung in Zentimetern und Hundertstel Bogenmaß: [Kennung innerhalb der Instanz, x, z, f] */
export type VisitorMove = [n: number, x: number, z: number, f: number];

/** near: alle in derselben Zuflucht-Instanz bzw. Mission · party: deine Gruppe · friend: Unterhaltung mit einem Freund */
export type ChatChannel = 'near' | 'party' | 'friend';
export interface ChatLine { id: string; ch: ChatChannel; from: { id: string; name: string }; /** bei `friend`: der Freund, mit dem die Unterhaltung läuft */ peer?: string; /** fertig gefiltert; immer als Text einsetzen, nie als HTML */ text: string; /** Schnellnachricht statt freiem Text */ quick?: QuickId; at: number }
export const QUICK_IDS = ['hello', 'thanks', 'yes', 'no', 'wait', 'go', 'help', 'here', 'boss', 'heal', 'nice', 'sorry', 'bye', 'follow', 'loot', 'ready'] as const;
export type QuickId = (typeof QUICK_IDS)[number];
export type ReportReason = 'insult' | 'spam' | 'name' | 'other';

// ---------------------------------------------------------------- Nachrichten auf der einen Leitung (`api/raum`)
export type SocialErrorCode = 'not_found' | 'self' | 'already' | 'limit' | 'blocked' | 'offline' | 'busy' | 'party_full' | 'expired' | 'not_allowed' | 'muted' | 'too_fast' | 'closed' | 'server_full';
export type SocialClientMsg =
  /** Wo du bist. `hub` betritt eine Zuflucht-Instanz, alles andere verlässt sie. `run`: Mission allein im Browser. */ | { t: 'presence'; where: 'menu' | 'hub' | 'run'; characterId: string; companion: CompanionId; region?: RegionId; difficulty?: DifficultyId; /** Auftrag der Mission, die er allein spielt */ quest?: string; /** Stand, der dazu hochgeladen ist: Ist er neuer als der bekannte, liest der Server ihn. Sonst gälte nach einer allein gespielten Mission noch der alte Fortschritt. */ rev?: number }
  | { t: 'move'; x: number; z: number; f: number }
  | { t: 'friend'; do: 'ask'; id?: string; /** Kontoname, falls die Kennung unbekannt ist */ name?: string } | { t: 'friend'; do: 'accept' | 'decline' | 'cancel' | 'remove' | 'block' | 'unblock'; id: string }
  | { t: 'invite'; id: string } | { t: 'invite.answer'; id: string; yes: boolean } | { t: 'invite.link' } | { t: 'invite.use'; code: string }
  | { t: 'party.leave' } | { t: 'party.remove'; id: string }
  /** Aufbruch vom Portal: Allein ist das nicht nötig. Die anderen werden gefragt; wer nicht will, bleibt. */ | { t: 'embark'; region: RegionId; difficulty: DifficultyId; /** Auftrag aus dem Kapitel dessen, der aufbricht */ quest?: string } | { t: 'embark.answer'; yes: boolean }
  /** Nur wer aufbricht: absagen, oder los ohne die, die noch schweigen */ | { t: 'embark.cancel' } | { t: 'embark.now' }
  /** Gefragt, aber gerade beschäftigt; null = wieder frei */ | { t: 'embark.busy'; what: Busy | null }
  /** In die laufende Mission der Gruppe, sobald Ruhe ist; `v: false` nimmt den Wunsch zurück */ | { t: 'join'; v: boolean }
  | { t: 'chat'; ch: ChatChannel; to?: string; text: string } | { t: 'quick'; ch: 'near' | 'party'; id: QuickId } | { t: 'chat.read'; peer: string } | { t: 'chat.history'; peer: string; /** `at` der ältesten bekannten Zeile: die Seite davor */ before?: number }
  | { t: 'report'; id: string; reason: ReportReason }
  /** Eigener Stand bei einem Film (`FilmId`), jedes Mal vollständig; `skip`: will überspringen. Zählt nur in einer Gruppe. Ein älterer Server hört nicht darauf, dann läuft der Film wie allein. */ | { t: 'film'; film: string; on: FilmAt; skip: boolean };
export type SocialServerMsg =
  | { t: 'social'; state: SocialState } | { t: 'party'; party: PartyState | null } | { t: 'invited'; invite: Invite } | { t: 'invite.gone'; id: string } | { t: 'invite.link'; url: string; until: number }
  /** Jemand aus der Gruppe bricht auf */ | { t: 'embark'; by: string; name: string; region: RegionId; difficulty: DifficultyId; /** Auftrag, der tatsächlich gespielt wird */ quest?: string; until: number } | { t: 'embark.gone'; /** An den, der aufbrechen wollte: Niemand kommt mit, er spielt allein im Browser */ alone?: boolean; /** … oder: Es wird nichts daraus, er bleibt, wo er ist */ off?: boolean }
  /** Wer aufbricht und wer zugesagt oder noch nicht geantwortet hat, sieht dieselbe Tafel; null = vorbei */ | { t: 'embark.muster'; muster: Muster | null }
  /** An den, der allein spielt: Jemand will dazu. Sobald Ruhe ist, die Welt anhalten und mit `POST expedition` übergeben. */ | { t: 'handover'; ticket: string; who: string[] } | { t: 'handover.cancel'; ticket: string }
  /** Betreten einer Instanz: alle, die schon da sind, mit ihrer Nummer `n` */ | { t: 'hub'; instance: number; you: number; visitors: (Visitor & { n: number })[]; /** eigener Farbsatz in dieser Instanz. Ändert er sich, kommt `hub` noch einmal. */ tint?: Tint }
  /** Kommt eine Nummer noch einmal, hat sich etwas geändert: Der neue Eintrag ersetzt den alten. */ | { t: 'hub.in'; visitor: Visitor & { n: number } } | { t: 'hub.out'; n: number } | { t: 'hub.move'; m: VisitorMove[] }
  /** Gemeinsamer Film: `n` sehen ihn, `yes` davon wollen überspringen, `mine` ob du dazugehörst. `go`: alle da, es geht los; bis dahin nennt `wait`, wer noch fehlt. `over` beendet ihn bei allen gleichzeitig. */ | { t: 'film'; film: string; n: number; yes: number; mine: boolean; go?: true; wait?: string[]; over?: FilmVerdict }
  | { t: 'chat'; line: ChatLine } | { t: 'chat.history'; peer: string; lines: ChatLine[]; more: boolean }
  | { t: 'sorry'; code: SocialErrorCode; /** fertiger Text */ message: string; /** worauf es sich bezieht */ re: SocialClientMsg['t'] };

// ---------------------------------------------------------------- Übergabe einer allein begonnenen Mission
/** Was der Browser von seiner Welt abgibt. Alles daraus prüft der Server: Karte und Gegner erzeugt er selbst aus dem Startwert. Rumpf von `POST expedition`. */
export interface Handover {
  v: 1; ticket: string; characterId: string; /** Fassung des Spielstands, auf der die Mission läuft */ rev: number; /** Kennung des offenen Laufs im Spielstand (`OpenRun.id`), damit nichts doppelt verbucht wird */ openRun: string;
  spec: { regionId: RegionId; seed: number; difficulty: DifficultyId; /** Kennung des Auftrags; den Auftrag selbst nimmt der Server aus dem Spielstand */ quest?: string; /** Kette des Tages */ day?: string; /** vereiste Tür dieser Karte: Der Spielstand kann inzwischen eine andere wählen */ door?: DoorSpec; /** altes Gebiet am frühen Morgen */ early?: true; /** durch einen Gang gekommen, von hier */ tunnel?: RegionId };
  run: Pick<RunState, 'time' | 'discovered' | 'cleared' | 'secrets' | 'bossDown'> & { boons: { id: string; rank: number }[]; /** erledigte Ziele des Auftrags, `note` = Merker seiner Art */ quest?: { done: number[]; note?: number; /** Ziele, die nicht mehr am Anfangsort liegen (Bergen) */ moved?: { n: number; x: number; z: number }[]; /** Stand der Abläufe an den Zielen, siehe sim/world/quests/beats */ beats?: number[] } }; loot: RunPlayerLoot;
  hero: { x: number; z: number; f: number; hp: number; energy: number; ult: number; potions: number };
  /** Zustand der Dinge und Tore in Kartenreihenfolge, dazu die einfachen Merker der Regie und der Ereignisse */ world: { things: unknown[]; gates: boolean[]; mem: Record<string, unknown> };
}
export interface HandoverReply { runId: string }

// ---------------------------------------------------------------- Zugang der Oberfläche
export type SocialStatus = /** kein Konto */ 'guest' | 'connecting' | 'online' | 'offline';
export interface SocialApi {
  readonly status: SocialStatus; /** Ohne Verbindung, weil es eine neuere Fassung gibt: Sie lädt sich im Hauptmenü, von selbst geht es hier nicht weiter */ readonly outdated?: boolean; readonly state: SocialState; readonly party: PartyState | null; /** Einladungen an dich, älteste zuerst */ readonly invites: readonly Invite[]; /** Frage „Kommst du mit?“ */ readonly embark: { by: string; name: string; region: RegionId; difficulty: DifficultyId; /** Kennung des Auftrags */ quest?: string; until: number } | null;
  /** Wartetafel des Aufbruchs, solange es eine gibt */ readonly muster?: Muster | null;
  /** andere in deiner Zuflucht */ readonly visitors: readonly Visitor[]; /** wer in Reichweite steht, nächster zuerst; null = niemand */ readonly nearby: Visitor | null; /** Nummer der Instanz, 0 = keine */ readonly instance: number;
  /** letzte Zeilen je Kanal, älteste zuerst; bei `friend` je Freund */ lines(ch: ChatChannel, peer?: string): readonly ChatLine[]; readonly unread: { near: number; party: number; friends: number };
  /** Du wartest auf eine Kampfpause der anderen, oder jemand wartet auf eine bei dir */ readonly waiting: { kind: 'you' | 'others'; names: string[] } | null;
  readonly ping: number; /** auf diesem Gerät stummgeschaltet */ readonly muted: ReadonlySet<string>;
  addFriend(who: { id?: string; name?: string }): void; answerFriend(id: string, yes: boolean): void; cancelRequest(id: string): void; removeFriend(id: string): void; block(id: string, on: boolean): void; mute(id: string, on: boolean): void; report(id: string, reason: ReportReason): void;
  invite(id: string): void; /** Mit `region` endet beim Annehmen die eigene Mission wie beim Abbrechen; gefragt hat vorher die Oberfläche */ answerInvite(id: string, yes: boolean): void; /** Link zum Verschicken, für Leute, die noch keine Freunde sind */ inviteLink(): Promise<string | null>;
  /** Einladungslink einlösen (`?mit=CODE`, `AppApi.invite`); das Ergebnis kommt als Gruppe oder `sorry` */ useLink?(code: string): void; /** Serverzeit jetzt (ms), für `until`; fehlt sie, gilt die Uhr des Geräts */ now?(): number;
  leaveParty(): void; removeMember(id: string): void; answerEmbark(yes: boolean): void; /** Den anderen zeigen, warum die Antwort noch dauert */ embarkBusy?(what: Busy | null): void; /** Auch dafür endet die eigene Mission */ joinRun(v: boolean): void;
  say(ch: ChatChannel, text: string, peer?: string): void; quick(id: QuickId, ch?: 'near' | 'party'): void; markRead(ch: ChatChannel, peer?: string): void; history(peer: string): void;
  on<K extends keyof SocialEvents>(type: K, fn: (e: SocialEvents[K]) => void): () => void;
}
export interface SocialEvents { /** irgendetwas an Freunden, Gruppe, Einladungen, Besuchern */ change: void; line: ChatLine; invite: Invite; sorry: { code: SocialErrorCode; message: string; re: string } }
