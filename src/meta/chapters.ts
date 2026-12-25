/**
 * Kapitel: Welche Aufträge stehen zur Wahl, was zählt, wann geht es weiter? Einzige Stelle, die `story.chapters` liest und schreibt.
 * Ist der Schalter `CHAPTERS_LIVE` aus (data/pace.ts), gibt es keine Kapitel: Nichts steht zur Wahl, nichts wird geschrieben.
 * Alles folgt allein aus dem Spielstand: Neu laden ändert die Auswahl nicht, erst ein gespielter Auftrag tut es.
 */
import { EXPEDITION_REGIONS, type ChapterId, type DifficultyId, type RegionId } from '../contracts/ids';
import type { ChapterSave, CharacterSave, ProfileSave, RunSummary, WorldSave } from '../contracts/meta';
import type { QuestSpec, RunState } from '../contracts/sim';
import { ADOPTED, CHAPTERS, adoptedFlag, doneFlag, dueFlag, openFlag, questsOf, type ChapterDef, type QuestText, type StagePerk } from '../data/chapters';
import { CHAPTER_QUESTS, QUEST_MERCY, pace } from '../data/pace';
import { DOORS_READY, QUEST_GRIT } from '../data/stages';
import { Regions } from '../sim/registry';
import { isSection, siteOf } from '../sim/world/gen/sites';

export interface QuestOffer { spec: QuestSpec; /** Gebiet, in dem er spielt: meist das des Kapitels, sonst ein früheres */ region: RegionId; name: string; why: string; /** Schauplatz */ place: string; /** wer darum bittet (data/npcs) */ by?: string; /** freiwillig: bringt Lohn, aber die Etappe nicht voran */ extra: boolean; /** der Wunsch eines Bewohners */ wish?: true; /** Belohnung dieses Schritts */ perk?: StagePerk }
export interface ChapterView {
  region: ChapterId; stages: { name: string; level: number; done: boolean; /** Belohnung des Abschnitts */ perk?: StagePerk }[]; /** laufende Etappe; gleich ihrer Zahl: Der Boss wartet */ stage: number;
  /** freie Aufträge dieser Etappe: erledigt und nötig */ free: number; need: number; /** Boss besiegt */ done: boolean;
  /** nächster Schritt der Geschichte oder der Boss */ step: { id: string; name: string; why: string; due: boolean } | null; offers: QuestOffer[]; /** so viele Schritte stehen gerade zur Wahl, wenn die Reihenfolge frei ist */ choice?: number;
}
/** Kapitel gehören zur Welt (worlds.ts): Es rechnet die offene des Profils oder jede einzelne für sich. */
type World = Pick<WorldSave, 'story'>;
/** So viele Aufträge merkt sich ein Kapitel, damit sich nichts bald wiederholt */
const LOG = 24;
const fresh = (): ChapterSave => ({ stage: 0, free: 0, have: 0, fails: 0, n: 0, log: [] });
const saved = (p: World, r: ChapterId): ChapterSave => p.story.chapters?.[r] ?? fresh();
const beaten = (p: World, r: ChapterId) => { if (r === 'doors') return !!CHAPTERS.doors && [...CHAPTERS.doors.stages.map((g) => g.story), CHAPTERS.doors.boss].every((t) => p.story.flags[`door_${t.door}`]); const b = Regions.find(r)?.boss; return !!b && p.story.bosses[b] !== undefined; };
/** Die Türen haben kein eigenes Gebiet: Ihr Kapitel beginnt, sobald man Linns Laterne hat. */
export const chapterKnown = (p: World, r: ChapterId): boolean => (r === 'doors' ? DOORS_READY && p.story.bosses.frost_nurse !== undefined : p.story.unlockedRegions.includes(r));
/** Alle offenen Kapitel, zuletzt die Türen */
export const knownChapters = (p: World): ChapterId[] => [...p.story.unlockedRegions, ...(chapterKnown(p, 'doors') ? ['doors' as const] : [])];
const needOf = (c: ChapterDef, stage: number) => CHAPTER_QUESTS[c.region]?.[stage] ?? 2;
const stepOf = (c: ChapterDef, stage: number): QuestText => c.stages[stage]?.story ?? c.boss;
/** Schritte, die gerade zur Wahl stehen: meist einer, bei freier Reihenfolge mehrere */
const stepsOf = (c: ChapterDef, s: ChapterSave): QuestText[] => (c.order && s.stage < c.stages.length ? c.order(c.stages.map((g) => g.story).filter((t) => !s.steps?.includes(t.id))) : [stepOf(c, s.stage)]);
/** Freie Aufträge vor dem Boss; nur wenige Kapitel verlangen dort noch welche */ const lastNeed = (c: ChapterDef) => CHAPTER_QUESTS[c.region]?.[c.stages.length] ?? 0;
const isDue = (c: ChapterDef, s: ChapterSave) => s.free >= (s.stage >= c.stages.length ? lastNeed(c) : needOf(c, s.stage));
/** Der Wunsch des Kapitels, solange er offen ist */
const wishOf = (c: ChapterDef, s: ChapterSave): QuestText | null => (c.wish && !s.wish && s.stage >= c.wish.from ? c.wish.quest : null);
const mapOf = (site: string | undefined) => (site ? siteOf(site)?.map : undefined);

/** Wer aus der Zeit vor den Kapiteln kommt, steht oft in Gebieten, deren Aufträge weit über ihm liegen: Dort kommen sie ihm entgegen, bis er aufgeholt hat. */
const capOf = (p: World): number => { const l = Object.values(p.story.chapters ?? {}).flatMap((s) => s?.near ?? []); return l.length ? Math.max(...l) + 1 : Infinity; };
/** Nach jedem Lauf: Die Grenze wächst mit dem stärksten Helden der Welt. */
export function keepNear(p: World, top: number) { for (const s of Object.values(p.story.chapters ?? {})) if (s?.near) s.near = top; }

/** Läufe von Beginn des Kapitels bis zum Boss, ohne Niederlagen */
export const chapterRuns = (r: ChapterId): number => { const c = CHAPTERS[r]; return c ? c.stages.reduce((n, _, i) => n + needOf(c, i) + 1, 1 + lastNeed(c)) : 0; };

/** Eigener Abschnitt des Auftrags (docs/MISSIONEN.md), sobald er gezeichnet ist */
const ownSite = (t: Pick<QuestText, 'id'>): string | undefined => { const s = siteOf(`q_${t.id}`); return s && isSection(s) ? s.id : undefined; };
/** Sein eigener Abschnitt; ohne ihn ein älterer Ausschnitt: anderer Grundriss als zuletzt, dann der am längsten nicht gespielte */
function pickSite(t: QuestText, s: ChapterSave, taken: Set<string> = new Set()): string {
  const own = ownSite(t); if (own) return own; const last = mapOf(s.log.at(-1)?.site), age = (id: string) => s.log.map((l) => l.site).lastIndexOf(id), cost = (id: string) => (mapOf(id) === last ? 100 : 0) + (taken.has(mapOf(id) ?? '') ? 20 : 0) + age(id) + 1;
  return t.sites.reduce((a, b) => (cost(b) < cost(a) ? b : a));
}
const regionOf = (site: string, c: ChapterDef): RegionId => siteOf(site)?.region ?? (c.region as RegionId);
function spec(p: World, c: ChapterDef, s: ChapterSave, t: QuestText, step: QuestSpec['step'], site: string): QuestSpec {
  const /** Bei freier Reihenfolge gehören Niederlagen und Geschafftes zu einem bestimmten Schritt */ mine = !c.order || s.at === t.id, help = step !== 'free' && mine && s.fails >= QUEST_MERCY, level = Math.min(capOf(p), c.stages[s.stage]?.level ?? c.bossLevel);
  return { id: t.id, kind: t.kind, step, stage: s.stage, level: Math.max(1, level - (help ? 1 : 0)), site, ...(t.foe ? { foe: t.foe } : {}), ...(step === 'story' && mine && s.have ? { have: s.have } : {}), ...(help ? { help: true } : {}), ...(step !== 'free' && siteOf(site)?.long && !(c.region === 'woods' && !s.stage) ? { long: true } : {}), ...(regionOf(site, c) !== c.region ? { chapter: c.region } : {}) }; // der allererste Auftrag bleibt kurz
}
const offer = (p: World, c: ChapterDef, s: ChapterSave, t: QuestText, step: QuestSpec['step'], site: string, extra = false): QuestOffer => ({ spec: spec(p, c, s, t, step, site), region: regionOf(site, c), name: t.name, why: t.why, place: siteOf(site)?.place ?? '', ...(t.by ? { by: t.by } : {}), extra, ...(t === c.wish?.quest ? { wish: true as const } : {}), ...(step === 'story' ? perkOf(c, t.id) : {}) });
const perkOf = (c: ChapterDef, id: string): { perk?: StagePerk } => { const perk = c.stages.find((g) => g.story.id === id)?.perk; return perk ? { perk } : {}; };
/** Vorrat, der gerade offensteht: Manche Bitten kommen erst, wenn jemand befreit ist, und bei freier Reihenfolge fällt Erfülltes weg */
const openPool = (c: ChapterDef, s: ChapterSave): QuestText[] => { const l = c.pool.filter((t) => !t.needs || !!s.steps?.includes(t.needs)), fresh = l.filter((t) => !s.won?.includes(t.id)); return c.order && fresh.length ? fresh : l; };
/** So viele Läufe zählen für die Abwechslung */ const RECENT = 4; /** Nach so vielen Läufen darf ein Auftrag mit eigenem Abschnitt wiederkommen: Er hat nur diesen einen Ort */ const AGAIN = 8;
/** Freie Aufträge, der letzte davon in einem früheren Gebiet, sofern es im Kapitel weitergeht: nie die Art von eben, nie die des anstehenden Schritts, möglichst verschiedene Arten und Grundrisse nebeneinander. Vorn steht, was zuletzt selten war */
function freeOffers(p: World, c: ChapterDef, s: ChapterSave, count: number, extra: boolean): QuestOffer[] {
  const wish = wishOf(c, s), back = c.back ?? [], texts = new Map(questsOf(c).map((q) => [q.id, q])), last = s.log.at(-1), lastKind = last && texts.get(last.id)?.kind, next = stepOf(c, s.stage).kind, /** Der Hauptauftrag kommt gleich danach */ soon = extra || s.free >= needOf(c, s.stage) - 1;
  /** So oft kam diese Art in den letzten Läufen dran: Dreimal Käfige in fünf Läufen sind zu viel, auch wenn etwas dazwischenlag */ const recent = s.log.slice(-RECENT).map((l) => texts.get(l.id)?.kind), often = (t: QuestText) => recent.filter((k) => k === t.kind).length;
  const age = (t: QuestText) => s.log.map((l) => l.id).lastIndexOf(t.id) + 1, out: QuestOffer[] = [], kinds = new Set<string>(), maps = new Set<string>(), left = [...(wish ? [wish] : []), ...openPool(c, s)];
  // Reihenfolge im Vorrat dreht sich mit der Zahl der erfüllten Aufträge: So kommt auch bei gleichem Alter jeder einmal dran.
  const turn = (t: QuestText) => (((back.includes(t) ? back.indexOf(t) : c.pool.indexOf(t)) * 3 + s.n * 5) % c.pool.length) / 100;
  /** genau so schon gespielt */ const same = (t: QuestText) => { const site = pickSite(t, s, maps); return (ownSite(t) ? s.log.slice(-AGAIN) : s.log).some((l) => l.id === t.id && (l.site === site || !!ownSite(t))); };
  while (out.length < count && left.length) {
    const trips = !extra && out.length === count - 1 ? back.filter((t) => !s.log.some((l) => l.id === t.id) /* jeder Rückweg einmal je Kapitel */ && t.kind !== lastKind && !(soon && t.kind === next)) : []; if (trips.length) left.splice(0, left.length, ...trips); // passt dort nichts, bleibt es bei diesem Gebiet
    const cost = (t: QuestText) => (t.kind === lastKind ? 3000 : 0) + (t.kind === next ? (soon ? 2100 : 1000) : 0) + (t === wish ? 0 : often(t) * 130) + (kinds.has(t.kind) ? 60 : 0) + (mapOf(pickSite(t, s, maps)) === mapOf(last?.site) ? 2400 : 0) + (maps.has(mapOf(pickSite(t, s, maps)) ?? '') ? 20 : 0) + (t !== wish && age(t) ? 200 + age(t) * 3 + (same(t) ? 300 : 0) : 0) + turn(t) - (t === wish ? 150 : 0); // der Wunsch steht vorn, sobald keine Regel dagegen spricht, auch nach einem gescheiterten Versuch: Der Bewohner bittet weiter darum
    const t = left.reduce((a, b) => (cost(b) < cost(a) ? b : a)), site = pickSite(t, s, maps); if (t !== wish && same(t) && out.length >= count - 1) break; left.splice(left.indexOf(t), 1); kinds.add(t.kind); maps.add(mapOf(site) ?? ''); out.push(offer(p, c, s, t, 'free', site, extra));
  }
  // Neues steht vorn; was dieselbe Art hat wie der Hauptauftrag gleich danach, steht hinten
  const rank = (o: QuestOffer) => (o.spec.kind === next ? 2 : 0) + Number(age(texts.get(o.spec.id)!) > 0); return out.sort((a, b) => rank(a) - rank(b));
}
const place = (s: ChapterSave, id: string): number => { const i = s.steps?.indexOf(id) ?? -1; return i < 0 ? 99 : i; };
/** Stand eines Kapitels für Portal, Reisekarte und Gespräche; `null`, wenn das Gebiet keines hat. */
export function chapterView(p: World, region: ChapterId): ChapterView | null {
  const c = CHAPTERS[region]; if (!c || !pace().chapters || (region === 'doors' && !chapterKnown(p, region))) return null; const s = saved(p, region), done = beaten(p, region), stage = done ? c.stages.length : Math.min(s.stage, c.stages.length), at = { ...s, stage }, due = isDue(c, at), step = stepOf(c, stage);
  const steps = done ? [] : stepsOf(c, at), offers = done ? [] : due ? [...steps.map((t) => offer(p, c, at, t, stage < c.stages.length ? 'story' : 'boss', pickSite(t, s))), ...freeOffers(p, c, at, Math.max(1, 3 - steps.length), true)] : freeOffers(p, c, at, 3, false);
  const need = stage < c.stages.length ? needOf(c, stage) : lastNeed(c), first = steps[0] ?? step, /** Geschaffte Schritte stehen vorn, gleich in welcher Reihenfolge */ line = c.order && !done ? [...c.stages].sort((a, b) => place(s, a.story.id) - place(s, b.story.id)) : c.stages;
  return { region, stages: line.map((g, i) => ({ name: g.name, level: c.stages[i]!.level, done: i < stage, ...(g.perk ? { perk: g.perk } : {}) })), stage, free: Math.min(s.free, stage < c.stages.length ? needOf(c, stage) : c.order ? need : needOf(c, stage)), need, done, step: done ? null : { id: first.id, name: steps.length > 1 && c.any ? c.any : first.name, why: first.why, due }, offers, ...(steps.length > 1 ? { choice: steps.length } : {}) };
}
/**
 * Der Auftrag, mit dem eine Expedition aufbricht: der gewählte oder, wenn er nicht (mehr) zur Wahl steht, der erste angebotene.
 * `null` heißt freie Expedition: höhere Schwierigkeit, Kapitel abgeschlossen oder Gebiet ohne Kapitel.
 */
export function questFor(p: World, region: RegionId, difficulty: DifficultyId, id?: string): QuestSpec | null {
  if (difficulty !== 'wanderer') return null; const l = questsIn(p, region); return l.find((q) => q.id === id) ?? l.find((q) => !q.chapter) ?? null;
}
/** Alle Aufträge, mit denen man in dieses Gebiet aufbrechen kann: die des eigenen Kapitels, dann die späterer Kapitel (`QuestSpec.chapter`) */
export const questsIn = (p: World, region: RegionId): QuestSpec[] => [region, ...EXPEDITION_REGIONS.filter((r) => r !== region && p.story.unlockedRegions.includes(r)), 'doors' as const].flatMap((r) => chapterView(p, r)?.offers ?? []).filter((o) => o.region === region).map((o) => o.spec);
/** Kapitel, für das ein Lauf zählt */
export const chapterFor = (run: Pick<RunState, 'regionId' | 'quest'>): ChapterId => run.quest?.chapter ?? run.regionId;
/** Verbucht einen Auftrag. Es zählt nur, was auch im eigenen Kapitel ansteht; Mitreisende auf einer anderen Etappe bekommen allein den Lohn. */
export function bookQuest(p: World, run: Pick<RunState, 'regionId' | 'quest'>, o: { /** Niederlage aus eigener Kraft: zählt für die Erleichterung */ lost: boolean; /** War das Kapitel schon vor diesem Lauf abgeschlossen? */ before: boolean }): NonNullable<RunSummary['quest']> | null {
  const q = run.quest, home = chapterFor(run), c = CHAPTERS[home]; if (!q || !c || !pace().chapters) return null; const complete = q.complete;
  if (o.before) return { id: q.id, complete, next: '' };
  const s = structuredClone(saved(p, home)), mine = q.stage === s.stage, /** Eine gemeinsam geöffnete Tür ist für alle offen, auch wenn sie bei einem Mitreisenden noch nicht anstand */ step = !!c.order && q.step === 'story' && c.stages.some((g) => g.story.id === q.id), own = step ? !s.steps?.includes(q.id) : mine && (q.step === 'free' || (stepOf(c, s.stage).id === q.id && isDue(c, s))); let stageUp = false;
  s.log = [...s.log, { id: q.id, site: q.site }].slice(-LOG);
  if (complete) {
    s.n++; if (wishOf(c, s)?.id === q.id) s.wish = true;
    if (c.order && q.step === 'free' && !s.won?.includes(q.id)) s.won = c.pool.map((t) => t.id).filter((id) => id === q.id || !!s.won?.includes(id));
    if (own && q.step === 'free') s.free = Math.min(needOf(c, s.stage), s.free + 1);
    else if (own && q.step === 'story') { if (mine) s.free = 0; if (c.order) { s.steps = [...s.steps ?? [], q.id]; if (s.at === q.id) delete s.at; } s.stage++; if (!c.order || s.at === undefined) s.have = s.fails = 0; stageUp = true; }
  } else if (own && q.step !== 'free') { if (c.order && s.at !== q.id) { s.at = q.id; s.have = s.fails = 0; } if (q.step === 'story' && q.kind !== 'hunt') s.have = Math.min(q.need - 1, Math.max(s.have, q.done)); if (o.lost) s.fails++; }
  (p.story.chapters ??= {})[home] = s; return { id: q.id, complete, ...(stageUp ? { stageUp } : {}), next: nextLine(p, home) };
}
/** Was jetzt im Kapitel ansteht, in einem Satz */
export function nextLine(p: World, region: ChapterId): string {
  const v = chapterView(p, region); if (!v?.step) return ''; if (v.step.due) return `Als Nächstes: ${v.step.name}`;
  const n = v.need - v.free; return `Noch ${n === 1 ? 'ein Auftrag' : `${n} Aufträge`}, dann: ${v.step.name}`;
}
/** Abgeleitete Gesprächsflags: erledigte Schritte, der anstehende Schritt und ob noch freie Aufträge fehlen; `chapter_<gebiet>`, solange das Kapitel läuft */
export function questFlags(p: World): string[] {
  const out: string[] = []; for (const r of knownChapters(p)) { const c = CHAPTERS[r], v = c && chapterView(p, r); if (!c || !v) continue; (c.order ? c.stages.filter((g) => saved(p, r).steps?.includes(g.story.id)) : c.stages.slice(saved(p, r).skip ?? 0, v.stage)).forEach((g) => out.push(doneFlag(g.story.id))); if (v.step) out.push(`chapter_${r}`, ...(v.step.due && v.choice ? stepsOf(c, saved(p, r)).map((t) => dueFlag(t.id)) : [v.step.due ? dueFlag(v.step.id) : openFlag(v.step.id)]));
    const s = saved(p, r); if (c.wish && s.wish) out.push(doneFlag(c.wish.quest.id)); else if (!v.done && wishOf(c, { ...s, stage: v.stage })) out.push(openFlag(c.wish!.quest.id));
    if (r === 'doors' && v.done && v.stages.every((g) => g.done) && c.stages.every((g) => saved(p, r).steps?.includes(g.story.id))) out.push('chapter_doors_done');
    if (v.done && r in QUEST_GRIT && !p.story.chapters?.[r]) out.push(adoptedFlag(r)); // Boss fiel, bevor es dieses Kapitel gab
    if (s.skip) { if (!out.includes(ADOPTED)) out.push(ADOPTED); if (s.skip >= c.stages.length) out.push(adoptedFlag(r)); } // Übersprungenes gilt nie als erledigt, darum schweigen nur ganz übersprungene Kapitel
  }
  return out;
}
/**
 * Alte Stände ohne Kapitel: Besiegte Bosse schließen ihr Kapitel ab. In einem offenen Gebiet beginnt man auf der Etappe, die zum eigenen Level passt;
 * wer stark genug für den Boss ist, kann gleich zu ihm. Liegt schon die erste Etappe zu hoch, kommen die Aufträge dem Helden entgegen (`near`).
 */
export function adoptChapters(p: World, crew: readonly Pick<CharacterSave, 'stats' | 'level'>[]) {
  if (p.story.chapters || !pace().chapters) return; const top = Math.max(1, ...crew.map((c) => c.level)), old = crew.some((c) => c.stats.runs > 0) || Object.keys(p.story.bosses).length > 0, out: NonNullable<ProfileSave['story']['chapters']> = {};
  if (old) for (const r of p.story.unlockedRegions) { const c = CHAPTERS[r]; if (!c || r in QUEST_GRIT /* Kapitel nach dem Ende sind für alle neu: Niemand überspringt darin etwas */) continue; const stage = beaten(p, r) ? c.stages.length : c.stages.filter((g) => g.level < top).length; if (stage) out[r] = { ...fresh(), stage, skip: stage, near: top }; } p.story.chapters = out;
}
/** Prüft gespeicherte Kapitel: unbekannte Gebiete und unsinnige Zahlen fallen heraus. */
export function repairChapters(raw: unknown): ProfileSave['story']['chapters'] {
  if (!raw || typeof raw !== 'object') return undefined; const out: NonNullable<ProfileSave['story']['chapters']> = {}, int = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  for (const [r, v] of Object.entries(raw as Record<string, Partial<ChapterSave> | null>)) {
    const c = CHAPTERS[r as ChapterId]; if (!v || typeof v !== 'object') continue; if (!c) { if (Regions.find(r) || r === 'doors') out[r as ChapterId] = v as ChapterSave; continue; } // Gebiet einer neueren Fassung: unberührt lassen
    const log = Array.isArray(v.log) ? v.log.filter((l) => !!l && typeof l.id === 'string' && typeof l.site === 'string').slice(-LOG).map((l) => ({ id: l.id, site: l.site })) : [];
    const steps = c.order && Array.isArray(v.steps) ? c.stages.map((g) => g.story.id).filter((id) => v.steps!.includes(id)).sort((a, b) => v.steps!.indexOf(a) - v.steps!.indexOf(b)) : []; out[r as ChapterId] = { stage: c.order ? steps.length : int(v.stage, c.stages.length), free: int(v.free, 9), have: int(v.have, 9), fails: int(v.fails, 99), n: int(v.n, 9999), log, ...(v.wish === true ? { wish: true as const } : {}), ...(int(v.near, 99) ? { near: int(v.near, 99) } : {}), ...(int(v.skip, c.stages.length) ? { skip: int(v.skip, c.stages.length) } : {}), ...(steps.length ? { steps } : {}), ...(c.order && Array.isArray(v.won) ? { won: c.pool.map((t) => t.id).filter((id) => v.won!.includes(id)) } : {}), ...(c.order && typeof v.at === 'string' ? { at: v.at } : {}) };
  }
  return out;
}
/** Türen, die jemand als Gast oder auf einer freien Expedition geöffnet hat, sind auch im eigenen Kapitel offen. Nach jedem Lauf und beim Laden. */
export function syncDoors(p: World) {
  const c = CHAPTERS.doors; if (!c || !pace().chapters) return; const had = p.story.chapters?.doors, missing = c.stages.filter((g) => p.story.flags[`door_${g.story.door}`] && !had?.steps?.includes(g.story.id)).map((g) => g.story.id); if (!missing.length) return;
  const s = { ...(had ?? fresh()), steps: [...had?.steps ?? [], ...missing] }; s.stage = s.steps.length; (p.story.chapters ??= {}).doors = s;
}
