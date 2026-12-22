/** Schnittstellen zwischen App, Rendering, Eingabe, UI und Netz. */
import type { ClassId, DifficultyId, RegionId, CompanionId, WeaponType } from './ids';
import type { ActionResult, BackupInfo, CharacterSave, MetaAction, ProfileSave, RunSummary, SettingsSave } from './meta';
import type { DialogSpec, FigureLook, GameCommand, LevelMap, PanelId, PlayerInput, SimEvent, WorldState } from './sim';

export type SessionRole = 'solo' | 'host' | 'client';
/** Laufende Welt – lokal simuliert oder vom Host repliziert. Rendering und UI kennen nur diese Sicht. */
export interface GameSession {
  readonly role: SessionRole;
  readonly state: WorldState; readonly map: LevelMap;
  /** Akteur-ID des lokalen Spielers */ readonly localId: number;
  /** 0..1 zwischen vorigem (px/pz/pf) und aktuellem Tick */ readonly alpha: number;
  update(dt: number, input: PlayerInput): void;
  /** Ereignisse seit dem letzten Aufruf */ drain(): SimEvent[];
  command(c: GameCommand): void;
  dispose(): void;
}

export type ScreenId = 'loading' | 'title' | 'select' | 'create' | 'lobby' | 'game' | 'result';
export type NetStatus = 'offline' | 'opening' | 'waiting' | 'connecting' | 'connected' | 'reconnecting' | 'failed';
export interface LobbyPlayer { name: string; classId: ClassId; level: number; ready: boolean; host: boolean; local: boolean; connected: boolean }
export interface LobbyState {
  status: NetStatus; role: 'host' | 'client' | null; /** Einladungscode */ code: string; link: string; error: string | null; ping: number; players: LobbyPlayer[];
  /** Verbindung ohne Server: Kopiertexte zum Austausch */ manual: { offer: string; answer: string } | null;
}

/** Störungen, die der Spieler sehen muss, solange sie bestehen. */
export interface SystemState {
  /** Das Gerät hat dem Spiel das 3D-Bild entzogen (WebGL-Kontextverlust) */ lost: boolean;
  /** In einem anderen Fenster wurde weitergespielt; hier wird bis zur Entscheidung nichts gespeichert */ conflict: boolean;
  /** Der Fortschritt liegt nicht sicher auf dem Gerät: Grund, sonst null */ saveError: string | null;
  /** Unterbrochene Expedition, die beim Laden abgerechnet wurde */ recovered: { hero: string; summary: RunSummary } | null;
}

/** Einziger Zugang der UI zum Spiel. */
export interface AppApi {
  readonly screen: ScreenId; readonly profile: ProfileSave; readonly character: CharacterSave | null;
  readonly session: GameSession | null; readonly lobby: LobbyState; readonly summary: RunSummary | null; readonly settings: SettingsSave;
  readonly paused: boolean;
  /** Einladungscode aus dem aufgerufenen Link; joinCoop() löscht ihn */ readonly invite: string | null;
  go(screen: ScreenId): void;
  createCharacter(name: string, classId: ClassId): CharacterSave; selectCharacter(id: string): void; deleteCharacter(id: string): void;
  /** Betritt die Heimatbasis mit dem aktiven Charakter (solo oder als Host) */ enterHub(): void;
  startExpedition(region: RegionId, difficulty: DifficultyId): ActionResult;
  returnToHub(): void; abandonRun(): void; quitToTitle(): void;
  setCompanion(id: CompanionId): void;
  act(action: MetaAction): ActionResult;
  updateSettings(fn: (s: SettingsSave) => void): void;
  command(c: GameCommand): void;
  setPaused(v: boolean): void;
  exportSave(): string; importSave(text: string): ActionResult;
  /** Ältere Spielstände auf diesem Gerät; wiederherstellen sichert den laufenden Stand zuvor */ backups(): Promise<BackupInfo[]>; restoreBackup(id: string): Promise<ActionResult>;
  // Koop
  hostCoop(): void; joinCoop(code: string): void; hostManual(): void; joinManual(offer: string): void; acceptManual(answer: string): void;
  setReady(v: boolean): void; leaveCoop(): void;
  // Störungen
  readonly system: SystemState; /** Kein zweiter Mensch in dieser Welt: Sie darf anhalten */ readonly alone: boolean;
  /** Sichert und lädt die Seite neu; bei einem Konflikt gilt der Stand des anderen Fensters */ reload(): Promise<void>;
  /** Bei einem Konflikt: Der Stand dieses Fensters gilt, der andere bleibt als Sicherung */ takeOver(): void; /** Meldung über die abgerechnete Expedition gelesen */ dismissRecovered(): void;
  /** Die Oberfläche meldet hier offene Fenster und Gespräche, damit eine neue Fassung nicht dazwischen geladen wird */ uiBusy?: () => boolean;
  on<K extends keyof AppEvents>(type: K, fn: (e: AppEvents[K]) => void): () => void;
}
export interface AppEvents {
  screen: ScreenId; profile: void; settings: void; lobby: void; session: GameSession | null; paused: boolean; system: SystemState;
  /** alle Simulationsereignisse des Frames */ sim: SimEvent; dialog: DialogSpec; panel: PanelId; toast: { text: string; tone: 'info' | 'good' | 'bad' | 'epic' };
  /** je gerendertem Bild, für HUD */ frame: { dt: number };
}

export interface PerfInfo { fps: number; frameMs: number; tier: 'low' | 'medium' | 'high'; drawCalls: number; triangles: number; pixelRatio: number; memoryMb: number }
export type Backdrop = { kind: 'title' } | { kind: 'select'; classId: ClassId; look: FigureLook };
export interface RenderApi {
  setLevel(map: LevelMap | null): void;
  /** Hintergrund für Menüs, null = Spielwelt */ setBackdrop(b: Backdrop | null): void;
  frame(session: GameSession | null, dt: number): void;
  handle(ev: SimEvent, session: GameSession): void;
  applySettings(s: SettingsSave): void;
  resize(): void;
  screenToGround(px: number, py: number): { x: number; z: number };
  worldToScreen(x: number, y: number, z: number): { x: number; y: number; visible: boolean };
  /** Kamera-Gierwinkel (für kamerabezogene Bewegung) */ readonly yaw: number;
  rotateCamera(delta: number): void; zoomCamera(delta: number): void;
  readonly perf: PerfInfo;
  /** Meldet, wenn das Gerät das 3D-Bild entzieht (true) und zurückgibt (false) */ onLost?(fn: (lost: boolean) => void): void;
}
export interface InputApi {
  /** Eingabe für diesen Frame, in Weltkoordinaten */ sample(session: GameSession, render: RenderApi): PlayerInput;
  readonly touch: boolean;
  /** UI-Aktionen (Inventar, Karte, Menü …) */ onAction(fn: (a: 'inventory' | 'character' | 'map' | 'menu') => void): void;
  /** Spielsteuerung sperren, solange ein Menü offen ist */ setEnabled(v: boolean): void;
  applySettings(s: SettingsSave): void;
  /** zuletzt benutztes Eingabegerät */ readonly device?: 'mouse' | 'touch' | 'gamepad';
  /** aktuelles Ziel des Zielsystems, 0 = keines */ readonly targetId?: number; /** Ziel vom Spieler festgelegt */ readonly targetLocked?: boolean;
  /** laufendes Zielen mit einer Fähigkeit (Touch-Ziehen), für die Zielanzeige */ readonly aiming?: { ability: string; x: number; z: number; cancel: boolean } | null;
  /** nächste Taste für die freie Belegung abfangen; null = abgebrochen */ captureKey?(fn: (code: string | null) => void): void;
  /** Belegung der eigenen Figur; nötig, wo der übertragene Akteur kein `setup` trägt (Koop-Gast) */ setKit?(kit: { abilities: [string, string, string, string]; ultimate: string; special: string | null; weapon?: WeaponType } | null): void;
}
/** Audio reagiert ausschließlich auf Ereignisse und Zustand. */
export interface AudioApi { unlock(): void; handle(ev: SimEvent, session: GameSession): void; update(session: GameSession | null, screen: ScreenId, dt: number): void; ui(sound: 'click' | 'hover' | 'open' | 'close' | 'equip' | 'error' | 'success' | 'levelup'): void; applySettings(s: SettingsSave): void }
