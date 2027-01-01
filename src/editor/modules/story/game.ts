import { visitors } from '../../../pack/sim/story/foes';
import type { LevelMap, MapSpec, RoomType } from '../../../contracts/sim';
import { BUILDING_IDS, type BuildingId, CLASS_IDS, DIFFICULTY_IDS, RARITIES, RARITY_NAME, REGION_RESOURCE, RESOURCE_IDS, RESOURCE_NAME, type RegionId } from '../../../contracts/ids';
import { charts } from '../../../app/charts';
import { packCells } from '../../../contracts/cells';
import { CHAPTERS, questText, questsOf } from '../../../data/chapters';
import { kindName } from '../../../data/chapters/kinds';
import { LANDS, type HandLand, type Land, type LandProp } from '../../../data/lands';
import { ITEM_BASES } from '../../../data/items';
import { LORE } from '../../../data/lore';
import { allNpcs, plainNpc } from '../../../data/npcs/book';
import { CHAPTER_QUESTS } from '../../../data/pace';
import { REGION_GATE } from '../../../data/regions';
import { ARRIVAL } from '../../../data/story/arrival';
import { REGION_TEXT } from '../../../data/story/regions';
import { chapterRuns } from '../../../meta/chapters';
import { BUILDING_COST, BUILDING_EFFECT, BUILDING_NAME } from '../../../meta/hub';
import '../../../data/npcs';
import '../../../sim/world/generator';
import { eventsOf, handLevel } from '../../../sim/world/gen/lands';
import { RES } from '../../../sim/world/gen/walk';
import { REGION_GENS } from '../../../sim/world/gen/regions';
import { makeLevel } from '../../../sim/world/maker';
import { openTalk, startTalk } from '../../../sim/world/talk';
import { PLACES, WIDE, realmSvg, sheetAt } from '../../../ui/panels/buildings/realm';
import type { Finding } from '../../../pack/section';
import type { Talk } from '../../../pack/shape/dialogue';
import type { Cond } from '../../../pack/shape/kit/story';
import type { OwnRegion } from '../../../pack/shape/regions';
import { desk } from '../../../pack/sim/story/act';
import { missing } from '../../../pack/sim/story/book';
import { placeAt, wayRooms } from '../../../pack/sim/story/place';
import { checkStory } from '../../../pack/sim/story/faults';
import { opened } from '../../../pack/sim/story/people';
import { jumpTo, questNow } from '../../../pack/sim/story/quest';
import { type Lost, reachOf } from '../../../pack/sim/story/reach';
import { stock } from '../../../pack/sim/story/stock';
import type { Kit } from '../../game/kit';

/** Was Auswahlfelder brauchen */ export interface Choice { value: string; label: string; group?: string; note?: string }
export interface RegionFacts { id: string; name: string; subtitle: string; desc: string; rumor: string; level: number; weather: string; boss: string; foes: { id: string; w: number }[]; resource: string; gate: { needs: Cond[]; text: string }; lines: Record<string, string>; own: boolean; chapter: boolean }
export interface QuestFacts { id: string; name: string; kind: string; kindName: string; region: string; chapter: string; step: 'story' | 'free' | 'boss' | 'own'; stage: number; why: string; by: string; what: string; goal: string; then: string; won: string; how: string; found: string[]; foe: string; beats: string[]; acts: { count?: number; foe?: string; name?: string; line?: string; call?: string; done?: string }[]; own: boolean }
export interface FolkFacts { id: string; name: string; role: string; bye: string; talks: { id: string; title: string; first: string }[]; idle: { text: string; tone?: string }[]; own: boolean; guarded: boolean; face: string }
export interface ChapterFacts { id: string; name: string; own: boolean; stages: { name: string; level: number; story: string; free: number; perk: string }[]; pool: string[]; boss: string; bossLevel: number; /** Läufe und Minuten bis zum Ende */ runs: number; minutes: number }
export interface Preview { w: number; h: number; solid: Uint8Array; fill: Uint8Array; ground: Uint8Array; rooms: { x: number; z: number; r: number; type: RoomType; name: string; links: number[]; id: number }[]; props: number; start: { x: number; z: number }; lost: Lost[] }
export interface StoryPart {
  /** Eigene Gegner, die laut ihrer eigenen Karte in diesem Gebiet vorkommen */ visitors(region: string): { id: string; name: string }[];
  regions(): RegionFacts[]; quests(): QuestFacts[]; folk(): FolkFacts[]; chapters(): ChapterFacts[]; papers(): { id: string; title: string; text: string; region: string; own: boolean }[];
  buildings(): { id: BuildingId; name: string; cost: (Partial<Record<string, number>>)[]; effect: string[] }[];
  /** Ein Gespräch als Daten, mit den geltenden Änderungen */ talk(id: string): Talk | null;
  lists: { bosses: Choice[]; foes: Choice[]; classes: Choice[]; grades: Choice[]; rarities: Choice[]; resources: Choice[]; bases: Choice[]; figures: Choice[] }; /** Bausteine des Kartenbaus eines Vorbilds, nach Raumart */ modules(base: string): { use: string; name: string }[];
  /** Händler und Ereignisse, die ein Gebiet mit diesem Vorbild aufnimmt */ events(base: string): { id: string; name: string; shop: boolean }[];
  /** Begehbarkeit der gezeichneten Karte im Halbmeterraster */ reach(r: Pick<OwnRegion, 'base' | 'boss' | 'safe'>, hand: HandLand): { seen: Uint8Array; size: number; lost: Lost[]; stuck: boolean };
  /** Karte, wie sie in diesem Gebiet mit diesem Startwert entsteht */ roll(region: string, seed: number): Preview; /** Karte eines Gebiets als Zeichnung, zum Weiterbauen */ sketch(region: string, seed: number): HandLand; /** Der Raum, in dem der Held steht, als Vorlage */ roomHere(): { r: number; name: string; props: LandProp[] } | null;
  /** Räume einer gezeichneten Karte beim Namen, in der Reihenfolge des Wegs: `room:1` ist der erste. Leer bei gewürfelten Karten, dort heißen sie jedes Mal anders. */ way(region: string): string[];
  faults(sections: Readonly<Record<string, unknown>>): Finding[];
  /** Führt dem Helden ein Gespräch vor; `step` = ab diesem Satz */ tell(talk: string, npc?: string): boolean; greet(npc: string): void; shop(id: string): void; quest(): { step: string; done: string[]; t: number } | null; jump(step: string): void;
  /** Reisekarte als Bild samt Umrechnung */ realm(): { svg: string; w: number; h: number; at(x: number, y: number): [number, number]; back(x: number, y: number): [number, number]; places: { id: string; x: number; y: number }[] };
}
/** Erfahrungswerte je Lauf in Minuten (docs/PACING.md): freier Auftrag, Schritt der Geschichte, Boss */ const MINUTES = { free: 18.5, story: 24, boss: 20 };
const named = (l: readonly { id: string; name: string }[]): Choice[] => l.map((d) => ({ value: d.id, label: d.name })).sort((a, b) => a.label.localeCompare(b.label, 'de'));
const GRADES: Record<string, string> = { wanderer: 'Wanderer', veteran: 'Veteran', nightmare: 'Albtraum', eclipse: 'Eclipse' }, GUARD = /kuschel|gizmo|^cat|keepsake/;
const plainSpec = (region: string, seed: number): MapSpec => ({ regionId: region as RegionId, seed, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } });

export default (kit: Kit): StoryPart => {
  const r = kit.registry; let stamp = stock.stamp;
  // Geänderte Gebiete und Aufträge ergeben andere Karten: Was schon im Voraus gerechnet ist, gilt nicht mehr
  kit.on('frame', () => { if (stamp !== stock.stamp) { stamp = stock.stamp; charts.renew(); } });
  const gateOf = (id: string): RegionFacts['gate'] => { const own = stock.regions.own[id]?.gate ?? stock.regions.changed[id]?.gate; if (own) return structuredClone(own); const g = REGION_GATE[id as RegionId]; if (!g) return { needs: [], text: '' }; if (typeof g === 'string') return { needs: [{ k: 'boss', boss: g }], text: '' }; return { needs: [...g.flags.map((f): Cond => (f.startsWith('boss_x_') ? { k: 'region', region: f.slice(5) } : f.startsWith('boss_') ? { k: 'boss', boss: f.slice(5) } : { k: 'flag', flag: f })), ...(g.level ? [{ k: 'level' as const, min: g.level }] : [])], text: g.text }; };
  const chapterOf = (id: string): { chapter: string; step: QuestFacts['step']; stage: number } => { for (const [c, d] of Object.entries(CHAPTERS)) { if (!d) continue; const n = d.stages.findIndex((s) => s.story.id === id); if (n >= 0) return { chapter: c, step: 'story', stage: n }; if (d.boss.id === id) return { chapter: c, step: 'boss', stage: d.stages.length }; if (questsOf(d).some((q) => q.id === id)) return { chapter: c, step: 'free', stage: -1 }; } return { chapter: '', step: 'own', stage: -1 }; };
  const live = () => { const w = kit.world, hero = w?.players[0]; if (!w || !hero) throw new Error('Dafür muss eine Szene laufen.'); return { w, hero }; };
  const handOf = (m: LevelMap): HandLand => {
    const cells = new Uint8Array(m.w * m.h); for (let i = 0; i < cells.length; i++) cells[i] = m.ground[i]! + 16 * (m.solid[i] ? m.fill[i] || 2 : 0);
    // Was unter Dingen liegt, die eine gezeichnete Karte selbst aufstellt, käme doppelt
    const twice = new Set(m.interactables.filter((i) => i.kind === 'campfire').map((i) => `${i.x} ${i.z}`)); /* ebenso alles um ein Ereignis, einen Händler, ein Rätsel */ const staged = m.interactables.filter((i) => ['event', 'merchant', 'puzzle'].includes(m.rooms.find((q) => q.id === i.roomId)?.type ?? '') && i.kind !== 'breakable' && i.kind !== 'resource' && i.kind !== 'lore'), props = m.props.filter((p) => !p.hidden && !twice.has(`${p.x} ${p.z}`) && !staged.some((i) => Math.hypot(i.x - p.x, i.z - p.z) < 2.6)).slice(0, 4000).map((p): LandProp => [p.kind, Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100, Math.round(p.rot * 1000) / 1000, Math.round(p.scale * 100) / 100, p.variant]);
    return { w: m.w, h: m.h, cells: packCells(cells), start: { x: m.spawn.x, z: m.spawn.z, facing: m.spawn.facing ?? 0 }, rooms: m.rooms.map((q) => ({ id: q.id, type: q.type === 'hub' ? 'path' : q.type, x: q.x, z: q.z, r: Math.min(60, q.r), name: q.name.slice(0, 60), ...((e) => (e ? { event: e } : {}))(q.tags.find((t) => t.startsWith('event:'))?.slice(6)) })), props, doors: [] };
  };
  const ways = new WeakMap<object, string[]>();
  const part: StoryPart = {
    visitors: (id) => visitors(id).map((x) => ({ id: x, name: r.Enemies.find(x)?.name ?? x })),
    regions: () => ['hub', ...r.Regions.ids().filter((id) => id !== 'hub')].flatMap((id) => { const d = r.Regions.find(id); if (!d) return []; const t = REGION_TEXT[id as RegionId]; return [{ id, name: d.name, subtitle: d.subtitle, desc: d.desc, rumor: d.rumor ?? '', level: d.level, weather: d.weather, boss: d.boss ?? '', foes: d.enemies.map((e) => ({ id: e.id, w: e.w })), resource: REGION_RESOURCE[id as 'woods'] ?? '', gate: gateOf(id), lines: { ...(t ? { seals: t.seals, sealBroken: t.sealBroken, bossOpen: t.bossOpen, toBoss: t.toBoss, bossDown: t.bossDown, leave: t.leave } : {}), arrive: ARRIVAL[id as RegionId]?.[0]?.text ?? '' }, own: LANDS.has(id), chapter: !!CHAPTERS[id as 'woods'] }]; }),
    quests: () => kit.catalog.quests.flatMap((q) => { const t = questText(q.id); if (!t) return []; const at = chapterOf(q.id); return [{ id: q.id, name: t.name, kind: t.kind, kindName: kindName(t.kind, t.keep), region: q.region, ...at, why: t.why, by: t.by ?? '', what: t.what, goal: t.goal, then: t.then ?? '', won: t.won, how: t.how ?? '', found: [...t.found], foe: t.foe ?? '', beats: [...(t.beats ?? [])], acts: (t.acts ?? []).map((a) => ({ ...(a?.count === undefined ? {} : { count: a.count }), ...(a?.foe ? { foe: a.foe } : {}), ...(a?.name ? { name: a.name } : {}), ...(a?.line ? { line: a.line } : {}), ...(a?.call ? { call: a.call } : {}), ...(a?.done ? { done: a.done } : {}) })), own: q.id in stock.quests.own }]; }),
    folk: () => allNpcs().map((n) => ({ id: n.id, name: n.name, role: n.role, bye: n.bye, talks: n.talks.map((t) => ({ id: t.id, title: t.title ?? '', first: t.steps[t.start]?.text ?? '' })), idle: n.idle.map((l) => ({ text: l.text, ...(l.tone ? { tone: l.tone } : {}) })), own: n.id in stock.dialogue.people, guarded: GUARD.test(n.id), face: n.figure ?? n.id })),
    chapters: () => Object.entries(CHAPTERS).flatMap(([id, c]) => { if (!c) return []; const need = (i: number) => CHAPTER_QUESTS[id as 'woods']?.[i] ?? 0, runs = chapterRuns(id as 'woods'), story = c.stages.length; return [{ id, name: id === 'doors' ? 'Vereiste Türen' : r.Regions.find(id)?.name ?? id, own: id in stock.campaign.chapters, stages: c.stages.map((s, i) => ({ name: s.name, level: s.level, story: s.story.id, free: need(i), perk: s.perk?.name ?? '' })), pool: c.pool.map((t) => t.id), boss: c.boss.id, bossLevel: c.bossLevel, runs, minutes: Math.max(0, runs - story - 1) * MINUTES.free + story * MINUTES.story + MINUTES.boss }]; }),
    papers: () => LORE.map((l) => ({ id: l.id, title: l.title, text: l.text, region: l.region, own: l.id in stock.dialogue.papers })),
    buildings: () => BUILDING_IDS.map((id) => ({ id, name: BUILDING_NAME[id], cost: BUILDING_COST[id].map((c) => ({ ...c })), effect: [...BUILDING_EFFECT[id]] })),
    talk(id) { const own = stock.dialogue.talks[id] ?? stock.dialogue.changed[id]; if (own) return structuredClone(own); for (const n of allNpcs()) { const t = (plainNpc(n.id) ?? n).talks.find((q) => q.id === id); if (t) return opened(t); } return null; },
    get lists() { return { bosses: named(r.Enemies.all().filter((e) => e.boss)), foes: named(r.Enemies.all()).map((c) => ({ ...c, group: r.Enemies.find(c.value)?.boss ? 'Bosse' : 'Gegner' })), classes: named(r.Classes.all().filter((c) => (CLASS_IDS as readonly string[]).includes(c.id))), grades: DIFFICULTY_IDS.map((id, i) => ({ value: String(i), label: GRADES[id] ?? id })), rarities: RARITIES.map((id) => ({ value: id, label: RARITY_NAME[id] })), resources: RESOURCE_IDS.map((id) => ({ value: id, label: RESOURCE_NAME[id] })), bases: ITEM_BASES.map((b) => ({ value: b.id, label: b.name })).sort((a, b) => a.label.localeCompare(b.label, 'de')), figures: allNpcs().filter((n) => !GUARD.test(n.id) && !(n.id in stock.dialogue.people)).map((n) => ({ value: n.id, label: n.name, note: n.role })) }; },
    modules: (base) => { const g = REGION_GENS[base as 'woods']; if (!g) return []; return [...g.fights.map((m) => ({ use: 'combat', name: m.name })), ...g.keys.map((m) => ({ use: 'elite', name: m.name })), ...Object.entries(g.sides).flatMap(([use, l]) => (l ?? []).map((m) => ({ use, name: m.name })))]; },
    events: (base) => [true, false].flatMap((shop) => eventsOf(base, shop).map((e) => ({ id: e.id, name: e.name, shop }))),
    reach(o, hand) { const m = handLevel({ id: 'x_probe' as RegionId, base: o.base, boss: !!o.boss, safe: !!o.safe } as Land, hand, 1), q = reachOf(m); return { ...q, size: RES }; },
    roll(region, seed) { const m = makeLevel(plainSpec(region, seed)), q = reachOf(m); return { w: m.w, h: m.h, solid: m.solid, fill: m.fill, ground: m.ground, rooms: m.rooms.map(({ x, z, r: size, type, name, links, id }) => ({ x, z, r: size, type, name, links, id })), props: m.props.length, start: { x: m.spawn.x, z: m.spawn.z }, lost: q.lost }; },
    sketch: (region, seed) => handOf(makeLevel(plainSpec(region, seed))),
    roomHere() { const { w, hero } = live(), id = w.room(hero.x, hero.z), q = w.map.rooms.find((x) => x.id === id); if (!q) return null; return { r: q.r, name: q.name, props: w.map.props.filter((p) => !p.hidden && Math.hypot(p.x - q.x, p.z - q.z) < q.r + 1.5).slice(0, 160).map((p): LandProp => [p.kind, Math.round((p.x - q.x) * 100) / 100, Math.round((p.z - q.z) * 100) / 100, Math.round(p.rot * 1000) / 1000, Math.round(p.scale * 100) / 100, p.variant]) }; },
    way(region) { const o = stock.regions.own[region]; if (!o?.hand) return []; let l = ways.get(o.hand); if (!l) { const map = handLevel({ id: 'x_probe' as RegionId, base: o.base, boss: !!o.boss, safe: !!o.safe } as Land, o.hand, 1); ways.set(o.hand, (l = wayRooms({ map }).map((q) => q.name))); } return l; },
    faults: (sections) => [...checkStory(sections, r), ...missing.map((text): Finding => ({ level: 'error', text }))].filter((f, i, l) => l.findIndex((x) => x.text === f.text) === i),
    tell(talk, npc) { const { w, hero } = live(); return startTalk(w, hero.id, talk, npc); }, greet(npc) { const { w, hero } = live(); openTalk(w, hero.id, npc); }, shop(id) { const { w, hero } = live(); desk.shop(w, hero.id, id); },
    quest: () => (kit.world ? questNow(kit.world) : null), jump(step) {
      const { w, hero } = live(); jumpTo(w, step); const s = stock.quests.own[w.state.run.quest?.id ?? '']?.steps.find((x) => x.id === step), to = s && placeAt(w, s.place, hero), t = to && w.map.rooms.find((x) => x.id === to.room); if (!t || t.id === w.room(hero.x, hero.z)) return;
      /* Gleich vor den Ort des Schritts: in den Raum davor, wer ihn ausprobiert, soll nicht erst die ganze Karte ablaufen */ const gate = t.links.map((id) => w.map.rooms.find((x) => x.id === id)).filter((x) => !!x && x.type !== 'secret').sort((a, b) => a!.depth - b!.depth)[0]; if (!gate || gate.id === w.room(hero.x, hero.z)) return;
      for (const a of w.state.actors) if (a.team === hero.team && !a.dead) { const p = w.freeSpot(gate.x, gate.z, a.radius); a.x = a.px = p.x; a.z = a.pz = p.z; }
    },
    realm() { const [ox, oy] = sheetAt(300, 300); return { svg: realmSvg(WIDE, PLACES), w: WIDE.w, h: WIDE.h, at: (x, y) => { const [a, b] = sheetAt(x, y); return [a, b]; }, back: (x, y) => [Math.round(x - ox + 300), Math.round(y - oy + 300)], places: PLACES.map((id) => ({ id, x: WIDE.places[id].x, y: WIDE.places[id].y })) }; },
  };
  return part;
};
