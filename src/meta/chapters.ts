/**
 * Kapitel: Welche Aufträge stehen zur Wahl, was zählt, wann geht es weiter? Einzige Stelle, die `story.chapters` liest und schreibt.
 * Ist der Schalter `CHAPTERS_LIVE` aus (data/pace.ts), gibt es keine Kapitel: Nichts steht zur Wahl, nichts wird geschrieben.
 * Alles folgt allein aus dem Spielstand: Neu laden ändert die Auswahl nicht, erst ein gespielter Auftrag tut es.
 */
import { EXPEDITION_REGIONS, SMITH_IDS, type ChapterId, type DifficultyId, type RegionId } from '../contracts/ids';
import type { ChapterSave, CharacterSave, ProfileSave, RunSummary, WorldSave } from '../contracts/meta';
import type { QuestSpec, RunState } from '../contracts/sim';
import { ADOPTED, CHAPTERS, adoptedFlag, doneFlag, dueFlag, openFlag, questText, questsOf, type ChapterDef, type QuestText, type StagePerk } from '../data/chapters';
import { CHAPTER_QUESTS, QUESTS_BEFORE, QUEST_MERCY, pace } from '../data/pace';
import { DOORS_READY, QUEST_GRIT } from '../data/stages';
import { pickOf } from '../data/hunts/quests';
import { Regions } from '../sim/registry';
import { isSection, siteOf } from '../sim/world/gen/sites';
import { LANDS, landFlag } from '../data/lands';
import { OWN_OFFERS, type OwnOffer, met, wonFlag } from '../data/chapters/own';
import { huntNext, huntSpec } from './board';
import { EARLY } from './early';

export interface QuestOffer { spec: QuestSpec; /** Gebiet, in dem er spielt: meist das des Kapitels, sonst ein früheres */ region: RegionId; name: string; why: string; /** Schauplatz */ place: string; /** wer darum bittet (data/npcs) */ by?: string; /** freiwillig: bringt Lohn, aber die Etappe nicht voran */ extra: boolean; /** der Wunsch eines Bewohners */ wish?: true; /** Belohnung dieses Schritts */ perk?: StagePerk }
export interface ChapterView {
  region: ChapterId; stages: { name: string; level: number; done: boolean; /** Belohnung des Abschnitts */ perk?: StagePerk }[]; /** laufende Etappe; gleich ihrer Zahl: Der Boss wartet */ stage: number;
  /** freie Aufträge dieser Etappe: erledigt und nötig */ free: number; need: number; /** Boss besiegt */ done: boolean;
  /** nächster Schritt der Geschichte oder der Boss */ step: { id: string; name: string; why: string; due: boolean } | null; offers: QuestOffer[]; /** so viele Schritte stehen gerade zur Wahl, wenn die Reihenfolge frei ist */ choice?: number;
}
/** Kapitel gehören zur Welt (worlds.ts): Es rechnet die offene des Profils oder jede einzelne für sich. */
type World = Pick<WorldSave, 'story'>;
/** So viele Aufträge merkt sich ein Kapitel: genug für alle Läufe bis zum Boss samt Freiwilligem und Niederlagen, damit sich nichts wiederholt */
const LOG = 60;
const fresh = (): ChapterSave => ({ stage: 0, free: 0, have: 0, fails: 0, n: 0, log: [] });
const saved = (p: World, r: ChapterId): ChapterSave => p.story.chapters?.[r] ?? fresh();
/** Art für die Abwechslung: Eigene Aufträge sind sich nur im Namen gleich */ const sortOf = (t: Pick<QuestText, 'id' | 'kind'>): string => (t.kind === 'own' ? t.id : t.kind);
const beaten = (p: World, r: ChapterId) => { if (LANDS.has(r)) return !!p.story.flags[landFlag(r)]; if (r === 'doors') return !!CHAPTERS.doors && [...CHAPTERS.doors.stages.map((g) => g.story), CHAPTERS.doors.boss].every((t) => p.story.flags[`door_${t.door}`]); /* kein Gebietsboss, sondern zwei Schmiede */ if (r === 'skychain') return SMITH_IDS.every((s) => !!p.story.flags[`boss_${s}`]); const b = Regions.find(r)?.boss; return !!b && p.story.bosses[b] !== undefined; };
/** Die Türen haben kein eigenes Gebiet: Ihr Kapitel beginnt, sobald man Linns Laterne hat. */
export const chapterKnown = (p: World, r: ChapterId): boolean => (r === 'doors' ? DOORS_READY && p.story.bosses.frost_nurse !== undefined : p.story.unlockedRegions.includes(r));
/** Alle offenen Kapitel, zuletzt die Türen */
export const knownChapters = (p: World): ChapterId[] => [...p.story.unlockedRegions, ...(chapterKnown(p, 'doors') ? ['doors' as const] : [])];
/** So viele Läufe zählen für die Abwechslung */
const RECENT = 4;
/** Freie Aufträge vor einem Schritt; vor dem Boss (`stage` = Zahl der Etappen) verlangt nur das Kapitel der Türen noch welche */
const planned = (c: ChapterDef, stage: number) => CHAPTER_QUESTS[c.region]?.[stage] ?? (stage < c.stages.length ? 2 : 0);
/** So viel verlangt die laufende Etappe: Was beim ersten Auftrag galt, gilt bis zu ihrem Ende. */
const asked = (c: ChapterDef, s: ChapterSave) => s.need ?? (s.free ? Math.min(QUESTS_BEFORE, planned(c, s.stage)) : planned(c, s.stage));
/** Eigener Abschnitt des Auftrags (docs/MISSIONEN.md), sobald er gezeichnet ist */
const ownSite = (t: Pick<QuestText, 'id'>): string | undefined => { const s = siteOf(`q_${t.id}`); return s && isSection(s) ? s.id : undefined; };
/** Geschaffte Aufträge aller Kapitel dieser Welt */
const wonIn = (p: World): Set<string> => new Set(Object.values(p.story.chapters ?? {}).flatMap((s) => (s?.log ?? []).filter((l) => !l.lost).map((l) => l.id)));
/** Alles Freie eines Kapitels: Vorrat, Rückwege, Wunsch */
const freeOf = (c: ChapterDef): QuestText[] => [...c.pool, ...(c.back ?? []), ...(c.wish ? [c.wish.quest] : [])];
/** Was in früheren, abgeschlossenen Kapiteln liegen blieb: Die Bewohner bitten weiter darum. Nur wo der Verlauf vollständig ist: Ältere Stände merkten sich nur 24 Läufe. */
function leftovers(p: World, c: ChapterDef): QuestText[] {
  if (c.region === 'doors') return []; const won = wonIn(p), before = EXPEDITION_REGIONS.slice(0, EXPEDITION_REGIONS.indexOf(c.region)); return before.flatMap((r) => { const s = p.story.chapters?.[r]; return CHAPTERS[r] && s?.log.length && beaten(p, r) && s.n <= s.log.filter((l) => !l.lost).length ? freeOf(CHAPTERS[r]!).filter((t) => !won.has(t.id) && ownSite(t)) : []; });
}
/** Wege in frühere Gebiete: die des Kapitels und was dort liegen blieb */
const tripsOf = (p: World, c: ChapterDef, s: ChapterSave): QuestText[] => [...(c.back ?? []).filter((t) => timely(t, s)), ...leftovers(p, c)];
/** Manche Bitten ergeben erst ab einer späteren Etappe Sinn */ const timely = (t: QuestText, s: ChapterSave) => (t.from ?? 0) <= s.stage;
/** Vorrat, der gerade offensteht: Manche Bitten kommen erst, wenn jemand befreit ist, und bei freier Reihenfolge fällt Erfülltes weg */
const openPool = (c: ChapterDef, s: ChapterSave): QuestText[] => { const l = c.pool.filter((t) => timely(t, s) && (!t.needs || !!s.steps?.includes(t.needs))), fresh = l.filter((t) => !s.won?.includes(t.id)); return c.order && fresh.length ? fresh : l; };
/** Alles Freie, das für dieses Kapitel zur Wahl steht und das noch niemand geschafft hat: Vorrat, Wege zurück und Wunsch */
const unplayed = (p: World, c: ChapterDef, s: ChapterSave): QuestText[] => { const had = new Set([...s.log.filter((l) => !l.lost).map((l) => l.id), ...(s.won ?? [])]); if (s.wish && c.wish) had.add(c.wish.quest.id); return [...openPool(c, s), ...tripsOf(p, c, s), ...(c.wish ? [c.wish.quest] : [])].filter((t) => !had.has(t.id)); };
/**
 * Geht der Rest des Kapitels noch auf? Prüft, ob sich das Neue so auf die übrigen Plätze verteilen lässt, dass nie dieselbe Art zweimal hintereinander kommt, auch nicht um einen Schritt der Geschichte herum.
 * `free` = Plätze, die in dieser Etappe noch offen sind, `past` = Arten der letzten Läufe, `kinds` = Vorrat an Neuem je Art, `to` = letzte Etappe, die zählt.
 * `strict` verlangt mehr Abwechslung: in fünf Läufen höchstens zweimal dieselbe Art und in keiner Etappe die ihres Schritts.
 */
function fits(c: ChapterDef, stage: number, free: number, past: readonly string[], kinds: Map<string, number>, to = c.stages.length - 1, strict = false): boolean {
  const key = [c.region, stage, free, to, strict, past.slice(-RECENT), [...kinds].sort().join()].join('|'), had = FITS.get(key); if (had !== undefined) return had;
  const ok = search(c, stage, free, past, kinds, to, strict); if (FITS.size > 4000) FITS.clear(); FITS.set(key, ok); return ok;
}
/** Dieselbe Lage wird je Auswahl vielfach gefragt, und das Portal fragt oft */ const FITS = new Map<string, boolean>();
/** So viele Schritte sucht er höchstens. Er beginnt mit dem Knappsten und findet einen Weg, wenn es einen gibt, fast immer auf Anhieb. */ const TRIES = 300;
function search(c: ChapterDef, stage: number, free: number, past: readonly string[], kinds: Map<string, number>, to: number, strict: boolean): boolean {
  /** `fixed` = Schritt der Geschichte, sonst ein freier Platz vor dem Schritt `story` */ const seq: { story: string; fixed: boolean }[] = []; let left = [...kinds.values()].reduce((a, b) => a + b, 0);
  for (let i = stage; i <= to; i++) { const n = Math.min(left, i === stage ? free : planned(c, i)), story = sortOf(c.stages[i]!.story); left -= n; for (let k = 0; k < n; k++) seq.push({ story, fixed: false }); seq.push({ story, fixed: true }); }
  /** Anteil der Plätze ab `i`, die diese Art noch braucht: Über 1 geht es nicht mehr auf, und das Knappste kommt zuerst */ const press = (i: number, k: string, n: number) => { let room = 0; for (let j = i; j < seq.length; j++) if (!seq[j]!.fixed && !(strict && seq[j]!.story === k)) room++; return room ? n / room : n ? 9 : 0; };
  let tries = TRIES; const have = new Map(kinds), clash = (run: readonly string[], k: string) => run.at(-1) === k || (strict && run.slice(-RECENT).filter((o) => o === k).length > 1);
  const full = left === 0; /* nur dann muss alles Neue unterkommen */ const place = (i: number, run: readonly string[]): boolean => {
    const s = seq[i]; if (!s) return true; if (--tries < 0) return false; if (s.fixed) return !clash(run, s.story) && place(i + 1, [...run.slice(-RECENT), s.story]);
    const rank = [...have].map(([k, n]) => [k, n, press(i, k, n)] as const).sort((a, b) => b[2] - a[2]); if (full && rank[0]![2] > 1) return false;
    for (const [k, n] of rank) { if (!n || clash(run, k) || (k === s.story && (strict || seq[i + 1]!.fixed))) continue; have.set(k, n - 1); if (place(i + 1, [...run.slice(-RECENT), k])) return true; have.set(k, n); } return false;
  };
  return place(0, past);
}
/** Arten der letzten Läufe, die jüngste am Ende */
const pastKinds = (s: ChapterSave): string[] => s.log.slice(-RECENT).flatMap((l) => { const t = questText(l.id); return t ? sortOf(t) : []; });
const countKinds = (l: readonly QuestText[]) => { const m = new Map<string, number>(); for (const t of l) m.set(sortOf(t), (m.get(sortOf(t)) ?? 0) + 1); return m; };
/** Nie mehr, als sich mit Neuem füllen lässt: Wer viel Freiwilliges spielt, muss deshalb nichts doppelt spielen. */
function needOf(p: World, c: ChapterDef, s: ChapterSave): number {
  /* Freie Reihenfolge: Zwischen zwei Schritten liegt höchstens ein Auftrag, die Abwechslung der Arten ergibt sich von selbst */ if (c.order) return Math.min(planned(c, s.stage), s.free + unplayed(p, c, s).length);
  if (s.stage >= c.stages.length) return 0; // der Boss wartet
  const fresh = unplayed(p, c, s), past = pastKinds(s), kinds = countKinds(fresh); let n = Math.min(asked(c, s) - s.free, fresh.length);
  while (n > 0 && !fits(c, s.stage, n, past, kinds, s.stage)) n--; return Math.min(asked(c, s), s.free + Math.max(0, n));
}
const stepOf = (c: ChapterDef, stage: number): QuestText => c.stages[stage]?.story ?? c.boss;
/** Schritte, die gerade zur Wahl stehen: meist einer, bei freier Reihenfolge mehrere */
const stepsOf = (c: ChapterDef, s: ChapterSave): QuestText[] => (c.order && s.stage < c.stages.length ? c.order(c.stages.map((g) => g.story).filter((t) => !s.steps?.includes(t.id))) : [stepOf(c, s.stage)]);
const isDue = (p: World, c: ChapterDef, s: ChapterSave) => s.free >= needOf(p, c, s);
/** Der Wunsch des Kapitels, solange er offen ist */
const wishOf = (c: ChapterDef, s: ChapterSave): QuestText | null => (c.wish && !s.wish && s.stage >= c.wish.from ? c.wish.quest : null);
const mapOf = (site: string | undefined) => (site ? siteOf(site)?.map : undefined);

/** Wer aus der Zeit vor den Kapiteln kommt, steht oft in Gebieten, deren Aufträge weit über ihm liegen: Dort kommen sie ihm entgegen, bis er aufgeholt hat. */
const capOf = (p: World): number => { const l = Object.values(p.story.chapters ?? {}).flatMap((s) => s?.near ?? []); return l.length ? Math.max(...l) + 1 : Infinity; };
/** Nach jedem Lauf: Die Grenze wächst mit dem stärksten Helden der Welt. */
export function keepNear(p: World, top: number) { for (const s of Object.values(p.story.chapters ?? {})) if (s?.near) s.near = top; }

/** Läufe von Beginn des Kapitels bis zum Boss, ohne Niederlagen */
export const chapterRuns = (r: ChapterId): number => { const c = CHAPTERS[r]; return c ? c.stages.reduce((n, _, i) => n + planned(c, i) + 1, 1 + planned(c, c.stages.length)) : 0; };

/** Sein eigener Abschnitt; ohne ihn ein älterer Ausschnitt: anderer Grundriss als zuletzt, dann der am längsten nicht gespielte */
function pickSite(t: QuestText, s: ChapterSave, taken: Set<string> = new Set()): string {
  const own = ownSite(t); if (own) return own; const last = mapOf(s.log.at(-1)?.site), age = (id: string) => s.log.map((l) => l.site).lastIndexOf(id), cost = (id: string) => (mapOf(id) === last ? 100 : 0) + (taken.has(mapOf(id) ?? '') ? 20 : 0) + age(id) + 1;
  return t.sites.reduce((a, b) => (cost(b) < cost(a) ? b : a));
}
const regionOf = (site: string, c: ChapterDef, t?: QuestText): RegionId => siteOf(site)?.region ?? t?.at ?? (c.region as RegionId);
function spec(p: World, c: ChapterDef, s: ChapterSave, t: QuestText, step: QuestSpec['step'], site: string): QuestSpec {
  const /** Bei freier Reihenfolge gehören Niederlagen und Geschafftes zu einem bestimmten Schritt */ mine = !c.order || s.at === t.id, help = step !== 'free' && mine && s.fails >= QUEST_MERCY, level = Math.min(capOf(p), c.stages[s.stage]?.level ?? c.bossLevel);
  return { id: t.id, kind: t.kind, step, stage: s.stage, level: Math.max(1, level - (help ? 1 : 0)), site, ...(t.foe ? { foe: t.foe } : {}), ...(step === 'story' && mine && s.have ? { have: s.have } : {}), ...(help ? { help: true } : {}), ...(step !== 'free' && siteOf(site)?.long && !(c.region === 'woods' && !s.stage) ? { long: true } : {}), ...(regionOf(site, c, t) !== c.region ? { chapter: c.region } : {}) }; // der allererste Auftrag bleibt kurz
}
const offer = (p: World, c: ChapterDef, s: ChapterSave, t: QuestText, step: QuestSpec['step'], site: string, extra = false): QuestOffer => ({ spec: spec(p, c, s, t, step, site), region: regionOf(site, c, t), name: t.name, why: t.why, place: siteOf(site)?.place ?? '', ...(t.by ? { by: t.by } : {}), extra, ...(t === c.wish?.quest ? { wish: true as const } : {}), ...(step === 'story' ? perkOf(c, t.id) : {}) });
const perkOf = (c: ChapterDef, id: string): { perk?: StagePerk } => { const perk = c.stages.find((g) => g.story.id === id)?.perk; return perk ? { perk } : {}; };
/** Nach so vielen Läufen darf ein Auftrag mit eigenem Abschnitt wiederkommen: Er hat nur diesen einen Ort */ const AGAIN = 8;
/** Freie Aufträge, der letzte davon in einem früheren Gebiet, sofern es im Kapitel weitergeht: nie die Art von eben, nie die des anstehenden Schritts, möglichst verschiedene Arten und Grundrisse nebeneinander. Vorn steht, was zuletzt selten war */
function freeOffers(p: World, c: ChapterDef, s: ChapterSave, count: number, extra: boolean): QuestOffer[] {
  const wish = wishOf(c, s), back = tripsOf(p, c, s), last = s.log.at(-1), lastText = last && questText(last.id), lastKind = lastText && sortOf(lastText), next = sortOf(stepOf(c, s.stage)), /** Der Hauptauftrag kommt gleich danach */ soon = extra || s.free >= needOf(p, c, s) - 1;
  /** So oft kam diese Art in den letzten Läufen dran: Dreimal Käfige in fünf Läufen sind zu viel, auch wenn etwas dazwischenlag */ const recent = pastKinds(s), often = (t: QuestText) => recent.filter((k) => k === sortOf(t)).length;
  const age = (t: QuestText) => s.log.map((l) => l.id).lastIndexOf(t.id) + 1, out: QuestOffer[] = [], kinds = new Set<string>(), maps = new Set<string>(), left = [...(wish ? [wish] : []), ...openPool(c, s)], fresh = new Set(unplayed(p, c, s));
  /** Nach diesem Auftrag bleibt für jeden weiteren Platz etwas Neues übrig: So wird bis zum Boss nichts zum zweiten Mal verlangt */ const open = Math.max(0, needOf(p, c, s) - s.free - (extra ? 0 : 1)), memo = new Map<string, number>(), stock = countKinds([...fresh]);
  /** 0 = der Rest des Kapitels geht schön auf, 1 = er geht auf, 2 = wenigstens diese Etappe, 3 = auch die nicht */ const strain = (t: QuestText) => { if (c.order || s.stage >= c.stages.length) return 0; const kind = sortOf(t), key = `${kind}${fresh.has(t)}`; let n = memo.get(key); if (n === undefined) { const rest = new Map(stock), run = [...pastKinds(s), kind]; if (fresh.has(t)) rest.set(kind, rest.get(kind)! - 1); memo.set(key, (n = fits(c, s.stage, open, run, rest, undefined, true) ? 0 : fits(c, s.stage, open, run, rest) ? 1 : fits(c, s.stage, open, run, rest, s.stage) ? 2 : 3)); } return n; }, best = Math.min(3, ...[...fresh].filter((t) => sortOf(t) !== lastKind && !(soon && sortOf(t) === next)).map(strain));
  // Reihenfolge im Vorrat dreht sich mit der Zahl der erfüllten Aufträge: So kommt auch bei gleichem Alter jeder einmal dran.
  const turn = (t: QuestText) => (((back.includes(t) ? back.indexOf(t) : c.pool.indexOf(t)) * 3 + s.n * 5) % c.pool.length) / 100;
  /** genau so schon gespielt */ const same = (t: QuestText) => { const site = pickSite(t, s, maps); return (ownSite(t) ? s.log.slice(-AGAIN) : s.log).some((l) => l.id === t.id && (l.site === site || !!ownSite(t))); };
  while (out.length < count && left.length) {
    const trips = !extra && out.length === count - 1 ? back.filter((t) => fresh.has(t) /* jeder Rückweg einmal je Kapitel */ && sortOf(t) !== lastKind && !(soon && sortOf(t) === next) && strain(t) <= best) : [];
    if (trips.length) left.splice(0, left.length, ...trips); // passt dort nichts, bleibt es bei diesem Gebiet
    /** Zehntausender: verbotene Reihenfolge; 6000: schon gespielt; darunter: Abwechslung */ const cost = (t: QuestText) => Math.max(0, strain(t) - best) * 10000 + (fresh.has(t) ? 0 : 6000) + (sortOf(t) === lastKind ? 30000 : 0) + (sortOf(t) === next ? (soon ? 21000 : 1000) : 0) + (t === wish ? 0 : often(t) * 130) + (kinds.has(sortOf(t)) ? 60 : 0) + (mapOf(pickSite(t, s, maps)) === mapOf(last?.site) ? 24000 : 0) + (maps.has(mapOf(pickSite(t, s, maps)) ?? '') ? 20 : 0) + (t !== wish && age(t) ? 200 + age(t) * 3 + (same(t) ? 300 : 0) : 0) + turn(t) - (t === wish ? 150 : 0); // der Wunsch steht vorn, sobald keine Regel dagegen spricht, auch nach einem gescheiterten Versuch: Der Bewohner bittet weiter darum
    const t = left.reduce((a, b) => (cost(b) < cost(a) ? b : a)), site = pickSite(t, s, maps); if (!fresh.has(t) && same(t) && out.length >= count - 1) break; left.splice(left.indexOf(t), 1); kinds.add(sortOf(t)); maps.add(mapOf(site) ?? ''); out.push(offer(p, c, s, t, 'free', site, extra));
  }
  // Neues steht vorn; was dieselbe Art hat wie der Hauptauftrag gleich danach, steht hinten. Jeder vierte Vorschlag vorn führt zurück, solange der Vorrat allein nicht bis zum Boss reicht: Sonst blieben alle Rückwege bis zuletzt liegen.
  const slots = Math.max(0, needOf(p, c, s) - s.free) + c.stages.reduce((n, _, i) => n + (i > s.stage ? planned(c, i) : 0), 0), home = (t: QuestText) => !back.includes(t), away = !extra && s.n % 4 === 2 && [...fresh].filter(home).length < slots + 2;
  const rank = (o: QuestOffer) => (away && home(questText(o.spec.id)!) ? 1 : 0) + (fresh.has(questText(o.spec.id)!) ? 0 : 4) + (sortOf(questText(o.spec.id)!) === next ? 2 : 0) + Number(age(questText(o.spec.id)!) > 0); return out.sort((a, b) => rank(a) - rank(b));
}
const place = (s: ChapterSave, id: string): number => { const i = s.steps?.indexOf(id) ?? -1; return i < 0 ? 99 : i; };
/** Vergisst Gerechnetes, nachdem das Inhaltspaket Kapitel geändert hat */ export const renewChapters = (): void => FITS.clear();
/** Eigene Aufträge, die in diesem Gebiet gerade frei zur Wahl stehen: neben denen des Kapitels und auch ohne Kapitel */
function ownOffers(p: World, region: ChapterId): QuestOffer[] {
  const out: QuestOffer[] = []; let known: Set<string> | null = null; for (const o of OWN_OFFERS.values()) {
    if (!o.free || o.region !== region || (o.once && p.story.flags[wonFlag(o.text.id)])) continue; known ??= new Set([...Object.keys(p.story.flags), ...Object.keys(p.story.bosses).map((b) => `boss_${b}`), ...(o.wants.has.length || o.wants.not.length ? questFlags(p) : [])]); if (!met(o.wants, (f) => known!.has(f), Infinity)) continue;
    out.push(offerOf(o));
  } return out;
}
const offerOf = (o: OwnOffer): QuestOffer => {
  const site = o.text.sites[0]!; return { spec: { id: o.text.id, kind: o.text.kind, step: 'free', stage: 0, level: Math.max(o.level, o.wants.level, 1), site, ...(o.text.foe ? { foe: o.text.foe } : {}) }, region: o.region, name: o.text.name, why: o.text.why, place: siteOf(site)?.place ?? Regions.find(o.region)?.name ?? '', ...(o.text.by ? { by: o.text.by } : {}), extra: true };
};
/** Gehört der Auftrag zu keinem Kapitel, zählt er auch für keines */ const loose = (id: string): boolean => OWN_OFFERS.has(id) && !Object.values(CHAPTERS).some((c) => questsOf(c).some((t) => t.id === id));
/** Stand eines Kapitels für Portal, Reisekarte und Gespräche; `null`, wenn das Gebiet keines hat und dort auch kein eigener Auftrag wartet. */
export function chapterView(p: World, region: ChapterId): ChapterView | null {
  const v = bookView(p, region); if (!OWN_OFFERS.size || !pace().chapters) return v; const more = ownOffers(p, region).filter((o) => !v?.offers.some((q) => q.spec.id === o.spec.id)); if (!more.length) return v;
  return v ? { ...v, offers: [...v.offers, ...more] } : { region, stages: [], stage: 0, free: 0, need: 0, done: true, step: null, offers: more };
}
function bookView(p: World, region: ChapterId): ChapterView | null {
  const c = CHAPTERS[region]; if (!c || !pace().chapters || (region === 'doors' && !chapterKnown(p, region))) return null; const s = saved(p, region), done = beaten(p, region), stage = done ? c.stages.length : Math.min(s.stage, c.stages.length), at = { ...s, stage }, due = isDue(p, c, at), step = stepOf(c, stage);
  const steps = done ? [] : stepsOf(c, at), offers = done ? [] : due ? [...steps.map((t) => offer(p, c, at, t, stage < c.stages.length ? 'story' : 'boss', pickSite(t, s))), ...freeOffers(p, c, at, Math.max(1, 3 - steps.length), true)] : freeOffers(p, c, at, 3, false);
  const need = done ? 0 : needOf(p, c, at), first = steps[0] ?? step, /** Geschaffte Schritte stehen vorn, gleich in welcher Reihenfolge */ line = c.order && !done ? [...c.stages].sort((a, b) => place(s, a.story.id) - place(s, b.story.id)) : c.stages;
  return { region, stages: line.map((g, i) => ({ name: g.name, level: c.stages[i]!.level, done: i < stage, ...(g.perk ? { perk: g.perk } : {}) })), stage, free: Math.min(s.free, need), need, done, step: done ? null : { id: first.id, name: steps.length > 1 && c.any ? c.any : first.name, why: first.why, due }, offers, ...(steps.length > 1 ? { choice: steps.length } : {}) };
}
/**
 * Der Auftrag, mit dem eine Expedition aufbricht: der gewählte oder, wenn er nicht (mehr) zur Wahl steht, der erste angebotene.
 * `null` heißt freie Expedition: höhere Schwierigkeit, Kapitel abgeschlossen, Gebiet ohne Kapitel oder am Portal so gewählt (`FREE`).
 * Hängt am Jagdbrett eine Jagd für dieses Gebiet, geht sie vor, und zwar auf jeder Schwierigkeit.
 */
export function questFor(p: World, region: RegionId, difficulty: DifficultyId, id?: string): QuestSpec | null {
  /* Der freie Aufstieg beginnt erst nach dem Kapitel; auf höheren Graden steht er wie überall offen */ const first = region === 'skychain' && difficulty === 'wanderer' && !climbOpen(p); if ((id === FREE && !first) || id === EARLY) return null; const l = onGrade(questsIn(p, region), difficulty); return l.find((q) => q.id === id) ?? l.find((q) => !q.chapter && !loose(q.id)) ?? null;
}
/** Ein Auftrag für sich, ohne Fortschritt: so, wie er beim ersten Mal ansteht. Für den Editor und Prüfläufe. */
export function questAt(id: string): { region: RegionId; spec: QuestSpec } | null {
  for (const c of Object.values(CHAPTERS)) { const t = questsOf(c).find((q) => q.id === id); if (!t) continue; const at = c.stages.findIndex((g) => g.story.id === id), step = at >= 0 ? 'story' : t === c.boss ? 'boss' : 'free', site = ownSite(t) ?? t.sites[0]!; return { region: regionOf(site, c, t), spec: spec({ story: {} } as World, c, { ...fresh(), stage: at >= 0 ? at : step === 'boss' ? c.stages.length : 0 }, t, step, site) }; }
  const o = OWN_OFFERS.get(id); return o ? { region: o.region, spec: offerOf(o).spec } : null;
}
/** Freier Aufstieg und Kette des Tages: sobald Arnulf und Frauke im eigenen Kapitel besiegt sind */
export const climbOpen = (p: World): boolean => chapterView(p, 'skychain')?.done ?? true;
/** Wahl am Portal: trotz angenommener Jagd frei durch das ganze Gebiet */ export const FREE = 'free';
/** Aufträge der Kapitel gibt es nur auf Wanderer, Jagden auf jedem Grad */
export const onGrade = (l: readonly QuestSpec[], difficulty: DifficultyId): QuestSpec[] => (difficulty === 'wanderer' ? [...l] : l.filter((q) => !!pickOf(q.id)));
/** Alle Aufträge, mit denen man in dieses Gebiet aufbrechen kann: die des eigenen Kapitels, dann die späterer Kapitel (`QuestSpec.chapter`) */
export const questsIn = (p: World, region: RegionId): QuestSpec[] => { const hunt = huntSpec(p, region); return [...(hunt ? [hunt] : []), ...offersIn(p, region)]; };
/** Kapitelstände, die `atOnce` schon gelesen hat */ let read: Map<ChapterId, ChapterView | null> | null = null;
/** Nach den Aufträgen mehrerer Gebiete in einem Zug fragen: Jedes braucht die Stände aller Kapitel, bei elf Gebieten wären das sonst über hundert Abfragen in einem Bild. `f` darf den Spielstand nicht ändern. */
export function atOnce<T>(f: () => T): T { const before = read; read ??= new Map(); try { return f(); } finally { read = before; } }
function viewOf(p: World, id: ChapterId): ChapterView | null { if (!read) return chapterView(p, id); let v = read.get(id); if (v === undefined) read.set(id, (v = chapterView(p, id))); return v; }
const offersIn = (p: World, region: RegionId): QuestSpec[] => [region, ...EXPEDITION_REGIONS.filter((r) => r !== region && p.story.unlockedRegions.includes(r)), 'doors' as const].flatMap((r) => viewOf(p, r)?.offers ?? []).filter((o) => o.region === region).map((o) => o.spec);
/** Kapitel, für das ein Lauf zählt */
export const chapterFor = (run: Pick<RunState, 'regionId' | 'quest'>): ChapterId => run.quest?.chapter ?? run.regionId;
/** Verbucht einen Auftrag. Es zählt nur, was auch im eigenen Kapitel ansteht; Mitreisende auf einer anderen Etappe bekommen allein den Lohn. */
export function bookQuest(p: World, run: Pick<RunState, 'regionId' | 'quest'>, o: { /** Niederlage aus eigener Kraft: zählt für die Erleichterung */ lost: boolean; /** War das Kapitel schon vor diesem Lauf abgeschlossen? */ before: boolean }): NonNullable<RunSummary['quest']> | null {
  const q = run.quest, home = chapterFor(run), c = CHAPTERS[home], hunt = pickOf(q?.id); if (q && hunt) return { id: q.id, complete: q.complete, next: huntNext(p) }; if (q && loose(q.id)) return { id: q.id, complete: q.complete, next: '' }; if (!q || !c || !pace().chapters) return null; const complete = q.complete;
  if (o.before) return { id: q.id, chapter: home, complete, next: '' };
  const s = structuredClone(saved(p, home)), due = isDue(p, c, s), mine = q.stage === s.stage, /** Eine gemeinsam geöffnete Tür ist für alle offen, auch wenn sie bei einem Mitreisenden noch nicht anstand */ step = !!c.order && q.step === 'story' && c.stages.some((g) => g.story.id === q.id), own = step ? !s.steps?.includes(q.id) : mine && (q.step === 'free' || (stepOf(c, s.stage).id === q.id && due)); let stageUp = false;
  if (own && q.step === 'free' && !c.order) s.need = asked(c, s); const need = needOf(p, c, s);
  s.log = [...s.log, { id: q.id, site: q.site, ...(complete ? {} : { lost: true as const }) }].slice(-LOG);
  if (complete) {
    /* ein Wunsch, der im eigenen Kapitel liegen blieb: Der Bewohner freut sich auch später */ const late = Object.values(CHAPTERS).find((o) => o !== c && o.wish?.quest.id === q.id), old = late && p.story.chapters?.[late.region]; if (old) old.wish = true;
    s.n++; if (wishOf(c, s)?.id === q.id) s.wish = true;
    if (c.order && q.step === 'free' && !s.won?.includes(q.id)) s.won = [...s.won ?? [], q.id];
    if (own && q.step === 'free') s.free = Math.min(need, s.free + 1);
    else if (own && q.step === 'story') { if (mine) s.free = 0; if (c.order) { s.steps = [...s.steps ?? [], q.id]; if (s.at === q.id) delete s.at; } s.stage++; delete s.need; if (!c.order || s.at === undefined) s.have = s.fails = 0; stageUp = true; }
  } else if (own && q.step !== 'free') { if (c.order && s.at !== q.id) { s.at = q.id; s.have = s.fails = 0; } if (q.step === 'story' && q.kind !== 'hunt') s.have = Math.min(q.need - 1, Math.max(s.have, q.done)); if (o.lost) s.fails++; }
  if (due && !stageUp && !c.order && s.stage < c.stages.length) s.need = s.free; // Was ansteht, bleibt dran, auch nach Freiwilligem
  (p.story.chapters ??= {})[home] = s; return { id: q.id, chapter: home, complete, ...(stageUp ? { stageUp } : {}), next: nextLine(p, home) };
}
/** Was jetzt im Kapitel ansteht, in einem Satz */
export function nextLine(p: World, region: ChapterId): string {
  const v = chapterView(p, region); if (!v?.step) return ''; if (v.step.due) return `Als Nächstes: ${v.step.name}`;
  const n = v.need - v.free; return `Noch ${n === 1 ? 'ein Auftrag' : `${n} Aufträge`}, dann: ${v.step.name}`;
}
/** Abgeleitete Gesprächsflags: erledigte Schritte, der anstehende Schritt und ob noch freie Aufträge fehlen; `chapter_<gebiet>`, solange das Kapitel läuft */
export function questFlags(p: World): string[] {
  const out: string[] = []; for (const r of knownChapters(p)) { const c = CHAPTERS[r], v = c && bookView(p, r); if (!c || !v) continue; (c.order ? c.stages.filter((g) => saved(p, r).steps?.includes(g.story.id)) : c.stages.slice(saved(p, r).skip ?? 0, v.stage)).forEach((g) => out.push(doneFlag(g.story.id))); if (v.step) out.push(`chapter_${r}`, ...(v.step.due && v.choice ? stepsOf(c, saved(p, r)).map((t) => dueFlag(t.id)) : [v.step.due ? dueFlag(v.step.id) : openFlag(v.step.id)]));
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
    const log = Array.isArray(v.log) ? v.log.filter((l) => !!l && typeof l.id === 'string' && typeof l.site === 'string').slice(-LOG).map((l) => ({ id: l.id, site: l.site, ...(l.lost === true ? { lost: true as const } : {}) })) : [];
    const steps = c.order && Array.isArray(v.steps) ? c.stages.map((g) => g.story.id).filter((id) => v.steps!.includes(id)).sort((a, b) => v.steps!.indexOf(a) - v.steps!.indexOf(b)) : []; out[r as ChapterId] = { stage: c.order ? steps.length : int(v.stage, c.stages.length), free: int(v.free, 9), have: int(v.have, 9), fails: int(v.fails, 99), n: int(v.n, 9999), log, ...(typeof v.need === 'number' && !c.order ? { need: int(v.need, 9) } : {}), ...(v.wish === true ? { wish: true as const } : {}), ...(int(v.near, 99) ? { near: int(v.near, 99) } : {}), ...(int(v.skip, c.stages.length) ? { skip: int(v.skip, c.stages.length) } : {}), ...(steps.length ? { steps } : {}), ...(c.order && Array.isArray(v.won) ? { won: [...new Set(v.won)].filter((id) => c.pool.some((t) => t.id === id)) /* Reihenfolge bleibt: Laden darf die Prüfsumme des Stands nicht ändern */ } : {}), ...(c.order && typeof v.at === 'string' ? { at: v.at } : {}) };
  }
  return out;
}
/** Türen, die jemand als Gast oder auf einer freien Expedition geöffnet hat, sind auch im eigenen Kapitel offen. Nach jedem Lauf und beim Laden. */
export function syncDoors(p: World) {
  const c = CHAPTERS.doors; if (!c || !pace().chapters) return; const had = p.story.chapters?.doors, missing = c.stages.filter((g) => p.story.flags[`door_${g.story.door}`] && !had?.steps?.includes(g.story.id)).map((g) => g.story.id); if (!missing.length) return;
  const s = { ...(had ?? fresh()), steps: [...had?.steps ?? [], ...missing] }; s.stage = s.steps.length; (p.story.chapters ??= {}).doors = s;
}
