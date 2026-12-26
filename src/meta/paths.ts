/**
 * Altar der vier Wege: Derselbe Charakter spielt im selben Spielstand mit einer anderen Klasse weiter. Level, Erfahrung, Welt und jeder Gegenstand bleiben.
 * Je Klasse merkt sich `CharacterSave.paths`, wie sie zuletzt dastand (Punkte, Belegung, getragene Stücke als Kennungen); die gespielte Klasse steht nie darin.
 * Ein Stück liegt immer genau einmal vor: angelegt oder im Gepäck, auch über dessen Grenze hinaus. Die Merkliste enthält keine Gegenstände, darum kann sich nichts vermehren.
 */
import type { ClassId, EquipSlot } from '../contracts/ids';
import { CLASS_IDS, EQUIP_SLOTS } from '../contracts/ids';
import type { CharacterSave, ItemInstance, MetaAction, PathSave, ProfileSave } from '../contracts/meta';
import { ATTRIBUTE_IDS } from '../contracts/meta';
import { Rng, hashString } from '../core/rng';
import { generateItem } from '../data/items';
import { Classes } from '../sim/registry';
import { done, fail, missing, newId, pay } from './common';
import { canEquip, slotsFor } from './inventory';
import { attributePointsAt, learnables, talentPointsAt } from './progress';
import { itemScore } from './stats';

/** Gold je Wechsel, immer gleich */ export const PATH_PRICE = 2500;
/** Liegt die eigene Waffe so viele Level zurück, gibt der Altar trotzdem eine */ const OUTGROWN = 8;
type Hand = 'weapon' | 'offhand';
const HANDS: readonly Hand[] = ['weapon', 'offhand'];

/** „Wächter“ statt „Der Wächter“ */ export const pathName = (id: ClassId): string => Classes.get(id).name.replace(/^(Der|Die|Das) /, '');
/** Schlichtes Stück im Level des Charakters, je Klasse und Hand immer dieselbe Form */
function giftFor(id: ClassId, slot: Hand, level: number): ItemInstance {
  const weapon = slot === 'weapon' ? Classes.get(id).weapons[0]!.type : undefined;
  return { ...generateItem(new Rng(hashString(`gabe ${id} ${slot}`)), { itemLevel: level, classId: id, slot, weapon, rarity: 'common' }), uid: newId(), isNew: false, gift: true };
}
/** Wie die gespielte Klasse gerade dasteht */
const snapshot = (c: CharacterSave): PathSave => ({
  attributes: { ...c.attributes }, talents: { ...c.talents }, abilities: [...c.loadout.abilities], ultimate: c.loadout.ultimate,
  worn: Object.fromEntries(EQUIP_SLOTS.flatMap((s) => (c.equipment[s] ? [[s, c.equipment[s].uid]] : []))),
});

/** Verteilt alle Stücke neu. Was die Klasse zuletzt trug, kommt zurück; sonst bleibt an, was beide tragen können; der Rest liegt im Gepäck. */
function dress(c: CharacterSave, before: PathSave | undefined) {
  const worn = c.equipment, all = [...c.inventory, ...Object.values(worn)], seen = new Set<string>(); for (const i of all) { if (seen.has(i.uid)) i.uid = newId(); seen.add(i.uid); } // eine doppelte Kennung kostete sonst ein Stück
  const left = new Map(all.map((i) => [i.uid, i])), next: CharacterSave['equipment'] = {};
  const wear = (slot: EquipSlot, i: ItemInstance | undefined): boolean => { if (!i || next[slot] || !left.has(i.uid) || !slotsFor(i).includes(slot) || !canEquip(c, i)) return false; next[slot] = i; left.delete(i.uid); return true; };
  for (const s of EQUIP_SLOTS) wear(s, left.get(before?.worn[s] ?? ''));
  for (const s of EQUIP_SLOTS) wear(s, worn[s]);
  for (const s of EQUIP_SLOTS) if (worn[s]) for (const other of slotsFor(worn[s])) if (wear(other, worn[s])) break; // Ring, dessen Hand jetzt belegt ist
  for (const s of HANDS) { if (!next[s]) wear(s, best(c, s, left.values())); if (!next[s] || next[s].gift || (s === 'weapon' && !before?.worn[s] && next[s].itemLevel < c.level - OUTGROWN)) lend(c, s, next, left); }
  c.equipment = next; c.inventory = [...left.values()];
}
function best(c: CharacterSave, slot: Hand, from: Iterable<ItemInstance>): ItemInstance | undefined {
  return [...from].filter((i) => i.slot === slot && canEquip(c, i)).sort((a, b) => itemScore(c, b) - itemScore(c, a))[0];
}
/** Gibt das schlichte Stück des Altars. Jede Klasse hat je Hand höchstens eines: Ein vorhandenes wächst auf das heutige Level mit, statt dass ein zweites entsteht. */
function lend(c: CharacterSave, slot: Hand, next: CharacterSave['equipment'], left: Map<string, ItemInstance>) {
  const now = next[slot], mine = (i: ItemInstance | undefined) => !!i?.gift && i.slot === slot && i.classId === c.classId, had = mine(now) ? now : [...left.values()].find(mine), fresh = giftFor(c.classId, slot, c.level);
  const gift = had ? Object.assign(had, { baseId: fresh.baseId, name: fresh.name, itemLevel: fresh.itemLevel, base: fresh.base }) : fresh;
  if (now && now !== gift && itemScore(c, now) >= itemScore(c, gift)) { if (had) left.set(gift.uid, gift); return; } // die eigene ist trotz ihres Alters besser
  if (now && now !== gift) left.set(now.uid, now); left.delete(gift.uid); next[slot] = gift;
}

/** Der Wechsel selbst, ohne Preis. Ändert nur den Charakter. */
function become(c: CharacterSave, id: ClassId) {
  const was = Classes.get(c.classId), cls = Classes.get(id), before = c.paths?.[id], kept: NonNullable<CharacterSave['paths']> = { ...c.paths, [c.classId]: snapshot(c) }; delete kept[id];
  c.classId = id; c.paths = kept; if (c.tint === was.color) c.tint = cls.color;
  c.attributes = { ...(before?.attributes ?? cls.startAttributes) }; c.attributePoints = attributePointsAt(c.level) - ATTRIBUTE_IDS.reduce((s, a) => s + c.attributes[a] - cls.startAttributes[a], 0);
  c.talents = { ...before?.talents }; c.talentPoints = talentPointsAt(c.level) - Object.values(c.talents).reduce((a, b) => a + b, 0);
  // Werkzeuge gelten für alle Klassen; an Fähigkeiten steht jedem Weg alles bis zum eigenen Level offen
  // Reihenfolge wie nach dem Prüfen beim Laden (repair.ts), sonst gälte derselbe Stand auf dem nächsten Gerät als geändert
  c.unlockedAbilities = [...new Set([...cls.startAbilities, cls.ultimate, ...learnables(c).filter((l) => (l.kind === 'special' ? c.unlockedAbilities.includes(l.id) : l.level <= c.level)).map((l) => l.id)])];
  const has = (a: string) => c.unlockedAbilities.includes(a), start = [...cls.startAbilities], abilities = (before?.abilities ?? start).map((a) => (has(a) ? a : '')) as string[], spare = start.filter((a) => !abilities.includes(a));
  c.loadout = { ...c.loadout, abilities: abilities.map((a) => a || spare.shift()!) as CharacterSave['loadout']['abilities'], ultimate: before && has(before.ultimate) ? before.ultimate : cls.ultimate };
  dress(c, before);
}
/** Warum dieser Wechsel gar nicht geht (Gold ausgenommen), sonst null */
function pathBlock(p: ProfileSave, c: CharacterSave, id: ClassId): string | null {
  if (!CLASS_IDS.includes(id) || !Classes.find(id)) return 'Diese Klasse gibt es nicht'; if (id === c.classId) return 'Diesen Weg gehst du schon';
  return p.openRun?.characterId === c.id ? 'Deine Expedition ist noch nicht abgerechnet. Danach kannst du wechseln.' : null;
}
export const changePath = (id: ClassId): MetaAction => (p, c) => {
  const block = pathBlock(p, c, id); if (block) return fail(block);
  const next = structuredClone(c); become(next, id); // erst fertig rechnen, dann bezahlen: Ein Fehler lässt den Stand unberührt
  const no = pay(p, { gold: PATH_PRICE }); if (no) return no; Object.assign(c, next);
  // Corvins Ware richtet sich nach der Klasse. Leer heißt: Sie wird aus dem Startwert neu ausgelegt (hub.ts), die der Mitbewohner bleibt.
  const m = p.hub.market; if ((m.owner ?? c.id) === c.id) m.items = []; if (m.others) delete m.others[c.id];
  return done(`Du bist jetzt ${pathName(id)}`);
};

export interface PathPreview {
  /** Charakter nach dem Wechsel; nur ansehen */ after: CharacterSave;
  /** bleibt angelegt */ stay: ItemInstance[]; /** wandert ins Gepäck */ stowed: ItemInstance[]; /** kommt aus dem Gepäck an den Körper */ back: ItemInstance[]; /** Gaben, die der Altar neu dazugibt */ gifts: ItemInstance[];
  attributePoints: number; talentPoints: number; /** Gegenstände im Gepäck danach */ bag: number; /** Diese Klasse hat der Charakter schon gespielt, ihr Stand kommt zurück */ known: boolean;
  /** Warum es nicht geht; bei fehlendem Gold steht `short` */ block: string | null; /** fehlendes Gold */ short: number;
}
/** Was der Wechsel bringt. Gerechnet mit demselben Schritt wie der Wechsel selbst, an einer Kopie. */
export function pathPreview(p: ProfileSave, c: CharacterSave, id: ClassId): PathPreview {
  const block = pathBlock(p, c, id), after = structuredClone(c); if (!block) become(after, id);
  const had = new Set(Object.values(c.equipment).map((i) => i.uid)), owned = new Set([...had, ...c.inventory.map((i) => i.uid)]), worn = Object.values(after.equipment), on = new Set(worn.map((i) => i.uid));
  return {
    after, stay: worn.filter((i) => had.has(i.uid)), stowed: after.inventory.filter((i) => had.has(i.uid)), back: worn.filter((i) => !had.has(i.uid) && owned.has(i.uid)), gifts: [...worn, ...after.inventory].filter((i) => !owned.has(i.uid)),
    attributePoints: after.attributePoints, talentPoints: after.talentPoints, bag: after.inventory.length, known: !!c.paths?.[id], block, short: missing(p, { gold: PATH_PRICE }).gold ?? 0,
  };
}
