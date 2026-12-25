/**
 * Was die Räume von Konten, Spielständen und Datenbank brauchen. Der Dienst erfüllt das über seinen Helfer, Tests über tests/rooms.memory.ts.
 * Alle Aufrufe sind Aufträge mit Antwort; keiner darf den Hauptfaden länger als einen Wimpernschlag aufhalten.
 */
import type { BuildingId, CompanionId, DifficultyId, EquipSlot, RegionId } from '../../src/contracts/ids';
import { FREE, onGrade } from '../../src/meta/chapters';
import { EARLY } from '../../src/meta/early';
import type { ItemInstance } from '../../src/contracts/meta';
import type { RunReceipt, RunResult } from '../../src/contracts/net';
import type { NavBase } from '../../src/sim/ai/nav';
import type { Terrain } from '../../src/sim/world/rescue';
import type { LevelMap, MapSpec, QuestSpec, PlayerSetup } from '../../src/contracts/sim';

export interface RoomAccount { /** Kennung, unter der der Dienst das Konto führt */ id: string; /** Kennung, die der Browser kennt */ publicId?: string; name: string; /** Kennung der Anmeldung (Gerät), damit Abmelden nur dieses Gerät trennt */ session: string; /** Anschluss, von dem die Verbindung kommt; nur im Speicher, nie abgelegt */ from?: string }
/** Charakter samt dem, was er in einen Raum mitbringt; vollständig aus dem gespeicherten Stand gerechnet */
export interface Hero {
  characterId: string; /** Fassung, aus der gerechnet wurde */ rev: number; setup: PlayerSetup;
  /** Fingerabdrücke seiner Gegenstände: getragene und alle. In einer Expedition darf er nur tragen, was er mitbrachte oder dort fand. */ gear: { worn: string[]; all: string[] };
  /** Funde offener Läufe, die laut Laufeintrag schon angelegt sind; fehlt, wenn nicht nachgesehen wurde */ claims?: string[];
  /** gilt, solange dieser Spieler den Raum leitet */ base: { buildings: Record<BuildingId, number>; /** Darf er dorthin aufbrechen? */ regions: RegionId[]; difficulties: DifficultyId[]; /** alte Gebiete, die er am frühen Morgen betreten darf */ early?: RegionId[]; /** offene Aufträge je Gebiet mit Kapitel; fehlt in Räumen aus älteren Fassungen */ quests?: Partial<Record<RegionId, QuestSpec[]>> };
}
export interface RunStart { runId: string; region: RegionId; difficulty: DifficultyId; seed: number; startedAt: number; players: { accountId: string; characterId: string }[] }
/** angelegt, mit dem neuen Stand · stale: Der gespeicherte Stand hat eine andere Fassung · error: geht nicht, Text für den Spieler */
export type Worn = { hero: Hero } | { stale: true } | { error: string };
/** Karte, dazu Wegenetz und Begehbarkeit fertig gerechnet: Ohne sie baut der erste Schritt der Welt beides im Hauptfaden (je 50 bis 100 ms), und alle Räume warten. */
export interface PreparedMap { map: LevelMap; nav?: NavBase; land?: Terrain }

export interface RoomBackend {
  /** `buildSetup` aus dem gespeicherten Stand, mindestens Fassung `rev`. no_save: noch nichts gespeichert; no_character: diesen Charakter gibt es dort nicht. */
  hero(accountId: string, characterId: string, rev?: number): Promise<Hero | 'no_save' | 'no_character'>;
  /** Karte erzeugen, möglichst außerhalb des Hauptfadens (75 bis 350 ms) */ map(spec: MapSpec): Promise<PreparedMap>;
  /** Lauf mit offenem Eintrag je Spieler anlegen; erst danach beginnt er */ openRun(run: RunStart): Promise<void>;
  /** Wie `openRun`, für eine allein begonnene Mission: Die bisherige Beute wird in derselben Transaktion erster Zwischenstand. Wirft, wenn `openRun` laut Stand schon abgerechnet oder schon einmal übergeben ist. */
  adoptRun(run: RunStart, from: { accountId: string; openRun: string; result: RunResult }): Promise<{ /** jetzige Fassung des Stands */ rev: number }>;
  /** Gehört dieser Lauf dem Server, offen oder abgerechnet? */ knownRun(runId: string, accountId: string): Promise<boolean>;
  /** Dieser Spieler ging, bevor der Lauf begann: Eintrag ohne Abrechnung entfernen */ cancelRun(runId: string, accountId: string): Promise<void>;
  /** Zwischenstand gegen Absturz: Wird beim nächsten Start als „getrennt“ verbucht, falls der Lauf offen blieb. */ checkpoint(runId: string, results: { accountId: string; result: RunResult }[]): Promise<void>;
  /** Legt einen Fund des offenen Laufs an, in einer Transaktion mit dem Vermerk, dass er vergeben ist. Dass es ihn gibt, hat der Raum geprüft. `result`: Laufdaten als Zwischenstand. */
  wear(runId: string, accountId: string, w: { item: ItemInstance; slot?: EquipSlot; rev: number }, result: RunResult): Promise<Worn>;
  /** Verbucht einen Spieler in einer Transaktion. Ein zweiter Aufruf liefert dieselbe Quittung. null: Geht gerade nicht, der Eintrag bleibt offen. */
  bookRun(runId: string, accountId: string, result: RunResult): Promise<RunReceipt | null>;
}
/** Der gewünschte Auftrag, sonst der erste des Kapitels, das hier spielt: Ein Rückweg für ein späteres Kapitel gilt nur, wenn man ihn wählt. */
export const taskOf = (open: readonly QuestSpec[], id: string | undefined): QuestSpec | undefined => (id === FREE || id === EARLY ? undefined : open.find((q) => q.id === id) ?? open.find((q) => !q.chapter));
/** Aufträge, die für diesen Charakter dort anstehen; höhere Grade sind freie Expeditionen */
/** Er will dorthin am frühen Morgen und darf es auch */
export const atDawn = (hero: Hero | null | undefined, region: RegionId, quest?: string): boolean => quest === EARLY && !!hero?.base.early?.includes(region);
export const tasks = (hero: Hero | null | undefined, region: RegionId, difficulty: DifficultyId): QuestSpec[] => onGrade(hero?.base.quests?.[region] ?? [], difficulty);
