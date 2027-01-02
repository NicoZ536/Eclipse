/** Schnittstellen zwischen App, Rendering, Eingabe, UI und Netz. */
import type { ClassId, DifficultyId, EquipSlot, RegionId, CompanionId, WeaponType } from './ids';
import type { FilmCast, FilmId, FilmTone } from './film';
import type { ActionResult, BackupInfo, CharacterSave, MetaAction, ProfileSave, RunSummary, SettingsSave, StorageState } from './meta';
import type { ApiErrorCode, DeviceInfo, LadderRow, SaveBrief, SaveVersion } from './net';
import type { SocialApi, Tint } from './social';
import type { Actor, DialogSpec, FigureLook, GameCommand, Interactable, LevelMap, PanelId, PlayerInput, SimEvent, Tone, WorldState } from './sim';

/** solo: im Browser gerechnet · client: Welt eines Raums, für alle Spieler gleich; host: @deprecated kommt nicht mehr vor */
export type SessionRole = 'solo' | 'host' | 'client';
/** Laufende Welt – lokal simuliert oder vom Spielserver übertragen. Rendering und UI kennen nur diese Sicht. */
export interface GameSession {
  readonly role: SessionRole;
  readonly state: WorldState; readonly map: LevelMap;
  /** Akteur-ID des lokalen Spielers */ readonly localId: number;
  /** 0..1 zwischen vorigem (px/pz/pf) und aktuellem Tick */ readonly alpha: number;
  /** Nur beim Mitspieler: Sekunden, um die der Server dem gezeigten Bild voraus ist, wenn die jetzige Eingabe dort ankommt. Warnflächen füllen sich um so viel früher. */ readonly ahead?: number;
  /** Gebiete, in die es von hier aus weitergehen kann: Die Darstellung baut deren Figuren vor, solange Ruhe herrscht. */ reach?: RegionId[];
  /** Dinge, die der erste Schritt der Welt hinstellen wird, mit ihren künftigen Nummern: Die Darstellung baut sie hinter dem Ladebild. */ readonly soon?: readonly Interactable[];
  /** Andere Spieler in der Zuflucht: nur Bild, nie Teil der Simulation. Eigene, negative IDs. */ readonly visitors?: readonly Actor[];
  update(dt: number, input: PlayerInput): void;
  /** Ereignisse seit dem letzten Aufruf */ drain(): SimEvent[];
  command(c: GameCommand): void;
  dispose(): void;
}

export type ScreenId = 'loading' | 'title' | 'select' | 'create' | 'game' | 'result' | 'film';
export interface LobbyPlayer { name: string; classId: ClassId; level: number; ready: boolean; host: boolean; local: boolean; connected: boolean; /** fester Platz 0–3; bestimmt Farbe und Reihenfolge */ slot?: number; /** Kontoname des Spielers */ account?: string; /** steht in der laufenden Welt; false = wartet auf die Rückkehr der anderen */ inWorld?: boolean; /** Farbsatz: unterscheidet gleiche Klassen */ tint?: Tint }
/** Höchstens vier Spieler je Gruppe und Mission */ export const MAX_PLAYERS = 4;

// ---------------------------------------------------------------- Konto
/** checking: Anmeldung wird geprüft · unavailable: kein Spielserver (Entwicklung, offline) · guest: nicht angemeldet · active: angemeldet · expired: Anmeldung abgelaufen, der lokale Stand bleibt nutzbar */
export type AccountStatus = 'checking' | 'unavailable' | 'guest' | 'active' | 'expired';
/** saved: Server hat alles · pending: lokal gesichert, Übertragung steht aus · sending · offline: Server nicht erreichbar, lokal gesichert · conflict: Entscheidung nötig · blocked: Server lehnt den Stand ab */
export type SyncStatus = 'saved' | 'pending' | 'sending' | 'offline' | 'conflict' | 'blocked';
/** Entscheidung zwischen zwei ganzen Ständen. Der nicht gewählte bleibt als ältere Fassung erhalten. */
export interface SaveChoice {
  /** adopt: Stand dieses Geräts beim Anmelden gefunden · conflict: zwei Geräte haben weitergespielt · transfer: Stand von der bisherigen Seite mitgebracht */ kind: 'adopt' | 'conflict' | 'transfer';
  local: SaveBrief; /** null = im Konto liegt noch nichts */ server: SaveBrief | null;
}
export interface AccountState {
  /** Entwicklerkonto, vom Server bestätigt */ readonly dev?: boolean;
  readonly status: AccountStatus; readonly name: string | null; /** Registrierung offen */ readonly registration: boolean; readonly sync: SyncStatus; /** letzter bestätigter Upload, 0 = nie */ readonly syncedAt: number;
  /** offene Entscheidung; solange sie steht, wird nichts übertragen und nichts überschrieben */ readonly choice: SaveChoice | null;
}
export type AccountResult<T = unknown> = ({ ok: true } & T) | { ok: false; code: ApiErrorCode; /** fertiger Text */ message: string; /** Sekunden */ retryAfter?: number };
export interface AccountApi {
  readonly state: AccountState;
  /** Der Code wird nur hier geliefert und nirgends aufbewahrt */ register(name: string, password: string): Promise<AccountResult<{ recoveryCode: string }>>;
  login(name: string, password: string): Promise<AccountResult>;
  /** Neues Passwort per Wiederherstellungscode; liefert einen neuen Code und meldet alle Geräte ab */ recover(name: string, code: string, password: string): Promise<AccountResult<{ recoveryCode: string }>>;
  /** Überträgt vorher Offenes. Gelingt das nicht, kommt `offline` zurück; mit `force` wird trotzdem abgemeldet, der Stand bleibt auf dem Gerät. */ logout(force?: boolean): Promise<AccountResult>;
  /** Alle anderen Geräte abmelden */ logoutAll(): Promise<AccountResult<{ ended: number }>>;
  changePassword(current: string, next: string): Promise<AccountResult>;
  newRecoveryCode(password: string): Promise<AccountResult<{ recoveryCode: string }>>;
  /** Löscht Konto und Serverstände; der Stand dieses Geräts bleibt als Gaststand */ deleteAccount(password: string): Promise<AccountResult>;
  devices(): Promise<AccountResult<{ devices: DeviceInfo[] }>>;
  /** Abmelden und den Stand dieses Kontos vom Gerät nehmen (fremdes oder geteiltes Gerät). Geht nur, wenn alles übertragen ist. */ forgetDevice?(): Promise<AccountResult>;
  /** Nur bei `expired`: ohne Konto weiterspielen. Der Stand dieses Geräts wird Gaststand und nach dem nächsten Anmelden zur Übernahme angeboten; eine laufende Reise wird vorher abgerechnet. Scheitert das Schreiben, bleibt alles, wie es ist. */ playAsGuest?(): Promise<AccountResult>;
  /** Offene Entscheidung treffen. `later` gibt es nur bei adopt und transfer: Es gilt der Kontostand, der andere bleibt auf dem Gerät. */ choose(pick: 'local' | 'server' | 'later'): Promise<AccountResult>;
  /** Übernahme des Gaststands dieses Geräts erneut anbieten; false = es gibt keinen */ offerLocal(): boolean;
  syncNow(): Promise<AccountResult>;
  /** Bestenliste der Kette des Tages; null = gerade nicht zu haben. Fehlt in Prüfumgebungen */ ladder?(day: string): Promise<LadderRow[] | null>;
  /** Ältere Fassungen auf dem Server */ versions(): Promise<AccountResult<{ versions: SaveVersion[] }>>;
  restoreVersion(rev: number): Promise<AccountResult>;
}

/** Störungen, die der Spieler sehen muss, solange sie bestehen. */
export interface SystemState {
  /** Das Gerät hat dem Spiel das 3D-Bild entzogen (WebGL-Kontextverlust) */ lost: boolean;
  /** In einem anderen Fenster wurde weitergespielt; hier wird bis zur Entscheidung nichts gespeichert */ conflict: boolean;
  /** Der Fortschritt liegt nicht sicher auf dem Gerät: Grund, sonst null */ saveError: string | null;
  /** Unterbrochene Expedition, die beim Laden abgerechnet wurde */ recovered: { hero: string; summary: RunSummary } | null;
}

/** Was gerade lädt. `why`: Die Zuflucht wird nur neu aufgebaut (Ausbau, anderer Begleiter), offene Fenster bleiben. */
export interface LoadView { place: RegionId | 'title' | 'select' | 'create'; why?: 'build' | 'mate'; /** von Hand gebaute Szene in diesem Gebiet */ scene?: 'prolog' }
/** Ladebild über dem ganzen Spiel. Die Oberfläche stellt es, der Ablauf zieht es auf und zu. */
export interface Curtain {
  /** Aufziehen; erfüllt, sobald es wirklich gezeichnet ist und der Hauptfaden blockieren darf */ raise(v: LoadView): Promise<void>;
  /** Das Neue steht im Bild: weich ausblenden, frühestens nach einer kurzen Mindestdauer */ lower(): void;
  /** verdeckt das Spiel; schon mit Beginn des Ausblendens nicht mehr */ readonly up: boolean;
}

/** Einziger Zugang der UI zum Spiel. */
export interface AppApi {
  /** Sichert den Spielstand sofort und wartet darauf */ flush?(): Promise<boolean>;
  readonly screen: ScreenId; readonly profile: ProfileSave; readonly character: CharacterSave | null;
  readonly session: GameSession | null; readonly summary: RunSummary | null; readonly settings: SettingsSave;
  readonly paused: boolean; readonly account: AccountApi; /** Freunde, Gruppe, gemeinsame Zuflucht, Chat */ readonly social: SocialApi;
  /** Setzt die Oberfläche. Ohne Ladebild wechselt die Welt sofort. */ curtain?: Curtain | null;
  /** Code aus dem aufgerufenen Einladungslink (`?mit=CODE`); wird eingelöst, sobald jemand angemeldet ist und einen Wanderer hat */ readonly invite: string | null;
  /** Aufbruch, zu dem die Gruppe gerade gefragt wird; danach geht es von selbst los, zusammen oder allein */ readonly departing?: { readonly region: RegionId; readonly difficulty: DifficultyId; /** Serverzeit (ms), siehe SocialApi.now */ readonly until: number } | null;
  /** Den Aufbruch absagen, zu dem die Gruppe gerade gefragt wird */ cancelDeparture?(): void; /** Sofort los, mit denen, die schon zugesagt haben, sonst allein */ departNow?(): void;
  go(screen: ScreenId): void;
  createCharacter(name: string, classId: ClassId): CharacterSave; selectCharacter(id: string): void; deleteCharacter(id: string): void;
  /** Betritt die eigene Zuflucht mit dem aktiven Charakter; aus einer gemeinsamen Mission heraus verlässt er sie damit */ enterHub(): void;
  /** Allein losspielen: beim ersten Mal Film und erste Mission, sonst ans Feuer */ setOut(): void; /** Anfangsfilm und erste Mission; null = in dieser Umgebung nicht vorgesehen */ readonly prolog: PrologApi | null;
  /** `quest`: gewählter Auftrag (meta/chapters), sonst der erste angebotene */ startExpedition(region: RegionId, difficulty: DifficultyId, quest?: string): ActionResult;
  /** Ziel am Portal gewählt, noch kein Aufbruch */ aim?(region: RegionId, quest?: string): void;
  returnToHub(): void; abandonRun(): void; quitToTitle(): void;
  setCompanion(id: CompanionId): void;
  act(action: MetaAction): ActionResult;
  /** Altar der vier Wege: Klasse wechseln, bezahlen und sofort sichern. Die Figur verwandelt sich danach in der Welt. */ changeClass?(id: ClassId): ActionResult; /** Warum das gerade niemand darf (unterwegs, Aufbruch der Gruppe); leer = geht */ readonly classBlock?: string;
  /** Fund der laufenden Reise anlegen. Allein sofort; im Raum entscheidet der Server, bis dahin zeigt die Figur ihn schon. Danach gehört er dem Charakter, auch nach einer Niederlage. */ wearFind(uid: string, slot?: EquipSlot): Promise<ActionResult>;
  /** Fund, dessen Anlegen gerade läuft */ readonly wearing: string | null;
  updateSettings(fn: (s: SettingsSave) => void, /** nur merken und sichern: für Einträge, an denen weder Bild noch Ton noch Eingabe hängt */ quiet?: boolean): void;
  command(c: GameCommand): void;
  setPaused(v: boolean): void;
  exportSave(): string; importSave(text: string): ActionResult;
  /** Ältere Spielstände auf diesem Gerät; wiederherstellen sichert den laufenden Stand zuvor */ backups(): Promise<BackupInfo[]>; restoreBackup(id: string): Promise<ActionResult>;
  /** Wie sicher der Browser den Stand aufbewahrt */ storage(): StorageState;
  /** Noch nicht gesehene Abrechnungen aus Mehrspielerläufen: `summary` zeigt die vorderste, `left` zählt die weiteren, `next()` hakt sie ab und legt die nächste nach (ohne weitere: zurück zum vorigen Bildschirm) */ readonly moreReceipts?: { readonly left: number; next(): void } | null;
  // Störungen
  readonly system: SystemState; /** Kein zweiter Mensch in dieser Welt: Sie darf anhalten */ readonly alone: boolean;
  /** Sichert und lädt die Seite neu; bei einem Konflikt gilt der Stand des anderen Fensters */ reload(): Promise<void>;
  /** Bei einem Konflikt: Der Stand dieses Fensters gilt, der andere bleibt als Sicherung */ takeOver(): void; /** Meldung über die abgerechnete Expedition gelesen */ dismissRecovered(): void;
  /** Die Oberfläche meldet hier offene Fenster und Gespräche, damit eine neue Fassung nicht dazwischen geladen wird */ uiBusy?: () => boolean;
  /** Was die Oberfläche für eine neue Karte vorzeichnet, in Schritten: Es läuft hinter dem Ladebild */ draft?: ((map: LevelMap) => Generator<void, unknown, void>) | null;
  on<K extends keyof AppEvents>(type: K, fn: (e: AppEvents[K]) => void): () => void;
}
/** Der Anfang des Spiels, siehe docs/ANFANG.md */
export interface PrologApi {
  /** Die erste Mission läuft */ readonly active: boolean; /** Ein Film läuft */ readonly filming: boolean; /** Den Film im Hintergrund vorbauen, sobald feststeht, dass er kommt; `cls`: gerade gewählte Klasse des künftigen Wanderers */ prepare(cls?: ClassId): void; /** Film und Wiederholung sind gerade möglich */ readonly canWatch: boolean;
  /** Mission überspringen: derselbe Lohn, weiter am Feuer */ skip(): void; /** Anfangsfilm noch einmal zeigen */ watch(): void; /** Mission noch einmal spielen, ohne weiteren Lohn */ repeat(): void;
  /** Antwort auf `prologOffer` */ accept(): void; decline(): void;
}
export interface AppEvents {
  /** Der Anfang wurde übersprungen, weil jemand zuerst mit anderen spielte: jetzt nachholen? */ prologOffer: void;
  screen: ScreenId; profile: void; settings: void; /** Konto, Abgleich oder offene Entscheidung verändert */ account: void; session: GameSession | null; paused: boolean; system: SystemState;
  /** alle Simulationsereignisse des Frames */ sim: SimEvent; dialog: DialogSpec; panel: PanelId; toast: { text: string; tone: 'info' | 'good' | 'bad' | 'epic' };
  /** je gerendertem Bild, für HUD */ frame: { dt: number };
}

export interface PerfInfo { fps: number; frameMs: number; tier: 'low' | 'medium' | 'high'; drawCalls: number; triangles: number; pixelRatio: number; memoryMb: number; /** Dichte des Bewuchses, 0..1 */ detail?: number; /** Das Gerät lässt gerade nur 30 Bilder zu (Wärme, Stromsparmodus), weniger Pixel helfen nicht */ held?: boolean }
export type Backdrop = { kind: 'title' } | { kind: 'select'; classId: ClassId; look: FigureLook } | { kind: 'film'; id: FilmId; cast: FilmCast };
/** Rechenzeit eines Bildes nach Teilen, siehe render/trace.ts */
/** Was die Grafikprobe weglässt, siehe render/trial.ts */ export type TrialPart = 'voll' | 'punkte' | 'schatten' | 'leuchthof' | 'figuren' | 'leer';
export interface Laps { add(part: string, ms: number): void; /** Mittel je Bild seit dem letzten Abholen, in ms */ take(): Map<string, number>; /** Das Bild ist fertig und dauerte so viele ms */ close(ms: number): void }
/** Zeichnet ein Bild der Grafikprobe selbst und liefert die gemessenen ms, siehe render/trial.ts. `gl`, `scene` und `figures` sind Dinge von Three.js; `paint` zeichnet einen ganzen Durchgang, `again` = schon einmal in diesem Bild */
export type TrialDraw = (gl: unknown, scene: unknown, figures: readonly unknown[], paint: (again: boolean) => void) => number;
/** Was die Laufprobe am Bild ändert. `pixels` = Faktor je Bildachse, `still` = Taktgeber und Schärferegler bleiben, wie sie gerade sind */
export interface BenchMode { pixels?: number; still?: boolean }
/** Innereien des Renderers, die nur die Laufprobe liest und zurückstellt */ export interface BenchTools { governor: object; pacer: object; meter: { every: number }; /** Vorabdruck des Bodens: `off` = jeder Bildpunkt malt selbst, `missing` = so viele Kacheln fehlen noch */ print?: { off: boolean; readonly missing: number }; /** Zuschneiden der Dinge am Bildrand: `off` = jedes wird ganz gezeichnet */ trim?: { off: boolean } }
/** Zustand der Sekunde für den Leistungsbericht */
export interface PerfState { /** Takt der Anzeige in Hz */ hz: number; /** gezeichnet wird jeder so vielte */ every: number; scale: number; px: number; tier: string; held: boolean; calls: number; tris: number; fight: boolean; place: string; /** Netze, Texturen und Programme auf der Grafikkarte */ stock?: readonly [number, number, number] }
/** Leistungsschreiber (render/trace.ts). Das Messblatt bringt seinen eigenen mit (`probe`) */
export interface PerfLog {
  readonly laps: Laps & { lap(part: string): void; readonly last: string };
  attach(gl: unknown): void; /** Anfang eines Bildes */ begin(): void;
  /** Ende eines Bildes; true = eine Sekunde ist voll, `close` aufrufen */ frame(ms: number, cpu: number, goal: number, why: string, place: string, /** Stand des Schärfereglers */ scale?: number): boolean; close(state: PerfState): void;
  /** Grafikzeit in ms */ measured(ms: number): void; note(text: string): void; text(head: string[]): string;
}
/** Eine Figur beginnt eine Geste (render/figures/anim/stir.ts): was, wo und wie lange. Nur zum Hören. */
export interface StirNote { /** Name des Modells, etwa guardian, lost, npc_talla */ who: string; style: string; kind: 'calm' | 'alert' | 'talk' | 'act'; /** Stelle in der Liste des Stils oder, bei `own`, der Figur selbst */ nr: number; own: boolean; act?: string; x: number; z: number; dur: number }
export interface RenderApi {
  /** Meldet jede beginnende Geste */ onStir?(fn: (note: StirNote) => void): void;
  setLevel(map: LevelMap | null): void;
  /** Gleich entsteht dieser Ort: Dateien, die er sicher braucht, schon holen, während die Karte noch rechnet */ expect?(region: RegionId): void;
  /** Vor dem Aufbau: nachgeladene Programmteile abwarten (render/world.ts) */ prepare?(): Generator<void | 'wait', void, void>;
  /** Wie `setLevel`, in Schritten: Zwischen ihnen darf der Browser arbeiten, gezeichnet wird solange nicht. */ raiseLevel?(map: LevelMap, /** Wer gleich zu sehen ist, dessen Figur entsteht mit */ s?: GameSession): Generator<void | 'wait', void, void>;
  /** Noch läuft der Film davor: das erste Bild dieser fertigen Welt proben, in Schritten, ohne etwas zu zeichnen */ rehearse?(s: GameSession): Generator<void | 'wait', void, void>;
  /** Hintergrund für Menüs, null = Spielwelt */ setBackdrop(b: Backdrop | null): void;
  /** Hinter dem Ladebild vorbauen, was `setBackdrop` gleich verlangt, in Schritten */ raiseBackdrop?(b: Backdrop): Generator<void | 'wait', void, void>;
  /** Baut eine Filmszene im Hintergrund vor */ prepareFilm?(id: FilmId, cast: FilmCast): void;
  frame(session: GameSession | null, dt: number): void;
  handle(ev: SimEvent, session: GameSession): void; /** Aufstieg des Helden in der Welt zeigen */ levelUp?(actorId: number): void;
  applySettings(s: SettingsSave): void;
  resize(): void;
  screenToGround(px: number, py: number): { x: number; z: number };
  worldToScreen(x: number, y: number, z: number): { x: number; y: number; visible: boolean };
  /** Kamera-Gierwinkel (für kamerabezogene Bewegung) */ readonly yaw: number;
  rotateCamera(delta: number): void; zoomCamera(delta: number): void;
  /** Zuschauen nach dem eigenen Tod: Akteur-ID des Mitspielers, dem die Kamera folgt; null = von selbst wählen. Fehlt die Funktion, bietet die Oberfläche kein Wechseln an. */ watch?(actorId: number | null): void;
  readonly perf: PerfInfo;
  /** Held als Standbild auf durchsichtigem Grund, einmal gezeichnet und auf die Figur zugeschnitten (`w`, `h` = Größe davor); `null`, wenn gerade nicht gezeichnet werden kann oder eine neuere Bestellung kam */ still?(classId: ClassId, look: FigureLook, w: number, h: number, /** Farbsatz (data/tints.ts) */ tint?: number): Promise<HTMLCanvasElement | null>;
  /** Plätze der Gruppe: Bodenringe folgen damit demselben Platz wie die Gruppenanzeige */ seats?: () => readonly LobbyPlayer[];
  /** Zielanzeige des eigenen Spielers */ aiming?: () => Aiming | null | undefined;
  /** Irgendein Fenster, Gespräch oder eine Rückfrage ist offen: Die Qualitätsmessung ruht so lange und kurz danach */ calm?(on: boolean): void; /** Die Oberfläche deckt das Bild ganz und undurchsichtig ab: Gezeichnet wird erst wieder, wenn man es sieht */ cover?(on: boolean): void; /** Rechenzeit des ganzen letzten Bildes in ms (Simulation, Oberfläche, Bild) */ load?(ms: number): void;
  /** Bei jedem Weckruf der Anzeige: Schrittweite des nächsten Bildes in Sekunden, 0 = diesen Takt auslassen. Fehlt die Funktion, wird jeder Takt gezeichnet. */ pace?(now: number): number;
  /** Bericht der letzten zehn Minuten als Text: Bildrate, Rechen- und Grafikzeit je Abschnitt. Ohne Namen, Konto oder Spielstand. */ report?(): string;
  /** Nur für das Messblatt: ein Teil des Bildes fehlt, bis `null` kommt; `done` bekommt laufend die gemessene Grafikzeit in ms. Taktgeber und Schärferegler ruhen so lange */ trial?(part: TrialPart | null, done?: (ms: number) => void, draw?: TrialDraw): void;
  /** Nur für das Messblatt (app/messen.ts): Rechenzeit nach Teilen mitschreiben und eigene Zähler in den Bericht geben */ probe?(extra: () => [string, string][], log?: PerfLog): Laps;
  /** Nur für die Laufprobe (render/walk.ts): Bild und Regler verändern, bis `null` kommt. Taktgeber, Schärferegler und Grafikmessung kommen zurück, damit die Probe sie danach genau wiederherstellt */ bench?(mode: BenchMode | null): BenchTools;
  /** Meldet, wenn das Gerät das 3D-Bild entzieht (true) und zurückgibt (false) */ onLost?(fn: (lost: boolean) => void): void;
}
/** Wohin der Daumen gerade zielt. `cancel`: Loslassen löst hier nichts aus (Knopfmitte oder am Ort nicht erlaubt) */
export interface Aiming { ability: string; x: number; z: number; cancel: boolean; /** Weltrichtung und Abstand vom Helden */ dir: number; far: number; /** erfasster Gegner oder Verbündeter, 0 = keiner */ target: number }
export type UiAction = 'inventory' | 'character' | 'map' | 'menu' | 'friends' | 'chat' | 'quickchat' | 'interact';
export interface InputApi {
  /** Eingabe für diesen Frame, in Weltkoordinaten */ sample(session: GameSession, render: RenderApi): PlayerInput;
  readonly touch: boolean;
  /** UI-Aktionen (Inventar, Karte, Menü …). `down` ist nur bei gehaltenen (`quickchat`) auch einmal false. `interact` meldet sich zusätzlich zur Spielsteuerung. */ onAction(fn: (a: UiAction, down?: boolean) => void): void;
  /** Spielsteuerung sperren, solange ein Menü offen ist */ setEnabled(v: boolean): void;
  applySettings(s: SettingsSave): void;
  /** zuletzt benutztes Eingabegerät */ readonly device?: 'mouse' | 'touch' | 'gamepad';
  /** aktuelles Ziel des Zielsystems, 0 = keines */ readonly targetId?: number; /** Ziel vom Spieler festgelegt */ readonly targetLocked?: boolean;
  /** laufendes Zielen durch Ziehen (Touch), für die Zielanzeige am Boden; dasselbe Objekt in jedem Bild */ readonly aiming?: Aiming | null;
  /** ein kurzer Druck auf „Benutzen“, ausgelöst von der Oberfläche */ useOnce?(): void;
  /** nächste Taste für die freie Belegung abfangen; null = abgebrochen */ captureKey?(fn: (code: string | null) => void): void;
  /** Belegung der eigenen Figur; nötig, wo der übertragene Akteur kein `setup` trägt (Koop-Gast) */ setKit?(kit: { abilities: [string, string, string, string]; ultimate: string; special: string | null; weapon?: WeaponType } | null): void;
}
/** Klänge der Oberfläche. Die kurzen Namen sind allgemein, die langen gehören zu genau einem Anlass. */
export type UiSound = Parameters<AudioApi['ui']>[0];
/** Audio reagiert ausschließlich auf Ereignisse und Zustand. */
export interface AudioApi { unlock(): void; handle(ev: SimEvent, session: GameSession): void; update(session: GameSession | null, screen: ScreenId, dt: number): void; ui(sound: 'click' | 'hover' | 'open' | 'close' | 'equip' | 'error' | 'success' | 'levelup' | 'forge' | 'trade'
  | 'ui_tab' | 'ui_toggle_on' | 'ui_toggle_off' | 'ui_slide' | 'ui_map_open' | 'ui_map_close' | 'ui_open_smithy' | 'ui_open_archive' | 'ui_open_sanctuary' | 'ui_open_market' | 'ui_open_training' | 'ui_open_portal' | 'ui_attribute' | 'ui_ability_learn' | 'ui_vow' | 'ui_enhance' | 'ui_reforge' | 'ui_craft' | 'ui_salvage' | 'ui_coin_pay' | 'ui_potion_slot' | 'ui_dialog_next' | 'ui_join' | 'ui_leave' | 'ui_ready' | 'ui_embark' | 'build_up'
  | 'ui_bag_open' | 'ui_bag_close' | 'ui_pick' | 'ui_wear_blade' | 'ui_wear_shaft' | 'ui_wear_plate' | 'ui_wear_soft' | 'ui_wear_trinket' | 'ui_wear_all' | 'ui_unwear' | 'ui_lock' | 'ui_unlock'
  | 'ui_forge_full' | 'ui_forge_rare' | 'ui_forge_epic' | 'ui_forge_legend' | 'ui_forge_melt' | 'ui_pot_in' | 'ui_pot_out' | 'ui_map_zoom' | 'ui_map_slip' | 'ui_travel'
  | 'ui_invite' | 'ui_message' | 'ui_quick' | 'ui_friend' | 'ui_goal' | 'ui_chapter', /** 0..1, hebt die Tonhöhe: Stellung eines Reglers, Punkt einer Reihe */ value?: number): void; applySettings(s: SettingsSave): void;
  /** Oberfläche über dem Spiel: `dim` legt Welt und Musik zurück, `rests` heißt, die Welt steht still. */ focus?(dim: 'window' | 'pause' | null, rests: boolean): void;
  /** Eine Welt lädt: Die laufende Musik holt so lange nur ihren nötigen Vorrat, der Rest der Leitung gehört der Welt */ lend?(on: boolean): void;
  /** Das nächste Gebiet steht fest: Sein erster Kampf lädt ab jetzt zuerst. */ prepare?(region: RegionId): void;
  /** Diese Karte entsteht gerade hinter dem Ladebild: Nachhall ihrer Räume vorbereiten */ surround?(map: LevelMap): void;
  /** Begrüßung ohne Gespräch: ein kurzer Laut von `who` in der Stimmung der Zeile. */ greet?(who: string, tone: Tone, text: string): void;
  /** Tonspur für Filmszenen */ film?(): FilmTone;
  /** Eine Figur beginnt eine Geste */ stir?(note: StirNote): void;
  /** Dieser Welt fehlen noch Klänge für den ersten Kampf, und sie kommen voran */ settling?(session: GameSession): boolean }
