/**
 * Stellschrauben der nachgelieferten Etappen (docs/INHALTE.md): Level, Preise und Belohnungen an einer Stelle,
 * damit sie sich verschieben lassen, wenn sich die Länge des Hauptspiels ändert. Gegnerwerte wachsen von selbst mit dem Level des Gebiets.
 */
import type { ResourceId } from '../contracts/ids';
import { pace } from './pace';
type Price = Partial<Record<ResourceId, number>>;

/**
 * Schalter: je Etappe einer, sie bauen aufeinander auf. Aus heißt: Die Etappe kommt im Spiel nicht vor, auch nicht als verschlossener Ort.
 * Alles hier geschieht nach dem Sieg über das Herz der Eclipse, also nach Kapitel 5.
 */
const ON = { frost: upTo(1), doors: upTo(2), hunts: upTo(3), /** E4 (Wüste) schiebt sich davor, sobald es sie gibt */ chain: upTo(5) };
/** Etappen, die noch nicht erscheinen: im Spiel aus; beim Entwickeln `VITE_ETAPPEN=1` bis zu dieser Etappe an, mit `alle` (so auch in den Tests) sämtliche */
function upTo(stage: number): boolean { const v = import.meta.env?.VITE_ETAPPEN; return v === 'alle' || Number(v) >= stage; }
export const FROST_READY: boolean = ON.frost;
export const DOORS_READY: boolean = ON.frost && ON.doors;
/** Jorid zeichnet die Hauptleute erst, wenn sie aus ihrem Jagdhaus befreit ist */
export const HUNTS_READY: boolean = DOORS_READY && ON.hunts;
/** Die Kette hinauf: Der Weg öffnet sich mit dem Sieg über das Herz der Eclipse */
export const CHAIN_READY: boolean = HUNTS_READY && ON.chain;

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

/** E5 · Die Kette hinauf */
export const CHAIN = {
  /** Ein Level über der Frostkrone */ get level() { return pace().chapters ? 28 : 23; },
  /** So viele Glieder höher werden die Gegner ein Level stärker, höchstens `most` Level; daran hängt auch die Beute */ perLevel: 2, most: 8,
  /** Danach wächst nur noch ihre Kraft: ab dieser Höhe je Glied so viel mehr Leben und Schaden */ steep: { from: 12, hp: 0.07, power: 0.045 },
  /** Mehr Lohn je Last */ burden: 0.15,
  /** Erfahrung für jedes gelöste Glied, dazu kommt die für Gegner */ xp: 26,
  /** Lohn der Kette des Tages, einmal je Tag und Höhe */ daily: [{ at: 5, gift: { gold: 600, essence: 60 } as Price }, { at: 10, gift: { gold: 1000, essence: 110, shards: 8 } as Price }],
  goals: {
    first: { gold: 700, essence: 70 }, ten: { gold: 1200, essence: 120, shards: 8 }, twenty: { essence: 400, shards: 30 }, thirty: { essence: 900, shards: 70 },
    smiths: { gold: 1500, essence: 150, shards: 12 }, days: { gold: 1200, shards: 12 }, burdens: { essence: 350, shards: 25 }, links: { gold: 2500, shards: 20 },
  } satisfies Record<string, Price>,
};
