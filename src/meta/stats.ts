/** Auswertung für die Anzeige: Gegenstandsbeschreibung, Vergleich, Wertebogen. Verändert nichts. */
import { classKin, weaponKin, wears } from '../contracts/ids';
import type { ClassId, Element, EquipSlot, WeaponType } from '../contracts/ids';
import { ELEMENTS, RARITY_NAME } from '../contracts/ids';
import type { AffixStat, CharacterSave, ItemInstance, ProfileSave } from '../contracts/meta';
import { ATTRIBUTE_IDS, ATTRIBUTE_NAME } from '../contracts/meta';
import type { EffectRef, PlayerSetup, StatBlock } from '../contracts/sim';
import { AFFIXES, affixDef, affixWeight, formatStat, formatValue, num, statUnit } from '../data/affixes';
import { SLOT_NAME, affixRange, findBase, itemStats, upgradeFactor } from '../data/items';
import { SOURCE_TEXT } from '../data/items/sources';
import { countSets, findSet } from '../data/legendaries';
import { PACE, WEAPON_RATE } from '../data/fightRates';
import { LEGENDARIES } from '../data/legendaryIds';
import { TIER_NAME, findTrait, traitAmount, traitPower, traitRange, traitText, traitTier, traitWorth, traitsOf } from '../data/traits';
import { elementShare } from '../sim/elements';
import { Classes } from '../sim/registry';
import { targetSlot } from './inventory';
import { ATTRIBUTE_EFFECT as E, buildSetup, elementsOf, finalStats, totalAttributes } from './setup';

/** Grobe Stärke eines Gegenstands für diesen Charakter; dient zum Sortieren und als Vorschlag. */
export function itemScore(c: CharacterSave, it: ItemInstance): number {
  let s = 0; for (const [stat, v] of itemStats(it)) { const a = affixDef(stat), w = Math.min(1.6, 0.4 + affixWeight(a, c.classId) * 0.6); s += (v / statUnit(stat, 10)) * w; }
  return Math.round((s + (it.legendary ? 2.5 : 0) + (it.setId ? 1.5 : 0) + traitWorth(it) * 0.15) * 10);
}

export interface ItemLine { stat: AffixStat; text: string; value: number; /** möglicher Bereich als Text */ range?: string; /** 0..1 Güte des Wurfs */ quality?: number; /** Elementwert, den Waffe und belegte Fähigkeiten nicht nutzen */ idle?: boolean }
/** Eine Prägung, fertig formuliert */
export interface TraitLine { id: string; name: string; /** I bis V */ tier: string; value: number; text: string; /** möglicher Bereich und Obergrenze */ range: string; cap: string }
export interface ItemInfo {
  name: string; /** z. B. "Seltenes Großschwert" */ typeLine: string; rarityName: string; slotName: string; kind: string; itemLevel: number; upgrade: number; score: number | null;
  base: ItemLine[]; affixes: ItemLine[]; legendary: string | null; traits: TraitLine[];
  set: { name: string; lore: string; worn: number; total: number; pieces: { name: string; worn: boolean }[]; bonuses: { count: number; text: string; active: boolean }[] } | null;
  usable: boolean; className: string | null; /** Fundort in Worten; fehlt bei Stücken, die es überall gibt */ origin?: string;
}
export const legendaryText = (e: { id: string; value: number }): string => { const l = LEGENDARIES.find((x) => x.id === e.id); return l ? l.text.replace('{v}', String(Math.round(e.value))) : ''; };

/** Prägungen eines Stücks einschließlich Schmiedestufe */
export const traitLines = (it: ItemInstance): TraitLine[] => traitsOf(it).flatMap((t) => {
  const def = findTrait(t.id), range = def && traitRange(def, it.rarity); if (!def || !range) return []; const k = traitPower(it.upgrade), value = t.value * k;
  return [{ id: t.id, name: def.name, tier: TIER_NAME[traitTier(it.rarity)]!, value, text: traitText({ id: t.id, value }), range: `${num(range[0] * k, def.digits)} bis ${traitAmount(def, range[1] * k)}`, cap: traitAmount(def, def.cap) }];
});

/** Vollständige, fertig formulierte Beschreibung für Tooltips. */
export function describeItem(it: ItemInstance, c?: CharacterSave | null): ItemInfo {
  const base = findBase(it.baseId), set = findSet(it.setId), worn = c ? Object.values(c.equipment).filter((x) => x?.setId === it.setId) : [];
  const used = c ? elementsOf(c) : null, idle = (stat: AffixStat) => !!used && stat.startsWith('elem_') && !used.includes(stat.slice(5) as Element);
  const f = upgradeFactor(it.upgrade, 'affix'), n = c && set ? countSets(Object.values(c.equipment)).get(set.id) ?? 0 : 0;
  return {
    name: it.name, rarityName: RARITY_NAME[it.rarity], slotName: SLOT_NAME[it.slot], kind: base?.kind ?? SLOT_NAME[it.slot], typeLine: `${RARITY_NAME[it.rarity]} · ${base?.kind ?? SLOT_NAME[it.slot]}`,
    itemLevel: it.itemLevel, upgrade: it.upgrade, score: c ? itemScore(c, it) : null,
    base: it.base.map(({ stat, value }) => { const v = value * upgradeFactor(it.upgrade, 'base'); return { stat, value: v, text: formatStat(stat, v), idle: idle(stat) }; }),
    affixes: it.affixes.map(({ stat, value }) => { const [lo, hi] = affixRange(stat, it.itemLevel, it.rarity), v = value * f; return { stat, value: v, text: formatStat(stat, v), idle: idle(stat), range: `${formatValue(stat, lo * f)} – ${formatValue(stat, hi * f)}`, quality: hi > lo ? Math.max(0, Math.min(1, (value - lo) / (hi - lo))) : 1 }; }),
    legendary: it.legendary ? legendaryText(it.legendary) : null, traits: traitLines(it),
    set: set ? { name: set.name, lore: set.lore, worn: n, total: set.pieces.length, pieces: set.pieces.map((x) => ({ name: x.name, worn: worn.some((w) => w?.slot === x.slot) })), bonuses: set.bonuses.map((b) => ({ count: b.count, text: b.text, active: n >= b.count })) } : null,
    usable: !c || wears(c.classId, it.classId), className: it.classId ? Classes.find(it.classId)?.name ?? null : null, ...(it.gift ? { origin: 'Gabe vom Altar der vier Wege. Verkaufen und Zerlegen bringen nichts.' } : base?.from ? { origin: SOURCE_TEXT[base.from] } : {}),
  };
}

/** Hilft, steckt aber in keiner der beiden Vergleichszahlen; die Gegenüberstellung sagt das dazu. */
export const BESIDE: ReadonlySet<AffixStat> = new Set<AffixStat>(['moveSpeed', 'maxEnergy', 'energyRegen', 'healPower', 'lifesteal']);
/** Vergleichszahlen: Schaden je Zeit und effektive Lebenspunkte (ohne situative Effekte). Mit `setup` zählen Elemente nach tatsächlicher Nutzung und die Waffenart. */
export function rating(s: StatBlock, level: number, classId: ClassId, setup?: PlayerSetup): { damage: number; toughness: number; weapons: number; magic: number } {
  const focus = ELEMENTS.map((e) => affixWeight(affixDef(`elem_${e}`), classId) > 0.35 ? s.elem[e] : 0), hits = focus.filter((_, i) => affixWeight(affixDef(`elem_${ELEMENTS[i]!}`), classId) > 0.35).length || 1;
  const elem = setup ? 1 + [...elementShare(setup)].reduce((sum, [e, w]) => sum + w * s.elem[e], 0) : 1 + focus.reduce((a, b) => a + b, 0) / hits;
  const pace = PACE[classKin(classId)], damage = s.power * (1 + s.critChance * (s.critDamage - 1)) * (1 + (s.attackSpeed - 1) * pace.speed) * elem * (1 + s.cdr * pace.cdr) * (setup ? WEAPON_RATE[weaponKin(setup.weapon)] : 1);
  const armor = 1 - s.armor / (s.armor + 60 + 12 * level); // wie sim/combat/damage
  const hp = s.maxHp + s.hpRegen * 10, weapons = hp / armor, magic = hp / (1 - s.resist); return { damage, toughness: 0.6 * weapons + 0.4 * magic, weapons, magic };
}

/** Setup, Endwerte und Vergleichszahlen eines Charakters, wie er dasteht */
interface Standing { setup: PlayerSetup; stats: StatBlock; score: ReturnType<typeof rating> }
let standing: (Standing & { key: string }) | null = null;
/** Ein Fenster fragt dieselben Werte je Gegenstand und Abschnitt neu ab. Gemerkt wird der letzte Stand; der Schlüssel enthält alles, was hineinrechnet (nicht das Gepäck). Nur lesen. */
function standingOf(p: ProfileSave, c: CharacterSave): Standing {
  const key = JSON.stringify([p.hub.sanctuary, { ...c, inventory: 0, stats: 0, playTime: 0 }]); if (standing?.key === key) return standing;
  const setup = buildSetup(p, c, true), stats = finalStats(setup); standing = { key, setup, stats, score: rating(stats, c.level, c.classId, setup) }; return standing;
}

export interface ItemCompare {
  slot: EquipSlot; current: ItemInstance | null;
  rows: { stat: AffixStat; label: string; from: number; to: number; diff: number; text: string }[];
  /** Veränderung in Prozent */ damage: number; toughness: number; /** Zähigkeit getrennt: gegen Waffen, gegen Magie */ guard: { weapons: number; magic: number };
  /** legendäre Wirkung oder Set-Bonus ändert sich – Zahlen allein sagen dann nicht alles */ effectChange: boolean;
  /** Prägungen, deren Gesamtstärke sich ändert (gleiche zusammengezählt, mit Obergrenze); in Schaden und Zähigkeit nicht enthalten */ traits: { id: string; name: string; from: number; to: number; text: string }[];
  /** Unterschied der Prägungsstufen beider Stücke, positiv = das neue ist stärker geprägt */ traitShift: number;
  /** andere Waffenart: Schläge und schwerer Angriff spielen sich anders */ styleChange: boolean;
}
function traitChanges(before: EffectRef[], after: EffectRef[]): ItemCompare['traits'] {
  const at = (l: EffectRef[], id: string) => l.find((e) => e.id === id)?.value ?? 0;
  return [...new Set([...after, ...before].map((e) => e.id))].flatMap((id) => { const def = findTrait(id), from = at(before, id), to = at(after, id); return def && Math.abs(to - from) > 1e-6 ? [{ id, name: def.name, from, to, text: traitText({ id, value: to || from }) }] : []; }).sort((a, b) => Number(b.to > b.from) - Number(a.to > a.from));
}
/** Vergleicht einen Gegenstand mit dem getragenen; null, wenn die Klasse ihn nicht tragen kann. */
export function compareItem(p: ProfileSave, c: CharacterSave, it: ItemInstance, slot?: EquipSlot): ItemCompare | null {
  if (!wears(c.classId, it.classId)) return null;
  const to = targetSlot(c, it, slot, p); if (!to) return null;
  const current = c.equipment[to] ?? null, a = current ? itemStats(current) : new Map<AffixStat, number>(), b = itemStats(it);
  const rows = AFFIXES.filter((x) => a.has(x.stat) || b.has(x.stat)).map((x) => { const from = a.get(x.stat) ?? 0, v = b.get(x.stat) ?? 0; return { stat: x.stat, label: x.label, from, to: v, diff: v - from, text: formatStat(x.stat, v - from) }; });
  const swapped: CharacterSave = { ...c, equipment: { ...c.equipment, [to]: it } }, { setup: before, score: r0 } = standingOf(p, c), after = buildSetup(p, swapped, true);
  const r1 = rating(finalStats(after), c.level, c.classId, after), key = (l: EffectRef[]) => l.filter((e) => !findTrait(e.id)).map((e) => `${e.id}:${e.value}`).sort().join();
  return { slot: to, current, rows, damage: (r1.damage / r0.damage - 1) * 100, toughness: (r1.toughness / r0.toughness - 1) * 100, guard: { weapons: (r1.weapons / r0.weapons - 1) * 100, magic: (r1.magic / r0.magic - 1) * 100 }, effectChange: key(before.effects) !== key(after.effects), traits: traitChanges(before.effects, after.effects), traitShift: traitWorth(it) - (current ? traitWorth(current) : 0), styleChange: before.weapon !== after.weapon };
}

/** An welcher Hand ein Ring mehr bringt. Wirkung eines Legendären oder Sets gibt niemand für ein paar Prozent her. */
export function betterHand(p: ProfileSave, c: CharacterSave, it: ItemInstance): 'ring1' | 'ring2' {
  const gain = (slot: 'ring1' | 'ring2') => { const r = compareItem(p, c, it, slot), cur = c.equipment[slot]; return r ? r.damage + r.toughness + r.traitShift * 0.4 - (cur?.legendary || cur?.setId ? 8 : 0) : -Infinity; }; return gain('ring2') > gain('ring1') + 1e-9 ? 'ring2' : 'ring1';
}

export interface StatRow { id: string; label: string; text: string; hint: string }
export interface StatGroup { title: string; rows: StatRow[] }
const int = (v: number) => num(Math.round(v)), dec = (v: number) => num(v, 1), pct = (v: number) => `${dec(v * 100)} %`;
const perPoint = (v: number) => `${num(v * 100, 2)} %`;
/** Was ein Punkt in diesem Attribut für die Klasse bewirkt. */
export function attributeHint(classId: ClassId, id: (typeof ATTRIBUTE_IDS)[number]): string {
  const lead = Classes.get(classId).primary === id ? `+${perPoint(E.primaryPower)} Kraft, ` : '';
  return 'Je Punkt: ' + lead + { strength: `+${dec(E.strengthArmor)} Rüstung`, dexterity: `+${perPoint(E.dexterityCrit)} kritische Trefferchance, +${perPoint(E.dexterityCritDamage)} kritischer Schaden, +${perPoint(E.dexteritySpeed)} Angriffstempo`, intelligence: `+${E.intelligenceEnergy} Energie, +${dec(E.intelligenceRegen * 10)} Energie in 10 s, +${perPoint(E.intelligenceHeal)} Heilkraft`, vitality: `+${E.vitalityHp} maximales Leben, +${dec(E.vitalityRegen * 10)} Leben in 10 s` }[id];
}
/** Alle Werte des Charakters in lesbaren Gruppen. */
export function statSheet(p: ProfileSave, c: CharacterSave): StatGroup[] {
  const { stats: s, score: r } = standingOf(p, c), a = totalAttributes(c), red = s.armor / (s.armor + 60 + 12 * c.level);
  const row = (id: string, label: string, text: string, hint: string): StatRow => ({ id, label, text, hint });
  const groups: StatGroup[] = [
    { title: 'Attribute', rows: ATTRIBUTE_IDS.map((id) => row(id, ATTRIBUTE_NAME[id], a[id] > c.attributes[id] ? `${int(a[id])} (${c.attributes[id]} + ${int(a[id] - c.attributes[id])})` : int(a[id]), attributeHint(c.classId, id))) },
    { title: 'Angriff', rows: [
      row('damage', 'Angriffswert', int(r.damage), 'Fasst Kraft, Tempo, kritische Treffer und Elemente zusammen.'),
      row('power', 'Kraft', int(s.power), 'Davon hängt dein gesamter Schaden ab.'), row('critChance', 'Kritische Trefferchance', pct(s.critChance), 'Höchstens 75 %.'),
      row('critDamage', 'Kritischer Schaden', pct(s.critDamage), 'Schaden eines kritischen Treffers.'), row('attackSpeed', 'Angriffstempo', pct(s.attackSpeed), 'So schnell sind deine leichten und schweren Angriffe.'),
      row('cdr', 'Abklingzeitverkürzung', pct(s.cdr), 'Höchstens 50 %.'), row('lifesteal', 'Lebensraub', pct(s.lifesteal), 'Anteil des Schadens, der dich heilt.'),
    ] },
    { title: 'Verteidigung', rows: [
      row('toughness', 'Schutz', int(r.toughness), 'So viel hältst du mit Rüstung und Widerstand aus.'), row('maxHp', 'Maximales Leben', int(s.maxHp), 'Bei 0 Leben gehst du zu Boden.'),
      row('armor', 'Rüstung', `${int(s.armor)} (−${pct(red)})`, 'Verringert körperlichen Schaden von Gegnern deines Levels.'), row('resist', 'Widerstand', pct(s.resist), 'Verringert magischen Schaden.'),
      row('hpRegen', 'Lebensregeneration', `${dec(s.hpRegen)}/s`, ''), row('healPower', 'Heilkraft', pct(s.healPower), 'So stark sind deine Heilungen.'),
    ] },
    { title: 'Energie und Tempo', rows: [
      row('maxEnergy', 'Energie', int(s.maxEnergy), 'Wird für Fähigkeiten verbraucht.'), row('energyRegen', 'Energieregeneration', `${dec(s.energyRegen)}/s`, ''),
      row('maxStamina', 'Ausdauer', int(s.maxStamina), 'Für Ausweichen, Sprinten, Blocken und schwere Angriffe.'), row('moveSpeed', 'Lauftempo', `${dec(s.moveSpeed)} m/s`, ''),
    ] },
  ];
  const el = ELEMENTS.filter((e) => s.elem[e] > 0); if (el.length) groups.push({ title: 'Elemente', rows: el.map((e) => row(`elem_${e}`, affixDef(`elem_${e}`).label, `+${pct(s.elem[e])}`, '')) });
  return groups;
}
export const weaponName = (classId: ClassId, w: WeaponType): string => Classes.get(classId).weapons.find((x) => x.type === w)?.name ?? w;
