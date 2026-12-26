/** Umrüsten auf einen neueren Stand übertragen: Wer hier nur die Ausrüstung umsteckte, muss nicht zwischen zwei Ständen wählen. */
import type { EquipSlot } from '../../contracts/ids';
import { EQUIP_SLOTS } from '../../contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave } from '../../contracts/meta';
import { contentSum } from './compare';

const all = (c: CharacterSave): ItemInstance[] => [...Object.values(c.equipment).filter((i): i is ItemInstance => !!i), ...c.inventory];
/** Derselbe Stand ohne das, was Umrüsten ändert: wo ein Stück liegt, sein Schloss und seine Neu-Marke. */
const bare = (p: ProfileSave): string => contentSum({ ...p, characters: p.characters.map((c) => ({ ...c, equipment: {}, inventory: all(c).map((i) => ({ ...i, locked: false, isNew: false })).sort((a, b) => (a.uid < b.uid ? -1 : 1)) })) });
/**
 * `base`: gemeinsamer Ausgangspunkt, `mine`: hier umgerüstet, `theirs`: neuerer Stand des Servers. Liefert `theirs` mit den hiesigen Griffen oder null, wenn hier
 * mehr geschah als Umrüsten. Bewegt nur Stücke, die der neuere Stand besitzt: Es entsteht nichts und es verschwindet nichts.
 */
export function carryGear(base: ProfileSave, mine: ProfileSave, theirs: ProfileSave): ProfileSave | null {
  if (bare(base) !== bare(mine)) return null; const out = structuredClone(theirs);
  for (const m of mine.characters) {
    const b = base.characters.find((c) => c.id === m.id), t = out.characters.find((c) => c.id === m.id); if (!b || !t) return null; const own = new Set(all(t).map((i) => i.uid));
    const moved = EQUIP_SLOTS.filter((s: EquipSlot) => { const want = m.equipment[s]?.uid; return want !== b.equipment[s]?.uid && (!want || own.has(want)); });
    // Drüben am Altar gewechselt: Die Griffe galten der anderen Klasse. Sie merkt sie sich, angelegt bleibt, was die neue trägt.
    if (t.classId !== m.classId) { const kept = t.paths?.[m.classId]; if (kept) for (const s of moved) { const uid = m.equipment[s]?.uid; if (uid) kept.worn[s] = uid; else delete kept.worn[s]; } moved.length = 0; }
    for (const s of moved) { const i = t.equipment[s]; if (i) { delete t.equipment[s]; t.inventory.push(i); } }
    for (const s of moved) { const at = t.inventory.findIndex((i) => i.uid === m.equipment[s]?.uid); if (at >= 0) t.equipment[s] = t.inventory.splice(at, 1)[0]!; }
    const now = new Map(all(m).map((i) => [i.uid, i])), was = new Map(all(b).map((i) => [i.uid, i]));
    for (const i of all(t)) { const x = now.get(i.uid), y = was.get(i.uid); if (!x || !y) continue; if (x.locked !== y.locked) i.locked = x.locked; if (x.isNew !== y.isNew) i.isNew = x.isNew; }
  }
  return out;
}
