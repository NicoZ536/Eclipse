/**
 * Stellschrauben der nachgelieferten Etappen (docs/INHALTE.md): Level, Preise und Belohnungen an einer Stelle,
 * damit sie sich verschieben lassen, wenn sich die Länge des Hauptspiels ändert. Gegnerwerte wachsen von selbst mit dem Level des Gebiets.
 */
import type { RegionId, ResourceId } from '../contracts/ids';
import { pace } from './pace';
type Price = Partial<Record<ResourceId, number>>;

/**
 * Schalter: je Etappe einer, sie bauen aufeinander auf. Aus heißt: Die Etappe kommt im Spiel nicht vor, auch nicht als verschlossener Ort.
 * Alles hier geschieht nach dem Sieg über das Herz der Eclipse, also nach Kapitel 5.
 */
const ON = { frost: true, doors: true, hunts: true, /** im Spiel aus; beim Entwickeln an mit `VITE_ETAPPEN=8` oder `alle` */ morning: tried(8) };
function tried(stage: number): boolean { const v = import.meta.env?.VITE_ETAPPEN; return v === 'alle' || Number(v) >= stage; }
export const FROST_READY: boolean = ON.frost;
export const DOORS_READY: boolean = ON.frost && ON.doors;
/** Jorid zeichnet die Hauptleute erst, wenn sie aus ihrem Jagdhaus befreit ist */
export const HUNTS_READY: boolean = DOORS_READY && ON.hunts;

/** E8 hängt an der letzten fertigen Etappe. Sobald E7 (Unterstadt) da ist, gehört deren READY hierher und ihr Boss in REGION_GATE. */
export const MORNING_READY: boolean = HUNTS_READY && ON.morning;

/** E1 · Die Frostkrone */
export const FROST = {
  /** Mit Kapiteln endet die Zitadelle auf Level 26, ohne liegt sie auf 21. Die Winterburg folgt danach. */ get level() { return pace().chapters ? 27 : 22; },
  lantern: { level: 20, cost: { gold: 1500, essence: 180, wintersilver: 20 } as Price },
  goals: {
    nurse: { gold: 1100, essence: 110, shards: 10 }, nurseDark: { essence: 500, shards: 40 }, warden: { gold: 500, essence: 50, shards: 4 }, unfrozen: { gold: 700, essence: 80 },
    fires: { gold: 900, essence: 90 }, lore: { essence: 200, shards: 15 }, events: { gold: 1000, shards: 12 }, lantern: { essence: 100, shards: 8 },
  } satisfies Record<string, Price>,
};

/** E2 · Vereiste Türen */
export const DOOR = {
  /** Orte und Beute richten sich nach den Helden, denn mit Linns Laterne sind sie stärker als das Gebiet davor: so viele Level unter ihrem Mittel, nie unter dem Gebiet */ below: 1,
  /** Erfahrung für jeden Sieg über einen Wärter */ xp: 120,
  goals: {
    first: { gold: 700, essence: 70 }, half: { gold: 1400, essence: 140, shards: 10 }, all: { essence: 500, shards: 40 }, hard: { essence: 300, shards: 25 },
    unscathed: { gold: 900, essence: 90 }, trick: { gold: 1000, essence: 100, shards: 8 }, jorid: { gold: 600, essence: 60 }, guests: { gold: 1200, shards: 12 },
  } satisfies Record<string, Price>,
};

/** E3 · Das Jagdbrett */
export const HUNT = {
  /** Level unter dem Mittel der Helden, nie unter dem Gebiet */ below: 1,
  /** So viel Leben verliert ein Hauptmann vorab je gelesener Spur: Man weiß, wie er kämpft */ insight: 0.06,
  xp: 150, /** Glieder, ab denen Jorid weitere Hauptleute zeichnet und schwerere Aufträge aushängen */ tiers: [0, 3, 6],
  /** Lohn fürs erste Mal; jede Wiederholung bringt `again` davon */ link: { gold: 600, essence: 60, shards: 6 } as Price, again: 0.5,
  jobs: [{ gold: 350, essence: 40 }, { gold: 600, essence: 70, shards: 4 }, { gold: 900, essence: 110, shards: 9 }] as Price[],
  goals: {
    first: { gold: 700, essence: 70 }, half: { gold: 1500, essence: 150, shards: 12 }, all: { essence: 600, shards: 50 }, hard: { essence: 350, shards: 30 },
    jobs: { gold: 900, essence: 90 }, jobsMany: { gold: 2000, shards: 20 }, tracks: { gold: 800, essence: 80 }, rules: { essence: 250, shards: 20 },
  } satisfies Record<string, Price>,
};

/** E8 · Das Land im Morgen */
export const MORNING = {
  get level() { return pace().chapters ? 30 : 26; },
  /** Alte Gebiete am frühen Morgen: so viele Level unter dem Mittel der Helden, nie unter dem Gebiet */ below: 2,
  early: { gold: 700, essence: 70, shards: 6 } as Price,
  goals: {
    steward: { gold: 1600, essence: 160, shards: 14 }, stewardDark: { essence: 600, shards: 50 }, weaver: { gold: 700, essence: 70, shards: 6 }, rested: { gold: 1000, essence: 100 },
    bright: { gold: 900, essence: 90, shards: 8 }, lore: { essence: 250, shards: 18 }, events: { gold: 1200, shards: 14 }, early: { gold: 800, essence: 80 }, earlyAll: { essence: 400, shards: 35 },
  } satisfies Record<string, Price>,
};
/** Gebiete, die man „Am frühen Morgen“ bereisen kann, und der Merker im Spielstand, sobald dort eine Morgenaufgabe geschafft ist */
export const EARLY_REGIONS: readonly RegionId[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
export const earlyFlag = (r: RegionId) => `early_${r}`;
