/**
 * Tempo des Fortschritts: alle Stellschrauben, die bestimmen, wie lange der Weg von Level 1 bis zum Vollausbau dauert (docs/FORTSCHRITT.md).
 * Nachmessen: `TEMPO=1 npx vitest run tests/meta.tempo.test.ts`. Zwei Stellungen, ein Schalter: `CHAPTERS_LIVE`.
 */
import type { ChapterId, DifficultyId, RegionId } from '../contracts/ids';

/**
 * DER Schalter für den Umbau zu Kapiteln (docs/FORTSCHRITT.md). `false`: Das Spiel verhält sich wie Fassung 34, also freie Expeditionen, bisherige Kurve,
 * Kosten und Freischaltungen, und `story.chapters` wird nie geschrieben. `true`: Kapitel mit Aufträgen und das langsamere Tempo.
 */
export const CHAPTERS_LIVE = true;

/** Alles, worin sich die beiden Stellungen unterscheiden */
export interface Pace {
  /** Aufträge statt freier Expedition */ chapters: boolean;
  /** Fassung der Erfahrungskurve, siehe `CURVES` */ curve: number;
  /** Ab diesem Level öffnet sich ein Gebiet oder Grad, sobald der Boss davor besiegt ist; fehlt = sofort. Offenes bleibt immer offen. */ regionFrom: Partial<Record<RegionId, number>>; difficultyFrom: Partial<Record<DifficultyId, number>>;
  /** Aufschlag auf die Grundkosten der Gebäude je Stufe: Gold und alles übrige */ building: { gold: readonly number[]; goods: readonly number[] };
  /** Essenz im Heiligtum: Faktor auf den ersten Rang, und um so viel steiler steigt jeder weitere */ sanctuary: { first: number; growth: number };
  /** Verstärken: Faktor auf Gold und Essenz; ab Schmiedestufe 6 kostet jede Stufe um `late` mehr. Mehr Expeditionen je Level sollen Helden nicht stärker in dieselben Gebiete schicken. */ forge: { cost: number; late: number };
  /** Herstellen in der Schmiede: Faktor auf Essenz und Splitter. Splitter sammeln sich über einen Durchgang an, Essenz fehlt überall. */ craft: { essence: number; shards: number };
  /** Auftragsarbeit in der Schmiede: ein bestimmtes Teil eines begonnenen Sets. Gold wächst mit dem Level, die Rohstoffe kommen aus allen bereisten Gebieten. `null` = gibt es nicht. */ commission: { smithy: number; gold: number; goods: number; shards: number; /** so viele Level muss ein vorhandenes Teil zurückliegen */ stale: number } | null;
  /** Gewicht und Mindestlevel der seltenen Stufen beim Würfeln */ rarity: Record<'epic' | 'legendary' | 'mythic', { weight: number; minLevel: number }>;
  /** Pechschutz: ab `soft` Funden ohne Legendäres steigt das Glück, bei `hard` ist der nächste sicher, ab Gegenstandslevel `from` */ pity: { soft: number; hard: number; from: number };
  /** erster Schwierigkeitsgrad, dessen erster Bosssieg Legendäres bringt (1 = Veteran) */ bossLegend: number;
  /** Dasselbe in Aufträgen: Sie bringen weniger Funde als eine freie Expedition mit Boss, und jedes Kapitel hat nur einen Bosskampf. Deshalb kürzerer Pechschutz und ein Einzelstück für jeden Abschluss (docs/BEUTE.md). */ quest: { pity: { soft: number; hard: number }; bossLegend: boolean; /** streckt (über 1) oder verkürzt den Pechschutz je Gebiet: Sonst trägt man vor der letzten Etappe schon überall Einzelstücke, und dort verbessert kein Fund mehr */ stretch: Partial<Record<RegionId, number>>; /** Auf Gebietslevel 11, linear von 1 auf Level 1 und bis Level 17 weiter: Leben der Gegner, Größe der Wellen. So hält es mit der Ausrüstung Schritt. */ foeHp: number; /** Anteil des Zuschlags auf das Leben je Gebiet, sonst 1 */ ease?: Partial<Record<RegionId, number>>; foes: number; /** Fundchance für Ausrüstung auf jedem Level; der sichere Fund aus Truhe und Boss bleibt sicher */ items: number };
  /** Lohn der ersten Mission */ prolog: { gold: number; essence: number };
  /** Erfahrung je Gegner und Kopf nach Gruppengröße 1 bis 4 */ partyXp: readonly number[];
  /** Schattenläufer: etwas zäher, weil er mit Bots am häufigsten fiel */ shade: { lifesteal: number; hp: number; note: string };
  /** Arkanist: hatte als Einziger keine eigene Heilung und das wenigste Leben; waren die Tränke leer, fiel er (docs/befunde/fehler-regeln.md) */ arcanist: { lifesteal: number; hp: number; note: string };
  /** Seelenrufer: fiel mit knapper Ausrüstung doppelt so oft wie die anderen. Sein Kampf dauert am längsten, und Geleit heilt erst, wenn jemand fällt (docs/befunde/fehler-q6.md) */ soulcaller: { lifesteal: number; hp: number; note: string };
  /** Eclipse-Strahl der Akolythen: So lange vor dem Schuss (Sekunden) bleibt die Richtung stehen. Sonst dreht er bis zuletzt mit, und ab vier Metern läuft ihm niemand davon; das traf vor allem den Arkanisten. */ beamLock: number;
}
const BEFORE: Pace = {
  chapters: false, curve: 1, regionFrom: {}, difficultyFrom: {}, building: { gold: [1, 1, 1], goods: [1, 1, 1] }, sanctuary: { first: 1, growth: 1 }, forge: { cost: 1, late: 0 }, craft: { essence: 1, shards: 1 }, commission: null,
  rarity: { epic: { weight: 30, minLevel: 3 }, legendary: { weight: 5, minLevel: 5 }, mythic: { weight: 0.5, minLevel: 24 } }, pity: { soft: 30, hard: 75, from: 5 }, bossLegend: 1, quest: { pity: { soft: 30, hard: 75 }, bossLegend: false, stretch: {}, foeHp: 1, foes: 1, items: 1 },
  prolog: { gold: 180, essence: 12 }, partyXp: [1, 1, 0.82, 0.72], shade: { lifesteal: 0, hp: 16, note: '' }, arcanist: { lifesteal: 0, hp: 14, note: '' }, soulcaller: { lifesteal: 0, hp: 18, note: '' }, beamLock: 0,
};
/** Gebiete im neuen Tempo: etwa drei Expeditionen je Gebiet. Grade folgen nicht im Paket auf den Endboss, und niemand gerät viel zu früh hinein. */
export const REGION_FROM: Partial<Record<RegionId, number>> = { valtheris: 4, sanctum: 6, ashlands: 9, citadel: 12 };
export const DIFFICULTY_FROM: Partial<Record<DifficultyId, number>> = { nightmare: 16, eclipse: 27 };
const CHAPTERS_PACE: Pace = {
  chapters: true, curve: 2, regionFrom: REGION_FROM, difficultyFrom: DIFFICULTY_FROM, building: { gold: [1.8, 2, 2.5], goods: [1, 2, 3.3] }, sanctuary: { first: 1.8, growth: 1.15 }, forge: { cost: 2, late: 0.2 }, craft: { essence: 0.6, shards: 2.5 }, commission: { smithy: 2, gold: 700, goods: 540, shards: 20, stale: 3 },
  rarity: { epic: { weight: 22, minLevel: 3 }, legendary: { weight: 3, minLevel: 10 }, mythic: { weight: 0.2, minLevel: 24 } }, pity: { soft: 50, hard: 100, from: 10 }, bossLegend: 2, quest: { pity: { soft: 30, hard: 60 }, bossLegend: true, stretch: { sanctum: 1.6, ashlands: 2, citadel: 0.8 }, foeHp: 2.2, ease: { sanctum: 0.65 } /* Ertrunkene, Priester und Hexen halten ohnehin länger durch */, foes: 1.25, items: 0.6 } /* mehr Kampf statt Laufweg, und zwar zähere Gegner statt mehr: Mehr Hexen im Heiligtum rufen einander Verstärkung, seit jeder Auftrag seine eigene kurze Karte hat (docs/MISSIONEN.md, Regel 8) */,
  prolog: { gold: 360, essence: 24 }, partyXp: [1, 0.85, 0.68, 0.55], shade: { lifesteal: 0.04, hp: 20, note: ', jeder Treffer heilt ein wenig' }, arcanist: { lifesteal: 0.04, hp: 18, note: '. Jeder Treffer heilt ein wenig' }, soulcaller: { lifesteal: 0.03, hp: 18, note: '. Auch eigene Treffer heilen dich ein wenig' }, beamLock: 0.2,
};
let current = CHAPTERS_LIVE ? CHAPTERS_PACE : BEFORE;
/** Die geltende Stellung. Immer beim Rechnen fragen, nie beim Laden eines Moduls festhalten. */
export const pace = (): Pace => current;
/** Andere Stellung für Tests, Bots und `?kapitel` (nur beim Entwickeln, app/kapitel.ts). Ohne Angabe gilt wieder der Schalter. Das Spiel selbst ruft das nie auf. */
export function usePace(chapters: boolean = CHAPTERS_LIVE) { current = chapters ? CHAPTERS_PACE : BEFORE; }
/** Rechnet `work` in einer Stellung und stellt danach die vorige wieder her. */
export function withPace<T>(chapters: boolean, work: () => T): T { const was = current; usePace(chapters); try { return work(); } finally { current = was; } }

const ten = (n: number) => Math.round(n / 10) * 10;
/**
 * Erfahrungskurven nach Fassung: Bedarf je Level und Nachglut (so viel füllt auf Höchstlevel eine Leiste, etwa eine gute Expedition).
 * Nie ändern, nur anhängen: Angefangene Balken behalten so beim Wechsel ihren Anteil. 2 ist auf die Kapitel gelegt: Wer sie spielt, hält etwa mit dem Level der Etappen Schritt (tests/quests.career.ts).
 */
export const CURVES: Record<number, { level(l: number): number; afterglow: number }> = {
  1: { level: (l) => ten(230 * l * (1 + (l / 19) ** 3)), afterglow: 34060 },
  2: { level: (l) => ten(480 * l ** 1.32), afterglow: 50000 },
};
/** Zuschlag eines Auftrags auf diesem Gebietslevel; ohne Auftrag 1. In Gruppen gelten nur drei Zehntel: Zahl und Leben der Gegner steigen dort schon durch `PARTY` (sim/party), und der Begleiter, der heilt, fehlt. */
export const questScale = (k: 'foeHp' | 'foes', quest?: { level: number }, players = 1, region?: RegionId): number => (quest ? 1 + ((current.quest[k] - 1) * (players > 1 ? 0.3 : 1)) * (k === 'foeHp' && region ? easeOf(region) : 1) * Math.min(1.6, (quest.level - 1) / 10) : 1);
/** Anteil des Zuschlags auf das Leben, den ein Gebiet verträgt. Gilt auch auf Rückwegen und hinter Türen dort. */
export const easeOf = (region: RegionId): number => current.quest.ease?.[region] ?? 1;
/** Erfahrung für den Aufstieg von `level` auf `level + 1`. */
export const xpForLevel = (level: number): number => CURVES[current.curve]!.level(level);
export const afterglowXp = (): number => CURVES[current.curve]!.afterglow;
/** Vermerk der Kurve an einem Charakter. Die erste steht nie im Stand: So gleicht er Zeichen für Zeichen dem früheren Aufbau. */
export const curveMark = (): { xpCurve?: number } => (current.curve > 1 ? { xpCurve: current.curve } : {});

/**
 * Freie Aufträge je Etappe, bevor der Schritt der Geschichte kommt. Die einzige Stellschraube für die Länge eines Kapitels:
 * Läufe bis zum Boss = Summe + Zahl der Etappen + 1. Nie mehr, als es Neues gibt (Vorrat, Rückwege, Wunsch und was in früheren Kapiteln liegen blieb), sonst verlangt meta/chapters von selbst weniger: Bis zum Durchspielen muss niemand einen Auftrag zweimal spielen.
 */
export const CHAPTER_QUESTS: Partial<Record<ChapterId, readonly number[]>> = { /* der letzte Wert gilt vor dem Jägerhaus */ doors: [0, 1, 1, 1, 1, 1, 1, 2], woods: [1, 2, 1, 2], valtheris: [5, 5, 6, 6, 6], sanctum: [5, 5, 6, 6, 6], ashlands: [5, 5, 6, 6, 6], citadel: [5, 5, 6, 6, 6], frostcrown: [2, 3, 2, 2, 2], lightsands: [0, 2, 2, 2, 3], skychain: [0, 1, 2, 3, 0], /** Der erste Auftrag kommt sofort: Vorher kennt auf den Inseln niemand die Helden */ mistsea: [0, 2, 2, 3, 2], undercity: [0, 2, 2, 2, 3], morningland: [0, 2, 2, 2, 3] };
/** So viele waren es in jeder Etappe ab Kapitel 2, bevor `ChapterSave.need` mitgeschrieben wurde: Eine damals angefangene Etappe verlangt nicht nachträglich mehr. */
export const QUESTS_BEFORE = 4;
/** So viele Niederlagen in Folge am selben Schritt, dann wird er leichter: ein Level niedriger, ein Segen und ein Trank dazu. */
export const QUEST_MERCY = 2;
