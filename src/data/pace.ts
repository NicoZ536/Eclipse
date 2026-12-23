/**
 * Tempo des Fortschritts: alle Stellschrauben, die bestimmen, wie lange der Weg von Level 1 bis zum Vollausbau dauert (docs/FORTSCHRITT.md).
 * Nachmessen: `TEMPO=1 npx vitest run tests/meta.tempo.test.ts`. Seltenheit der Funde: `RARITY_DEF` (data/items/generate.ts) und Pechschutz (sim/loot.ts).
 */
import type { DifficultyId, RegionId } from '../contracts/ids';

/** Fassung der Erfahrungskurve. Bei jeder Änderung an `XP` erhöhen und die alte Kurve in `OLD_XP` aufnehmen: Angefangene Balken behalten so ihren Anteil. */
export const XP_CURVE = 2;
/** Bedarf wächst mit `level ** grow`; dazu ein Anstieg, der ab Level `bend` überwiegt. */
const XP = { base: 480, grow: 1.32, bend: 24, steep: 9 };
/** Erfahrung für den Aufstieg von `level` auf `level + 1`. */
export const xpForLevel = (level: number): number => Math.round((XP.base * level ** XP.grow * (1 + (level / XP.bend) ** XP.steep)) / 10) * 10;
/** Auf Höchstlevel: so viel Erfahrung füllt eine Leiste der „Nachglut“, etwa eine gute Expedition. */
export const AFTERGLOW_XP = 50000;
/** Frühere Kurven: Bedarf je Level und Nachglut. */
export const OLD_XP: Record<number, { level(l: number): number; afterglow: number }> = {
  1: { level: (l) => Math.round((230 * l * (1 + (l / 19) ** 3)) / 10) * 10, afterglow: 34060 },
};

/** Ab diesem Level öffnet sich ein Gebiet, sobald der Boss davor besiegt ist: etwa drei Expeditionen je Gebiet. Offenes bleibt immer offen. */
export const REGION_FROM: Partial<Record<RegionId, number>> = { valtheris: 4, sanctum: 6, ashlands: 9, citadel: 12 };
/** Dasselbe für Schwierigkeitsgrade: Sie folgen nicht im Paket auf den Endboss, und niemand gerät viel zu früh hinein. */
export const DIFFICULTY_FROM: Partial<Record<DifficultyId, number>> = { nightmare: 16, eclipse: 27 };

/** Aufschlag auf die Grundkosten der Gebäude je Stufe: Gold und alles übrige. */
export const BUILDING_PACE = { gold: [1.8, 2, 4], goods: [1, 2, 3] };
/** Essenz im Heiligtum: Faktor auf den ersten Rang, und um so viel steiler steigt jeder weitere. */
export const SANCTUARY_PACE = { first: 1.8, growth: 1.15 };
/** Verstärken: Faktor auf Gold und Essenz; ab Schmiedestufe 6 kostet jede Stufe um `late` mehr. Mehr Expeditionen je Level sollen Helden nicht stärker in dieselben Gebiete schicken. */
export const FORGE_PACE = { cost: 2, late: 0.2 };

/**
 * Freie Aufträge je Etappe, bevor der Schritt der Geschichte kommt. Die einzige Stellschraube für die Länge eines Kapitels:
 * Läufe bis zum Boss = Summe + Zahl der Etappen + 1. Kapitel 1 bleibt bei höchstens elf, weil es dort nur den Wald gibt.
 */
export const CHAPTER_QUESTS: Partial<Record<RegionId, readonly number[]>> = { woods: [1, 2, 1, 2], valtheris: [3, 2, 3, 2, 3], sanctum: [3, 2, 3, 2, 3], ashlands: [3, 2, 3, 2, 3], citadel: [3, 2, 3, 2, 3] };
/** So viele Niederlagen in Folge am selben Schritt, dann wird er leichter: ein Level niedriger, ein Segen und ein Trank dazu. */
export const QUEST_MERCY = 2;
