/** Basisgegenstände: 12 Waffentypen, Nebenhände je Klasse, Rüstung in drei Gewichten, Schmuck. Drei Güteklassen nach Gegenstandslevel. */
import type { ClassId, WeaponType } from '../../contracts/ids';
import type { AffixStat, ItemSlotType } from '../../contracts/meta';
import { GEAR_SLOTS, type GearSlot } from '../../contracts/sim';
import { ARSENAL } from './arsenal';
import { JEWELRY } from './jewelry';
import { provideLooks, type ItemLook } from './looks/solids';
import { RELICS } from './relics';
import { SIDEARMS } from './sidearms';
import type { Source } from './sources';
import { UNDER_FINDS } from './undercity';
import { WARDROBE } from './wardrobe';

/** Grammatisches Geschlecht für die Beugung der Beiwörter ('p' = Mehrzahl). */
export type Gender = 'm' | 'f' | 'n' | 'p';
export type ArmorWeight = 'heavy' | 'light' | 'cloth';
export interface ItemBase {
  id: string; name: string; gender: Gender; slot: ItemSlotType; /** Güteklasse */ tier: 0 | 1 | 2; minLevel: number;
  classId: ClassId | null; weapon?: WeaponType; weight?: ArmorWeight; /** Bezeichnung der Art, z. B. "Schwere Rüstung" */ kind: string;
  /** Grundwerte als Vielfaches der Einheitsgröße des Werts */ stats: { stat: AffixStat; k: number }[];
  /** Fundort; fehlt = überall */ from?: Source; /** eigener Bauplan; fehlt beim ersten Bestand, der seine festen Modelle behält */ look?: () => ItemLook;
  /** Klasse, der dieses Gewand besonders steht */ favors?: ClassId; /** gehört fest zu diesem Einzelstück oder Set und fällt nie für sich allein */ unique?: string;
}

type Name = [name: string, gender: Gender];
type Names = [Name, Name, Name];
type Stats = [AffixStat, number][];
/** ab diesem Gegenstandslevel erscheint die jeweilige Güteklasse */
export const TIER_LEVEL = [1, 10, 21] as const;

const bases: ItemBase[] = [];
function add(id: string, slot: ItemSlotType, kind: string, names: Names, stats: Stats, o: { classId?: ClassId; weapon?: WeaponType; weight?: ArmorWeight } = {}) {
  names.forEach(([name, gender], t) => bases.push({
    id: `${id}_${t + 1}`, name, gender, slot, tier: t as 0 | 1 | 2, minLevel: TIER_LEVEL[t]!, kind, classId: o.classId ?? null, weapon: o.weapon, weight: o.weight,
    stats: stats.map(([stat, k]) => ({ stat, k })),
  }));
}

// ---------------------------------------------------------------- Waffen: Kraft als Hauptwert, dazu ein prägender Nebenwert
const weapon = (classId: ClassId, type: WeaponType, kind: string, names: Names, power: number, extra: Stats) => add(`w_${type}`, 'weapon', kind, names, [['power', power], ...extra], { classId, weapon: type });
weapon('guardian', 'sword_shield', 'Schwert und Schild', [['Wehrklinge', 'f'], ['Rittergarnitur', 'f'], ['Königswehr', 'f']], 0.95, [['armor', 0.8]]);
weapon('guardian', 'hammer', 'Zweihandhammer', [['Steinhammer', 'm'], ['Kriegshammer', 'm'], ['Glockenbrecher', 'm']], 1.1, [['maxHp', 0.6]]);
weapon('guardian', 'greatsword', 'Großschwert', [['Großschwert', 'n'], ['Richtschwert', 'n'], ['Bannerschwert', 'n']], 1.05, [['critDamage', 0.7]]);
weapon('shade', 'daggers', 'Zwei Dolche', [['Doppeldolche', 'p'], ['Stilette', 'p'], ['Zwillingsfänge', 'p']], 0.95, [['critChance', 1]]);
weapon('shade', 'shortsword', 'Kurzschwert', [['Kurzschwert', 'n'], ['Fechtklinge', 'f'], ['Meuchelschwert', 'n']], 1.05, [['attackSpeed', 0.6]]);
weapon('shade', 'shadowblades', 'Schattenklingen', [['Schattenklingen', 'p'], ['Nachtklingen', 'p'], ['Finsternisklingen', 'p']], 1, [['elem_shadow', 0.9]]);
weapon('arcanist', 'staff', 'Magischer Stab', [['Eschenstab', 'm'], ['Runenstab', 'm'], ['Sternenstab', 'm']], 1.05, [['maxEnergy', 0.9]]);
weapon('arcanist', 'runefocus', 'Runenfokus', [['Runenfokus', 'm'], ['Siegelfokus', 'm'], ['Orakelfokus', 'm']], 0.95, [['cdr', 0.9]]);
weapon('arcanist', 'crystal', 'Arkaner Kristall', [['Rohkristall', 'm'], ['Prismenkristall', 'm'], ['Seelenkristall', 'm']], 1.1, [['elem_arcane', 0.7]]);
weapon('soulcaller', 'soulstaff', 'Seelenstab', [['Knochenstab', 'm'], ['Seelenstab', 'm'], ['Ahnenstab', 'm']], 1, [['healPower', 0.9]]);
weapon('soulcaller', 'totem', 'Beschwörungsfokus', [['Holztotem', 'n'], ['Geistertotem', 'n'], ['Urtotem', 'n']], 1, [['energyRegen', 0.9]]);
weapon('soulcaller', 'cursedbook', 'Verfluchtes Buch', [['Totenbuch', 'n'], ['Fluchbuch', 'n'], ['Schwarzbuch', 'n']], 1.05, [['elem_shadow', 0.7]]);

// ---------------------------------------------------------------- Nebenhände: je Klasse eine schützende und eine angreifende Art
const off = (classId: ClassId, id: string, kind: string, names: Names, stats: Stats) => add(`o_${id}`, 'offhand', kind, names, stats, { classId });
off('guardian', 'shield', 'Schildbeschlag', [['Holzschild', 'm'], ['Turmschild', 'm'], ['Wappenschild', 'm']], [['armor', 1.7], ['maxHp', 0.6]]);
off('guardian', 'horn', 'Kriegshorn', [['Rufhorn', 'n'], ['Kriegshorn', 'n'], ['Heerhorn', 'n']], [['power', 1], ['cdr', 0.6]]);
off('shade', 'vials', 'Giftphiolen', [['Giftphiolen', 'p'], ['Natternphiolen', 'p'], ['Witwenphiolen', 'p']], [['power', 0.9], ['elem_poison', 0.9]]);
off('shade', 'cloak', 'Rauchmantel', [['Rauchmantel', 'm'], ['Nebelmantel', 'm'], ['Nachtmantel', 'm']], [['armor', 0.8], ['moveSpeed', 0.8]]);
off('arcanist', 'tome', 'Foliant', [['Foliant', 'm'], ['Runenfoliant', 'm'], ['Sternenfoliant', 'm']], [['power', 1], ['maxEnergy', 0.8]]);
off('arcanist', 'ward', 'Schutzrune', [['Schutzrune', 'f'], ['Bannrune', 'f'], ['Ewigkeitsrune', 'f']], [['maxHp', 1], ['resist', 1]]);
off('soulcaller', 'lantern', 'Seelenlaterne', [['Laterne', 'f'], ['Seelenlaterne', 'f'], ['Ahnenlaterne', 'f']], [['healPower', 1], ['maxHp', 0.8]]);
off('soulcaller', 'charm', 'Knochentalisman', [['Knochentalisman', 'm'], ['Schädeltalisman', 'm'], ['Totentalisman', 'm']], [['power', 1], ['energyRegen', 0.7]]);

// ---------------------------------------------------------------- Rüstung: für alle Klassen, das Gewicht ist eine echte Entscheidung
const KIND: Record<ArmorWeight, string> = { heavy: 'Schwere Rüstung', light: 'Leichte Rüstung', cloth: 'Gewand' };
/** Rüstungsanteil des Slots */
const PART = { helm: 1, chest: 1.6, gloves: 0.8, legs: 1.3, boots: 0.8 };
const armor = (slot: keyof typeof PART, n: Record<ArmorWeight, Names>) => {
  const a = PART[slot];
  add(`a_${slot}_heavy`, slot, KIND.heavy, n.heavy, [['armor', a * 1.3], ['maxHp', a * 0.4]], { weight: 'heavy' });
  add(`a_${slot}_light`, slot, KIND.light, n.light, [['armor', a * 0.9], ['critDamage', a * 0.3], ['moveSpeed', a * 0.18]], { weight: 'light' });
  add(`a_${slot}_cloth`, slot, KIND.cloth, n.cloth, [['armor', a * 0.55], ['maxEnergy', a * 0.35], ['resist', a * 0.45], ['cdr', a * 0.2]], { weight: 'cloth' });
};
armor('helm', { heavy: [['Eisenhelm', 'm'], ['Visierhelm', 'm'], ['Kronhelm', 'm']], light: [['Lederkappe', 'f'], ['Jägerhaube', 'f'], ['Nachthaube', 'f']], cloth: [['Kapuze', 'f'], ['Runenkapuze', 'f'], ['Seherhaube', 'f']] });
armor('chest', { heavy: [['Kettenhemd', 'n'], ['Plattenpanzer', 'm'], ['Königsharnisch', 'm']], light: [['Lederwams', 'n'], ['Schuppenwams', 'n'], ['Schattenwams', 'n']], cloth: [['Wollrobe', 'f'], ['Runenrobe', 'f'], ['Sternenrobe', 'f']] });
armor('gloves', { heavy: [['Eisenfäuste', 'p'], ['Panzerhandschuhe', 'p'], ['Kampfgreifen', 'p']], light: [['Lederhandschuhe', 'p'], ['Jägergriffe', 'p'], ['Klauengriffe', 'p']], cloth: [['Stoffbinden', 'p'], ['Runenbinden', 'p'], ['Weihebinden', 'p']] });
armor('legs', { heavy: [['Kettenbeinlinge', 'p'], ['Beinschienen', 'p'], ['Schlachtschienen', 'p']], light: [['Lederhosen', 'p'], ['Schuppenhosen', 'p'], ['Pirschhosen', 'p']], cloth: [['Wickelbeinkleider', 'p'], ['Runenbeinkleider', 'p'], ['Sternenbeinkleider', 'p']] });
armor('boots', { heavy: [['Eisenstiefel', 'p'], ['Panzerstiefel', 'p'], ['Sturmstiefel', 'p']], light: [['Lederstiefel', 'p'], ['Läuferstiefel', 'p'], ['Schleichstiefel', 'p']], cloth: [['Pilgerschuhe', 'p'], ['Runenschuhe', 'p'], ['Wolkenschuhe', 'p']] });

// ---------------------------------------------------------------- Schmuck
add('j_amulet_life', 'amulet', 'Amulett', [['Knochenanhänger', 'm'], ['Blutstein', 'm'], ['Herzstein', 'm']], [['maxHp', 1.1]]);
add('j_amulet_might', 'amulet', 'Amulett', [['Klauenkette', 'f'], ['Siegelkette', 'f'], ['Kronkette', 'f']], [['power', 1]]);
add('j_amulet_mind', 'amulet', 'Amulett', [['Mondanhänger', 'm'], ['Runenanhänger', 'm'], ['Sternenanhänger', 'm']], [['maxEnergy', 1], ['energyRegen', 0.4]]);
add('j_ring_edge', 'ring', 'Ring', [['Kupferring', 'm'], ['Dornenring', 'm'], ['Blutring', 'm']], [['critDamage', 1]]);
add('j_ring_ward', 'ring', 'Ring', [['Eisenring', 'm'], ['Bannring', 'm'], ['Schwurring', 'm']], [['resist', 1]]);
add('j_ring_flow', 'ring', 'Ring', [['Silberring', 'm'], ['Mondring', 'm'], ['Seelenring', 'm']], [['energyRegen', 0.9]]);

/** Der erste Bestand steht oben und bleibt, wie er ist. */
bases.push(...ARSENAL, ...SIDEARMS, ...WARDROBE, ...JEWELRY, ...RELICS, ...UNDER_FINDS);
export const ITEM_BASES: readonly ItemBase[] = bases;
/** Verzeichnis nach Kennung; nur das Inhaltspaket trägt hier eigene Waffen ein (src/pack/sim/skills) */ export const byId = new Map(bases.map((b) => [b.id, b]));
export const findBase = (id: string): ItemBase | undefined => byId.get(id);
provideLooks(findBase);
/** Alles mit eigener Gestalt, was an diesen Fundorten für eine Klasse fallen kann, Einzelstücke und Sets eingeschlossen */
export const localBases = (at: readonly Source[], classId: ClassId): ItemBase[] => bases.filter((b) => !!b.look && !!b.from && at.includes(b.from) && (!b.classId || b.classId === classId));
/** Trägt nur Stücke mit eigener Gestalt ein und verwirft Unbekanntes: gemeinsame Prüfung für Spielstand, Server und Simulation. */
export function visibleGear(at: (slot: GearSlot) => unknown, classId: ClassId, weapon: string): Partial<Record<GearSlot, string>> | undefined {
  let out: Partial<Record<GearSlot, string>> | undefined; for (const slot of GEAR_SLOTS) { const id = at(slot), b = typeof id === 'string' ? byId.get(id) : undefined; if (b?.look && b.slot === slot && (!b.classId || b.classId === classId) && (!b.weapon || b.weapon === weapon)) (out ??= {})[slot] = b.id; } return out;
}
export const SLOT_NAME: Record<ItemSlotType, string> = {
  weapon: 'Waffe', offhand: 'Nebenhand', helm: 'Kopf', chest: 'Brust', gloves: 'Hände', legs: 'Beine', boots: 'Füße', amulet: 'Amulett', ring: 'Ring',
};
export const ITEM_SLOT_TYPES = Object.keys(SLOT_NAME) as ItemSlotType[];
