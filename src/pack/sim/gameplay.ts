import type { ClassId, Rarity } from '../../contracts/ids';
import { RESOURCE_IDS } from '../../contracts/ids';
import type { CharacterSave, ItemInstance } from '../../contracts/meta';
import type { Actor } from '../../contracts/sim';
import { Rng } from '../../core/rng';
import { roundStat, statUnit } from '../../data/affixes';
import { MAX_ITEM_LEVEL, RARITY_DEF, findBase, generateItem } from '../../data/items';
import { itemName } from '../../data/items/names';
import { LEGENDARIES } from '../../data/legendaryIds';
import { SETS } from '../../data/legendaries';
import { RESOURCE_CAP, metaRng, newId } from '../../meta/common';
import { GIFT } from '../../meta/profile';
import { attributePointsAt, talentPointsAt } from '../../meta/progress';
import { grantBoon } from '../../sim/combat/effects';
import type { World } from '../../sim/World';
import type { Applier, SimHost } from '../section';
import { type ClassPatch, type GameplayData, shape } from '../shape/gameplay';

export interface Order { baseId: string; rarity?: Rarity; level?: number; /** Klasse, für die gewürfelt wird, wenn das Stück selbst keine verlangt */ classId?: ClassId; legendary?: string; set?: string }
export const rollBase = (it: ItemInstance, rng: Rng): ItemInstance['base'] => findBase(it.baseId)!.stats.map(({ stat, k }) => ({ stat, value: roundStat(stat, statUnit(stat, it.itemLevel, it.slot === 'weapon') * k * RARITY_DEF[it.rarity].base * rng.range(0.94, 1.06)) }));
/** Fertigt ein Stück aus einer bestimmten Grundform, nach denselben Regeln wie ein Fund. Einzelstücke und Set-Teile behalten ihre Wirkung. */
export function forge(rng: Rng, o: Order): ItemInstance {
  const base = findBase(o.baseId); if (!base) throw new Error(`Den Gegenstand „${o.baseId}“ gibt es nicht.`); const level = Math.max(1, Math.min(MAX_ITEM_LEVEL, Math.round(o.level ?? base.minLevel))), classId = base.classId ?? o.classId ?? 'guardian';
  const legendary = o.legendary ?? LEGENDARIES.find((l) => l.base === base.id)?.id, set = legendary ? undefined : o.set ?? SETS.find((s) => s.pieces.some((p) => p.base === base.id))?.id, spec = LEGENDARIES.find((l) => l.id === legendary), rarity: Rarity = spec ? (spec.mythic ? 'mythic' : 'legendary') : set ? 'legendary' : o.rarity ?? 'rare';
  const it = generateItem(rng, { itemLevel: level, classId, slot: base.slot, ...(base.weapon ? { weapon: base.weapon } : {}), rarity, ...(legendary ? { legendary } : {}), ...(set ? { set } : {}) });
  it.baseId = base.id; it.slot = base.slot; it.classId = base.classId; if (base.weapon) it.weapon = base.weapon; else delete it.weapon; it.base = rollBase(it, rng); const piece = it.setId ? SETS.find((s) => s.id === it.setId)?.pieces.find((p) => p.slot === it.slot) : undefined;
  it.name = LEGENDARIES.find((l) => l.id === it.legendary?.id)?.item ?? piece?.name ?? itemName(rng, base, rarity, it.affixes.map((a) => a.stat)); it.uid = newId(); it.isNew = true; return it;
}

/** Spielbeginn, Grundwerte der Klassen und Beginn jeder Expedition */
export default { shape, mount(host) {
  const { Classes, Boons } = host.registry, first = new Map<ClassId, Required<ClassPatch>>(); let data: Readonly<GameplayData> = shape.empty(); const dressed = new WeakSet<Actor>();
  /** Setzt eine Klasse auf ihre Werte im Spiel zurück und legt die Abweichungen darüber. */
  const settle = (id: ClassId, p: ClassPatch | undefined) => {
    const c = Classes.find(id); if (!c) return; let own = first.get(id); if (!own) { if (!p) return; const { elem: _e, ...base } = c.base; first.set(id, (own = structuredClone({ base, perLevel: c.perLevel, startAttributes: c.startAttributes }))); }
    Object.assign(c.base, own.base, p?.base); for (const k of Object.keys(c.perLevel)) if (!(k in own.perLevel)) delete c.perLevel[k as keyof typeof c.perLevel]; Object.assign(c.perLevel, own.perLevel, p?.perLevel); Object.assign(c.startAttributes, own.startAttributes, p?.startAttributes);
  };
  const greet = (c: CharacterSave) => {
    const { level, items } = data.start; if (level && level > 1) { c.level = level; c.attributePoints = attributePointsAt(level); c.talentPoints = talentPointsAt(level); }
    for (const i of items ?? []) { if (!findBase(i.baseId)) continue; const it = forge(metaRng(), { ...i, classId: c.classId }), slot = it.slot === 'ring' ? (c.equipment.ring1 ? 'ring2' : 'ring1') : it.slot; if (i.equip && (!it.classId || it.classId === c.classId)) { const old = c.equipment[slot]; if (old && !old.isNew && old.rarity !== 'common') c.inventory.push(old); c.equipment[slot] = { ...it, isNew: false }; } else c.inventory.push(it); }
  };
  const begin = (w: World, a: Actor) => {
    const { potions, ult, boons } = data.run; if (dressed.has(a) || w.state.run.phase !== 'active' || w.map.scene) return; dressed.add(a); if (potions) a.potions = Math.max(0, a.potions + potions); if (ult) a.ult = Math.max(a.ult, ult); for (const b of boons ?? []) if (Boons.find(b.id)) for (let n = 0; n < Math.min(b.rank, Boons.get(b.id).maxRank); n++) grantBoon(w, a.id, b.id);
  };
  return {
    set(d) {
      data = d; for (const c of Classes.all()) settle(c.id, d.classes[c.id]); const { level, items, resources } = d.start; GIFT.hero = (level && level > 1) || items?.length ? greet : null; GIFT.world = resources && Object.keys(resources).length ? (w) => { for (const r of RESOURCE_IDS) if (resources[r] !== undefined) w.resources[r] = Math.min(RESOURCE_CAP, resources[r]); } : null;
    },
    world(w) { if (w.state.tick) return; for (const p of w.players) begin(w, p); const add = w.addPlayer.bind(w); w.addPlayer = (raw, tint) => { const a = add(raw, tint); begin(w, a); return a; }; },
  };
} } satisfies Applier<GameplayData, SimHost>;
