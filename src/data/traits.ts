/**
 * Prägungen: zweite, eigene Schicht neben den Zahlenwerten eines Gegenstands. Jede ändert, was im Kampf oder unterwegs geschieht; das Verhalten
 * steht unter derselben Kennung in effects/traits.ts. Anzahl und Stufe folgen allein der Seltenheit.
 */
import type { ClassId, Element, Rarity } from '../contracts/ids';
import { RARITIES } from '../contracts/ids';
import type { ItemInstance, ItemSlotType } from '../contracts/meta';
import type { EffectRef } from '../contracts/sim';
import { Rng, hashString } from '../core/rng';
import { num } from './affixes';

export type TraitGroup = 'offense' | 'defense' | 'motion' | 'gain' | 'ally';
export interface TraitDef {
  id: string; name: string; group: TraitGroup;
  /** {v} = Betrag mit Einheit */ text: string; unit: '%' | 's' | ''; /** Nachkommastellen beim Würfeln und Anzeigen */ digits: 0 | 1 | 2;
  /** Mittelwert je Stufe I bis V; null = gibt es auf dieser Stufe nicht */ tiers: readonly (number | null)[];
  /** so viel kommt von gleichen Prägungen höchstens zusammen */ cap: number;
  /** Plätze mit Gewicht */ slots: Partial<Record<ItemSlotType, number>>;
  /** häufiger, wenn der Held dieses Element einsetzt */ element?: Element; /** Klassen, zu denen sie besonders gut oder schlecht passt */ classes?: Partial<Record<ClassId, number>>;
}

const W: TraitDef['slots'] = { weapon: 1, gloves: 0.8, ring: 0.35, amulet: 0.3 };
export const TRAITS: readonly TraitDef[] = [
  // ---------------------------------------------------------- Angriff
  { id: 'tr_hunter', name: 'Großwild', group: 'offense', unit: '%', digits: 1, tiers: [2.2, 3, 3.9, 4.8, 6], cap: 9, slots: { ...W, weapon: 1.3 }, text: 'Elitegegner und Bosse erleiden {v} mehr Schaden von dir.' },
  { id: 'tr_opener', name: 'Erster Hieb', group: 'offense', unit: '%', digits: 0, tiers: [11, 14.5, 18.5, 23, 29], cap: 45, slots: W, classes: { shade: 1.4 }, text: 'Dein erster Treffer gegen jeden Gegner verursacht {v} mehr Schaden.' },
  { id: 'tr_mercy', name: 'Gnadenstoß', group: 'offense', unit: '%', digits: 1, tiers: [3.4, 4.6, 5.9, 7.2, 8.9], cap: 13.5, slots: W, text: 'Gegner unter 35 % Leben erleiden {v} mehr Schaden von dir.' },
  { id: 'tr_pursuit', name: 'Nachsetzen', group: 'offense', unit: '%', digits: 1, tiers: [3.7, 4.9, 6.2, 7.6, 9.5], cap: 14.5, slots: { boots: 1.1, weapon: 0.8, gloves: 0.8, ring: 0.5 }, classes: { shade: 1.5 }, text: 'Nach dem Ausweichen verursachst du 2 s lang {v} mehr Schaden.' },
  { id: 'tr_riposte', name: 'Heimzahlung', group: 'offense', unit: '%', digits: 1, tiers: [4, 5.3, 6.8, 8.4, 10.5], cap: 16, slots: { offhand: 1.2, weapon: 0.5, gloves: 0.5 }, classes: { guardian: 1.4, arcanist: 0.5, soulcaller: 0.5 }, text: 'Hast du geblockt oder pariert, verursachst du 3 s lang {v} mehr Schaden.' },
  { id: 'tr_bloodrush', name: 'Blutrausch', group: 'offense', unit: '%', digits: 1, tiers: [2.1, 2.8, 3.6, 4.5, 5.6], cap: 8.5, slots: W, text: 'Tötest du einen Gegner, verursachst du 4 s lang {v} mehr Schaden.' },
  { id: 'tr_unbroken', name: 'Ungebrochen', group: 'offense', unit: '%', digits: 1, tiers: [1.2, 1.7, 2.2, 2.8, 3.5], cap: 5.5, slots: { helm: 0.4, amulet: 0.5, ring: 0.5, offhand: 0.4 }, text: 'Hast du mehr als 80 % Leben, verursachst du {v} mehr Schaden.' },
  { id: 'tr_ember', name: 'Glutkern', group: 'offense', unit: '%', digits: 1, tiers: [2, 2.7, 3.6, 4.7, 6.1], cap: 9, slots: { ...W, offhand: 0.45 }, element: 'fire', text: 'Deine Treffer setzen Gegner mit {v} Chance für 4 s in Brand.' },
  { id: 'tr_rime', name: 'Reifkante', group: 'offense', unit: '%', digits: 1, tiers: [4, 5.4, 7.2, 9.4, 12.2], cap: 18, slots: { ...W, offhand: 0.45 }, element: 'ice', text: 'Deine Treffer unterkühlen Gegner mit {v} Chance für 3 s.' },
  { id: 'tr_venom', name: 'Natternbiss', group: 'offense', unit: '%', digits: 1, tiers: [2.4, 3.2, 4.3, 5.6, 7.3], cap: 11, slots: { ...W, offhand: 0.45 }, element: 'poison', text: 'Deine Treffer vergiften Gegner mit {v} Chance für 4 s.' },
  { id: 'tr_gash', name: 'Scharte', group: 'offense', unit: '%', digits: 1, tiers: [1.8, 2.4, 3.1, 3.9, 4.9], cap: 7.3, slots: { weapon: 0.6, gloves: 0.5, ring: 0.3, amulet: 0.2, offhand: 0.3 }, element: 'physical', text: 'Deine Treffer lassen Gegner mit {v} Chance 3 s lang bluten.' },
  { id: 'tr_shards', name: 'Scherbensturm', group: 'offense', unit: '%', digits: 0, tiers: [14, 18, 23, 29, 37], cap: 56, slots: W, text: 'Tötest du einen Gegner, zerspringt er in Splitter. Sie verursachen im Umkreis von 2,5 m {v} Schaden.' },
  { id: 'tr_flow', name: 'Klarer Kopf', group: 'offense', unit: 's', digits: 2, tiers: [0.1, 0.14, 0.19, 0.25, 0.33], cap: 0.5, slots: { helm: 0.5, amulet: 0.6, weapon: 0.5, ring: 0.3 }, classes: { arcanist: 1.5, soulcaller: 1.2 }, text: 'Triffst du kritisch, verkürzen sich deine laufenden Abklingzeiten um {v}. Höchstens alle 2 s.' },
  { id: 'tr_breach', name: 'Bresche', group: 'offense', unit: '%', digits: 1, tiers: [null, null, 6.2, 7.7, 9.8], cap: 15, slots: { weapon: 1, gloves: 0.8, offhand: 0.5 }, classes: { guardian: 1.2 }, text: 'Taumelnde Gegner erleiden {v} mehr Schaden von dir.' },
  { id: 'tr_arc', name: 'Überschlag', group: 'offense', unit: '%', digits: 0, tiers: [null, null, 20, 26, 34], cap: 50, slots: W, element: 'lightning', text: 'Triffst du kritisch, springt ein Blitz auf einen weiteren Gegner im Umkreis von 6 m über und verursacht {v} Schaden. Höchstens alle 2 s.' },
  { id: 'tr_echo', name: 'Doppelschlag', group: 'offense', unit: '%', digits: 0, tiers: [null, null, null, 22, 29], cap: 45, slots: { weapon: 1, amulet: 0.7, gloves: 0.6 }, text: 'Jeder achte Treffer schlägt ein zweites Mal zu und verursacht dabei {v} Schaden. Gleichzeitige Treffer zählen als einer.' },
  // ---------------------------------------------------------- Verteidigung
  { id: 'tr_ward', name: 'Letzte Reserve', group: 'defense', unit: '%', digits: 1, tiers: [2.4, 3.2, 4.1, 5, 6.3], cap: 9.5, slots: { chest: 1.2, helm: 1, legs: 0.8, offhand: 0.7, amulet: 0.5 }, text: 'Fällst du unter 35 % Leben, erhältst du 6 s lang einen Schild in Höhe von {v} deines maximalen Lebens. Höchstens alle 30 s.' },
  { id: 'tr_feast', name: 'Zehrung', group: 'defense', unit: '%', digits: 2, tiers: [0.3, 0.39, 0.5, 0.63, 0.8], cap: 1.25, slots: { chest: 0.9, legs: 0.9, helm: 0.5, ring: 0.4 }, text: 'Tötest du einen Gegner, heilst du dich um {v} deines maximalen Lebens.' },
  { id: 'tr_thorns', name: 'Dornen', group: 'defense', unit: '%', digits: 0, tiers: [16, 21, 27, 35, 45], cap: 70, slots: { offhand: 1.4, chest: 0.8, legs: 0.4 }, classes: { guardian: 1.8, arcanist: 0.5, soulcaller: 0.5 }, text: 'Blockst du einen Angriff, erleidet der Angreifer {v} Schaden.' },
  { id: 'tr_bastion', name: 'Standhaft', group: 'defense', unit: '%', digits: 1, tiers: [1.1, 1.5, 1.9, 2.4, 3], cap: 4.6, slots: { chest: 1.2, helm: 0.9, legs: 0.9, offhand: 0.7 }, text: 'Du erleidest von Elitegegnern und Bossen {v} weniger Schaden.' },
  { id: 'tr_deflect', name: 'Pfeilfang', group: 'defense', unit: '%', digits: 1, tiers: [2, 2.6, 3.4, 4.2, 5.3], cap: 8, slots: { chest: 1, helm: 1, legs: 0.9, offhand: 0.7 }, text: 'Du erleidest von Gegnern, die mehr als 5 m entfernt sind, {v} weniger Schaden.' },
  { id: 'tr_respite', name: 'Verschnaufen', group: 'defense', unit: '%', digits: 2, tiers: [0.4, 0.55, 0.72, 0.93, 1.2], cap: 1.8, slots: { boots: 1, legs: 0.8 }, classes: { shade: 1.5 }, text: 'Weichst du einem Angriff aus, heilst du dich um {v} deines maximalen Lebens. Höchstens alle 3 s.' },
  { id: 'tr_brace', name: 'Eiserne Haltung', group: 'defense', unit: '%', digits: 1, tiers: [2.9, 3.8, 4.9, 6.1, 7.7], cap: 11.7, slots: { offhand: 1.1, chest: 0.8, legs: 0.7 }, classes: { guardian: 1.8, arcanist: 0.5, soulcaller: 0.5 }, text: 'Hast du geblockt oder pariert, erleidest du 3 s lang {v} weniger Schaden.' },
  { id: 'tr_draught', name: 'Tiefer Zug', group: 'defense', unit: '%', digits: 0, tiers: [6, 8, 11, 15, 20], cap: 30, slots: { legs: 0.8, helm: 0.5, amulet: 0.6 }, text: 'Heiltränke heilen dich um {v} stärker.' },
  { id: 'tr_vigil', name: 'Wachsamkeit', group: 'defense', unit: '%', digits: 1, tiers: [null, null, 2.2, 2.8, 3.6], cap: 5.5, slots: { chest: 0.9, helm: 1, amulet: 0.6 }, text: 'Kommt dir ein Gegner näher als 8 m, erhältst du 6 s lang einen Schild in Höhe von {v} deines maximalen Lebens. Höchstens alle 25 s.' },
  { id: 'tr_defiance', name: 'Trotz', group: 'defense', unit: '%', digits: 1, tiers: [null, null, null, 6.5, 8.4], cap: 13, slots: { chest: 1, legs: 0.9, helm: 0.8 }, text: 'Hast du weniger als 35 % Leben, erleidest du {v} weniger Schaden.' },
  // ---------------------------------------------------------- Bewegung
  { id: 'tr_lightfoot', name: 'Leichtfuß', group: 'motion', unit: '%', digits: 1, tiers: [5, 7, 9.5, 13, 17.5], cap: 27, slots: { boots: 1.4, legs: 0.7 }, classes: { shade: 1.3 }, text: 'Ausweichen kostet dich {v} weniger Ausdauer.' },
  { id: 'tr_stride', name: 'Weitläufer', group: 'motion', unit: '%', digits: 0, tiers: [12, 18, 26, 36, 48], cap: 70, slots: { boots: 1.2, legs: 0.5 }, text: 'Sprinten kostet dich {v} weniger Ausdauer.' },
  { id: 'tr_rush', name: 'Fährte', group: 'motion', unit: 's', digits: 1, tiers: [1.2, 1.8, 2.5, 3.4, 4.5], cap: 6, slots: { boots: 1.2, legs: 0.5, ring: 0.3 }, text: 'Tötest du einen Gegner, bist du {v} lang in Eile: Du läufst 25 % und handelst 12 % schneller. Höchstens alle 8 s.' },
  { id: 'tr_burrs', name: 'Scherbenspur', group: 'motion', unit: '%', digits: 0, tiers: [null, null, 22, 29, 38], cap: 56, slots: { boots: 1, legs: 0.3 }, text: 'Weichst du aus, bersten am Absprung Scherben. Sie verursachen im Umkreis von 2,5 m {v} Schaden. Höchstens alle 2 s.' },
  // ---------------------------------------------------------- Ertrag
  { id: 'tr_gold', name: 'Goldnase', group: 'gain', unit: '%', digits: 0, tiers: [6, 10, 15, 21, 28], cap: 42, slots: { ring: 0.8, amulet: 0.7, gloves: 0.3, helm: 0.3, boots: 0.3 }, text: 'Du findest {v} mehr Gold.' },
  { id: 'tr_gather', name: 'Sammlerblick', group: 'gain', unit: '%', digits: 0, tiers: [5, 8, 12, 17, 23], cap: 34, slots: { ring: 0.7, amulet: 0.7, gloves: 0.3, helm: 0.5, boots: 0.3 }, text: 'Du findest {v} mehr Essenz und Rohstoffe der Gebiete.' },
  { id: 'tr_reach', name: 'Langer Arm', group: 'gain', unit: '%', digits: 0, tiers: [25, 40, 60, 85, 110], cap: 165, slots: { ring: 0.4, amulet: 0.4, gloves: 0.5, boots: 0.6 }, text: 'Du ziehst Funde aus {v} größerer Entfernung an.' },
  { id: 'tr_spark', name: 'Seelenfunke', group: 'gain', unit: '', digits: 1, tiers: [1.5, 2.4, 3.5, 5, 7], cap: 10, slots: { amulet: 0.9, helm: 0.7, ring: 0.6, offhand: 0.6 }, classes: { arcanist: 1.5, soulcaller: 1.4 }, text: 'Tötest du einen Gegner, erhältst du {v} Energie.' },
  // ---------------------------------------------------------- Gefährten
  { id: 'tr_banner', name: 'Vorkämpfer', group: 'ally', unit: '%', digits: 1, tiers: [null, null, 3, 4.5, 6], cap: 9, slots: { amulet: 0.8, helm: 0.7, offhand: 0.6, ring: 0.4 }, classes: { soulcaller: 1.6, guardian: 1.3 }, text: 'Deine Gefährten im Umkreis von 8 m verursachen {v} mehr Schaden.' },
  { id: 'tr_aegis', name: 'Schirmherr', group: 'ally', unit: '%', digits: 1, tiers: [null, null, 3, 4.5, 6], cap: 9, slots: { chest: 0.7, helm: 0.6, offhand: 0.8, amulet: 0.4 }, classes: { soulcaller: 1.6, guardian: 1.5 }, text: 'Deine Gefährten im Umkreis von 8 m erleiden {v} weniger Schaden.' },
  { id: 'tr_share', name: 'Geteiltes Brot', group: 'ally', unit: '%', digits: 1, tiers: [null, 0.8, 1.2, 1.7, 2.3], cap: 3.5, slots: { amulet: 0.7, ring: 0.5, chest: 0.4, offhand: 0.4 }, classes: { soulcaller: 1.6 }, text: 'Tötest du einen Gegner, heilt sich der am stärksten verletzte Gefährte im Umkreis von 12 m um {v} seines maximalen Lebens.' },
];
/** Nachschlagen nach Kennung; das Inhaltspaket ergänzt hier */ export const traitIndex = new Map(TRAITS.map((t) => [t.id, t]));
export const findTrait = (id: unknown): TraitDef | undefined => (typeof id === 'string' ? traitIndex.get(id) : undefined);

/** Anzahl je Seltenheit: mindestens, höchstens */
export const TRAIT_COUNT: Record<Rarity, readonly [number, number]> = { common: [0, 0], uncommon: [1, 1], rare: [1, 2], epic: [2, 2], legendary: [3, 3], mythic: [4, 4] };
/** Stufe 1 bis 5 folgt der Seltenheit, 0 = keine Prägungen */
export const traitTier = (r: Rarity): number => RARITIES.indexOf(r);
export const TIER_NAME = ['', 'I', 'II', 'III', 'IV', 'V'] as const;
/** Streuung um den Mittelwert: so eng, dass sich zwei Stufen nicht überschneiden */
const SPREAD = 0.08;
/** Jede Schmiedestufe stärkt Prägungen so leicht wie die übrigen Eigenschaften. */
const PER_UPGRADE = 0.02;
export const traitPower = (upgrade: number): number => 1 + upgrade * PER_UPGRADE;

const roundTo = (v: number, digits: number) => { const f = 10 ** digits; return Math.round(v * f) / f; };
/** Möglicher Bereich einer Prägung auf dieser Seltenheit; null = gibt es dort nicht */
export function traitRange(def: TraitDef, r: Rarity): [number, number] | null { const mid = def.tiers[traitTier(r) - 1]; return mid ? [roundTo(mid * (1 - SPREAD), def.digits), roundTo(mid * (1 + SPREAD), def.digits)] : null; }

export interface TraitOwner { classId: ClassId | null; /** Elemente, die der Held einsetzt */ elements?: readonly Element[]; /** Prägungen, auf die er schon baut: Sie kommen häufiger */ style?: readonly string[] }
function traitWeight(def: TraitDef, slot: ItemSlotType, o: TraitOwner): number {
  const base = (def.slots[slot] ?? 0) * (o.classId ? def.classes?.[o.classId] ?? 1 : 1) * (o.style?.includes(def.id) ? 4 : 1);
  return def.element && o.elements?.length ? base * (o.elements.includes(def.element) ? 1.8 : 0.3) : base;
}
/** Würfelt eine Prägung, die auf Platz und Seltenheit passt und noch nicht vorhanden ist. */
export function rollTrait(rng: Rng, slot: ItemSlotType, r: Rarity, o: TraitOwner, taken: readonly string[] = []): EffectRef | null {
  const pool = TRAITS.filter((d) => !taken.includes(d.id) && traitRange(d, r)).map((v) => ({ v, w: traitWeight(v, slot, o) })).filter((x) => x.w > 0); if (!pool.length) return null;
  const def = rng.weighted(pool), [lo, hi] = traitRange(def, r)!; return { id: def.id, value: roundTo(rng.range(lo, hi), def.digits) };
}
type Traited = Pick<ItemInstance, 'uid' | 'slot' | 'rarity' | 'traits'>;
/**
 * Prägungen für ein Stück, allein aus seiner Kennung gewürfelt: Mehrfaches Laden ergibt immer dasselbe, und der Zufall der Simulation bleibt unberührt.
 * `keep` bleibt vorn stehen, aufgefüllt wird bis zur kleinsten Anzahl der Seltenheit, ohne `keep` bis zur gewürfelten.
 */
export function rollTraits(it: Traited, o: TraitOwner, keep: readonly EffectRef[] = []): EffectRef[] {
  const rng = new Rng(hashString(`${it.uid}|${it.slot}|${it.rarity}`)), [lo, hi] = TRAIT_COUNT[it.rarity], n = rng.int(lo, hi), out = [...keep];
  while (out.length < (keep.length ? lo : n)) { const t = rollTrait(rng, it.slot, it.rarity, o, out.map((x) => x.id)); if (!t) break; out.push(t); } return out;
}
/** Prägungen eines Gegenstands. Stücke aus der Zeit davor bekommen feste; `repairItem` schreibt sie beim Laden hinein. */
export const traitsOf = (it: Traited & Pick<ItemInstance, 'classId'>): readonly EffectRef[] => it.traits ?? rollTraits(it, { classId: it.classId });
/** Prüft gespeicherte Prägungen: Unbekanntes, Doppeltes und Unmögliches entfällt, Werte kommen in den Bereich der Seltenheit. */
export function repairTraits(raw: unknown, it: Traited & Pick<ItemInstance, 'classId'>): EffectRef[] {
  if (!Array.isArray(raw)) return rollTraits(it, { classId: it.classId }); const out: EffectRef[] = [];
  for (const t of raw) {
    const def = findTrait(t?.id), range = def && def.slots[it.slot] ? traitRange(def, it.rarity) : null; if (!def || !range || out.some((x) => x.id === def.id) || out.length >= TRAIT_COUNT[it.rarity][1]) continue;
    out.push({ id: def.id, value: typeof t.value === 'number' && Number.isFinite(t.value) ? Math.min(range[1], Math.max(range[0], t.value)) : range[0] });
  }
  return out.length < TRAIT_COUNT[it.rarity][0] ? rollTraits(it, { classId: it.classId }, out) : out;
}

/** Wirksame Prägungen einer Ausrüstung: Gleiche zählen zusammen, höchstens bis zur Obergrenze der Prägung. */
export function wornTraits(items: Iterable<ItemInstance | undefined>): EffectRef[] {
  const sum = new Map<string, number>(); for (const it of items) if (it) for (const t of traitsOf(it)) sum.set(t.id, (sum.get(t.id) ?? 0) + t.value * traitPower(it.upgrade));
  return [...sum].map(([id, value]) => ({ id, value: roundTo(Math.min(value, findTrait(id)?.cap ?? 0), 3) }));
}
/** Gewicht aller Prägungen eines Stücks: Summe ihrer Stufen, 0 bis 20 */
export const traitWorth = (it: Traited & Pick<ItemInstance, 'classId'>): number => traitsOf(it).length * traitTier(it.rarity);

/** Betrag mit Einheit: „18 %“, „2,5 s“ */
export const traitAmount = (def: TraitDef, v: number): string => num(v, def.digits) + (def.unit ? ` ${def.unit}` : '');
export const traitText = (t: EffectRef): string => { const def = findTrait(t.id); return def ? def.text.replace('{v}', traitAmount(def, t.value)) : ''; };
