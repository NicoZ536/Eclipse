/**
 * Stellschrauben der nachgelieferten Etappen (docs/INHALTE.md): Level, Preise und Belohnungen an einer Stelle,
 * damit sie sich verschieben lassen, wenn sich die Länge des Hauptspiels ändert. Gegnerwerte wachsen von selbst mit dem Level des Gebiets.
 */
import type { CaptainId, ChapterId, RegionId, ResourceId } from '../contracts/ids';
import { pace } from './pace';
type Price = Partial<Record<ResourceId, number>>;

/** So viele Etappen sind im Spiel freigeschaltet, der Reihe nach (0 bis 8). Zum Veröffentlichen der nächsten Etappe nur diese Zahl erhöhen. */
const RELEASED: number = 8;
/**
 * Jede Etappe baut auf den vorigen auf. Aus heißt: Sie kommt im Spiel nicht vor, auch nicht als verschlossener Ort.
 * `VITE_ETAPPEN` geht vor, damit sich auch eine freigegebene Etappe wieder ausschalten lässt (`0`).
 * Beim Entwickeln schaltet `VITE_ETAPPEN=3` bis zu dieser Etappe ein und `alle` sämtliche (so auch in den Tests, siehe vite.config); der Server liest dieselbe Angabe aus seiner Umgebung.
 */
function upTo(stage: number): boolean {
  const v = import.meta.env?.VITE_ETAPPEN ?? (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VITE_ETAPPEN;
  return v ? v === 'alle' || Number(v) >= stage : RELEASED >= stage;
}
/** Die Winterburg öffnet sich nach dem Sieg über das Herz der Eclipse */
export const FROST_READY: boolean = upTo(1);
export const DOORS_READY: boolean = upTo(2);
/** Jorid zeichnet die Hauptleute erst, wenn sie aus ihrem Jagdhaus befreit ist */
export const HUNTS_READY: boolean = upTo(3);
/** Zum Leuchtturm weist erst das elfte Kettenglied den Weg */
export const LIGHT_READY: boolean = upTo(4);
/** Die Kette hinauf: Erst wenn es in der Wüste wieder Tag wird, sieht man, dass sie jede Nacht nachwächst */
export const CHAIN_READY: boolean = upTo(5);
/** Von der Kette aus sieht man die Lichter im Nebelmeer */
export const SEA_READY: boolean = upTo(6);
/** Der Schlüssel zur Kellertür liegt auf der letzten Insel */
export const UNDERCITY_READY: boolean = upTo(7);
/** Das Land im Morgen: der letzte Ort */
export const MORNING_READY: boolean = upTo(8);

/** Irgendeine Etappe ist frei */ export const STAGES_READY: boolean = FROST_READY;
/**
 * Nach Kapitel 5 wächst ein Held kaum noch über das Level, aber stark über Ausrüstung, Schmiede und Heiligtum. Das Level der Gebiete allein hält damit nicht Schritt:
 * Gemessen war jede Etappe ab der vierten leichter als die erste. Darum sind Gegner dort zäher (`hp`) und schlagen härter zu (`power`), und Erfahrung und Vorräte wachsen mit (`reward`).
 * Gegenstände bekommen davon keine höheren Zahlen, ältere Einzelstücke und Sets bleiben brauchbar. Zahlen: docs/befunde/fortschritt-etappen.md.
 */
export interface Grit { hp: number; power: number; reward: number; /** Aussicht, dass der gezielte Fund am Ziel ein Einzelstück oder Set-Teil ist; sonst ist er episch. Jeder Grad bringt ein Fünftel mehr */ prize: number }
export const GRIT: Partial<Record<RegionId, Grit>> = {
  frostcrown: { hp: 1.4, power: 1.35, reward: 1.1, prize: 0.35 }, lightsands: { hp: 2.6, power: 2.1, reward: 1.2, prize: 0.5 }, skychain: { hp: 2.5, power: 2, reward: 1.2, prize: 0.25 },
  mistsea: { hp: 2.5, power: 2.4, reward: 1.3, prize: 0.5 }, undercity: { hp: 2.5, power: 2.5, reward: 1.35, prize: 0.5 }, morningland: { hp: 2.5, power: 2.7, reward: 1.4, prize: 0.6 },
};
/**
 * Kapitel nach dem Ende (docs/befunde/kapitel-frostkrone.md): fünfzehn Läufe statt zwei. Damit Level 30 trotzdem erst in den letzten Etappen kommt, bringt jeder Auftrag nur `xp` der üblichen Erfahrung; das gilt auch für seine Rückwege in alte Gebiete.
 * `hp` ersetzt dort den Zuschlag auf das Leben, den Aufträge der Kapitel 1 bis 5 haben (pace, `foeHp`): In diesen Gebieten steckt die Zähigkeit schon in `GRIT`.
 */
export const QUEST_GRIT: Partial<Record<ChapterId, { xp: number; hp: number; /** `hp` auf den Rückwegen in alte Gebiete, wo kein `GRIT` hilft; fehlt = wie jeder Auftrag des Gebiets */ back?: number; /** Leben von Boss und Zwischenboss; fehlt = halber Zuschlag wie überall */ boss?: number; /** Leben von Schützlingen: Sie tragen keine Ausrüstung, die Gegner schlagen dort aber viel härter zu */ ward?: number; /** Schaden der Gegner in Aufträgen */ power?: number }>> = { doors: { xp: 0.07, hp: 2 }, frostcrown: { xp: 0.08, hp: 1.2 }, lightsands: { xp: 0.035, hp: 1.3, back: 2, boss: 1.4 }, skychain: { xp: 0.04, hp: 1.1, back: 2 }, mistsea: { xp: 0.03, hp: 1.35, back: 2 }, undercity: { xp: 0.035, hp: 1.3, back: 2, boss: 1.6 }, morningland: { xp: 0.035, hp: 1.2, back: 2, boss: 1.3, ward: 1.7, power: 0.85 } };
/** Belohnungen des Wüstenkapitels, nur dort und nur für den, der sie hat (sim/world/sands): Hitze unter dem Kopftuch, Dauer des Strahls nach der Kurbel in s, Schaden an Geblendeten zusätzlich, Abkühlen im Schatten */
export const SAND_PERK = { scarf: 0.75, hold: 13, glare: 0.1, cool: 2 } as const;
/**
 * Freie Expeditionen, Türen und Jagden: so viel der üblichen Erfahrung bekommt, wer das Herz der Eclipse schon besiegt hat, in alten (`old`) und in neuen Gebieten (`fresh`).
 * Seit die Kapitel länger sind, kommt ein Held mit Level 28 statt 23 dort an; gemessen stand er sonst schon nach den Jagden auf Level 30. Ohne Etappen bleibt alles beim Alten.
 */
export const LATE_XP = { old: 0.045, fresh: 0.15 };
/** Wärter und Hauptleute stehen in alten Gebieten, sind aber für Helden nach der Frostkrone gemacht: Auf keinem Grad halten sie weniger aus als so viel. Ab Albtraum ist der Grad selbst härter. */
export const GUARD_FLOOR = { hp: 1.5, power: 1.5 };
/** Nach einer Niederlage in einem dieser Gebiete bleibt bis zum nächsten Sieg dort nur dieser Teil der zusätzlichen Härte. Meta setzt den Merker, er wird nie gespeichert. */
export const GRIT_EASE = 0.5, easeFlag = (r: RegionId) => `ease_${r}`;
/** Härte eines Gebiets für diese Gruppe; `eased`: jemand ist hier zuletzt gescheitert */
export function gritFor(r: RegionId, eased: boolean): Grit | undefined { const g = GRIT[r], k = GRIT_EASE; return g && eased ? { ...g, hp: 1 + (g.hp - 1) * k, power: 1 + (g.power - 1) * k } : g; }
/** Der erste Sieg über den Boss einer Etappe: so viel vom Erfahrungsbalken des Helden kommt dazu */
export const STAGE_FIRST_XP = 0.12;

/** E1 · Die Frostkrone */
export const FROST = {
  /** Mit Kapiteln endet die Zitadelle auf Level 26, ohne liegt sie auf 21. Die Winterburg folgt danach. */ get level() { return pace().chapters ? 27 : 22; },
  lantern: { level: 20, cost: { gold: 1500, essence: 180, wintersilver: 20 } as Price },
  goals: {
    nurse: { gold: 1100, essence: 110, shards: 10 }, nurseDark: { essence: 500, shards: 40 }, warden: { gold: 500, essence: 50, shards: 4 }, unfrozen: { gold: 700, essence: 80 },
    fires: { gold: 900, essence: 90 }, lore: { essence: 200, shards: 15 }, events: { gold: 1000, shards: 12 }, lantern: { essence: 100, shards: 8 },
  } satisfies Record<string, Price>,
};

/** E6 · Das Nebelmeer */
export const SEA = {
  /** Ein Level über der Kette; jedes entzündete Feuer hebt die übrigen Inseln um ein Level */ get level() { return CHAIN.level + 1; },
  /** Ausbau des Boots bei Swantje: Preis je Stufe */ boat: [{ gold: 900, essence: 90, seaamber: 12 }, { gold: 1800, essence: 180, seaamber: 24 }, { gold: 3200, essence: 320, seaamber: 40 }] as Price[],
  /** Mahlzeit bei Onno vor der Abfahrt */ meal: { gold: 120, seaamber: 3 } as Price,
  goals: {
    captain: { gold: 1200, essence: 120, shards: 12 }, captainDark: { essence: 550, shards: 45 }, fires: { gold: 900, essence: 90 }, allFires: { gold: 1400, shards: 14 }, dry: { gold: 1200, essence: 120, shards: 8 },
    salvage: { gold: 1000, essence: 100 }, keepers: { gold: 1100, essence: 110, shards: 8 }, events: { gold: 1000, shards: 12 }, lore: { essence: 200, shards: 15 }, family: { gold: 700, essence: 70 },
  } satisfies Record<string, Price>,
};

/** E2 · Vereiste Türen */
export const DOOR = {
  /** Orte und Beute richten sich nach den Helden, denn mit Linns Laterne sind sie stärker als das Gebiet davor: so viele Level über ihrem Mittel, nie unter dem Gebiet. Gemessen mit erspielten Helden, darunter fällt der Wärter, bevor man seine Regel sieht */ above: 2, /** Leben des letzten Wärters im Kapitel gegenüber den übrigen */ last: 1.45,
  /** Erfahrung für jeden Sieg über einen Wärter */ xp: 120,
  goals: {
    first: { gold: 700, essence: 70 }, half: { gold: 1400, essence: 140, shards: 10 }, all: { essence: 500, shards: 40 }, hard: { essence: 300, shards: 25 },
    unscathed: { gold: 900, essence: 90 }, trick: { gold: 1000, essence: 100, shards: 8 }, jorid: { gold: 600, essence: 60 }, guests: { gold: 1200, shards: 12 },
  } satisfies Record<string, Price>,
};

/** E3 · Das Jagdbrett */
export const HUNT = {
  /** Level über dem Mittel der Helden, nie unter dem Gebiet */ above: 0, /** Mehr Leben als im Kampfblatt: Sonst fällt ein Hauptmann gegen erspielte Helden, bevor man seine Gewohnheit sieht. Höheres Level statt mehr Leben überfordert Helden mit schwacher Ausrüstung */ tough: 2.9, /** Wer sich schneller besiegen lässt, hält mehr aus und umgekehrt: So dauern alle Jagden ähnlich lang */ each: { cap_banner: 1.5, cap_shield: 1.2, cap_houndmaster: 1.1, cap_surgeon: 0.9, cap_twins: 0.75, cap_drummer: 0.75, cap_watcher: 0.9 } as Partial<Record<CaptainId, number>>, /** So viel härter schlägt er zu */ fist: 1.2,
  /** Im Versteck gibt es kein Zurück mehr: so viel zäher kämpft er dort, bei gleichem Anteil an Leben */ last: 1.35,
  /** So viel Leben verliert ein Hauptmann vorab je gelesener Spur: Man weiß, wie er kämpft */ insight: 0.06,
  /** Jagden im eigenen Abschnitt: Leben und Schaden der Soldaten unterwegs (ersetzt die Zuschläge der Gebiete), Anteil der üblichen Erfahrung */ grit: { hp: 4, power: 1.8, xp: 0.3 },
  xp: 150, /** Glieder, ab denen Jorid weitere Hauptleute zeichnet und schwerere Aufträge aushängen */ tiers: [0, 3, 6],
  /** Lohn fürs erste Mal; jede Wiederholung bringt `again` davon */ link: { gold: 600, essence: 60, shards: 6 } as Price, again: 0.5,
  jobs: [{ gold: 350, essence: 40 }, { gold: 600, essence: 70, shards: 4 }, { gold: 900, essence: 110, shards: 9 }] as Price[],
  goals: {
    first: { gold: 700, essence: 70 }, half: { gold: 1500, essence: 150, shards: 12 }, all: { essence: 600, shards: 50 }, hard: { essence: 350, shards: 30 },
    jobs: { gold: 900, essence: 90 }, jobsMany: { gold: 2000, shards: 20 }, tracks: { gold: 800, essence: 80 }, rules: { essence: 250, shards: 20 },
  } satisfies Record<string, Price>,
};

/** E4 · Die Wüste am Leuchtturm */
export const LIGHT = {
  /** Zwei Level über der Winterburg: Dazwischen liegen die Türen und das ganze Jagdbrett */ get level() { return FROST.level + 2; },
  /** Merker, die den Weg öffnen: elf Glieder und Jorids letztes Gespräch */ gate: ['links_11', 'talk_jorid_done'],
  mirror: { level: 24, cost: { gold: 2200, essence: 260, sunglass: 24 } as Price },
  goals: {
    keeper: { gold: 1400, essence: 140, shards: 12 }, keeperDark: { essence: 600, shards: 50 }, marshal: { gold: 700, essence: 70, shards: 6 }, cool: { gold: 900, essence: 100 },
    cranks: { gold: 1100, essence: 110 }, lore: { essence: 240, shards: 18 }, events: { gold: 1200, shards: 14 }, mirror: { essence: 120, shards: 10 },
    link: { gold: 1500, essence: 150, shards: 12 }, bell: { gold: 700, essence: 80 }, finds: { essence: 260, shards: 20 }, jobs: { gold: 1300, shards: 14 },
  } satisfies Record<string, Price>,
};

/** E5 · Die Kette hinauf */
export const CHAIN = {
  /** Ein Level über dem Leuchtturm */ get level() { return LIGHT.level + 1; },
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

/** E7 · Die Unterstadt von Valtheris */
export const UNDER = {
  /** Ein Level über dem Nebelmeer */ get level() { return SEA.level + 1; },
  /** Gegner im zweiten Gebiet eines Gangs: so viele Level über dem ersten */ tunnelStep: 1,
  goals: {
    osric: { gold: 1500, essence: 150, shards: 12 }, osricDark: { essence: 600, shards: 50 }, crier: { gold: 700, essence: 70, shards: 5 }, quiet: { gold: 1000, essence: 110 },
    bells: { gold: 1100, essence: 100 }, lore: { essence: 260, shards: 18 }, events: { gold: 1200, shards: 14 }, tunnel: { gold: 1600, essence: 160, shards: 15 },
  } satisfies Record<string, Price>,
};

/** E8 · Das Land im Morgen */
export const MORNING = {
  /** Der letzte Ort: zwei Level über dem Nebelmeer, dazwischen liegt die Unterstadt */ get level() { return SEA.level + 2; },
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
