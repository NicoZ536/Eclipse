/** Laufzeit-Datenmodell der Simulation. Reine Daten (JSON-fähig), keine Three.js-/DOM-Abhängigkeit. */
import type {
  CaptainId,
  HuntPick,
  AnimClip, BossId, ClassId, CompanionId, DifficultyId, Element, EliteModId, EnemyId, MidbossId, PropKind, ChapterId, RegionId, ResourceId,
  StatusId, SummonId, WeaponType, BuildingId, DoorId, IsleId } from './ids';
import type { ItemInstance, ItemSlotType } from './meta';

export const TICK = 1 / 60;

export interface StatBlock {
  maxHp: number; maxEnergy: number; maxStamina: number;
  hpRegen: number; energyRegen: number; staminaRegen: number;
  /** Grundschaden; Fähigkeiten skalieren mit `damage * power`. */
  power: number;
  armor: number;
  /** 0..1 */ critChance: number;
  /** Multiplikator, z. B. 1.6 */ critDamage: number;
  /** 1 = normal */ attackSpeed: number;
  /** Meter pro Sekunde */ moveSpeed: number;
  /** 0..0.5 */ cdr: number;
  /** 1 = normal */ healPower: number;
  /** 0..1 */ lifesteal: number;
  /** Bonus je Element, 0.2 = +20 % */ elem: Record<Element, number>;
  /** 0..0.75 Widerstand gegen nicht-physischen Schaden */ resist: number;
}

/** Verweis auf ein registriertes Effektmodul (Talent, Legendär, Segen, Heiligtum). Semantik von `value` legt das Modul fest. */
export interface EffectRef { id: string; value: number }

export interface FigureLook {
  weapon: WeaponType | 'none' | 'bow';
  /** 0..5: optische Rüstungsstufe (Seltenheit der Brust) */ armorTier: number;
  /** 0..5: Leuchten der Waffe (Seltenheit) */ weaponTier: number;
  /** Hauptfarbe des Umhangs als Hex, z. B. '#5a3fa0' */ tint: string;
  /** Kennungen getragener Grundformen mit eigener Gestalt; was fehlt, sieht aus wie die Grundausstattung der Klasse */ gear?: Partial<Record<GearSlot, string>>;
}
/** Plätze, deren Stück man an der Figur sieht */
export type GearSlot = 'weapon' | 'offhand' | 'helm' | 'chest' | 'gloves' | 'legs' | 'boots';
export const GEAR_SLOTS: readonly GearSlot[] = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots'];

/** Alles, was die Simulation über einen Spielercharakter wissen muss. Wird aus dem Spielstand berechnet und an den Host gesendet. */
/** Wahl am Jagdbrett: höchstens eine Jagd und ein Auftrag (data/hunts) */
export interface BoardPick { hunt?: HuntPick; job?: string }
export interface PlayerSetup {
  name: string; classId: ClassId; level: number; weapon: WeaponType;
  stats: StatBlock;
  /** genau vier Fähigkeiten in Slot-Reihenfolge */ abilities: [string, string, string, string];
  ultimate: string;
  effects: EffectRef[];
  potions: number;
  /** ID des Spezialgegenstands (Taste 2) oder null */ special: string | null;
  look: FigureLook;
  /** Fundglück: 0.2 = +20 % Gewicht seltener Beute */ luck?: number;
  /** 0.1 = +10 % Gold */ goldFind?: number;
  /** Gegenstände ohne legendären Fund (Pechschutz über Läufe hinweg) */ pity?: number;
  /** Was der Ausrüstung am meisten fehlt, nur im Kapiteltempo: schwächster Platz und fehlende Teile begonnener Sets (`set:platz`), Prägungen, auf die er schon baut */ wants?: { slot: ItemSlotType | null; pieces: string[]; traits?: string[]; /** Plätze ohne besondere Wirkung */ plain?: ItemSlotType[] };
  /** gesetzte Geschichts-Flags des Spielers (Schlüssel aus StorySave.flags); steuert NPC-Dialoge und Fundstücke */ story?: string[];
  /** was am Jagdbrett hängt */ board?: BoardPick;
  /** Werte, die sich Blaupausen über den Lauf hinaus merken (StorySave.own) */ own?: Record<string, string | number | boolean>;
}

export const BTN = {
  attack: 1, heavy: 2, dodge: 4, sprint: 8, a1: 16, a2: 32, a3: 64, a4: 128, ult: 256, interact: 512, potion: 1024, special: 2048, guard: 4096,
} as const;
/** Steht neben den Tasten in `buttons`, nur auf der Leitung: Dem Spieler fehlte auf seinem Gerät die Ausdauer für die Rolle (`TIRED`) oder den Sprint (`WINDED`). Der Server weiß von frisch gewonnener Ausdauer etwas früher; ohne den Vermerk rollte er eine Figur, die im Bild stehen blieb. */ export const TIRED = 8192, WINDED = 16384;

/** Eingabe eines Spielers für einen Tick. Bewegungs- und Zielrichtung in Weltkoordinaten. */
export interface PlayerInput {
  seq: number;
  /** Bewegungsvektor, Länge 0..1 */ mx: number; mz: number;
  /** Zielpunkt in der Welt */ aimX: number; aimZ: number;
  /** gehaltene Tasten (BTN-Bitmaske); Flanken bildet die Simulation */ buttons: number;
  /** vom Zielsystem gewähltes Ziel, 0 = keines */ targetId: number;
}

/** Absicht eines Akteurs für den aktuellen Tick. Spielersteuerung UND KI schreiben nur dies; das Kampfsystem führt es aus. */
export interface Intent {
  mx: number; mz: number;
  /** Faktor auf moveSpeed */ speed: number;
  /** gewünschte Blickrichtung oder null = Bewegungsrichtung */ face: number | null;
  aimX: number; aimZ: number; targetId: number;
  /** zu startende Fähigkeit (AbilityDef-ID) oder null */ cast: string | null;
  dodge: boolean; guard: boolean; sprint: boolean;
}

export type Shape =
  /** Kreis um den Ankerpunkt (Offset nach vorn) */ | { k: 'circle'; r: number; offset?: number }
  /** Kegel, arc = Gesamtwinkel in Radiant */ | { k: 'cone'; r: number; arc: number }
  /** Rechteck nach vorn: Länge l, Breite w */ | { k: 'rect'; l: number; w: number; offset?: number }
  /** Ring: Treffer zwischen inner und r */ | { k: 'ring'; r: number; inner: number };

export interface StatusInstance { id: StatusId; t: number; dur: number; stacks: number; srcId: number; value: number; linkId?: number }

export interface ActionState {
  /** AbilityDef-ID oder 'dodge' | 'hit' | 'stagger' | 'interact' | 'spawn' */ id: string;
  phase: 'windup' | 'active' | 'recover';
  /** Zeit seit Aktionsbeginn */ t: number;
  windup: number; active: number; recover: number;
  aimX: number; aimZ: number; aim: number; targetId: number;
  /** Index des nächsten auszulösenden Treffers */ hit: number;
}

export type ActorKind = 'player' | 'companion' | 'enemy' | 'summon';
export type Team = 'heroes' | 'foes';

export interface Actor {
  id: number; kind: ActorKind; team: Team;
  /** ClassId | CompanionId | EnemyId | SummonId, je nach kind */ defId: ClassId | CompanionId | EnemyId | SummonId;
  name: string; level: number; /** Farbsatz des Helden, wenn mehrere dieselbe Klasse spielen (data/tints.ts); fehlt = 0 = gewohntes Aussehen */ tint?: 0 | 1 | 2 | 3; /** Figur eines Schützlings (`npc_<Name>`), sonst entscheidet defId */ npc?: string;
  x: number; z: number; /** Blickrichtung: Vorwärts = (sin f, cos f) */ facing: number;
  /** Position/Richtung des vorigen Ticks, nur für Interpolation */ px: number; pz: number; pf: number;
  vx: number; vz: number;
  /** externe Impulse (Rückstoß, Sog), klingen ab */ kx: number; kz: number;
  /** visuelle Höhe bei Sprüngen */ y: number;
  radius: number; /** Modellskalierung */ scale: number;
  hp: number; shield: number; energy: number; stamina: number; /** 0..100 */ ult: number;
  stats: StatBlock;
  /** Haltung: 0 = Taumeln */ poise: number; maxPoise: number;
  action: ActionState | null;
  /** Nur beim Mitspieler, nur bei Gegnern: dieselbe Aktion zu dem Zeitpunkt, zu dem die jetzige Eingabe auf dem Server zählt. Danach richten sich Warnflächen; das Bild der Figur läuft weiter etwas später. */ soon?: ActionState | null;
  statuses: StatusInstance[];
  /** Restabklingzeit je Fähigkeit */ cooldowns: Record<string, number>;
  /**
   * Fähigkeiten mit mehreren Ladungen: Fähigkeits-ID → Höchstzahl und Schlüssel in `cooldowns`, unter dem die Restzeit bis zur vollen Ladung steht.
   * Lesen über `chargesOf(actor, id)` aus sim/combat/charges.
   */
  charges?: Record<string, { max: number; spare: string }>;
  anim: { clip: AnimClip; /** Laufzeit */ t: number; /** Zieldauer, 0 = Schleife */ dur: number; /** erhöht sich bei jedem Neustart */ seq: number };
  guarding: boolean;
  /** Mitspieler ohne Verbindung oder noch nicht in der Welt: steht unverwundbar still und braucht keine Hilfe. Setzt nur der Spielserver. */ away?: boolean;
  downed: boolean; /** 0..1 */ revive: number; /** Restzeit bis zum endgültigen Tod */ bleedout: number;
  dead: boolean; deadT: number; /** Gefallener, den ein Feldhelfer noch aufrichten kann: Der Körper bleibt liegen, statt zu vergehen */ fallen?: boolean;
  ownerId: number;
  setup: PlayerSetup | null;
  potions: number;
  elite: EliteModId[];
  boss: { id: BossId; phase: number; phases: number; /** 0..1 Übergang */ transition: number } | null;
  /** Zwischengegner: Phase 1 oder 2 (nach der Wendung) */ midboss?: { id: MidbossId; phase: number; phases: number; /** 0..1 Verlauf der Wendung */ transition: number };
  look: FigureLook | null;
  intent: Intent;
  /** Privater Speicher für KI/Kampf. Wird NICHT übers Netz synchronisiert und darf nicht vom Rendering gelesen werden. */
  mem: Record<string, any>;
}

export interface Projectile {
  id: number; /** ProjectileDef-/Fx-ID, bestimmt Optik */ look: string; element: Element;
  team: Team; ownerId: number; x: number; z: number; px: number; pz: number; y: number;
  dir: number; speed: number; radius: number; life: number;
  /** verbleibende Durchdringungen */ pierce: number;
  homing: number; targetId: number;
  mem: Record<string, any>;
}

/** Bodenzone: Telegraph, Schadensfläche, Schutzfeld, Sog … */
export interface Zone {
  id: number; look: string; element: Element; team: Team; ownerId: number;
  x: number; z: number; rot: number; shape: Shape;
  /** Laufzeit */ t: number; /** Vorwarnzeit bis zur Wirkung; 0 = sofort */ arm: number; /** Wirkdauer nach `arm` */ life: number;
  /** Folgt diesem Akteur (0 = fest) */ followId: number;
  tags: string[];
  /** 0..1 Aufladung, z. B. von Siegeln, die Helden halten müssen */ progress?: number;
  mem: Record<string, any>;
}

export interface Pickup {
  id: number; kind: 'item' | 'resource' | 'health' | 'potion';
  /** 0 = für alle, sonst nur für diesen Spieler */ ownerId: number;
  x: number; z: number; t: number;
  item?: ItemInstance; resource?: ResourceId; amount: number;
}

export type InteractableKind =
  | 'chest' | 'shrine' | 'cursed_shrine' | 'merchant' | 'lost_soul' | 'blood_altar' | 'lever' | 'sealed_gate' | 'rune_plate'
  | 'lore' | 'resource' | 'campfire' | 'exit_portal' | 'secret_wall' | 'npc' | 'building' | 'breakable'
  /** Feuerschale der Frostkrone: state 0 = kalt, 1 = brennt */ | 'firebowl'
  /** Kurbel des Leuchtturms: state 0 = bereit, 1 = der Strahl ist unterwegs, steht oder die Kurbel ruht */ | 'crank'
  /** Standspiegel: `rot` = Richtung, in die er das Licht wirft; Halten dreht ihn weiter */ | 'stand_mirror'
  /** Zerbrechlicher Windstein (Bossarena): state 0 = heil, 2 = zerbrochen; data.r = Radius, data.hits = Treffer bisher */ | 'wind_stone'
  /** Land im Morgen: Tuch und Fensterladen, state 0 = verdeckt, 1 = offen und hell */ | 'sun_cloth' | 'sun_shutter'
  /** Glocke der Unterstadt: state 0 = still, 1 = läutet, 2 = klingt aus */ | 'chime'
  /** Eingang eines Gangs neben dem Rückkehrportal */ | 'tunnel'
  /** Lotsenfahrt: ein Fischerboot. data.n = Ziel des Auftrags, data.on = hängt am Seil, data.crew = jemand sitzt darin, data.next = woran es hängt; state 2 = im Hafen */ | 'convoy'
  /** Vereiste Tür: state 0 = zugefroren, 1 = aufgetaut, 2 = leer; data.door = Ort, data.exit = Rückweg von innen */ | 'ice_door'
  /** Jagdbrett im Hof · Spur eines Hauptmanns: data.captain, data.k (0, 1), state 2 = gelesen · sein Lager: data.captain, state 2 = verlassen · Fund eines Auftrags: data.rule, data.k */ | 'hunt_board' | 'hunt_track' | 'hunt_camp' | 'hunt_find'
  /** Die Kette hinauf. Haltering: state 1 = die Kette zieht gleich an · Bolzen: state 0 = fest, 2 = gelöst; data.fixing = ein Flickgeselle dreht ihn fest */ | 'hold_ring' | 'chain_bolt'
  /** Kater am Feuer der Zuflucht: data.cat = 'kuschel' | 'gizmo', data.pose, data.act = was er gerade tut, data.pat = Kennungen derer, die ihn streicheln, data.glad = Schwanz zur Begrüßung hoch, data.doze = 0..1 schläfrig */ | 'cat'
  /** Holzschild neben den Katern: data.read = Kennungen derer, die es gerade lesen */ | 'keepsake'
  /** Ereignis ohne eigenes Modell: sichtbar ist die Requisite an gleicher Stelle; höchstens ein dezenter Hinweis nötig */ | 'event'
  /** Ziel eines Auftrags. `data`: { look: PropKind, lit?: leuchtet nach der Benutzung, npc?: Figur darin oder statt der Requisite, open?: Requisite weicht nach der Benutzung } */ | 'quest'
  /** Ding eines Ablaufs (docs/MISSIONEN.md). `data`: { beat: Nummer des Ziels, role: Aufgabe im Ablauf, k: laufende Nummer, look: PropKind, gate?: Tor } */ | 'beat'
  /** Nebelmeer. Boot: data.hull 0..100, data.crew Zahl an Bord, data.at Anleger oder −1 · Anleger: data.isle, data.n · Signalfeuer: state 0 = bewacht, 1 = bereit, 2 = brennt */ | 'boat' | 'landing' | 'signal_fire' | /** Hafen am Alten Steg der Zuflucht: data.level = Ausbau des Boots */ 'harbor' | /** treibendes Strandgut, das Boot sammelt es ein */ 'flotsam'
  /** Altar der vier Wege in der Zuflucht: data.path = Klasse dessen, dem die Zuflucht gehört, ihr Zeichen leuchtet; data.turn = gerade verwandelt sich jemand */ | 'path_altar';

export interface Interactable {
  id: number; kind: InteractableKind; x: number; z: number; rot: number; radius: number;
  /** 0 = unbenutzt, 1 = aktiv/offen, 2 = verbraucht */ state: number;
  /** Text für die Aktionsanzeige, z. B. "Truhe öffnen" */ prompt: string;
  /** Haltezeit in Sekunden, 0 = sofort */ hold: number; /** 0..1 */ progress: number;
  roomId: number;
  /** klein und JSON-fähig, wird synchronisiert (z. B. { building:'smithy', level:2 }, { npc:'brannoc' }, { tier:2 }) */ data: Record<string, any>;
}

export interface Gate { id: number; x: number; z: number; rot: number; len: number; closed: boolean;
  /** `hidden`: Geheimwand – sichtbar ist nur das zugehörige Interaktionsobjekt `secret_wall` (data.len = Breite) */ look: 'thorns' | 'portcullis' | 'veil' | 'fire' | 'hidden' | /** überspülte Sandbank, sperrt bei Flut */ 'tide' | /** stürzen beim Schließen um und liegen dann quer: Baum und Wegkreuz */ 'trunk' | 'cross' | /** hochgezogene Brücke, fällt beim Öffnen herab · lose Mauer, bricht zusammen */ 'bridge' | 'wall' | /** Riesenbaum am Rand einer Kluft: fällt beim Öffnen nach vorn und liegt dann als Brücke darüber */ 'giant';
  /** Raum, den dieses Tor im Kampf absperrt */ roomId?: number; /** zweiter Raum am selben kurzen Weg: Das Tor steht für beide und ist zu, solange es einer von ihnen braucht (world/shared.ts) */ also?: number }

// ---------------------------------------------------------------- Karte

export type RoomType = 'start' | 'combat' | 'elite' | 'camp' | 'treasure' | 'shrine' | 'merchant' | 'event' | 'puzzle' | 'secret' | 'boss' | 'hub' | 'path';
export interface MapRoom {
  id: number; type: RoomType; x: number; z: number; /** ungefährer Radius */ r: number; name: string;
  /** Raum-IDs der Nachbarn */ links: number[]; /** 0..1 Fortschritt vom Start zum Boss */ depth: number; tags: string[];
}
export interface PropPlacement { kind: PropKind; x: number; z: number; rot: number; scale: number; variant: number; /** Kollisionsradius, 0 = keiner */ collide: number; /** nur Körper: Das Bild kommt vom Objekt an gleicher Stelle */ hidden?: true; /** nur Bild: hält niemanden auf, `collide` ist dann bloß der Platzbedarf */ soft?: true; /** Spielart, deren Form anstößt, falls eine andere gezeichnet wird */ body?: number }
export interface LightPlacement { x: number; z: number; y: number; color: string; intensity: number; range: number; flicker: number }

export interface LevelMap {
  regionId: RegionId; seed: number; /** von Hand gebaute Szene, siehe MapSpec */ scene?: MapSpec['scene']; /** Zuflucht bei Tag, siehe MapSpec */ dawn?: true; /** altes Gebiet am frühen Morgen, siehe MapSpec */ early?: true;
  /** Zellen à 1 m; Weltkoordinate = Zellindex, Zentrum einer Zelle bei +0.5 */ w: number; h: number;
  /** 1 = blockiert */ solid: Uint8Array; /** SOLID.* */ fill: Uint8Array; /** GROUND.* */ ground: Uint8Array;
  rooms: MapRoom[]; props: PropPlacement[]; lights: LightPlacement[];
  spawn: { x: number; z: number; facing: number };
  /** Startzustände, die World in den Zustand kopiert */
  interactables: Omit<Interactable, 'id' | 'progress'>[];
  gates: Omit<Gate, 'id'>[];
  /** Fuß des Leuchtturms, nur in der Wüste: Dort dreht sich der Strahl (sim/world/beam) */ tower?: { x: number; z: number };
  /** nur Zuflucht, siehe MapSpec.life */ life?: number;
  /** nur Zuflucht: Leute, die mit den Kapiteln einziehen. Reines Bild: kein Akteur, kein Objekt, kein Hindernis. `path` = Rundlauf statt festem Platz */ folk?: { model: string; x: number; z: number; rot: number; path?: { x: number; z: number }[]; lag?: number }[];
  /** Mittelpunkt/Radius der Bossarena */ arena: { x: number; z: number; r: number } | null;
  /** nur Nebelmeer */ sea?: SeaMap;
}
/** Was das Meer außer Inseln hat. Räume einer Insel tragen das Schlagwort `isle:<id>`. */
export interface SeaMap {
  /** Anleger: Platz an Land (x, z), Liegeplatz des Boots (bx, bz) und dessen Richtung */ landings: { isle: IsleId | 'pier'; x: number; z: number; bx: number; bz: number; rot: number }[];
  /** Sandbänke: begehbar bei Ebbe, überspült bei Flut */ bars: { a: { x: number; z: number }; b: { x: number; z: number }; half: number }[];
  /** Zellen der Sandbänke, 1 = Bank */ bar: Uint8Array;
  /** Abschnitt eines Auftrags: Die Bänke sind Watt ohne Tore, bei Flut watet man hindurch. `rooms` = Raum je Anleger, `legs` = Bootsstrecken von Anleger zu Anleger in Reihenfolge des Wegs */ quest?: { rooms: number[]; legs: [number, number][] };
}

/** `empty`: Alle Schlafenden dort sind schon gerettet */
export interface DoorSpec { id: DoorId; empty?: true; /** nur zum Ansehen, kein Ort dahinter */ shut?: true }
/** Genügt, um die Karte auf jedem Gerät identisch zu erzeugen. Wird statt der Karte übertragen. */
export interface MapSpec { regionId: RegionId; seed: number; difficulty: DifficultyId; buildings: Record<BuildingId, number>; /** von Hand gebaute Szene statt eines gewürfelten Gebiets, siehe docs/ANFANG.md */ scene?: 'prolog'; /** Zuflucht, seit die Sonne wieder scheint: Tageslicht und was sich im Hof verändert hat. Nur Bild, wie life */ dawn?: true; /** Die Kette hinauf: Kette des Tages, Startwert und Lasten folgen aus dem Datum */ climb?: { day: string }; /** Altes Gebiet am frühen Morgen: Tücher, Gegner aus dem Tal und eine Morgenaufgabe (sim/world/light, early) */ early?: true; /** zweites Gebiet eines Laufs: aus welchem man durch den Gang kam */ tunnel?: { from: RegionId }; /** Auftrag eines Kapitels: bestimmt Kartenausschnitt, Ziel und Ende. Fehlt er, ist es eine freie Expedition */ quest?: QuestSpec; /** Vereiste Tür dieser Karte (src/meta/doors.ts). Fehlt sie, entscheidet der Startwert; auf Auftragskarten gibt es ohne sie keine */ door?: DoorSpec; /** nur Zuflucht und nur Bild: Zahl der abgeschlossenen Kapitel (0–5) des Betrachters. Körper und Objekte hängen nie davon ab, jedes Gerät darf seinen eigenen Stand einsetzen */ life?: number }

// ---------------------------------------------------------------- Aufträge

/** Auftragsarten, jede mit eigenem Ziel und eigenem Ende: Spuren suchen, Gefangene befreien, Siegel brechen, Jagd, Geleit, Feuer halten, Bergen, Dunkle Stunde, Boss */
export type QuestKind = 'traces' | 'free' | 'seals' | 'hunt' | 'escort' | 'hold' | 'salvage' | 'dark' | 'boss' | /** Schlittenzug, nur im Schnee */ 'sled' | /** Weg zu einer vereisten Tür, dahinter der Wärter */ 'door' | /** Jagd auf einen Hauptmann vom Jagdbrett */ 'captain' | /** Licht fangen, nur in der Wüste */ 'light' | /** Lotsenfahrt im Nebelmeer: Boote am Seil in den Hafen bringen */ 'pilot' | /** Der Glocke nach, nur in der Unterstadt */ 'bell' | /** Morgenzug, nur im Land im Morgen */ 'dawn' | /** eigener Auftrag aus dem Inhaltspaket: eine Kette von Schritten (src/pack/sim/story/quest) */ 'own';
/** Ein Auftrag, wie er aufbricht. Klein und JSON-fähig; Texte stehen unter `id` in data/chapters. */
export interface QuestSpec {
  /** z. B. `woods.fog` */ id: string; kind: QuestKind;
  /** Rolle im Kapitel: frei gewählt, Schritt der Geschichte oder Boss */ step: 'free' | 'story' | 'boss';
  /** Etappe ab 0; beim Boss die Zahl der Etappen */ stage: number;
  /** Gebietslevel statt des festen Levels der Region */ level: number;
  /** Kartenausschnitt (sim/world/gen/sites) */ site: string;
  /** benannter Gegner (sim/world/quests/named) */ foe?: string;
  /** Teile, die in früheren Versuchen schon erledigt wurden */ have?: number;
  /** nach zwei Niederlagen: ein Segen und ein Trank mehr */ help?: boolean;
  /** Der ganze Grundriss statt des Ausschnitts: Schritte der Geschichte und Bosse */ long?: boolean;
  /** Kapitel, für das er zählt, wenn er in einem früheren Gebiet spielt */ chapter?: ChapterId;
  /** Abläufe an den Zielen statt derer aus dem Auftragstext, für Proben und Prüfungen */ beats?: string[];
}
/** Stand des Auftrags im Lauf. Die Oberfläche liest daraus Zähler und Marken, die Abrechnung das Ergebnis. */
export interface QuestState extends QuestSpec {
  done: number; need: number;
  /** erfüllt; gilt auch, wenn der Lauf danach scheitert */ complete: boolean;
  /** Ziele auf der Karte */ marks: { x: number; z: number; done: boolean }[];
  /** kurze Benennung der Ziele, z. B. „Wegsteine“ */ what: string;
  /** Geleit und Feuer halten: wer oder was beschützt wird, Lebensanteil 0..1, wie oft es noch fallen darf */ guard?: { name: string; share: number; spare: number };
  /** Bergen: Kennung des Trägers, 0 = niemand trägt */ carrier?: number;
  /** Licht fangen: wie voll der Spiegel ist, an dem gerade gearbeitet wird, 0..1 */ glow?: number;
  /** Dunkle Stunde: Gefahrenstufe ab 1 */ danger?: number;
}

// ---------------------------------------------------------------- Lauf

export interface RunPlayerLoot { xp: number; resources: Partial<Record<ResourceId, number>>; items: ItemInstance[]; kills: number; damage: number; healing: number; downs: number; /** Kennungen der Funde, die schon in diesem Lauf angelegt wurden: Sie gehören bereits zum Charakter und stehen in `items` nur noch für Zähler und Pechschutz */ claimed?: string[] }
export interface BoonRef { id: string; rank: number }
export interface RunState {
  phase: 'hub' | 'active' | 'victory' | 'failed';
  regionId: RegionId; difficulty: DifficultyId; seed: number;
  time: number; /** Zeit seit Laufende */ endT: number;
  objective: string; /** Zielpunkt für Wegweiser */ goal: { x: number; z: number } | null;
  /** betretene Räume */ discovered: number[]; /** geräumte Räume */ cleared: number[];
  enemiesLeft: number;
  loot: Record<number, RunPlayerLoot>;
  /** Segen je Spieler (nur für diesen Lauf) */ boons: Record<number, BoonRef[]>;
  bossId: number;
  /** Boss des Gebiets ist gefallen; Freischaltungen gelten damit auch, wenn der Lauf danach scheitert */ bossDown?: boolean; /** Der Boss fiel für jemanden in der Gruppe zum ersten Mal. Steht im gemeinsamen Lauf, damit alle denselben Film sehen */ firstWin?: boolean;
  /** Land im Morgen: Stand der Sonne 0..1, geöffnete Plätze, zur Ruhe gelegte Verlorene */ sun?: number; opened?: number; rested?: number; /** In diesem Lauf standen einmal alle Tücher und Läden offen, die Arena des Bosses nicht mitgezählt */ bright?: boolean; /** Morgenaufgabe in einem alten Gebiet */ early?: { task: 'rest' | 'open' | 'race'; need: number; done: number; complete: boolean };
  /** Frostkrone: von den Helden entzündete Feuer; ist jemand ganz erfroren (Stufe 5)? */ fires?: number; frozen?: boolean;
  /** Unterstadt: von den Helden geläutete Glocken; hat Osric jemanden gehört, als er lauschte? */ bells?: number; heard?: boolean;
  /** Gänge: Es geht gleich in diesem Gebiet weiter · dieser Lauf begann in einem Gang */ onward?: RegionId; through?: boolean;
  /** Vereiste Türen: in diesem Lauf befreite Orte, davon ohne Sturz, und wie oft ein Wärter in seine eigene Regel geriet */ doors?: DoorId[]; doorsClean?: number; tricked?: number;
  /** Jagd dieses Laufs, siehe HuntState */ hunt?: HuntState; /** gelesene Spuren */ tracks?: number; /** Jagd beendet: ein Kettenglied mehr */ hunted?: boolean; /** Aufträge dieses Laufs, je Regel höchstens einer */ jobs?: JobState[];
  /** Strahl des Leuchtturms, siehe BeamState; fehlt, wo keiner steht */ beam?: BeamState;
  /** Wüste: gedrehte Kurbeln; ist jemand ganz überhitzt (Stufe 5)? */ cranks?: number; scorched?: boolean;
  /** Die Kette hinauf, siehe ClimbState */ climb?: ClimbState;
  /** Auftrag auf der Kette: Sie zieht an, wie ClimbState.pull */ pull?: ClimbState['pull'];
  /** gefundene Geheimnisse (Geheimwände, verborgene Räume) */ secrets: number;
  /** nur auf der Karte `prolog` */ prolog?: PrologState;
  /** nur bei Aufträgen */ quest?: QuestState;
  /** Nur zu mehreren: Hier geht es erst weiter, wenn alle da sind. Kennungen der Spieler, `left` = Sekunden bis zur Frist */ wait?: { x: number; z: number; here: number[]; missing: number[]; left: number } | null;
  /** Nur zu mehreren: wer noch einen Segen wählt (`boon`) oder einen Pflichtdialog liest */ choosing?: { id: number; boon: boolean }[] | null;
  /** nur Nebelmeer */ sea?: SeaState;
}
/** Strahl des Leuchtturms: Fuß des Turms, Blickwinkel in rad (Vorwärts = (sin a, cos a)), Drehung in rad/s, Restzeit, die er noch stillsteht. Übers Netz geht nur jede Änderung der Drehung (net/replicate). */
export interface BeamState { x: number; z: number; a: number; w: number; held: number }
/** Wie schwer sich die Gruppe den Aufstieg gemacht hat (data/chain) */
export type BurdenId = 'taut' | 'crowd' | 'chiefs' | 'thirst' | 'heavy' | 'sharp';
export interface ClimbState {
  /** gelöste Glieder */ height: number; /** Kette des Tages, `2026-12-24` in Weltzeit */ day?: string; burdens: BurdenId[];
  /** steht die Gruppe am Rastplatz? */ rest: boolean;
  /** Die Kette zieht an: Richtung des Zugs und Weltzeit des Rucks; fehlt, solange sie ruht */ pull?: { dir: number; at: number };
  /** besiegte Schmiede in diesem Aufstieg */ smiths: number;
  /** Strecke, auf der die Gruppe gerade ist (data/climb) */ route?: string;
  /** nur in der Abrechnung: So hoch war die Gruppe schon, als dieser Spieler dazukam. `height` zählt dann ab dort */ from?: number;
}
/** Fahrt über das Nebelmeer. `turn` = Zeitpunkt (time) des nächsten Gezeitenwechsels */
export interface SeaState { flood: boolean; turn: number; /** entzündete Signalfeuer */ lit: IsleId[]; /** gekentert, geborgenes Strandgut */ sunk: number; salvage: number }
/** Stand der Jagd: Spuren lesen, Lager stürmen, dem Fliehenden folgen, fertig. `goal` = nächster Ort dafür, null = keiner */
export interface HuntState { id: CaptainId; step: 'tracks' | 'camp' | 'chase' | 'done'; /** gelesene Spuren */ read: number; goal: { x: number; z: number } | null }
/** Stand eines Auftrags: `have` von `need`; `left` = Sekunden bis zum Ende der Frist, nur bei Regeln mit Zeit */
export interface JobState { id: string; have: number; need: number; left?: number; state: 'open' | 'done' | 'failed'; /** Kennungen der Spieler, die ihn tragen */ by: number[] }
/** Stand der ersten Mission. Die Oberfläche liest daraus Hinweis und Abblende, die App den Rastpunkt. */
export interface PrologState {
  /** laufender Schritt */ step: string; /** letzter Rastpunkt, 0 = Anfang der Straße */ rest: number;
  /** Was hier weiterhilft, sobald jemand einige Sekunden festhängt (HintId der Oberfläche); null = nichts */ hint: string | null;
  /** Bild kurz dunkel, während der Gefährte den Helden wegzieht */ dark: boolean;
}

/** Stimmung, die die Umgebung live umsetzt (Bossphasen, Ereignisse). */
export interface Mood { /** 0..1 Finsternisgrad */ eclipse: number; /** 0..1 Kampfintensität */ danger: number; /** Variante der Bossarena, 0 = normal */ arena: number }

export interface WorldState {
  tick: number; time: number;
  spec: MapSpec;
  actors: Actor[]; projectiles: Projectile[]; zones: Zone[]; pickups: Pickup[]; interactables: Interactable[]; gates: Gate[];
  run: RunState; mood: Mood;
}

// ---------------------------------------------------------------- Dialoge und Ereignisse

export interface DialogOption { id: string; label: string; desc?: string; /** Farbakzent */ tone?: 'good' | 'bad' | 'neutral' | Element; disabled?: boolean; icon?: string }
/** Stimmung einer Zeile; bestimmt den kurzen Laut, den die Person dazu macht (docs/GESCHICHTE.md) */
export type Tone = 'neutral' | 'happy' | 'laugh' | 'sad' | 'surprised' | 'angry' | 'think' | 'hurt' | 'threat' | 'triumph';

export interface DialogSpec {
  id: string; title: string; speaker?: string; text: string; /** Wer den Laut macht: NpcDef.id, CompanionId oder BossId; fehlt bei Erzähler und Schriftstücken */ who?: string; tone?: Tone;
  kind: 'choice' | 'boon' | 'merchant' | 'talk' | 'lore';
  options: DialogOption[];
  /** Hier muss gewählt werden: kein Schließen; der Satz erscheint, wenn es jemand versucht */ must?: string;
}

export type PanelId = BuildingId | 'inventory' | 'character' | 'map' | 'board' | /** Hafen der Zuflucht */ 'harbor' | /** Altar der vier Wege */ 'altar' | /** Laden aus dem Inhaltspaket (src/data/shops) */ `shop:${string}`;

/** Von der Simulation ausgelöste Ereignisse für Effekte, Audio, UI und Netz. Müssen JSON-fähig und klein bleiben. */
export type SimEvent =
  | { type: 'hit'; srcId: number; dstId: number; x: number; z: number; amount: number; crit: boolean; element: Element; heavy: boolean; blocked: boolean; shielded: boolean; dot: boolean; dir: number; /** empfohlener Trefferstopp in Sekunden (nur Darstellung) */ stop?: number }
  | { type: 'heal'; srcId: number; dstId: number; amount: number }
  | { type: 'miss'; dstId: number; reason: 'dodge' | 'invulnerable' }
  | { type: 'parry'; srcId: number; dstId: number; x: number; z: number }
  | { type: 'cast'; actorId: number; ability: string; phase: 'windup' | 'active' }
  | { type: 'dodge'; actorId: number }
  | { type: 'step'; actorId: number }
  | { type: 'status'; actorId: number; status: StatusId; on: boolean }
  | { type: 'stagger'; actorId: number }
  | { type: 'death'; actorId: number; killerId: number; kind: ActorKind; defId: string; x: number; z: number; elite: boolean; boss: boolean }
  | { type: 'downed'; actorId: number } | { type: 'revived'; actorId: number; byId: number }
  | { type: 'spawn'; actorId: number; look: 'emerge' | 'portal' | 'summon' | 'none' }
  /** Allgemeiner Effekt an einer Position; unbekannte `fx` fallen auf einen Elementeffekt zurück */
  | { type: 'fx'; fx: string; x: number; z: number; r: number; element: Element; dir?: number; x2?: number; z2?: number }
  | { type: 'synergy'; id: string; name: string; x: number; z: number; byId: number; withId: number }
  | { type: 'bossIntro'; actorId: number; bossId: BossId } | { type: 'bossPhase'; actorId: number; bossId: BossId; phase: number } | { type: 'bossDown'; bossId: BossId }
  /** Zwischengegner: Auftritt, Wendung, Fall */ | { type: 'midboss'; actorId: number; midboss: MidbossId; what: 'intro' | 'turn' | 'down' }
  | { type: 'bark'; actorId: number; text: string; voice?: string; /** Stimmung für den Laut, fehlt = neutral */ tone?: Tone }
  | { type: 'pickup'; playerId: number; kind: Pickup['kind']; item?: ItemInstance; resource?: ResourceId; amount: number }
  | { type: 'reward'; playerId: number; xp: number }
  | { type: 'boon'; playerId: number; boon: BoonRef }
  | { type: 'dialog'; playerId: number; dialog: DialogSpec } | { type: 'dialogClose'; playerId: number; id: string }
  | { type: 'panel'; playerId: number; panel: PanelId }
  | { type: 'story'; playerId: number; flag: string }
  | { type: 'interact'; actorId: number; interactableId: number; kind: InteractableKind }
  | { type: 'gate'; gateId: number; closed: boolean }
  | { type: 'room'; roomId: number; what: 'enter' | 'locked' | 'cleared' | 'wave' }
  | { type: 'toast'; playerId: number; text: string; tone: 'info' | 'good' | 'bad' | 'epic' }
  | { type: 'shake'; x: number; z: number; power: number }
  | { type: 'ping'; playerId: number; x: number; z: number }
  | { type: 'denied'; playerId: number; reason: 'cooldown' | 'energy' | 'stamina' | 'range' | 'none' }
  /** Am Feuer gewählt: Anfangsfilm noch einmal ansehen oder die erste Mission noch einmal gehen */
  | { type: 'scene'; playerId: number; scene: 'film' | 'prolog' }
  /** Stichwort einer eigenen Szene aus dem Inhaltspaket (src/pack): Kamera, Klang und Funken dazu kennt nur das Bild */
  | { type: 'cue'; id: string; x: number; z: number }
  /** Ansage eines Skripts an Klang und Bild (src/pack/view/scripts): name = Klang, Stück, Film, eigene Animation (clip) oder Bewegung (pose), v = Pegel in dB oder Dauer in s, actorId = wer sich bewegt */
  | { type: 'script'; what: 'sound' | 'music' | 'camera' | 'film' | 'clip' | 'pose' | /** bleibt, bis es endet (src/pack/scripting/stage): Dauerklang, Licht, Wetter, Anzeige, Kamera, Abblende; dazu Titel */ 'loop' | 'light' | 'weather' | 'hud' | 'zoom' | 'fade' | 'title' | /** Spielrahmen (src/pack/scripting/nodes/spiel.ts): Taste, Knopf, Wert, Fenster, Runde, Ende */ 'taste' | 'los' | 'knopf' | 'wert' | 'fenster' | 'runde' | 'ende' | /** alles davon wegnehmen, es folgt der Stand einer wiederhergestellten Lage */ 'reset'; name: string; x?: number; z?: number; v?: number; actorId?: number; text?: string; /** weitere Angaben; ohne sie endet, was bleibt */ data?: Record<string, unknown>; /** nur für diesen Spieler */ playerId?: number }
  | { type: 'runEnd'; victory: boolean };

/** Zuverlässig übertragene Spielerbefehle (nicht pro Tick). */
export type GameCommand =
  | { cmd: 'setup'; setup: PlayerSetup; /** Klassenwechsel am Altar: Die Figur tauscht erst im Leuchten (sim/world/pathAltar.ts) */ turn?: true }
  | { cmd: 'dialog'; dialogId: string; option: string }
  | { cmd: 'ping'; x: number; z: number }
  /** Eigene Aktion oder Knopf eines eigenen Fensters. Bewirkt nur etwas, wenn eine Blaupause darauf hört (src/pack/sim/game.ts). */
  | { cmd: 'act'; what: 'taste' | 'knopf'; name: string; down: boolean }
  | { cmd: 'abandon' };
