/**
 * Prüft einen Spielstand Feld für Feld. Brauchbares bleibt, Unmögliches wird begrenzt oder ersetzt, Unbekanntes (Felder späterer
 * Ergänzungen) bleibt unangetastet. Wirft nur, wenn die Daten gar kein Spielstand sind.
 */
import { wears } from '../../contracts/ids';
import type { ClassDef } from '../../contracts/defs';
import type { ClassId, EquipSlot, Rarity } from '../../contracts/ids';
import { BOSS_IDS, BUILDING_IDS, CLASS_IDS, CLASS_WEAPONS, COMPANION_IDS, DIFFICULTY_IDS, EQUIP_SLOTS, EXPEDITION_REGIONS, RARITIES, RESOURCE_IDS } from '../../contracts/ids';
import { BURDENS, CHAIN, isDay } from '../../data/chain';
import type { CharacterSave, ClimbSave, ItemInstance, OpenRun, PathSave, ProfileSave, SettingsSave, WorldSave } from '../../contracts/meta';
import { ATTRIBUTE_IDS, SAVE_VERSION } from '../../contracts/meta';
import { isAffixStat, statUnit } from '../../data/affixes';
import { ITEM_SLOT_TYPES, LEGENDARY_ROLL, MAX_ITEM_LEVEL, MAX_UPGRADE, SLOT_NAME, findBase } from '../../data/items';
import { findSet } from '../../data/legendaries';
import { LEGENDARIES } from '../../data/legendaryIds';
import { repairTraits } from '../../data/traits';
import { SANCTUARY } from '../../data/sanctuary';
import { Classes, Talents } from '../../sim/registry';
import { RESOURCE_CAP, newId, worldOf } from '../common';
import { slotsFor } from '../inventory';
import { defaultSettings, newProfile } from '../profile';
import { curveMark, pace } from '../../data/pace';
import { MAX_LEVEL, attributePointsAt, carryXp, learnables, talentPointsAt } from '../progress';
import { questText } from '../../data/chapters';
import { adoptChapters, repairChapters, syncDoors } from '../chapters';
import { topLevel, updateUnlocks } from '../run';
import { activate, allWorlds } from '../worlds';
import { boardPick } from '../../data/hunts/jobs';

export interface Repaired { profile: ProfileSave; /** verständliche Hinweise auf Korrekturen */ issues: string[] }
type Raw = Record<string, any>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const obj = (v: unknown): Raw => (isObj(v) ? v : {});
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const num = (v: unknown, lo: number, hi: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const int = (v: unknown, lo: number, hi: number, d: number): number => Math.floor(num(v, lo, hi, d));
const oneOf = <T extends string>(v: unknown, all: readonly T[], d: T): T => (all.includes(v as T) ? (v as T) : d);
const strings = (v: unknown): string[] => [...new Set(list(v).filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 200))];

/**
 * Wert eines Legendären im heutigen Würfelbereich. Wird ein Standardwert später geändert, ziehen gefundene Stücke beim Laden auf den
 * nächstgelegenen möglichen Wurf nach. Ohne Umrechnung nach Version: Unter derselben Version gibt es alte und neue Würfe nebeneinander.
 */
const legendaryValue = (v: unknown, standard: number): number => { const [lo, hi] = LEGENDARY_ROLL.map((k) => Math.round(standard * k)) as [number, number]; return Math.round(num(v, lo, hi, standard)); };
/** null = kein brauchbarer Gegenstand */
export function repairItem(raw: unknown): ItemInstance | null {
  if (!isObj(raw) || !ITEM_SLOT_TYPES.includes(raw.slot) || !RARITIES.includes(raw.rarity)) return null;
  const base = findBase(String(raw.baseId)), slot = raw.slot as ItemInstance['slot'], itemLevel = int(raw.itemLevel, 1, MAX_ITEM_LEVEL, 1), set = findSet(raw.setId);
  const classId = base ? base.classId : CLASS_IDS.includes(raw.classId) ? (raw.classId as ClassId) : null, weapon = base?.weapon ?? (classId && CLASS_WEAPONS[classId].includes(raw.weapon) ? raw.weapon : undefined);
  if (slot === 'weapon' && !weapon) return null; if (base && base.slot !== slot) return null;
  const values = (v: unknown) => list(v).filter((x) => isObj(x) && isAffixStat(x.stat) && Number.isFinite(x.value) && x.value > 0).slice(0, 8).map((x) => ({ stat: x.stat, value: Math.min(x.value, statUnit(x.stat, MAX_ITEM_LEVEL, slot === 'weapon') * 4) }));
  const spec = LEGENDARIES.find((l) => l.id === raw.legendary?.id), out: ItemInstance = {
    ...(raw as ItemInstance), uid: typeof raw.uid === 'string' && raw.uid ? raw.uid : newId(), baseId: String(raw.baseId ?? ''), name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.slice(0, 80) : base?.name ?? SLOT_NAME[slot], slot, rarity: raw.rarity as Rarity, itemLevel, classId,
    base: values(raw.base), affixes: values(raw.affixes), legendary: spec ? { id: spec.id, value: legendaryValue(raw.legendary.value, spec.value) } : null,
    upgrade: int(raw.upgrade, 0, MAX_UPGRADE, 0), locked: raw.locked === true, isNew: raw.isNew === true,
  };
  const traits = repairTraits(raw.traits, out); if (traits.length) out.traits = traits; else delete out.traits;
  if (weapon) out.weapon = weapon; else delete out.weapon; if (set) out.setId = set.id; else delete out.setId; if (raw.rerolls !== undefined) out.rerolls = int(raw.rerolls, 0, 1e6, 0); if (raw.gift === true) out.gift = true; else delete out.gift; return out;
}

/** Attribute und Talente einer Klasse. Die Summe darf nie über dem Verdienten liegen, sonst gilt die Verteilung nicht. */
function repairPoints(raw: Raw, cls: ClassDef, level: number, note: (t: string) => void): { attributes: CharacterSave['attributes']; spent: number; talents: Record<string, number>; ranks: number } {
  const known = Talents.all().length > 0; let talents: Record<string, number> = {};
  let attributes = Object.fromEntries(ATTRIBUTE_IDS.map((a) => [a, int(obj(raw.attributes)[a], cls.startAttributes[a], 9999, cls.startAttributes[a])])) as CharacterSave['attributes'];
  let spent = ATTRIBUTE_IDS.reduce((s, a) => s + attributes[a] - cls.startAttributes[a], 0); if (spent > attributePointsAt(level)) { note('Attributpunkte zurückgesetzt.'); attributes = { ...cls.startAttributes }; spent = 0; }
  for (const [k, v] of Object.entries(obj(raw.talents))) { const t = Talents.find(k), r = int(v, 0, t?.maxRank ?? 10, 0); if (r > 0 && (!known || t?.classId === cls.id)) talents[k] = r; }
  let ranks = Object.values(talents).reduce((a, b) => a + b, 0); if (ranks > talentPointsAt(level)) { note('Talente zurückgesetzt.'); talents = {}; ranks = 0; } return { attributes, spent, talents, ranks };
}
/** Vom Altar gemerkte Klassen. Lücken füllt der Anfangsstand der Klasse; ob ein gemerktes Stück noch da ist, zeigt sich erst beim Wechsel. */
function repairPaths(raw: unknown, own: ClassId, level: number): CharacterSave['paths'] {
  const out: NonNullable<CharacterSave['paths']> = {};
  for (const id of CLASS_IDS) {
    const r = obj(raw)[id]; if (id === own || !isObj(r)) continue; const cls = Classes.get(id), { attributes, talents } = repairPoints(r, cls, level, () => {}), kinds = learnables({ classId: id } as CharacterSave), is = (a: unknown, kind: string) => kinds.some((l) => l.id === a && l.kind === kind);
    const picked: string[] = [0, 1, 2, 3].map((i) => list(r.abilities)[i]).map((a, i, l) => (is(a, 'ability') && l.indexOf(a) === i ? a : '')), rest = cls.startAbilities.filter((a) => !picked.includes(a));
    out[id] = { ...(r as PathSave), attributes, talents, abilities: picked.map((a) => a || rest.shift()!) as PathSave['abilities'], ultimate: is(r.ultimate, 'ultimate') ? r.ultimate : cls.ultimate, worn: Object.fromEntries(EQUIP_SLOTS.map((s) => [s, obj(r.worn)[s]]).filter(([, u]) => typeof u === 'string' && u.length > 0 && u.length < 200)) };
  }
  return Object.keys(out).length ? out : undefined;
}

function repairCharacter(raw: unknown, issues: string[], ids: Set<string>, uidsIn: (world: string) => Set<string>): CharacterSave | null {
  if (!isObj(raw) || !CLASS_IDS.includes(raw.classId) || !Classes.find(raw.classId)) { issues.push('Ein Wanderer war nicht lesbar.'); return null; }
  const classId = raw.classId as ClassId, cls = Classes.get(classId), name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 16) : 'Wanderer', note = (t: string) => issues.push(`${name}: ${t}`);
  const world = typeof raw.world === 'string' && raw.world ? raw.world : undefined, uids = uidsIn(worldOf({ world }));
  let id = typeof raw.id === 'string' && raw.id ? raw.id : newId(); if (ids.has(id)) id = newId(); ids.add(id);
  const level = int(raw.level, 1, MAX_LEVEL, 1), earned = attributePointsAt(level), st = obj(raw.stats), lo = obj(raw.loadout);

  // Attribute und Talente: Fehlendes kommt als freier Punkt zurück
  const { attributes, spent, talents, ranks } = repairPoints(raw, cls, level, note);

  // Gegenstände
  let dropped = 0; const accept = (r: unknown): ItemInstance | null => { const it = repairItem(r); if (!it) { dropped++; return null; } if (uids.has(it.uid)) it.uid = newId(); uids.add(it.uid); return it; };
  const equipment: CharacterSave['equipment'] = {}, inventory: ItemInstance[] = [];
  for (const [slot, r] of Object.entries(obj(raw.equipment))) { if (!r) continue; const it = accept(r); if (!it) continue; if (EQUIP_SLOTS.includes(slot as EquipSlot) && slotsFor(it).includes(slot as EquipSlot) && wears(classId, it.classId)) equipment[slot as EquipSlot] = it; else inventory.push(it); }
  for (const r of list(raw.inventory)) { const it = accept(r); if (it) inventory.push(it); }
  if (dropped) note(`${dropped} unlesbare Gegenstände entfernt.`);

  // Fähigkeiten und Belegung
  const own = { id, name, classId, unlockedAbilities: [] } as unknown as CharacterSave, all = learnables(own), can = new Set(all.map((l) => l.id));
  const unlockedAbilities = [...new Set([...cls.startAbilities, cls.ultimate, ...strings(raw.unlockedAbilities).filter((a) => can.has(a))])], has = (a: unknown, kind: string) => typeof a === 'string' && unlockedAbilities.includes(a) && all.some((l) => l.id === a && l.kind === kind);
  const picked: string[] = [0, 1, 2, 3].map((i) => list(lo.abilities)[i]).map((a, i, l) => (has(a, 'ability') && l.indexOf(a) === i ? a : '')), rest = [...cls.startAbilities, ...unlockedAbilities.filter((a) => has(a, 'ability'))].filter((a) => !picked.includes(a));
  const abilities = picked.map((a) => a || rest.shift()!) as CharacterSave['loadout']['abilities'];
  const out: CharacterSave = {
    ...(raw as CharacterSave), id, name, classId, createdAt: num(raw.createdAt, 0, 1e15, Date.now()), playTime: num(raw.playTime, 0, 1e10, 0), level, xp: carryXp(level, int(raw.xp, 0, 1e9, 0), raw.xpCurve), ...curveMark(),
    attributes, attributePoints: earned - spent, talents, talentPoints: talentPointsAt(level) - ranks, unlockedAbilities,
    loadout: { ...lo, abilities, ultimate: has(lo.ultimate, 'ultimate') ? lo.ultimate : cls.ultimate, special: has(lo.special, 'special') ? lo.special : null }, equipment, inventory,
    tint: /^#[0-9a-f]{6}$/i.test(raw.tint) ? raw.tint : cls.color, stats: { ...st, kills: int(st.kills, 0, 1e9, 0), bosses: int(st.bosses, 0, 1e9, 0), runs: int(st.runs, 0, 1e9, 0), victories: int(st.victories, 0, 1e9, 0), deaths: int(st.deaths, 0, 1e9, 0) }, pity: int(raw.pity, 0, 1e6, 0),
  };
  if (!curveMark().xpCurve) delete out.xpCurve;
  if (world) out.world = world; else delete out.world; if (raw.playedAt !== undefined) out.playedAt = num(raw.playedAt, 0, 1e15, 0);
  const paths = repairPaths(raw.paths, classId, level); if (paths) out.paths = paths; else delete out.paths; return out;
}

/** Übernimmt vorhandene Einstellungen, deren Typ zum Standard passt; Unbekanntes bleibt erhalten. */
function repairSettings(raw: unknown): SettingsSave {
  const merge = (d: any, r: unknown): any => { if (!isObj(d)) return typeof r === typeof d && (typeof r !== 'number' || Number.isFinite(r)) ? r : d; const src = obj(r), out: Raw = { ...src }; for (const k in d) out[k] = merge(d[k], src[k]); return out; };
  const d = defaultSettings(), s = merge(d, raw) as SettingsSave; for (const k in s.volume) { const v = k as keyof SettingsSave['volume']; s.volume[v] = num(s.volume[v], 0, 1, d.volume[v] ?? 0.8); }
  // Blocken lag bis Satz 1 auf C, der schwere Angriff auf der rechten Maustaste. Nur wer beides nie geändert hat, bekommt den Tausch; die zwei Hinweise dazu erscheinen dann noch einmal.
  if (obj(raw).keySet === undefined && s.keys.guard === 'KeyC' && s.keys.heavy === 'Mouse2') { s.keys.guard = 'Mouse2'; s.keys.heavy = 'KeyC'; if (Array.isArray(s.seenHints)) s.seenHints = s.seenHints.filter((x) => x !== 'block' && x !== 'heavy'); }
  // Später dazugekommene Aktionen nehmen nur eine freie Taste, nie eine selbst belegte
  const known = obj(obj(raw).keys), spare = ['KeyB', 'KeyN', 'KeyU', 'KeyI', 'KeyP', 'KeyL', 'KeyJ', 'KeyH', 'KeyY', 'KeyZ'];
  for (const a of ['friends', 'chat', 'quickchat'] as const) { const used = (c: string) => Object.entries(s.keys).some(([k, v]) => k !== a && v === c); if (known[a] === undefined && used(s.keys[a])) s.keys[a] = spare.find((c) => !used(c)) ?? s.keys[a]; }
  s.quality = oneOf(s.quality, ['auto', 'low', 'medium', 'high'], 'auto'); s.targetMode = oneOf(s.targetMode, ['smart', 'nearest', 'facing', 'weakest', 'manual'], 'smart'); s.companion = oneOf(s.companion, COMPANION_IDS, d.companion);
  s.shake = num(s.shake, 0, 2, 1); s.cameraZoom = num(s.cameraZoom, 0.3, 3, 1); s.touch.scale = num(s.touch.scale, 0.5, 2, 1); s.touch.opacity = num(s.touch.opacity, 0.1, 1, d.touch.opacity);
  // Freiwillige Felder: gültig begrenzen, Ungültiges entfernen (dann greift der Standard der Oberfläche)
  const optional = <T extends object, K extends keyof T>(o: T, k: K, fix: (v: unknown) => T[K] | undefined) => { if (o[k] === undefined) return; const v = fix(o[k]); if (v === undefined) delete o[k]; else o[k] = v; };
  const limit = (lo: number, hi: number) => (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined), flag = (v: unknown) => (typeof v === 'boolean' ? v : undefined);
  optional(s, 'uiScale', limit(0.6, 1.8)); optional(s, 'notesSeen', limit(0, 1e6)); optional(s, 'frameRate', (v) => (v === 'auto' || v === '60' || v === 'max' ? v : undefined)); optional(s, 'audioOutput', (v) => (v === 'speaker' || v === 'headphones' ? v : undefined)); optional(s, 'soundDensity', (v) => (v === 'full' || v === 'calm' ? v : undefined)); optional(s, 'seenHints', (v) => (Array.isArray(v) ? strings(v) : undefined)); for (const k of ['highContrast', 'toggleGuard', 'toggleSprint', 'hints', 'showOthers', 'chat'] as const) optional(s, k, flag);
  optional(s.touch, 'offsetX', limit(-400, 400)); optional(s.touch, 'offsetY', limit(-400, 400)); optional(s.touch, 'attackHold', (v) => (v === 'heavy' || v === 'repeat' ? v : undefined)); optional(s.touch, 'attackAim', (v) => (v === 'drag' || v === 'classic' ? v : undefined)); return s;
}

/** Stand des Auftrags; unbekannte Aufträge fallen weg, dann zählt der Lauf wie eine freie Expedition ohne Boss */
function repairQuest(raw: unknown): OpenRun['quest'] {
  if (!isObj(raw) || typeof raw.id !== 'string' || !questText(raw.id) || typeof raw.site !== 'string') return undefined; const t = questText(raw.id)!, need = int(raw.need, 1, 9, 1);
  return { id: raw.id, kind: t.kind, step: oneOf(raw.step, ['free', 'story', 'boss'], 'free'), stage: int(raw.stage, 0, 9, 0), level: int(raw.level, 1, 60, 1), site: raw.site, need, done: int(raw.done, 0, need, 0), complete: raw.complete === true, marks: [], what: t.what };
}
/** Aufstieg in einem unterbrochenen Lauf */
function repairAscent(raw: unknown): OpenRun['climb'] { return isObj(raw) ? { height: int(raw.height, 0, 999, 0), ...(isDay(raw.day) ? { day: raw.day } : {}), burdens: BURDENS.map((b) => b.id).filter((b) => list(raw.burdens).includes(b)), rest: raw.rest === true, smiths: int(raw.smiths, 0, 999, 0) } : undefined; }
/** Bestmarken der Kette */
function repairClimb(raw: Record<string, unknown>): ClimbSave { const top = int(raw.top, 0, 999, 0), load = int(raw.load, 0, BURDENS.length, 0); return { best: int(raw.best, 0, 999, 0), ...(isDay(raw.day) ? { day: raw.day, top, paid: int(raw.paid, 0, CHAIN.daily.length, 0) } : {}), ...(load ? { load } : {}) }; }
/** Zwischenstand einer unterbrochenen Expedition; Beute wird wie Gepäck geprüft. null = nicht abrechenbar */
function repairOpenRun(raw: unknown, inner = false): OpenRun | null {
  if (!isObj(raw) || !isObj(raw.loot) || typeof raw.id !== 'string' || !raw.id || typeof raw.characterId !== 'string' || !EXPEDITION_REGIONS.includes(raw.regionId) || !DIFFICULTY_IDS.includes(raw.difficulty)) return null;
  const l = raw.loot, big = 1e9, resources: OpenRun['loot']['resources'] = {}; for (const r of RESOURCE_IDS) { const v = num(obj(l.resources)[r], 0, RESOURCE_CAP, 0); if (v) resources[r] = v; }
  const out: OpenRun = {
    id: raw.id, characterId: raw.characterId, savedAt: num(raw.savedAt, 0, 1e15, 0), phase: oneOf(raw.phase, ['active', 'victory', 'failed'], 'active'), regionId: raw.regionId, difficulty: raw.difficulty, seed: num(raw.seed, 0, 2 ** 32, 0),
    time: num(raw.time, 0, 1e7, 0), cleared: [...new Set(list(raw.cleared).filter((x): x is number => Number.isInteger(x)))].slice(0, 100), secrets: int(raw.secrets, 0, 100, 0),
    loot: { xp: num(l.xp, 0, big, 0), resources, items: list(l.items).slice(0, 1000).map(repairItem).filter((i) => i !== null), kills: int(l.kills, 0, big, 0), damage: num(l.damage, 0, 1e15, 0), healing: num(l.healing, 0, 1e15, 0), downs: int(l.downs, 0, big, 0) },
  };
  const claimed = strings(l.claimed); if (claimed.length) out.loot.claimed = claimed.slice(0, 1000); if (raw.bossDown === true) out.bossDown = true; if (raw.hunted === true) out.hunted = true; const quest = repairQuest(raw.quest); if (quest) out.quest = quest; if (typeof raw.handed === 'string' && raw.handed && raw.handed.length <= 64) out.handed = raw.handed;
  const earlier = inner ? null : repairOpenRun(raw.earlier, true); if (earlier?.handed) out.earlier = earlier; const climb = repairAscent(raw.climb); if (climb && out.regionId === 'skychain') out.climb = climb; return out;
}

/** Wirft, wenn die Daten nicht einmal entfernt nach einem Spielstand aussehen. */
export function assertSave(raw: unknown): asserts raw is Raw { if (!isObj(raw) || (!Array.isArray(raw.characters) && !isObj(raw.resources))) throw new Error('Das ist kein Spielstand von Rogue Duo: Eclipse.'); }
const offers = (v: unknown): ProfileSave['hub']['market']['items'] => list(v).flatMap((o) => { const item = repairItem(o?.item); return item && Number.isFinite(o.price) && o.price >= 0 ? [{ ...o, item, price: Math.round(o.price), sold: o.sold === true }] : []; });
/** Vorräte, Zuflucht und Geschichte einer Welt; `ids`: alle Charaktere des Profils */
function repairWorld(raw: Raw, ids: ReadonlySet<string>): WorldSave {
  const hub = obj(raw.hub), story = obj(raw.story), market = obj(hub.market), sanct = obj(hub.sanctuary);
  const sanctuary: Record<string, number> = {}; let vow = false; for (const s of SANCTUARY) { const r = int(sanct[s.id], 0, s.maxRank, 0); if (r && !(s.group && vow)) { sanctuary[s.id] = r; vow ||= !!s.group; } }
  const bosses: ProfileSave['story']['bosses'] = {}; for (const b of BOSS_IDS) if (DIFFICULTY_IDS.includes(obj(story.bosses)[b])) bosses[b] = obj(story.bosses)[b];
  const flags: Record<string, number> = {}; for (const [k, v] of Object.entries(obj(story.flags))) if (typeof v === 'number' && Number.isFinite(v)) flags[k] = v; else if (v === true) flags[k] = 1;
  return {
    resources: Object.fromEntries(RESOURCE_IDS.map((r) => [r, int(obj(raw.resources)[r], 0, RESOURCE_CAP, 0)])) as ProfileSave['resources'],
    hub: { ...hub, buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, int(obj(hub.buildings)[b], 0, 3, 0)])) as ProfileSave['hub']['buildings'], sanctuary,
      market: { ...market, seed: int(market.seed, 1, 2 ** 32, 1), items: offers(market.items), ...(isObj(market.others) ? { others: Object.fromEntries(Object.entries(market.others).filter(([k]) => ids.has(k)).map(([k, v]) => [k, offers(v)])) } : {}) } },
    story: { ...story, flags, lore: strings(story.lore), bosses, unlockedRegions: EXPEDITION_REGIONS.filter((r) => r === 'woods' || list(story.unlockedRegions).includes(r)), unlockedDifficulties: DIFFICULTY_IDS.filter((x) => x === 'wanderer' || list(story.unlockedDifficulties).includes(x)), goals: strings(story.goals), ...(pace().chapters ? { chapters: repairChapters(story.chapters) } : {}), ...(isObj(story.board) ? { board: boardPick(story.board) } : {}), ...(story.climb === undefined ? {} : { climb: isObj(story.climb) ? repairClimb(story.climb) : { best: 0 } }) },
  };
}
export function repairProfile(raw: unknown): Repaired {
  assertSave(raw);
  const issues: string[] = [], d = newProfile(), ids = new Set<string>(), uids = new Map<string, Set<string>>();
  // Kennungen von Gegenständen sind je Welt eindeutig: Die gefundene Waffe der ersten Mission trägt in jeder dieselbe
  const uidsIn = (w: string) => { let s = uids.get(w); if (!s) uids.set(w, (s = new Set())); return s; };
  const characters = list(raw.characters).map((c) => repairCharacter(c, issues, ids, uidsIn)).filter((c) => c !== null);
  const profile: ProfileSave = {
    ...(raw as ProfileSave), version: SAVE_VERSION, createdAt: num(raw.createdAt, 0, 1e15, d.createdAt), updatedAt: num(raw.updatedAt, 0, 1e15, d.updatedAt), characters, activeCharacter: characters.some((c) => c.id === raw.activeCharacter) ? raw.activeCharacter : characters[0]?.id ?? null,
    ...repairWorld(raw, ids), settings: repairSettings(raw.settings),
  };
  if (typeof raw.world !== 'string' || !raw.world) delete profile.world; const open = worldOf(profile);
  profile.worlds = Object.fromEntries(Object.entries(obj(raw.worlds)).filter(([id, w]) => id && id !== open && isObj(w)).map(([id, w]) => [id, repairWorld(w, ids)]));
  // Wessen Welt fehlt, der lebt in der offenen weiter: Ein Charakter geht nie verloren
  for (const c of characters) if (worldOf(c) !== open && !Object.hasOwn(profile.worlds, worldOf(c))) { if (profile.world) c.world = profile.world; else delete c.world; }
  activate(profile, profile.activeCharacter);
  if (raw.openRun !== undefined) { const r = repairOpenRun(raw.openRun); if (r) profile.openRun = r; else { delete profile.openRun; issues.push('Eine unterbrochene Expedition war nicht lesbar.'); } }
  if (typeof profile.lastRun !== 'string') delete profile.lastRun;
  const homes = [worldOf(profile), ...Object.keys(profile.worlds ?? {})]; allWorlds(profile).forEach((w, i) => { const crew = characters.filter((c) => worldOf(c) === homes[i]); updateUnlocks(w, topLevel(crew)); adoptChapters(w, crew); /* Ein offener Lauf wird erst noch abgerechnet, danach zählen seine Türen */ if (!profile.openRun) syncDoors(w); }); return { profile, issues };
}
