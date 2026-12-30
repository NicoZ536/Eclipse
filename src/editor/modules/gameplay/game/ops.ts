import { BUILDING_IDS, type BuildingId, CLASS_IDS, type ChapterId, type ClassId, COMPANION_IDS, type CompanionId, DIFFICULTY_IDS, EQUIP_SLOTS, EXPEDITION_REGIONS, type EquipSlot, RESOURCE_IDS, RESOURCE_NAME, type RegionId, type ResourceId } from '../../../../contracts/ids';
import { ATTRIBUTE_IDS, ATTRIBUTE_NAME, type AttributeId, type CharacterSave, type ItemInstance, type ProfileSave } from '../../../../contracts/meta';
import { CHAPTERS, questsOf } from '../../../../data/chapters';
import { GOALS } from '../../../../data/goals';
import { SLOT_NAME, basePool } from '../../../../data/items';
import { LORE } from '../../../../data/lore';
import { SANCTUARY } from '../../../../data/sanctuary';
import { MAX_BUILDING, BUILDING_NAME, BUILDING_EFFECT } from '../../../../meta/hub';
import { slotsFor, targetSlot } from '../../../../meta/inventory';
import { changePath, PATH_PRICE } from '../../../../meta/paths';
import { MAX_LEVEL, attributePointsAt, barOf, learnables, talentPointsAt } from '../../../../meta/progress';
import { chapterView, syncDoors } from '../../../../meta/chapters';
import { DIFFICULTY_NAME, topLevel } from '../../../../meta/run';
import { statSheet } from '../../../../meta/stats';
import { activate, removeCharacter, startWorld } from '../../../../meta/worlds';
import { newCharacter } from '../../../../meta/profile';
import { findItem, housemates, RESOURCE_CAP } from '../../../../meta/common';
import { Classes, Companions, Enemies, Regions, Specs, Talents } from '../../../../sim/registry';
import { iconSvg } from '../../../../ui/icons/icon';
import { type ItemPatch, type ItemView, type Order, type Reroll, change, forge, forgeSet, reroll, viewItem } from './forge';

/** Eingriff in einen Spielstand. Er ändert Profil und Wanderer direkt und wirft bei Unmöglichem einen Fehler mit verständlichem Text. */
type Op = (p: ProfileSave, c: CharacterSave, ...args: never[]) => void;
const whole = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number.isFinite(v) ? v : lo)));
const spent = (c: CharacterSave) => ATTRIBUTE_IDS.reduce((s, a) => s + c.attributes[a] - Classes.get(c.classId).startAttributes[a], 0), ranks = (c: CharacterSave) => Object.values(c.talents).reduce((a, b) => a + b, 0);
/** Freie Punkte ergeben sich aus Level und Verteiltem, nie unter null. */
const points = (c: CharacterSave) => { c.attributePoints = Math.max(0, attributePointsAt(c.level) - spent(c)); c.talentPoints = Math.max(0, talentPointsAt(c.level) - ranks(c)); };
const own = (c: CharacterSave, uid: string) => { const at = findItem(c, uid); if (!at) throw new Error('Diesen Gegenstand gibt es nicht mehr.'); return at; };
const put = (c: CharacterSave, uid: string, it: ItemInstance) => { const at = own(c, uid); if (at.slot) c.equipment[at.slot] = it; else c.inventory[at.index] = it; };
const wear = (p: ProfileSave, c: CharacterSave, uid: string, slot?: EquipSlot) => {
  const at = own(c, uid); if (at.item.classId && at.item.classId !== c.classId) throw new Error(`„${at.item.name}“ passt nur zu ${Classes.get(at.item.classId).name}.`); const to = targetSlot(c, at.item, slot, p); if (!to) throw new Error('Dieser Platz passt nicht.'); if (to === at.slot) return; const old = c.equipment[to];
  if (at.slot) { if (old) c.equipment[at.slot] = old; else delete c.equipment[at.slot]; } else if (old) c.inventory[at.index] = old; else c.inventory.splice(at.index, 1); c.equipment[to] = { ...at.item, isNew: false };
};
const chapter = (id: ChapterId) => { const c = CHAPTERS[id]; if (!c) throw new Error(`Das Kapitel „${id}“ gibt es nicht.`); return c; };
/** Merker und Bosse, an denen das Spiel ein Kapitel als beendet erkennt */
const finish = (p: ProfileSave, id: ChapterId, on: boolean) => {
  const s = p.story; if (id === 'doors') { for (const t of [...chapter(id).stages.map((g) => g.story), chapter(id).boss]) flag(p, `door_${t.door}`, on); return; }
  if (id === 'skychain') { for (const k of ['chain_daughter', 'chain_father']) flag(p, `boss_${k}`, on); return; }
  const b = Regions.find(id)?.boss; if (!b) return; if (on) s.bosses[b] ??= 'wanderer'; else delete s.bosses[b]; flag(p, `boss_${b}`, on);
};
const flag = (p: ProfileSave, id: string, on: boolean) => { if (on) p.story.flags[id] = Math.max(1, p.story.flags[id] ?? 0); else delete p.story.flags[id]; };
const stage = (p: ProfileSave, id: ChapterId, n: number) => {
  const c = chapter(id), at = whole(n, 0, c.stages.length); const steps = c.order ? c.stages.slice(0, at).map((g) => g.story.id) : undefined;
  (p.story.chapters ??= {})[id] = { stage: at, free: 0, have: 0, fails: 0, n: at * 2, log: [], ...(steps?.length ? { steps } : {}) }; if (id === 'doors') { c.stages.forEach((g, i) => flag(p, `door_${g.story.door}`, i < at)); flag(p, `door_${c.boss.door}`, false); syncDoors(p); } else finish(p, id, false);
};
const region = (p: ProfileSave, id: RegionId, on: boolean) => { const l = p.story.unlockedRegions; p.story.unlockedRegions = EXPEDITION_REGIONS.filter((r) => (r === id ? on : l.includes(r))); };

export const OPS = {
  // Wanderer
  level: ((_p, c, n: number) => { c.level = whole(n, 1, MAX_LEVEL); c.xp = 0; if (spent(c) > attributePointsAt(c.level)) c.attributes = { ...Classes.get(c.classId).startAttributes }; if (ranks(c) > talentPointsAt(c.level)) c.talents = {}; points(c); }) as Op,
  xp: ((_p, c, n: number) => { c.xp = whole(n, 0, barOf(c.level) - 1); }) as Op,
  className: ((p, c, id: ClassId) => { if (!CLASS_IDS.includes(id)) throw new Error('Diese Klasse gibt es nicht.'); if (id === c.classId) return; const open = p.openRun, gold = p.resources.gold; delete p.openRun; p.resources.gold = gold + PATH_PRICE; const r = changePath(id)(p, c); if (open) p.openRun = open; p.resources.gold = gold; if (!r.ok) throw new Error(r.message); }) as Op,
  name: ((_p, c, n: string) => { const v = n.trim().slice(0, 16); if (!v) throw new Error('Der Name darf nicht leer sein.'); c.name = v; }) as Op,
  attribute: ((_p, c, id: AttributeId, n: number) => { if (!ATTRIBUTE_IDS.includes(id)) throw new Error('Dieses Attribut gibt es nicht.'); c.attributes[id] = whole(n, 0, 999); points(c); }) as Op,
  points: ((_p, c, attributes: number | null, talents: number | null) => { if (attributes !== null) c.attributePoints = whole(attributes, 0, 999); if (talents !== null) c.talentPoints = whole(talents, 0, 999); }) as Op,
  playTime: ((_p, c, sec: number) => { c.playTime = Math.max(0, sec); }) as Op,
  counter: ((_p, c, key: keyof CharacterSave['stats'], n: number) => { if (!(key in c.stats)) throw new Error('Diesen Zähler gibt es nicht.'); c.stats[key] = whole(n, 0, 1e9); }) as Op,
  // Fähigkeiten und Talente
  learn: ((_p, c, id: string, on: boolean) => {
    if (id === '*') { c.unlockedAbilities = on ? [...new Set([...c.unlockedAbilities, ...learnables(c).map((l) => l.id)])] : [...new Set([...Classes.get(c.classId).startAbilities, Classes.get(c.classId).ultimate])]; } else { const l = learnables(c).find((x) => x.id === id); if (!l) throw new Error('Diese Klasse kann das nicht lernen.'); c.unlockedAbilities = on ? [...new Set([...c.unlockedAbilities, id])] : c.unlockedAbilities.filter((x) => x !== id); }
    const has = (x: string | null) => !!x && c.unlockedAbilities.includes(x), cls = Classes.get(c.classId), spare = [...cls.startAbilities, ...c.unlockedAbilities.filter((x) => learnables(c).some((l) => l.id === x && l.kind === 'ability'))]; if (!on && id !== '*' && (cls.startAbilities.includes(id) || id === cls.ultimate)) c.unlockedAbilities.push(id); // Grundausstattung bleibt, sonst stünde ein Platz leer
    c.loadout.abilities = c.loadout.abilities.map((x) => (has(x) ? x : spare.find((s) => !c.loadout.abilities.includes(s)) ?? cls.startAbilities[0])) as CharacterSave['loadout']['abilities']; if (!has(c.loadout.ultimate)) c.loadout.ultimate = cls.ultimate; if (c.loadout.special && !has(c.loadout.special)) c.loadout.special = null;
  }) as Op,
  slot: ((_p, c, at: number | 'ultimate' | 'special', id: string | null) => {
    const l = id === null ? null : learnables(c).find((x) => x.id === id); if (id !== null && !l) throw new Error('Diese Klasse kann das nicht.'); if (id && !c.unlockedAbilities.includes(id)) c.unlockedAbilities.push(id);
    if (at === 'special') { if (l && l.kind !== 'special') throw new Error('Das ist kein Werkzeug.'); c.loadout.special = id; } else if (at === 'ultimate') { if (l?.kind !== 'ultimate') throw new Error('Das ist keine ultimative Fähigkeit.'); c.loadout.ultimate = id!; } else { if (l?.kind !== 'ability' || !(at in c.loadout.abilities)) throw new Error('Das ist keine Fähigkeit für diesen Platz.'); const a = c.loadout.abilities, other = a.indexOf(id!); if (other >= 0) a[other] = a[at]!; a[at] = id!; }
  }) as Op,
  talent: ((_p, c, id: string, rank: number) => { const t = Talents.find(id); if (!t || t.classId !== c.classId) throw new Error('Dieses Talent gehört nicht zur Klasse.'); const n = whole(rank, 0, t.maxRank); if (n) { c.talents[id] = n; const need = (x: string) => { for (const r of Talents.get(x).requires) if (!c.talents[r]) { c.talents[r] = 1; need(r); } }; need(id); } else delete c.talents[id]; points(c); }) as Op,
  /** Ganzen Zweig lernen oder vergessen; `*` = alle */
  spec: ((_p, c, id: string, on: boolean) => { const l = Talents.all().filter((t) => t.classId === c.classId && (id === '*' || t.spec === id)); if (!l.length) throw new Error('Diese Spezialisierung gibt es nicht.'); for (const t of l) if (on) c.talents[t.id] = t.maxRank; else delete c.talents[t.id]; points(c); }) as Op,
  // Gepäck
  give: ((_p, c, o: Order, n = 1, equip = false) => { for (let i = 0; i < whole(n, 1, 50); i++) { const it = forge({ classId: c.classId, level: c.level, ...o }); c.inventory.unshift(it); if (equip && !i) wear(_p, c, it.uid); } }) as Op,
  add: ((_p, c, it: ItemInstance) => { c.inventory.unshift(structuredClone(it)); }) as Op,
  giveSet: ((_p, c, id: string, level?: number) => { c.inventory.unshift(...forgeSet(id, level ?? c.level, c.classId)); }) as Op,
  drop: ((_p, c, uids: string[]) => { const gone = new Set(uids); c.inventory = c.inventory.filter((i) => !gone.has(i.uid)); for (const s of EQUIP_SLOTS) if (gone.has(c.equipment[s]?.uid ?? '')) delete c.equipment[s]; }) as Op,
  copy: ((_p, c, uid: string) => { const it = own(c, uid).item; c.inventory.unshift({ ...structuredClone(it), uid: crypto.randomUUID?.() ?? `${Date.now()}`, isNew: false }); }) as Op,
  equip: ((p, c, uid: string, slot?: EquipSlot) => wear(p, c, uid, slot)) as Op,
  unequip: ((_p, c, slot: EquipSlot) => { const it = c.equipment[slot]; if (!it) return; delete c.equipment[slot]; c.inventory.unshift(it); }) as Op,
  change: ((_p, c, uid: string, patch: ItemPatch) => put(c, uid, change(own(c, uid).item, patch, c.classId))) as Op,
  reroll: ((_p, c, uid: string, what: Reroll) => put(c, uid, reroll(own(c, uid).item, what, c.classId))) as Op,
  /** Vollständige Ausrüstung, an jedem Platz ein passendes Stück */
  outfit: ((p, c, rarity: Order['rarity'], level?: number) => { const cls = Classes.get(c.classId); for (const slot of EQUIP_SLOTS) { const type = slot.startsWith('ring') ? 'ring' : (slot as ItemInstance['slot']), pool = OUTFIT(type, c, level ?? c.level, slot === 'weapon' ? cls.weapons[0]!.type : undefined), it = forge({ baseId: pool, rarity, level: level ?? c.level, classId: c.classId }); const old = c.equipment[slot]; if (old) c.inventory.unshift(old); c.equipment[slot] = { ...it, isNew: false }; } void p; }) as Op,
  // Vorräte und Zuflucht
  resource: ((p, _c, id: ResourceId, n: number) => { if (id === ('*' as ResourceId)) { for (const r of RESOURCE_IDS) p.resources[r] = whole(n, 0, RESOURCE_CAP); return; } if (!RESOURCE_IDS.includes(id)) throw new Error('Diesen Rohstoff gibt es nicht.'); p.resources[id] = whole(n, 0, RESOURCE_CAP); }) as Op,
  building: ((p, _c, id: BuildingId, n: number) => { for (const b of BUILDING_IDS) if (id === ('*' as BuildingId) || b === id) p.hub.buildings[b] = whole(n, 0, MAX_BUILDING); }) as Op,
  sanctuary: ((p, _c, id: string, n: number) => { const d = SANCTUARY.find((s) => s.id === id); if (!d) throw new Error('Diesen Segen des Heiligtums gibt es nicht.'); const r = whole(n, 0, d.maxRank); if (r && d.group) for (const o of SANCTUARY) if (o.group === d.group) delete p.hub.sanctuary[o.id]; if (r) p.hub.sanctuary[id] = r; else delete p.hub.sanctuary[id]; }) as Op,
  // Geschichte
  chapterStage: ((p, _c, id: ChapterId, n: number) => stage(p, id, n)) as Op,
  chapterDone: ((p, _c, id: ChapterId, on: boolean) => { stage(p, id, on ? chapter(id).stages.length : 0); finish(p, id, on); }) as Op,
  chapterFree: ((p, _c, id: ChapterId, n: number) => { const s = ((p.story.chapters ??= {})[id] ??= { stage: 0, free: 0, have: 0, fails: 0, n: 0, log: [] }); s.free = whole(n, 0, 9); }) as Op,
  region: ((p, _c, id: RegionId | '*', on: boolean) => { for (const r of EXPEDITION_REGIONS) if (id === '*' || r === id) region(p, r, on || r === 'woods'); }) as Op,
  difficulty: ((p, _c, id: string, on: boolean) => { p.story.unlockedDifficulties = DIFFICULTY_IDS.filter((d) => d === 'wanderer' || (id === '*' || d === id ? on : p.story.unlockedDifficulties.includes(d))); }) as Op,
  boss: ((p, _c, id: string, grade: string | null) => { if (grade) p.story.bosses[id] = grade as never; else delete p.story.bosses[id]; flag(p, `boss_${id}`, !!grade); }) as Op,
  flag: ((p, _c, id: string, n: number) => { if (!/^[\w:.-]{1,80}$/.test(id) || id === '__proto__') throw new Error('Ein Merker besteht aus Buchstaben, Ziffern und Unterstrich.'); if (n > 0) p.story.flags[id] = whole(n, 1, 1e9); else delete p.story.flags[id]; }) as Op,
  goal: ((p, _c, id: string, on: boolean) => { const all = GOALS.map((g) => g.id); if (id !== '*' && !all.includes(id)) throw new Error('Dieses Ziel gibt es nicht.'); p.story.goals = all.filter((g) => (id === '*' || g === id ? on : p.story.goals.includes(g))); }) as Op,
  lore: ((p, _c, id: string, on: boolean) => { p.story.lore = LORE.map((l) => l.id).filter((l) => (id === '*' || l === id ? on : p.story.lore.includes(l))); }) as Op,
  // Wanderer im Spielstand
  companion: ((p, _c, id: CompanionId) => { if (!COMPANION_IDS.includes(id)) throw new Error('Diesen Begleiter gibt es nicht.'); p.settings.companion = id; }) as Op,
  heroAdd: ((p, _c, name: string, cls: ClassId) => { const c = newCharacter(name.trim().slice(0, 16) || 'Wanderer', cls); startWorld(p, c); activate(p, c.id); }) as Op,
  heroPick: ((p, _c, id: string) => { if (!p.characters.some((x) => x.id === id)) throw new Error('Diesen Wanderer gibt es nicht.'); activate(p, id); }) as Op,
  heroDrop: ((p, _c, id: string) => removeCharacter(p, id)) as Op,
} satisfies Record<string, Op>;
export type OpName = keyof typeof OPS;
const OUTFIT = (slot: ItemInstance['slot'], c: CharacterSave, itemLevel: number, weapon?: ItemInstance['weapon']): string => { const l = basePool(slot, { itemLevel, classId: c.classId, weapon }, slot === 'weapon' || slot === 'offhand' || slot === 'amulet' || slot === 'ring' ? undefined : c.classId === 'guardian' ? 'heavy' : c.classId === 'shade' ? 'light' : 'cloth'); return l[Math.floor(Math.random() * l.length)]!.id; };

/** Diese Eingriffe brauchen keinen Wanderer. */ const ALONE = new Set<OpName>(['heroAdd', 'heroPick', 'heroDrop', 'companion', 'resource', 'building', 'region', 'difficulty', 'flag', 'goal', 'lore', 'boss', 'chapterDone', 'chapterStage', 'chapterFree', 'sanctuary']);
export function apply(p: ProfileSave, name: OpName, args: readonly unknown[]): void {
  const op = OPS[name] as unknown as (p: ProfileSave, c: CharacterSave, ...a: unknown[]) => void; if (!Object.hasOwn(OPS, name)) throw new Error(`Unbekannter Eingriff „${name}“`);
  const c = p.characters.find((x) => x.id === p.activeCharacter); if (!c && !ALONE.has(name)) throw new Error('Dieser Spielstand hat keinen Wanderer.'); op(p, c as CharacterSave, ...args);
}

// ---------------------------------------------------------------- Ansicht
export interface HeroView {
  hero: { id: string; name: string; classId: ClassId; className: string; level: number; maxLevel: number; xp: number; xpNext: number; playTime: number; attributePoints: number; talentPoints: number; companion: CompanionId; stats: CharacterSave['stats'] } | null;
  heroes: { id: string; name: string; classId: ClassId; className: string; level: number; active: boolean }[]; classes: { id: ClassId; name: string }[]; companions: { id: CompanionId; name: string; role: string }[];
  attributes: { id: AttributeId; name: string; value: number }[]; sheet: { title: string; rows: { label: string; text: string; hint: string }[] }[];
  equipment: { slot: EquipSlot; name: string; item: ItemView | null }[]; bag: ItemView[];
  abilities: { id: string; name: string; kind: string; level: number; icon: string; desc: string; known: boolean; at: string | null }[]; specs: { id: string; name: string; desc: string; icon: string; points: number; max: number; talents: { id: string; name: string; icon: string; rank: number; max: number; row: number; col: number; desc: string; kind: string }[] }[];
  resources: { id: ResourceId; name: string; icon: string; value: number }[]; buildings: { id: BuildingId; name: string; level: number; max: number; effect: string }[]; sanctuary: { id: string; name: string; rank: number; max: number; desc: string }[];
  chapters: { id: ChapterId; name: string; stage: number; stages: string[]; free: number; need: number; done: boolean; next: string; quests: { id: string; name: string; kind: string }[] }[]; regions: { id: RegionId; name: string; open: boolean }[]; difficulties: { id: string; name: string; open: boolean }[];
  bosses: { id: string; name: string; grade: string | null }[]; flags: Record<string, number>; goals: { id: string; name: string; desc: string; done: boolean }[]; lore: { id: string; title: string; done: boolean }[]; top: number;
}
export type Section = 'hero' | 'bag' | 'skills' | 'hub' | 'story';
const SLOT = (s: EquipSlot) => (s === 'ring1' ? 'Ring links' : s === 'ring2' ? 'Ring rechts' : SLOT_NAME[s]);
const EMPTY: HeroView = { hero: null, heroes: [], classes: [], companions: [], attributes: [], sheet: [], equipment: [], bag: [], abilities: [], specs: [], resources: [], buildings: [], sanctuary: [], chapters: [], regions: [], difficulties: [], bosses: [], flags: {}, goals: [], lore: [], top: 1 };
/** Fertige Texte und Zahlen für die Oberfläche; nur die gewünschten Teile, denn ein volles Gepäck zu beschreiben dauert. */
export function look(p: ProfileSave, parts: readonly Section[]): HeroView {
  const c = p.characters.find((x) => x.id === p.activeCharacter) ?? null, want = new Set(parts), cls = c && Classes.get(c.classId), v: HeroView = { ...EMPTY };
  v.heroes = p.characters.map((x) => ({ id: x.id, name: x.name, classId: x.classId, className: Classes.find(x.classId)?.name ?? x.classId, level: x.level, active: x === c })); v.classes = Classes.all().map((x) => ({ id: x.id, name: x.name })); v.top = topLevel(c ? housemates(p, c) : p.characters);
  if (c && cls) v.hero = { id: c.id, name: c.name, classId: c.classId, className: cls.name, level: c.level, maxLevel: MAX_LEVEL, xp: Math.round(c.xp), xpNext: barOf(c.level), playTime: c.playTime, attributePoints: c.attributePoints, talentPoints: c.talentPoints, companion: p.settings.companion, stats: { ...c.stats } };
  if (want.has('hero')) { v.companions = Companions.all().map((x) => ({ id: x.id, name: x.name, role: x.role })); if (c) { v.attributes = ATTRIBUTE_IDS.map((id) => ({ id, name: ATTRIBUTE_NAME[id], value: c.attributes[id] })); v.sheet = statSheet(p, c).map((g) => ({ title: g.title, rows: g.rows.map(({ label, text, hint }) => ({ label, text, hint })) })); } }
  if (want.has('bag') && c) { v.equipment = EQUIP_SLOTS.map((slot) => ({ slot, name: SLOT(slot), item: c.equipment[slot] ? viewItem(c.equipment[slot]!, c) : null })); v.bag = c.inventory.map((i) => viewItem(i, c)); }
  if (want.has('skills') && c && cls) {
    v.abilities = learnables(c).map((l) => { const i = c.loadout.abilities.indexOf(l.id); return { id: l.id, name: l.name, kind: l.kind, level: l.level, icon: iconSvg(l.def?.icon ?? l.id, l.def?.element), desc: l.def?.desc ?? '', known: c.unlockedAbilities.includes(l.id), at: i >= 0 ? String(i) : c.loadout.ultimate === l.id ? 'ultimate' : c.loadout.special === l.id ? 'special' : null }; });
    v.specs = Specs.all().filter((s) => s.classId === c.classId).map((s) => { const l = Talents.all().filter((t) => t.spec === s.id && t.classId === c.classId).sort((a, b) => a.row - b.row || a.col - b.col); return { id: s.id, name: s.name, desc: s.desc, icon: iconSvg(s.icon), points: l.reduce((n, t) => n + (c.talents[t.id] ?? 0), 0), max: l.reduce((n, t) => n + t.maxRank, 0), talents: l.map((t) => ({ id: t.id, name: t.name, icon: iconSvg(t.icon), rank: c.talents[t.id] ?? 0, max: t.maxRank, row: t.row, col: t.col, desc: t.desc(Math.max(1, c.talents[t.id] ?? 0)), kind: t.kind })) }; });
  }
  if (want.has('hub')) { v.resources = RESOURCE_IDS.map((id) => ({ id, name: RESOURCE_NAME[id], icon: iconSvg(id), value: p.resources[id] })); v.buildings = BUILDING_IDS.map((id) => ({ id, name: BUILDING_NAME[id], level: p.hub.buildings[id], max: MAX_BUILDING, effect: BUILDING_EFFECT[id][p.hub.buildings[id]] ?? '' })); v.sanctuary = SANCTUARY.map((s) => { const rank = p.hub.sanctuary[s.id] ?? 0; return { id: s.id, name: s.name, rank, max: s.maxRank, desc: s.desc(Math.max(1, rank)) }; }); }
  if (want.has('story')) {
    v.chapters = (Object.keys(CHAPTERS) as ChapterId[]).map((id) => { const ch = CHAPTERS[id]!, view = chapterView(p, id), s = p.story.chapters?.[id], quests = questsOf(ch).map((q) => ({ id: q.id, name: q.name, kind: q.kind })); return { id, name: Regions.find(id)?.name ?? 'Vereiste Türen', stage: view?.stage ?? s?.stage ?? 0, stages: ch.stages.map((g) => g.name), free: view?.free ?? s?.free ?? 0, need: view?.need ?? 0, done: view?.done ?? false, next: view?.step?.name ?? '', quests }; });
    v.regions = EXPEDITION_REGIONS.map((id) => ({ id, name: Regions.get(id).name, open: p.story.unlockedRegions.includes(id) })); v.difficulties = DIFFICULTY_IDS.map((id) => ({ id, name: DIFFICULTY_NAME[id], open: p.story.unlockedDifficulties.includes(id) }));
    v.bosses = EXPEDITION_REGIONS.flatMap((r) => { const b = Regions.get(r).boss; return b ? [{ id: b, name: `${BOSS(b)} (${Regions.get(r).name})`, grade: p.story.bosses[b] ?? null }] : []; }); v.flags = { ...p.story.flags }; v.goals = GOALS.map((g) => ({ id: g.id, name: g.name, desc: g.desc, done: p.story.goals.includes(g.id) })); v.lore = LORE.map((l) => ({ id: l.id, title: l.title, done: p.story.lore.includes(l.id) }));
  }
  return v;
}
const BOSS = (id: string) => Enemies.find(id)?.name ?? id;
export const slotsOf = (it: ItemInstance): EquipSlot[] => slotsFor(it);
