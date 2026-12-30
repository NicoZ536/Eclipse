/** Dauerhafte Daten: Spielstand, Gegenstände, Fortschritt, Einstellungen. */
import type { BuildingId, ChapterId, ClassId, CompanionId, DifficultyId, Element, EquipSlot, HuntPick, Rarity, RegionId, ResourceId, WeaponType } from './ids';
import type { EffectRef, RunPlayerLoot, RunState, BurdenId } from './sim';

export type AttributeId = 'strength' | 'dexterity' | 'intelligence' | 'vitality';
export const ATTRIBUTE_IDS: AttributeId[] = ['strength', 'dexterity', 'intelligence', 'vitality'];
export const ATTRIBUTE_NAME: Record<AttributeId, string> = { strength: 'Stärke', dexterity: 'Geschicklichkeit', intelligence: 'Intelligenz', vitality: 'Vitalität' };

export type AffixStat =
  | AttributeId | 'critChance' | 'critDamage' | 'attackSpeed' | 'moveSpeed' | 'armor' | 'cdr' | 'hpRegen' | 'maxHp' | 'maxEnergy'
  | 'energyRegen' | 'healPower' | 'lifesteal' | 'resist' | 'power' | `elem_${Element}`;

export type ItemSlotType = Exclude<EquipSlot, 'ring1' | 'ring2'> | 'ring';

export interface ItemInstance {
  uid: string; /** Basisgegenstand aus data/items */ baseId: string; name: string; slot: ItemSlotType; rarity: Rarity;
  itemLevel: number;
  /** nur Waffen/Nebenhand */ weapon?: WeaponType; /** null = alle Klassen */ classId: ClassId | null;
  /** Grundwerte des Gegenstandstyps */ base: { stat: AffixStat; value: number }[];
  affixes: { stat: AffixStat; value: number }[];
  /** legendärer/mythischer Effekt */ legendary: EffectRef | null;
  /** Schmiedestufe 0..10 */ upgrade: number;
  locked: boolean; isNew: boolean;
  /** Zugehörigkeit zu einem Set aus data/legendaries */ setId?: string;
  /** Prägungen (data/traits): besondere Eigenschaften nach Seltenheit; fehlt bei Gewöhnlichem und bei Stücken, die seit ihrer Einführung nicht geladen wurden */ traits?: EffectRef[];
  /** Anzahl neu gewürfelter Affixe (verteuert weitere) */ rerolls?: number;
  /** Gabe vom Altar der vier Wege: Verkauf und Zerlegen bringen nichts */ gift?: true;
}
/** Was der Altar der vier Wege für eine Klasse aufhebt, die der Charakter gerade nicht spielt (src/meta/paths.ts) */
export interface PathSave {
  attributes: Record<AttributeId, number>; /** Talent-ID -> Rang */ talents: Record<string, number>;
  /** Werkzeuge gehören allen Klassen und stehen darum nicht hier */ abilities: [string, string, string, string]; ultimate: string;
  /** zuletzt getragen: Platz -> Kennung des Gegenstands. Das Stück selbst liegt im Gepäck oder ist weiter angelegt */ worn: Partial<Record<EquipSlot, string>>;
}

export interface CharacterSave {
  id: string; name: string; classId: ClassId; createdAt: number; playTime: number;
  level: number; xp: number;
  /** Fassung der Erfahrungskurve, in der `xp` zählt (data/pace); fehlt bei Ständen von vor Fassung 2 */ xpCurve?: number;
  attributes: Record<AttributeId, number>; attributePoints: number;
  /** Talent-ID -> Rang */ talents: Record<string, number>; talentPoints: number;
  /** freigeschaltete Fähigkeiten */ unlockedAbilities: string[];
  loadout: { abilities: [string, string, string, string]; ultimate: string; special: string | null };
  equipment: Partial<Record<EquipSlot, ItemInstance>>;
  inventory: ItemInstance[];
  tint: string;
  stats: { kills: number; bosses: number; runs: number; victories: number; deaths: number };
  /** Funde seit dem letzten legendären Gegenstand (Pechschutz) */ pity?: number;
  /** Welt, in der er lebt; fehlt = die erste, die sich alle Charaktere aus älteren Ständen teilen (src/meta/worlds.ts) */ world?: string; /** zuletzt gespielt; fehlt = vor Einführung der Angabe */ playedAt?: number;
  /** Gemerkte andere Klassen; fehlt = noch nie am Altar gewechselt */ paths?: Partial<Record<ClassId, PathSave>>;
}

export interface HubSave {
  buildings: Record<BuildingId, number>;
  /** Dauerhafte Heiligtum-Verbesserungen: ID -> Rang */ sanctuary: Record<string, number>;
  /** Aktuelles Händlerangebot */ market: { seed: number; /** Charakter, für den `items` gilt */ owner?: string; /** Angebote weiterer Charaktere, sobald sie dort gekauft haben */ others?: Record<string, { item: ItemInstance; price: number; sold: boolean }[]>; items: { item: ItemInstance; price: number; sold: boolean }[] };
}

export interface StorySave {
  /** gesetzte Ereignis-Flags */ flags: Record<string, number>;
  /** gefundene Aufzeichnungen */ lore: string[];
  /** besiegte Bosse je höchster Schwierigkeit */ bosses: Record<string, DifficultyId>;
  unlockedRegions: RegionId[]; unlockedDifficulties: DifficultyId[];
  /** gelöste Ziele/Erfolge */ goals: string[];
  /** Wahl am Jagdbrett; fehlt = nichts angenommen */ board?: { hunt?: HuntPick; job?: string };
  /** Stand der Kapitel. Nur über src/meta/chapters.ts lesen und schreiben */   chapters?: Partial<Record<ChapterId, ChapterSave>>;
  /** Die Kette hinauf; fehlt = noch nie hinaufgestiegen */ climb?: ClimbSave;
  /** Werte, die sich Blaupausen des Inhaltspakets merken. Unbekannte bleiben liegen, wenn eine Fassung sie nicht kennt. */ own?: Record<string, string | number | boolean>;
}
/** Stand der Kette. Nur über src/meta/climb.ts ändern */
export interface ClimbSave { /** höchster Aufstieg */ best: number; /** Tag der letzten Kette des Tages, ihre beste Höhe und die Zahl der ausgezahlten Lohnstufen */ day?: string; top?: number; paid?: number; /** meiste Lasten, mit denen man heimgekehrt ist */ load?: number }
/** Fortschritt in einem Kapitel; ein besiegter Boss (`bosses`) schließt es ab. */
export interface ChapterSave {
  /** laufende Etappe ab 0; gleich der Zahl der Etappen: Der Weg zum Boss ist offen */ stage: number;
  /** freie Aufträge, die in dieser Etappe erfüllt sind */ free: number;
  /** erledigte Teile des laufenden Schritts der Geschichte */ have: number;
  /** Niederlagen in Folge am laufenden Schritt */ fails: number;
  /** erfüllte Aufträge dieses Kapitels; bestimmt, was als Nächstes zur Wahl steht */ n: number;
  /** zuletzt gespielte Aufträge samt Kartenausschnitt, der jüngste am Ende */ log: { id: string; site: string; /** nicht geschafft: darf wiederkommen */ lost?: true }[];
  /** So viele freie Aufträge verlangt die laufende Etappe seit ihrem ersten; fehlt bei älteren Ständen (data/pace, QUESTS_BEFORE) */ need?: number;
  /** Der Wunsch des Bewohners ist erfüllt */ wish?: true;
  /** Nur bei Ständen aus der Zeit vor den Kapiteln: Level des stärksten Helden dieser Welt. Aufträge liegen höchstens eins darüber. */ near?: number;
  /** So viele Etappen hat ein Stand aus der Zeit vor den Kapiteln übersprungen: Niemand im Hof redet davon, als wären sie gespielt. */ skip?: number;
  /** Kapitel mit freier Reihenfolge: Kennungen der geschafften Schritte */ steps?: string[]; /** … und die erfüllten freien Aufträge: Dort kommt keiner zweimal, solange es neue gibt */ won?: string[]; /** Schritt, zu dem `have` und `fails` gehören */ at?: string;
}

export type QualityChoice = 'auto' | 'low' | 'medium' | 'high';
export type TargetMode = 'smart' | 'nearest' | 'facing' | 'weakest' | 'manual';
export type ActionId =
  | 'up' | 'down' | 'left' | 'right' | 'attack' | 'heavy' | 'guard' | 'dodge' | 'sprint' | 'ability1' | 'ability2' | 'ability3' | 'ability4'
  | 'ultimate' | 'interact' | 'potion' | 'special' | 'inventory' | 'character' | 'map' | 'menu' | 'lockTarget' | 'ping'
  | /** Fenster „Freunde“ */ 'friends' | /** Unterhaltung öffnen */ 'chat' | /** Schnellchat, solange gehalten */ 'quickchat';
export type AudioOutput = 'speaker' | 'headphones';
export interface SettingsSave {
  quality: QualityChoice; showFps: boolean; /** Bilder je Sekunde: ohne Angabe wie 'auto' (Telefone wählen je Karte nach ihrer Reserve), höchstens 60 oder immer so viele, wie die Anzeige hergibt */ frameRate?: 'auto' | '60' | 'max';
  volume: { master: number; music: number; sfx: number; voice: number; /** Umgebung; ohne Angabe 0,7 */ ambience?: number }; muted: boolean;
  /** Aktion -> KeyboardEvent.code oder 'Mouse0'..'Mouse4' */ keys: Record<ActionId, string>;
  /** Stand der Standardbelegung, aus dem `keys` stammt; fehlt = vor dem Tausch von Blocken und schwerem Angriff */ keySet?: number;
  targetMode: TargetMode; autoAim: boolean;
  shake: number; damageNumbers: boolean; cameraZoom: number; cameraYaw: number;
  touch: { scale: number; opacity: number; mirrored: boolean; floatingStick: boolean; /** Halten der Angriffstaste: schwerer Angriff oder Dauerangriff */ attackHold?: 'heavy' | 'repeat'; /** Angriffstaste: ziehen zielt, loslassen greift an (Standard) oder wie früher sofort beim Auflegen */ attackAim?: 'drag' | 'classic'; /** Verschiebung der Tastengruppe vom Rand in px */ offsetX?: number; offsetY?: number };
  reducedMotion: boolean; /** Untertitel in Filmszenen; fehlt = an */ subtitles?: boolean;
  companion: CompanionId;
  /** @deprecated entfällt mit dem Spielserver; bleibt in alten Ständen erhalten */ signalingUrl: string;
  /** Wo der Ton herauskommt; ohne Angabe nach Gerät: Touch = Lautsprecher */ audioOutput?: AudioOutput; /** Dichte der Klänge im Getümmel; Eigenes und Gefahr klingen immer */ soundDensity?: 'full' | 'calm';
  /** Größe der Oberfläche, 1 = normal */ uiScale?: number; highContrast?: boolean;
  /** Umschalten statt Halten */ toggleGuard?: boolean; toggleSprint?: boolean;
  /** Einführungshinweise anzeigen; bereits gesehene Hinweise */ hints?: boolean; seenHints?: string[]; /** Nummer der neuesten gelesenen Patchnotes; fehlt = Stand von davor */ notesSeen?: number;
  /** Andere Spieler in der Zuflucht zeigen; ohne Angabe ja */ showOthers?: boolean; /** Nachrichten anderer anzeigen und selbst schreiben; ohne Angabe ja */ chat?: boolean;
}

/**
 * Zwischenstand einer laufenden Expedition: alles, was `applyRunResult` liest. Er gehört genau zu dem Spielstand, in dem er liegt;
 * beim nächsten Laden wird er dort einmal abgerechnet und verschwindet. Nur für Läufe auf diesem Gerät; in Räumen rechnet der Spielserver ab.
 */
export interface OpenRun extends Pick<RunState, 'regionId' | 'difficulty' | 'seed' | 'time' | 'cleared' | 'secrets' | 'bossDown' | 'quest' | 'climb' | 'hunted'> {
  /** Lauf-ID */ id: string; characterId: string; savedAt: number; phase: 'active' | 'victory' | 'failed'; loot: RunPlayerLoot; /** Ticket, mit dem dieser Lauf an den Server überging; kennt der es, rechnet er ab */ handed?: string; /** Früherer Lauf mit `handed`, dessen Ausgang noch niemand erfragen konnte. Höchstens einer: Solange er offen ist, wird nichts Neues übergeben. */ earlier?: OpenRun;
}

/** Höchste Formatfassung, die dieses Spiel lesen kann: 3 = Einzelstücke und Sets mit Fundort (seit Fassung 35) */ export const SAVE_VERSION = 3;
/** Format mit mehreren Welten */ export const WORLDS_SAVE = 2;
/** Format mit einer einzigen Welt. Stände bekommen immer die niedrigste passende Fassung: Alte Fenster und die vorige Fassung des Dienstes können sie dann weiter lesen. */ export const PLAIN_SAVE = 1;
/** Was ein Spiel ausmacht, außer seinen Charakteren */
export interface WorldSave { resources: Record<ResourceId, number>; hub: HubSave; story: StorySave }
export interface ProfileSave {
  version: number; createdAt: number; updatedAt: number;
  characters: CharacterSave[]; activeCharacter: string | null;
  /** Ressourcen, Basis und Geschichte der offenen Welt: der des aktiven Charakters. Gewechselt wird nur über `activate` (src/meta/worlds.ts) */
  resources: Record<ResourceId, number>;
  hub: HubSave; story: StorySave; /** Einstellungen gelten für alle Welten */ settings: SettingsSave;
  /** Kennung der offenen Welt; fehlt = die erste */ world?: string; /** die übrigen Welten; fehlt = es gibt nur eine */ worlds?: Record<string, WorldSave>;
  /** Ruheplatz für Inhalt, den die laufende Fassung nicht kennt; Aufbau in src/meta/saving/rest.ts */ resting?: object;
  /** nicht abgerechnete Expedition */ openRun?: OpenRun; /** ID der zuletzt abgerechneten */ lastRun?: string;
}

export interface ActionResult { ok: boolean; message?: string }
/** Eine Spielstand-Aktion verändert Profil/Charakter direkt; die App speichert danach und aktualisiert die Simulation. */
export type MetaAction = (profile: ProfileSave, character: CharacterSave) => ActionResult;

export interface RunSummary {
  victory: boolean; regionId: RegionId; difficulty: DifficultyId; time: number; kills: number; damage: number; secrets: number;
  xpGained: number; levelsGained: number;
  kept: Partial<Record<ResourceId, number>>; lost: Partial<Record<ResourceId, number>>;
  itemsKept: ItemInstance[]; itemsLost: number;
  /** fertige Anzeigetexte: Regionen, Schwierigkeitsgrade, Erlernbares, Ziele (Aufstiege: levelsGained) */ unlocked: string[];
  /** Heimgekehrt mit dem Kettenglied, der Boss des Gebiets blieb stehen */ hunted?: boolean;
  /** Lauf endete ohne eigenes Zutun (Verbindung zum Spielserver verloren): keine Niederlage */ disconnected?: boolean;
  /** wegen vollem Gepäck automatisch zerlegte Funde */ autoSalvaged?: number;
  /** schon in der Reise angelegte Funde; immer behalten, nicht in itemsKept */ itemsWorn?: ItemInstance[]; /** zurückgebliebene Funde; nur in Abrechnungen aus älteren Fassungen */ itemsGone?: ItemInstance[];
  /** zerlegte Funde und ihr Ertrag */ salvagedItems?: ItemInstance[]; salvageGain?: Partial<Record<ResourceId, number>>;
  /** erreichte Ziele (GoalDef-IDs) */ goals?: string[];
  /** Ergebnis des Auftrags; `next` nennt, was jetzt im Kapitel ansteht */ quest?: { id: string; /** Kapitel, für das er zählt: nicht immer das, aus dem er stammt */ chapter?: ChapterId; complete: boolean; /** Etappe geschafft */ stageUp?: boolean; next: string };
  /** Aufstieg auf der Kette: diese Höhe, die beste bisher (nach diesem Lauf), beim Tag auch dessen Höhe und Lohn */ climb?: { height: number; /** so hoch waren die anderen, als er dazukam */ from?: number; best: number; record: boolean; burdens: BurdenId[]; day?: string; top?: number; gift?: Partial<Record<ResourceId, number>> };
  /** Mehrspielerlauf: alle Beteiligten nach Platz, auch man selbst */ party?: { slot: number; name: string; classId: ClassId; damage: number; revives: number; own: boolean; /** Farbsatz seiner Figur (data/tints.ts); fehlt = 0 */ tint?: number }[];
}

/** Taten eines Beteiligten in der Abrechnung */ export type RunDeed = NonNullable<RunSummary['party']>[number];

/** Älterer Spielstand auf diesem Gerät */
/** Wie sicher der Browser den Spielstand aufbewahrt */
export interface StorageState {
  /** Antwort des Browsers auf die Bitte um dauerhaften Speicher; `unknown` = noch nicht gefragt oder nicht unterstützt */ persistence: 'granted' | 'denied' | 'unknown';
  /** Browser-Tab von Safari: Der Stand kann nach längerer Pause gelöscht werden, auch bei `granted`. Als Web-App vom Home-Bildschirm `false` */ mayExpire: boolean;
}
export interface BackupInfo { id: string; savedAt: number; /** Kurzfassung, z. B. "Astra (Level 12)" */ summary: string }
