import type { RegionDef } from '../../../contracts/defs';
import type { ChapterId, EnemyId, RegionId } from '../../../contracts/ids';
import { EXPEDITION_REGIONS, RARITY_NAME, REGION_RESOURCE, RESOURCE_NAME, type Rarity, type ResourceId } from '../../../contracts/ids';
import { CHAPTERS, dropQuest, enterQuest, questText, type ChapterDef, type QuestText } from '../../../data/chapters';
import { OWN_OFFERS } from '../../../data/chapters/own';
import { LANDS, type Land } from '../../../data/lands';
import { LORE } from '../../../data/lore';
import { allNpcs, lateFolk, plainNpc, setOver } from '../../../data/npcs/book';
import { CHAPTER_QUESTS } from '../../../data/pace';
import { REGION_GATE } from '../../../data/regions';
import { SHOPS, smithy } from '../../../data/shops';
import { GRIT } from '../../../data/stages';
import { ARRIVAL } from '../../../data/story/arrival';
import { REGION_TEXT, type RegionText } from '../../../data/story/regions';
import type { TalkDef } from '../../../data/story/types';
import { BUILDING_COST, BUILDING_EFFECT, BUILDING_NAME } from '../../../meta/hub';
import { renewChapters } from '../../../meta/chapters';
import { metaRng } from '../../../meta/common';
import { Enemies, Regions } from '../../../sim/registry';
import { siteOf } from '../../../sim/world/gen/sites';
import { renewTalks } from '../../../sim/world/talk';
import { talkMods } from '../../../sim/world/talkMods';
import type { Effect } from '../../shape/kit/story';
import type { QuestPatch } from '../../shape/quests';
import type { Gate, OwnRegion, RegionPatch } from '../../shape/regions';
import { forge } from '../gameplay';
import { wantsOf } from './act';
import { TALKS, compile, folkOf, mods, setPlain } from './people';
import { stock } from './stock';
import './quest';
import './trade';
import './lands';

/**
 * Trägt Gebiete, Aufträge, Gespräche und Kapitel in die Verzeichnisse des Spiels ein, in dieser Reihenfolge, denn das Spätere verweist auf das Frühere.
 * Vor jedem Eintragen wird alles Vorige zurückgenommen (`undo`, rückwärts). Damit genügt eine Rechnung für Ändern, Zurücknehmen und Projektwechsel, und ohne Inhalt steht jedes Verzeichnis wieder wie im Spiel.
 */
const undo: (() => void)[] = [];
/** Setzt ein Feld und merkt sich, was vorher dort stand; auch berechnete Felder kommen wieder */
function put<T extends object, K extends keyof T>(o: T, k: K, v: T[K]): void { const was = Object.getOwnPropertyDescriptor(o, k); Object.defineProperty(o, k, { value: v, writable: true, enumerable: true, configurable: true }); undo.push(() => { if (was) Object.defineProperty(o, k, was); else delete o[k]; }); }
const shelf = (Regions as unknown as { m: Map<string, RegionDef> }).m;
/** Inhalte des Pakets, die gerade fehlen: für Prüfbericht und Editor */ export const missing: string[] = [];

/** Freischaltung als Merker, wie das Spiel sie kennt */
function gateOf(g: Gate): { flags: string[]; text: string; level?: number } { const w = wantsOf(g.needs); return { flags: w.has, text: g.text, ...(w.level > 1 ? { level: w.level } : {}) }; }
const linesOf = (r: { name: string; boss: string; safe?: true; lines: OwnRegion['lines'] }, from: RegionText): RegionText => {
  const boss = Enemies.find(r.boss)?.name, l = r.lines, home = 'Kehrt durch das Portal heim'; return { seals: l.seals ?? 'Brecht die Siegel', sealBroken: l.sealBroken ?? 'Ein Siegel ist gebrochen. Der Weg ist noch nicht frei.', bossOpen: l.bossOpen ?? 'Alle Siegel sind gebrochen. Der Weg ist frei!', toBoss: l.toBoss ?? (boss ? `Geht zu: ${boss}` : r.safe ? `Ruht euch aus: ${r.name}` : `Erkundet: ${r.name}`), bossDown: l.bossDown ?? `Geschafft: ${r.name}`, leave: l.leave ?? home, again: { bossDown: l.bossDown ?? 'Hier ist wieder Ruhe.', leave: l.leave ?? home }, gloom: from.gloom };
};
function regions(): void {
  const { own, changed, buildings } = stock.regions;
  for (const [key, r] of Object.entries(own)) {
    const id = key as RegionId, base = Regions.get(r.base), land: Land = { id, base: r.base, boss: !!r.boss, safe: !!r.safe, ...(r.hand ? { hand: r.hand } : {}), ...(r.rolled ? { rolled: r.rolled } : {}) }; let foes: RegionDef['enemies'] | null = null;
    /* Eigene Gegner kommen aus einem anderen Abschnitt, der vielleicht erst danach gesetzt wird: Darum wird die Liste beim Lesen gefiltert */ const known = (): RegionDef['enemies'] => { const l = (foes ?? (r.foes as RegionDef['enemies'])).filter((f) => Enemies.find(f.id)); return l.length ? l : base.enemies; };
    const def = { ...base, id, name: r.name, subtitle: r.subtitle, desc: r.desc, level: r.level, boss: r.boss && Enemies.find(r.boss)?.boss ? r.boss : null, mini: undefined, rumor: r.rumor ?? r.desc, blocked: undefined } as unknown as RegionDef; Object.defineProperty(def, 'enemies', { get: known, set: (l: RegionDef['enemies']) => { foes = l; }, enumerable: true, configurable: true });
    LANDS.set(id, land); shelf.set(id, def); EXPEDITION_REGIONS.push(id); undo.push(() => { LANDS.delete(id); shelf.delete(id); const i = EXPEDITION_REGIONS.indexOf(id); if (i >= 0) EXPEDITION_REGIONS.splice(i, 1); });
    put(REGION_RESOURCE as Record<string, string>, id, r.resource); put(REGION_GATE as Record<string, unknown>, id, gateOf(r.gate)); put(REGION_TEXT, id, linesOf(r, REGION_TEXT[r.base]!)); put(ARRIVAL, id, r.lines.arrive ? [{ text: r.lines.arrive }] : []); if (r.hp !== 1 || r.power !== 1 || r.reward !== 1) put(GRIT, id, { hp: r.hp, power: r.power, reward: r.reward, prize: 0.25 });
  }
  for (const [id, p] of Object.entries(changed) as [RegionId, RegionPatch][]) {
    const d = Regions.find(id); if (!d) { missing.push(`Das Gebiet „${id}“ gibt es nicht.`); continue; } for (const k of ['name', 'subtitle', 'desc', 'rumor', 'level', 'weather'] as const) if (p[k] !== undefined) put(d, k, p[k] as never); if (p.foes?.length) { const l = p.foes.filter((f) => Enemies.find(f.id)) as { id: EnemyId; w: number }[]; if (l.length) put(d, 'enemies', l); }
    if (p.gate) put(REGION_GATE as Record<string, unknown>, id, gateOf(p.gate)); if (p.lines && REGION_TEXT[id]) { const { arrive, ...l } = p.lines, t = REGION_TEXT[id]!; put(REGION_TEXT, id, { ...t, ...l, again: { bossDown: l.bossDown ?? t.again.bossDown, leave: l.leave ?? t.again.leave } }); if (arrive) put(ARRIVAL, id, [{ text: arrive }]); }
  }
  for (const [id, b] of Object.entries(buildings)) { const k = id as keyof typeof BUILDING_NAME; if (b.name) put(BUILDING_NAME, k, b.name); if (b.cost) put(BUILDING_COST, k, BUILDING_COST[k].map((c, i) => b.cost![i] ?? c) as (typeof BUILDING_COST)[typeof k]); if (b.effect) put(BUILDING_EFFECT, k, BUILDING_EFFECT[k].map((t, i) => b.effect![i] || t) as (typeof BUILDING_EFFECT)[typeof k]); }
}
/** Auftrag des Spiels mit geänderten Angaben; die Form bleibt */
export function patched(t: QuestText, p: QuestPatch): QuestText { const { acts, ...plain } = p, out: QuestText = { ...t, ...plain }; if (acts) out.acts = Array.from({ length: Math.max(acts.length, t.acts?.length ?? 0) }, (_, i) => { const had = t.acts?.[i], more = acts[i]; return had || (more && Object.keys(more).length) ? { ...had, ...more } : null; }); return out; }
/** Lohn in Worten für die Auftragskarte. Was der Spieler nicht als Lohn erkennt (Merker, Klang …), steht dort nicht. */
export const payOf = (l: readonly Effect[]): string => l.flatMap((e) => (e.k === 'give' ? [e.what === 'xp' ? `${e.n} Erfahrung` : e.what === 'potion' ? (e.n === 1 ? 'ein Trank' : `${e.n} Tränke`) : `${e.n} ${RESOURCE_NAME[e.what as ResourceId]}`] : e.k === 'item' ? [`ein Fundstück (${RARITY_NAME[e.rarity as Rarity]})`] : e.k === 'boon' ? ['ein Segen'] : [])).join(', ').replace(/^e/, 'E');
const howOwn = (kinds: string[]): string => (kinds.length ? `Erfüllt ${kinds.length === 1 ? 'einen Schritt' : `${kinds.length} Schritte`} der Reihe nach. Oben im Bild steht immer, was gerade zu tun ist.` : '');
function quests(): void {
  const { own, changed } = stock.quests;
  for (const [id, p] of Object.entries(changed)) { const t = questText(id); if (!t) { missing.push(`Den Auftrag „${id}“ gibt es nicht.`); continue; } const next = patched(t, p); for (const k of Object.keys(p) as (keyof QuestPatch)[]) put(t, k, next[k] as never); }
  for (const [id, q] of Object.entries(own)) {
    const from = q.copy && questText(q.copy.from); if (q.copy && !from) { missing.push(`Für „${q.name}“ fehlt das Vorbild „${q.copy.from}“.`); continue; } const site = from ? (siteOf(`q_${from.id}`)?.id ?? from.sites[0]!) : 'x_own', at = (from && siteOf(site)?.region) || (q.region as RegionId); if (!Regions.find(at)) { missing.push(`„${q.name}“: Das Gebiet „${q.region}“ gibt es nicht.`); continue; }
    const text: QuestText = from ? { ...patched(from, q.copy!.patch), id, root: from.root ?? from.id, sites: [site], name: q.name, ...(q.why ? { why: q.why } : {}), ...(q.by ? { by: q.by } : {}), ...(q.won ? { won: q.won } : {}), needs: undefined, from: undefined } : { id, kind: 'own', name: q.name, why: q.why, ...(q.by ? { by: q.by } : {}), what: 'Schritte', sites: [site], goal: q.steps[0]?.text ?? '', how: howOwn(q.steps.map((s) => s.kind)), found: [], won: q.won || 'Der Auftrag ist erfüllt!', at, pay: payOf(q.reward) };
    enterQuest(text); OWN_OFFERS.set(id, { text, region: at, level: q.level || Regions.get(at).level, free: q.free, hunt: q.hunt, once: q.repeat === 'once', wants: wantsOf(q.needs) }); undo.push(() => { dropQuest(id); OWN_OFFERS.delete(id); });
  }
}
function dialogue(): void {
  const { talks, shops, papers, people } = stock.dialogue; for (const [id, t] of Object.entries(talks)) TALKS.set(id, compile(id, t)); undo.push(() => TALKS.clear());
  /* Die Gespräche des Spiels kommen erst mit der ersten Karte: Dann wird das Verzeichnis noch einmal darübergelegt */ const lay = () => { setOver([]); setPlain(() => allNpcs().map((n) => n.id)); setOver(folkOf(plainNpc, (id: string): TalkDef | undefined => TALKS.get(id))); renewTalks(); };
  lay(); lateFolk.now = lay; talkMods.now = mods; undo.push(() => { lateFolk.now = null; setOver([]); talkMods.now = null; renewTalks(); });
  for (const [id, s] of Object.entries(shops)) { SHOPS.set(id, { id, name: s.name, hello: s.hello, keeper: Object.keys(people).find((k) => people[k]!.shop === id) ?? Object.keys(stock.dialogue.folk).find((k) => stock.dialogue.folk[k]!.shop === id) ?? '', wares: s.wares.map((w) => ({ kind: w.kind, name: w.name, ...(w.base ? { base: w.base } : {}), ...(w.rarity ? { rarity: w.rarity as 'rare' } : {}), ...(w.what ? { what: w.what as 'gold' } : {}), n: w.n, price: w.price, stock: w.stock, wants: wantsOf(w.if) })) }); undo.push(() => { SHOPS.delete(id); }); }
  smithy.make = (o) => forge(metaRng(), o); undo.push(() => { smithy.make = null; }); const n = LORE.length; for (const [id, p] of Object.entries(papers)) LORE.push({ id, region: p.region as RegionId, title: p.title, text: p.text }); undo.push(() => { LORE.splice(n, Object.keys(papers).length); });
}
/** Schritt, der noch keinen Auftrag hat: Er steht da, führt aber nur durch das Gebiet */ const blank = (id: string, name: string, at: RegionId): QuestText => ({ id, kind: 'boss', name, why: '', what: '', sites: ['x_own'], goal: '', found: [], won: '', at });
function campaign(): void {
  const { chapters, changed } = stock.campaign, find = (id: string, where: string): QuestText | null => { const t = questText(id); if (!t) missing.push(`${where}: Den Auftrag „${id}“ gibt es nicht.`); return t ?? null; };
  for (const [id, c] of Object.entries(chapters)) {
    const region = id as RegionId, r = Regions.find(region); if (!r || !LANDS.has(id)) { missing.push(`Kapitel „${id}“: Dieses eigene Gebiet gibt es nicht.`); continue; } const extra: string[] = [], stand = (key: string, name: string) => { const t = blank(`${id}_${key}`, name, region); enterQuest(t); extra.push(t.id); return t; };
    const def: ChapterDef = { region: region as ChapterDef['region'], stages: c.stages.map((s, i) => ({ level: s.level, name: s.name, story: (s.story ? find(s.story, `Kapitel „${r.name}“`) : null) ?? stand(`etappe${i + 1}`, s.name), ...(s.perk ? { perk: s.perk } : {}) })), boss: (c.boss ? find(c.boss, `Kapitel „${r.name}“`) : null) ?? stand('boss', r.boss ? `Stellt: ${Enemies.find(r.boss)?.name ?? r.name}` : `Bis ans Ende: ${r.name}`), bossLevel: c.bossLevel, pool: c.pool.flatMap((q) => find(q, `Kapitel „${r.name}“`) ?? []) };
    if (!def.boss.why) def.boss.why = r.desc; put(CHAPTERS, region, def); put(CHAPTER_QUESTS as Record<string, readonly number[]>, id, c.stages.map((s) => Math.min(s.free, def.pool.length))); undo.push(() => { for (const q of extra) dropQuest(q); });
  }
  for (const [id, p] of Object.entries(changed) as [ChapterId, (typeof changed)[string]][]) {
    const c = CHAPTERS[id]; if (!c) { missing.push(`Das Kapitel „${id}“ gibt es nicht.`); continue; } if (p.need) put(CHAPTER_QUESTS, id, [...p.need]); if (p.bossLevel) put(c, 'bossLevel', p.bossLevel);
    if (p.levels || p.names) put(c, 'stages', c.stages.map((s, i) => ({ ...s, level: p.levels?.[i] ?? s.level, name: p.names?.[i] || s.name }))); if (p.add?.length || p.drop?.length) put(c, 'pool', [...c.pool.filter((t) => !p.drop?.includes(t.id)), ...(p.add ?? []).flatMap((q) => find(q, `Kapitel „${id}“`) ?? [])]);
  }
}
/** Trägt den ganzen Stand neu ein */
export function settle(): void {
  while (undo.length) undo.pop()!(); missing.length = 0; stock.stamp++;
  try { regions(); quests(); if (Object.values(stock.dialogue).some((s) => Object.keys(s).length) || Object.keys(stock.quests.own).length) dialogue(); campaign(); } finally { renewChapters(); }
}
