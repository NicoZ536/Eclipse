/**
 * Was nach Kapitel 5 passiert: Ein Held aus `meta.passage.ts` spielt die Etappen der Reihe nach, jede Expedition mit dem Laufbot auf einer echten Karte, mit echter Beute und echten Spielstand-Aktionen.
 * Ausgabe: `node e2e/etappenkurve.mjs <ordner>` (docs/befunde/fortschritt-etappen.md).
 */
import './meta.helpers';
import { runState } from './meta.helpers';
import type { ChapterId, ClassId, DifficultyId, DoorId, RegionId, ResourceId } from '../src/contracts/ids';
import { DIFFICULTY_IDS, RARITIES, RESOURCE_IDS } from '../src/contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave } from '../src/contracts/meta';
import type { RunPlayerLoot, RunState, SimEvent } from '../src/contracts/sim';
import { Rng } from '../src/core/rng';
import * as A from '../src/meta/actions';
import { boardList, huntSpec } from '../src/meta/board';
import { LAST_FLAG } from '../src/data/hunts/quests';
import { doorFor } from '../src/meta/doors';
import { seedIds, seedMeta } from '../src/meta/common';
import { barOf } from '../src/meta/progress';
import { onward, type NextStep } from '../src/meta/next';
import { chapterView } from '../src/meta/chapters';
import type { QuestSpec } from '../src/contracts/sim';
import { updateUnlocks } from '../src/meta/run';
import { buildSetup } from '../src/meta/setup';
import { CHAPTERS } from '../src/data/chapters';
import { DOORS } from '../src/data/doors';
import { rank } from '../src/data/items';
import { rollChest, rollDrops, sourcesOf } from '../src/sim/loot';
import { setupFor } from './helpers';
import { GRIT, LATE_XP, QUEST_GRIT } from '../src/data/stages';
import { CAPTAINS, linkFlag, linksOf } from '../src/data/hunts/captains';
import { CAPTAIN_IDS, SMITH_IDS } from '../src/contracts/ids';
import { SOURCE_LEVEL } from '../src/data/items/sources';
import { SETS } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { LEG } from '../src/data/chain';
import { DOORS_READY, FROST_READY, HUNTS_READY, LIGHT_READY, CHAIN_READY, SEA_READY, UNDERCITY_READY, MORNING_READY } from '../src/data/stages';
import { storyOf } from '../src/sim/world/api';
import { Regions, Talents } from '../src/sim/registry';
import type { World } from '../src/sim/World';
import { climb } from './climb.bot';
import { against, liftOf, passage, tend } from './meta.passage';
import { DIFF, fresh } from './meta.sim';
import { SCOPE, odds } from './meta.tempo';
import { playRun } from './world.bot';

/** Wie im Spiel: Jeder besiegte Boss steht auch als Merker im Stand */ const mark = (p: ProfileSave) => { for (const b in p.story.bosses) p.story.flags[`boss_${b}`] ??= 1; };
const READY = [FROST_READY, DOORS_READY, HUNTS_READY, LIGHT_READY, CHAIN_READY, SEA_READY, UNDERCITY_READY, MORNING_READY];
/** Neue Gebiete je Etappe; Türen und Jagden spielen in alten Gebieten */
export const STAGE_REGION: Partial<Record<number, RegionId>> = { 1: 'frostcrown', 4: 'lightsands', 5: 'skychain', 6: 'mistsea', 7: 'undercity', 8: 'morningland' };
/** Ein Mensch braucht länger als der Bot, dazu die Zeit am Feuer (docs/FORTSCHRITT.md) */
const HUMAN = 1.5, HUB_MIN = 4;

export interface Trip {
  stage: number; region: RegionId; difficulty: DifficultyId; what: string; win: boolean; minutes: number; downs: number; level: number; to: number; area: number;
  /** Stärke gegenüber dem Gebiet beim Aufbruch */ damage: number; toughness: number; /** mittleres Gegenstandslevel und Schmiedestufen beim Aufbruch */ gear: number; forge: number;
  /** verlorenes Leben des Helden je Botminute in Vielfachen seines Lebens: So hart war es, auch wenn niemand fiel */ hurt: number; /** Sekunden im Kampf mit dem Boss des Gebiets */ boss: number; /** Sekunden im Kampf mit Wärter oder Hauptmann */ guard: number;
  /** Level mit Anteil des Balkens, vorher und nachher */ from: number; done: number;
  finds: number; /** Funde, die bei gleicher Schmiedestufe besser wären */ better: number; /** Plätze, die danach ein Fund dieses Laufs füllt */ wore: number; /** so viel stärker macht das neu Getragene */ lift: number; rarity: number[]; named: string[]; /** getragene Einzelstücke und Set-Teile, die schon in den Kapiteln fallen, und die aus den Etappen */ old: number; fresh: number;
  income: Partial<Record<ResourceId, number>>; left: Partial<Record<ResourceId, number>>; xp: number; stuck: string;
}
const worn = (c: CharacterSave) => Object.values(c.equipment).filter((i): i is ItemInstance => !!i), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const GUARDS = new Set<string>([...Object.values(DOORS).map((d) => d.warden), ...CAPTAIN_IDS]);
const height = (c: CharacterSave) => c.level + c.xp / barOf(c.level);
const special = (i: ItemInstance) => !!i.legendary || !!i.setId, late = (i: ItemInstance) => { const from = i.setId ? SETS.find((s) => s.id === i.setId)?.from : LEGENDARIES.find((l) => l.id === i.legendary!.id)?.from; return !!from && SOURCE_LEVEL[from] >= 21; };

export function after(o: { p: ProfileSave; seed: number; /** Siege je neuem Gebiet */ wins?: number; /** wählt in alten Gebieten höchstens diesen Grad */ most?: DifficultyId; upTo?: number; from?: number; onTrip?: (t: Trip) => void }): { p: ProfileSave; c: CharacterSave; log: Trip[] } {
  const p = o.p, c = p.characters.find((x) => x.id === p.activeCharacter)!, log: Trip[] = [], spec = Talents.all().find((t) => t.classId === c.classId)!.spec, has = (f: string) => !!p.story.flags[f]; seedMeta(o.seed); seedIds(o.seed); let n = 0;
  const go = (stage: number, region: RegionId, what: string, difficulty: DifficultyId, extra: { door?: DoorId; quest?: QuestSpec } = {}) => {
    const seed = o.seed * 10000 + ++n * 13, quest = extra.quest, door = quest ? undefined : extra.door ? { id: extra.door as DoorId } : doorFor([Object.keys(p.story.flags)], region, seed).door;
    const setup = buildSetup(p, c), companion = c.classId === 'guardian' ? 'c_healer' as const : 'c_guardian' as const, area = (quest?.level ?? Regions.get(region).level) + DIFF[difficulty].level, e = against(p, c, area), from = c.level, high = height(c), gear = mean(worn(c).map((i) => i.itemLevel)), forge = worn(c).reduce((s, i) => s + i.upgrade, 0);
    let pain = 0, bossT = 0, guardT = 0; const watch = (x: World, ev: readonly SimEvent[]) => { const q = x.players[0]!; for (const h of ev) if (h.type === 'hit' && h.dstId === q.id && h.amount > 0) pain += h.amount / q.stats.maxHp; if (x.state.run.bossId) bossT += 1 / 60; if (x.state.actors.some((a) => GUARDS.has(a.defId) && !a.dead)) guardT += 1 / 60; };
    let w: World, minutes: number, downs: number, stuck = '';
    if (region === 'skychain') { const r = climb({ setups: [setup], companion, seed, home: LEG * 2, maxMin: 45, watch }); w = r.w; minutes = r.minutes; downs = r.downs; stuck = r.stuck; }
    else { const r = playRun({ region, difficulty, seed, full: region !== 'mistsea' && !quest, setups: [setup], companion, maxMin: quest ? 25 : 40, ...(quest ? { quest } : {}), ...(door ? { door } : {}), bot: { stages: stage === 2 }, watch: (x, _me, ev) => watch(x, ev) }); w = r.w; minutes = r.minutes; downs = r.downs; stuck = r.stuck || (r.phase === 'active' ? 'Zeit' : ''); }
    const run = w.state.run, me = w.players[0]!, win = run.phase === 'victory', loot: RunPlayerLoot = w.lootOf(me.id); for (const f of storyOf(w, me.id)) if (!f.startsWith('ease_')) p.story.flags[f] ??= 1; if (has('door_lodge')) p.story.flags.talk_guest_lodge ??= 1; /* Jorids Gespräch im Hof */
    const summary = A.applyRunResult(p, c, { ...runState({ region, difficulty, cleared: run.cleared.length, time: run.time }), ...run } as RunState, loot, win), kept = summary.itemsKept, ids = new Set(kept.map((i) => i.uid)), before = structuredClone(c.equipment);
    const better = kept.filter((i) => { const s = A.targetSlot(c, i), d = s && A.compareItem(p, c, { ...i, upgrade: Math.max(i.upgrade, (c.equipment[s]?.upgrade ?? 0) - 1) }); return !!d && d.damage + d.toughness * 0.7 > 0.8; }).length; tend(p, c, spec); if (has('links_11')) p.story.flags.talk_jorid_done ??= 1; updateUnlocks(p, c.level);
    const t: Trip = { stage, region, difficulty, what, win, minutes, downs, level: from, to: c.level, from: high, done: height(c), area, ...e, gear, forge, hurt: pain / Math.max(0.1, minutes), boss: Math.round(bossT), guard: Math.round(guardT), finds: kept.length, better, wore: worn(c).filter((i) => ids.has(i.uid)).length, lift: liftOf(p, c, before), rarity: RARITIES.map((r) => kept.filter((i) => i.rarity === r).length), named: kept.filter((i) => rank(i.rarity) >= rank('legendary')).map((i) => i.legendary?.id ?? `${i.setId}:${i.slot}`), old: worn(c).filter((i) => special(i) && !late(i)).length, fresh: worn(c).filter((i) => special(i) && late(i)).length, income: { ...summary.kept }, left: Object.fromEntries(RESOURCE_IDS.map((r) => [r, p.resources[r]])), xp: summary.xpGained, stuck };
    log.push(t); o.onTrip?.(t); return t;
  };
  /** Der schwerste Grad, den sich ein vernünftiger Spieler in einem alten Gebiet zutraut */
  const dare = (r: RegionId): DifficultyId => [...DIFFICULTY_IDS].slice(0, DIFFICULTY_IDS.indexOf(o.most ?? 'eclipse') + 1).reverse().find((d) => d === 'wanderer' || (A.canEnter(p, r, d) && odds(p, c, r, d) >= 0.9))!;
  const until = (ok: () => boolean, f: () => unknown, most: number) => { for (let k = 0; k < most && !ok(); k++) f(); return ok(); };
  mark(p); tend(p, c, spec); updateUnlocks(p, c.level);
  for (let s = o.from ?? 1; s <= (o.upTo ?? 8); s++) {
    const region = STAGE_REGION[s]; if (!READY[s - 1] || (region && !Regions.find(region))) continue; // E7 liegt noch auf ihrem eigenen Zweig
    if (s === 2) for (let k = 0; k < 40; k++) { const o = pickOffer(p, 'doors'); if (!o) break; go(s, o.region, `${o.spec.step === 'free' ? '' : `${o.spec.step}: `}${o.spec.id}`, 'wanderer', { quest: o.spec }); }
    else if (s === 3) { for (let k = 0; k < 30 && !has('links_11'); k++) { const list = boardList(p), h = list.hunts.find((x) => x.open && !x.done); if (!h) break; const jobs = list.jobs.filter((j) => !j.done && (!j.def.region || j.def.region === h.def.region)); A.pickHunt(h.def.id)(p, c); A.pickJob(jobs[0]?.def.id ?? null)(p, c); go(s, h.def.region, `${h.def.id}${jobs[0] ? ` + ${jobs[0].def.id}` : ''}`, 'wanderer', { quest: huntSpec(p, h.def.region)! }); } if (has('links_11')) for (let k = 0; k < 5 && !has(LAST_FLAG); k++) { A.pickHunt('last_camp')(p, c); go(s, 'woods', 'last_camp', 'wanderer', { quest: huntSpec(p, 'woods')! }); } A.pickHunt(null)(p, c); A.pickJob(null)(p, c); }
    else if (region && chapterView(p, region)) for (let k = 0; k < 40; k++) { const o = pickOffer(p, region); if (!o) break; go(s, o.region, `${o.spec.step === 'free' ? '' : `${o.spec.step}: `}${o.spec.id}`, 'wanderer', { quest: o.spec }); }
    else if (region) { let wins = 0; for (let k = 0; k < 9 && wins < (o.wins ?? 2); k++) if (go(s, region, 'Gebiet', 'wanderer').win) wins++; }
  }
  return { p, c, log };
}
/** Vorn steht, was neu ist; der Schritt der Geschichte, sobald er ansteht. Erst nach dem Boss gibt es keinen mehr. */
const pickOffer = (p: ProfileSave, region: ChapterId) => { const v = chapterView(p, region); return v && !v.done ? v.offers.find((o) => !o.extra) ?? null : null; };
/** Woran man im Ausblick jede Etappe erkennt */
export const WORDS = [/^$/, /Frostkrone/, /Vereiste Türen/, /Jagdbrett/, /Leuchtturm/, /Kette hinauf/, /Nebelmeer/, /Unterstadt/, /Land im Morgen/];
export interface Sketch { stage: number; region?: RegionId; word: RegExp; level: number; to: number; /** Zuwachs in Leveln */ progress: number; /** Stärke danach geteilt durch davor */ might: number; /** Funde, die es nur dort gibt */ own: number; old: number; next: NextStep | null }
/** Dieselbe Reise in Sekunden: Umfang je Lauf aus Botläufen, jeder Kampf gewonnen, Beute und Spielstand echt. Für Tests; wie hart es ist, misst `after`. */
export function sketch(o: { p: ProfileSave; seed: number; upTo?: number }): { p: ProfileSave; c: CharacterSave; log: Sketch[] } {
  const p = o.p, c = p.characters.find((x) => x.id === p.activeCharacter)!, spec = Talents.all().find((t) => t.classId === c.classId)!.spec, rng = new Rng(o.seed), log: Sketch[] = [], flags = p.story.flags; seedMeta(o.seed); seedIds(o.seed);
  const run = (region: RegionId, d: DifficultyId, prize: 3 | 4, set: Partial<RunState> = {}) => {
    const s = SCOPE[region as 'woods'], w = fresh(region, d, rng.int(1, 1e9)), a = w.addPlayer({ ...setupFor(c.classId), ...buildSetup(p, c) }), times = (k: number, f: () => void) => { for (let i = Math.floor(k) + (rng.chance(k % 1) ? 1 : 0); i > 0; i--) f(); }; if (set.climb) w.state.run.climb = set.climb;
    times(s.foes, () => rollDrops(w, 'lost', a.x, a.z, 'normal')); times(s.elites, () => rollDrops(w, 'lost', a.x, a.z, 'elite')); times(s.chests[0], () => rollChest(w, a.id, 1, a.x, a.z)); times(s.chests[1], () => rollChest(w, a.id, 2, a.x, a.z)); if (!set.climb && (!set.quest || set.quest.step === 'boss')) rollDrops(w, 'hollow_stag', a.x, a.z, 'boss'); rollChest(w, a.id, prize, a.x, a.z);
    const loot = w.lootOf(a.id); for (const k of w.state.pickups) if (k.item) loot.items.push(k.item); else if (k.resource) loot.resources[k.resource] = (loot.resources[k.resource] ?? 0) + k.amount; delete w.state.run.climb;
    loot.xp = Math.round(s.xp * (1 + (Regions.get(region).level + DIFF[d].level - 1) * 0.14) * DIFF[d].reward * (GRIT[region]?.reward ?? 1) * (set.quest ? QUEST_GRIT[set.quest.chapter ?? region]?.xp ?? 1 : GRIT[region] ? LATE_XP.fresh : LATE_XP.old) * (set.quest && set.quest.step !== 'boss' ? 0.75 : 1)); loot.kills = Math.round(s.foes);
    const sum = A.applyRunResult(p, c, { ...runState({ region, difficulty: d, cleared: 9, time: 900 }), ...set } as RunState, loot, true); tend(p, c, spec); updateUnlocks(p, c.level); return sum.itemsKept;
  };
  const strong = () => { const e = against(p, c, 30); return Math.sqrt(e.damage * e.toughness); }; tend(p, c, spec); updateUnlocks(p, c.level);
  for (let s = 1; s <= (o.upTo ?? 8); s++) {
    const region = STAGE_REGION[s]; if (!READY[s - 1] || (region && !Regions.find(region))) continue; const level = c.level, was = height(c), before = strong(), finds: ItemInstance[] = [], dark = (r: RegionId): DifficultyId => (A.canEnter(p, r, 'nightmare') ? 'nightmare' : 'wanderer');
    if (s === 2) for (let o = pickOffer(p, 'doors'), k = 0; o && k < 40; o = pickOffer(p, 'doors'), k++) { const step = [...CHAPTERS.doors!.stages.map((t) => t.story), CHAPTERS.doors!.boss].find((q) => q.id === o!.spec.id); if (step?.door) flags[`door_${step.door}`] = 1; if (step?.door === 'lodge') flags.talk_guest_lodge = 1; finds.push(...run(o.region, 'wanderer', o.spec.step === 'boss' ? 4 : 3, { quest: { ...o.spec, need: 3, done: 3, complete: true, marks: [], what: '' } })); }
    else if (s === 3) { for (const id of CAPTAIN_IDS) { flags[linkFlag(id)] = 1; flags[`links_${linksOf((f) => !!flags[f])}`] = 1; if (flags.links_11) flags.talk_jorid_done = 1; finds.push(...run(CAPTAINS[id].region, dark(CAPTAINS[id].region), 3)); } }
    else if (region === 'skychain') { for (const b of SMITH_IDS) flags[`boss_${b}`] = 1; for (let k = 0; k < 2; k++) finds.push(...run(region, 'wanderer', 3, { climb: { height: 10, burdens: [], rest: true, smiths: 2 } as unknown as RunState['climb'] })); }
    else if (region && chapterView(p, region)) for (let o = pickOffer(p, region), k = 0; o && k < 40; o = pickOffer(p, region), k++) { const boss = o.spec.step === 'boss'; finds.push(...run(o.region, 'wanderer', boss ? 4 : 3, { quest: { ...o.spec, need: 3, done: 3, complete: true, marks: [], what: '' }, ...(boss ? { bossDown: true } : {}) })); }
    else if (region) for (let k = 0; k < 2; k++) finds.push(...run(region, 'wanderer', 4));
    const at: readonly string[] = region ? sourcesOf(region).filter((x) => x !== 'chest') : ['doors'], origin = (i: ItemInstance) => (i.setId ? SETS.find((x) => x.id === i.setId)?.from : i.legendary ? LEGENDARIES.find((l) => l.id === i.legendary!.id)?.from : undefined);
    log.push({ stage: s, region, word: WORDS[s]!, level, to: c.level, progress: height(c) - was, might: strong() / before, own: finds.filter((i) => at.includes(origin(i) ?? '')).length, old: worn(c).filter((i) => special(i) && !late(i)).length, next: onward(p, c) });
  }
  return { p, c, log };
}
/** Zum Vergleich das Ende von Kapitel 5: Derselbe Held steht vor dem Herzen der Eclipse und spielt die drei letzten Schritte. */
export function chapterEnd(cls: ClassId, seed: number): { id: string; win: boolean; minutes: number; hurt: number; boss: number; downs: number }[] {
  const { p, c } = passage({ cls, seed, until: (_p, n) => n.region === 'citadel' && n.step === 'boss' }), ch = CHAPTERS.citadel!;
  return [...ch.stages.slice(-2).map((s) => ({ t: s.story, level: s.level })), { t: ch.boss, level: ch.bossLevel }].map(({ t, level }, k) => {
    let pain = 0, boss = 0; const r = playRun({ region: 'citadel', seed: seed * 1000 + k, setups: [buildSetup(p, c)], companion: cls === 'guardian' ? 'c_healer' : 'c_guardian', maxMin: 25, quest: { id: t.id, kind: t.kind, step: t === ch.boss ? 'boss' : 'story', stage: 4, level, site: t.sites[seed % t.sites.length]!, ...(t.foe ? { foe: t.foe } : {}) },
      watch: (w, me, ev) => { for (const h of ev) if (h.type === 'hit' && h.dstId === me.id && h.amount > 0) pain += h.amount / me.stats.maxHp; if (w.state.run.bossId) boss += 1 / 60; } });
    return { id: t.id, win: r.phase === 'victory', minutes: r.minutes, hurt: pain / r.minutes, boss: Math.round(boss), downs: r.downs };
  });
}
/** Menschliche Stunden einer Reihe von Läufen */
export const hoursOf = (l: readonly Trip[]) => l.reduce((s, t) => s + (t.minutes * HUMAN + HUB_MIN) / 60, 0);
export type { ClassId };
