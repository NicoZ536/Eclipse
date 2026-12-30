/** Werte auf Gegenständen: Größenordnung je Level, erlaubte Slots, Namensteile und Anzeige. */
import { classKin } from '../contracts/ids';
import type { ClassId, Element } from '../contracts/ids';
import { ELEMENTS } from '../contracts/ids';
import type { AffixStat, AttributeId, ItemSlotType } from '../contracts/meta';

/** flat = Zahl, percent = Anteil (0.05 = 5 %) */
export type StatFormat = 'flat' | 'decimal' | 'percent';
export interface AffixDef {
  stat: AffixStat; label: string; format: StatFormat;
  /** Einheitsgröße: base + perLevel × Gegenstandslevel */ base: number; perLevel: number;
  /** Slots, auf denen der Wert als Affix erscheint */ slots: ItemSlotType[];
  weight: number;
  /** Beiwort (Stamm ohne Endung) und nachgestellter Zusatz für Namen */ adj: string; suffix: string;
}

const ALL: ItemSlotType[] = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring'];
const d = (stat: AffixStat, label: string, format: StatFormat, base: number, perLevel: number, slots: ItemSlotType[], weight: number, adj: string, suffix: string): AffixDef => ({ stat, label, format, base, perLevel, slots, weight, adj, suffix });
const elem = (e: Element, label: string, adj: string, suffix: string) => d(`elem_${e}`, label, 'percent', 0.04, 0.0012, ['weapon', 'offhand', 'amulet', 'ring'], 0.35, adj, suffix);

export const AFFIXES: readonly AffixDef[] = [
  d('strength', 'Stärke', 'flat', 1.6, 0.24, ALL, 1, 'wuchtig', 'des Bären'),
  d('dexterity', 'Geschicklichkeit', 'flat', 1.6, 0.24, ALL, 1, 'flink', 'des Luchses'),
  d('intelligence', 'Intelligenz', 'flat', 1.6, 0.24, ALL, 1, 'weise', 'der Eule'),
  d('vitality', 'Vitalität', 'flat', 1.6, 0.24, ALL, 1, 'zäh', 'des Auerochsen'),
  d('maxHp', 'Leben', 'flat', 10, 2.6, ['offhand', 'helm', 'chest', 'legs', 'boots'], 1.2, 'robust', 'des Lebens'),
  d('armor', 'Rüstung', 'flat', 4, 1, ['offhand', 'helm', 'chest', 'gloves', 'legs', 'boots'], 1.1, 'gehärtet', 'des Bollwerks'),
  d('resist', 'Widerstand', 'percent', 0.015, 0.0005, ['offhand', 'helm', 'chest', 'legs', 'boots'], 0.9, 'gesegnet', 'der Abwehr'),
  d('hpRegen', 'Lebensregeneration', 'decimal', 0.5, 0.07, ['chest', 'legs', 'ring'], 0.7, 'lebendig', 'der Genesung'),
  d('power', 'Kraft', 'flat', 1, 0.22, ['weapon', 'offhand', 'gloves', 'amulet', 'ring'], 1.2, 'mächtig', 'der Gewalt'),
  d('critChance', 'Kritische Trefferchance', 'percent', 0.012, 0.0004, ['weapon', 'offhand', 'helm', 'gloves', 'ring'], 1, 'tückisch', 'des Henkers'),
  d('critDamage', 'Kritischer Schaden', 'percent', 0.05, 0.0016, ['weapon', 'gloves', 'amulet', 'ring'], 1, 'grausam', 'der Vergeltung'),
  d('attackSpeed', 'Angriffstempo', 'percent', 0.02, 0.0006, ['weapon', 'gloves', 'ring'], 0.9, 'rasend', 'des Sturms'),
  d('moveSpeed', 'Lauftempo', 'percent', 0.02, 0.0005, ['boots'], 1.6, 'rastlos', 'der Wanderer'),
  d('cdr', 'Abklingzeitverkürzung', 'percent', 0.02, 0.0005, ['offhand', 'helm', 'amulet', 'ring'], 0.9, 'zeitlos', 'der Stunden'),
  d('maxEnergy', 'Energie', 'flat', 5, 0.35, ['offhand', 'helm', 'amulet'], 0.8, 'strömend', 'der Tiefe'),
  d('energyRegen', 'Energieregeneration', 'decimal', 0.3, 0.02, ['offhand', 'legs', 'boots', 'amulet'], 0.8, 'pulsierend', 'der Quelle'),
  d('healPower', 'Heilkraft', 'percent', 0.05, 0.0015, ['offhand', 'chest', 'amulet'], 0.7, 'gütig', 'der Gnade'),
  d('lifesteal', 'Lebensraub', 'percent', 0.006, 0.0002, ['weapon', 'gloves', 'ring'], 0.5, 'blutdürstig', 'des Durstes'),
  elem('physical', 'Körperlicher Schaden', 'geschliffen', 'der Schlachten'),
  elem('fire', 'Feuerschaden', 'glühend', 'der Glut'),
  elem('ice', 'Frostschaden', 'frostig', 'des Winters'),
  elem('lightning', 'Blitzschaden', 'knisternd', 'des Gewitters'),
  elem('shadow', 'Schattenschaden', 'finster', 'der Finsternis'),
  elem('arcane', 'Arkaner Schaden', 'arkan', 'der Risse'),
  elem('poison', 'Giftschaden', 'giftig', 'der Viper'),
  elem('spirit', 'Geistschaden', 'geisterhaft', 'der Ahnen'),
];
/** Nachschlagen nach Wert; das Inhaltspaket ergänzt hier */ export const affixIndex = new Map(AFFIXES.map((a) => [a.stat, a]));
/** Eigene Eigenschaften des Inhaltspakets: Wert auf dem Gegenstand → Stärke der Wirkung mit derselben Kennung */ export const AFFIX_EFFECTS = new Map<string, number>();
export function affixDef(stat: AffixStat): AffixDef { const a = affixIndex.get(stat); if (!a) throw new Error(`Wert unbekannt: ${stat}`); return a; }
export const isAffixStat = (s: unknown): s is AffixStat => typeof s === 'string' && affixIndex.has(s as AffixStat);

/** Kraft auf Waffen ist deutlich höher als als Affix. */
const WEAPON_POWER = { base: 3, perLevel: 0.6 };
/** Einheitsgröße eines Werts bei gegebenem Gegenstandslevel. */
export function statUnit(stat: AffixStat, itemLevel: number, weaponPower = false): number {
  const a = weaponPower && stat === 'power' ? WEAPON_POWER : affixDef(stat); return a.base + a.perLevel * itemLevel;
}
export function roundStat(stat: AffixStat, v: number): number {
  const f = affixDef(stat).format; return f === 'flat' ? Math.max(1, Math.round(v)) : f === 'decimal' ? Math.max(0.1, Math.round(v * 10) / 10) : Math.max(0.001, Math.round(v * 1000) / 1000);
}
/** Zwischengespeichert, weil das Anlegen eines Formatierers teuer ist und Listen viele Zahlen zeigen. */
const FORMAT = [0, 1, 2].map((maximumFractionDigits) => new Intl.NumberFormat('de-DE', { maximumFractionDigits }));
/** Zahl in deutscher Schreibweise mit höchstens `digits` Nachkommastellen (0–2) */
export const num = (v: number, digits: 0 | 1 | 2 = 0): string => FORMAT[digits]!.format(v);
/** Zahl mit Einheit, ohne Vorzeichen: "12", "3,5 %" */
export function formatValue(stat: AffixStat, v: number): string { const f = affixDef(stat).format; return f === 'percent' ? `${num(v * 100, 1)} %` : num(v, f === 'decimal' ? 1 : 0); }
/** Zeile für Tooltips: "+12 Stärke" */
export const formatStat = (stat: AffixStat, v: number): string => `${v < 0 ? '−' : '+'}${formatValue(stat, Math.abs(v))} ${affixDef(stat).label}`;

const PRIMARY: Record<ClassId, AttributeId> = { guardian: 'strength', shade: 'dexterity', arcanist: 'intelligence', soulcaller: 'intelligence' };
const ELEMENT_FOCUS: Record<ClassId, Element[]> = {
  guardian: ['physical', 'fire'], shade: ['physical', 'shadow', 'poison'], arcanist: ['arcane', 'fire', 'ice', 'lightning', 'shadow'], soulcaller: ['spirit', 'shadow', 'lightning'],
};
/** Angriffswerte, die jede Klasse nutzt */
const CORE: readonly AffixStat[] = ['power', 'critChance', 'critDamage', 'attackSpeed'];
/** Gewicht bei gezielten Funden: Unpassendes entfällt, Angriffswerte kommen etwas häufiger. Die Größe der Werte bleibt dieselbe. */
export const fitWeight = (a: AffixDef, classId: ClassId, used?: readonly Element[]): number => { const w = affixWeight(a, classId, used); return w < a.weight * 0.9 ? 0 : w * (CORE.includes(a.stat) ? 1.2 : 1); };
/** Gewicht eines Affixes für eine Klasse: passende Werte erscheinen häufiger, unpassende bleiben möglich. `used` = Elemente von Waffe und belegten Fähigkeiten; was der Held gar nicht einsetzt, fällt dann kaum noch. */
export function affixWeight(a: AffixDef, classId: ClassId, used?: readonly Element[]): number {
  if (a.stat === PRIMARY[classKin(classId)]) return a.weight * 2.4;
  if (a.stat === 'strength' || a.stat === 'dexterity' || a.stat === 'intelligence') return a.weight * 0.45;
  if (a.stat === 'healPower') return a.weight * (classId === 'soulcaller' ? 2 : 0.6);
  const e = ELEMENTS.find((x) => a.stat === `elem_${x}`); if (e && used?.length) return a.weight * (used.includes(e) ? 2.6 : ELEMENT_FOCUS[classKin(classId)].includes(e) ? 0.25 : 0.05);
  if (e) return a.weight * (ELEMENT_FOCUS[classKin(classId)].includes(e) ? 1.6 : 0.2);
  return a.weight;
}
