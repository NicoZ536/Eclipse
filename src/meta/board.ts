/** Wahl am Jagdbrett: höchstens eine Jagd und ein Auftrag, jederzeit änderbar. Die Jagd ist ein eigener Lauf in ihrem Abschnitt (data/hunts/quests), der Auftrag gilt nebenher. */
import { CAPTAIN_IDS, type HuntPick, type RegionId } from '../contracts/ids';
import type { MetaAction, ProfileSave, WorldSave } from '../contracts/meta';
import type { QuestSpec } from '../contracts/sim';
import { LAST_FLAG, huntId, huntText, pickName, pickRegion } from '../data/hunts/quests';
import { FROST, HUNT } from '../data/stages';
import { CAPTAINS, boardOpen, boardTier, linkFlag, linksOf, type CaptainDef } from '../data/hunts/captains';
import { JOBS, jobById, jobFlag, jobOpen, type JobDef } from '../data/hunts/jobs';
import { done, fail } from './common';

const flag = (p: ProfileSave) => (f: string) => !!p.story.flags[f];
export interface BoardList { links: number; hunts: { def: CaptainDef; /** hängt schon */ open: boolean; done: boolean; picked: boolean }[]; jobs: { def: JobDef; done: boolean; picked: boolean }[]; /** so viele Aufträge kommen noch */ later: number; /** der letzte Zettel: hängt erst nach allen elf */ last: { open: boolean; done: boolean; picked: boolean } }
export function boardList(p: ProfileSave): BoardList {
  const has = flag(p), tier = boardTier(has), regions = p.story.unlockedRegions, b = p.story.board ?? {}, jobs = JOBS.filter((d) => jobOpen(d, has, regions));
  return { links: linksOf(has), hunts: CAPTAIN_IDS.map((id) => ({ def: CAPTAINS[id], open: CAPTAINS[id].tier <= tier && regions.includes(CAPTAINS[id].region), done: has(linkFlag(id)), picked: b.hunt === id })), jobs: jobs.map((def) => ({ def, done: has(jobFlag(def.id)), picked: b.job === def.id })), later: JOBS.length - jobs.length, last: { open: linksOf(has) >= CAPTAIN_IDS.length, done: has(LAST_FLAG), picked: b.hunt === 'last_camp' } };
}
export const pickHunt = (id: HuntPick | null): MetaAction => (p) => {
  if (!boardOpen(flag(p))) return fail('Das Jagdbrett hängt noch nicht.'); if (id && !huntReady(p, id)) return fail(id === 'last_camp' ? 'Diesen Zettel hängt Jorid erst nach dem elften Glied auf.' : 'Diesen Hauptmann hat Jorid noch nicht gezeichnet.');
  const b = (p.story.board ??= {}); if (id) b.hunt = id; else delete b.hunt; return done(id ? `Jagd angenommen: ${pickName(id)}` : 'Jagd abgehängt');
};
/** Hängt dieser Zettel, und ist sein Gebiet offen? */
function huntReady(p: Pick<ProfileSave, 'story'>, id: HuntPick): boolean { const has = (f: string) => !!p.story.flags[f]; return boardOpen(has) && p.story.unlockedRegions.includes(pickRegion(id)) && (id === 'last_camp' ? linksOf(has) >= CAPTAIN_IDS.length : CAPTAINS[id].tier <= boardTier(has)); }
/** Der Lauf zur gewählten Jagd, wenn er in dieses Gebiet führt. Hauptleute wachsen mit den Helden (data/quests/captain), das Level hier ist nur das mindeste. */
export function huntSpec(p: Pick<WorldSave, 'story'>, r: RegionId): QuestSpec | null {
  const id = p.story.board?.hunt; if (!id || pickRegion(id) !== r || !huntReady(p, id)) return null; const t = huntText(id);
  return { id: huntId(id), kind: t.kind, step: 'free', stage: 0, level: FROST.level, site: t.sites[0]!, ...(t.foe ? { foe: t.foe } : {}) };
}
export const pickJob = (id: string | null): MetaAction => (p) => {
  if (!boardOpen(flag(p))) return fail('Das Jagdbrett hängt noch nicht.'); const d = id ? jobById(id) : null; if (id && !(d && jobOpen(d, flag(p), p.story.unlockedRegions))) return fail('Dieser Auftrag hängt noch nicht am Brett.');
  const b = (p.story.board ??= {}); if (d) b.job = d.id; else delete b.job; return done(d ? `Auftrag angenommen: ${d.title}` : 'Auftrag abgehängt');
};

/** Was von der Wahl am Brett in diesem Gebiet ansteht; ohne Gebiet zählt nur, was an eines gebunden ist. Für das Portal. */
export function boardIn(p: ProfileSave, r: RegionId): { hunt: { id: HuntPick; name: string } | null; job: JobDef | null } {
  if (!boardOpen(flag(p))) return { hunt: null, job: null }; const b = p.story.board ?? {}, job = jobById(b.job) ?? null;
  return { hunt: b.hunt && pickRegion(b.hunt) === r ? { id: b.hunt, name: pickName(b.hunt) } : null, job: job && (!job.region || job.region === r) ? job : null };
}
/** Wohin die Wahl am Brett führt: zuerst die Jagd, sonst der Auftrag, wenn er an ein Gebiet gebunden ist. null = egal oder noch verschlossen */
export function boardRegion(p: ProfileSave): RegionId | null {
  if (!boardOpen(flag(p))) return null; const b = p.story.board ?? {}, r = (b.hunt && pickRegion(b.hunt)) || jobById(b.job)?.region || null; return r && p.story.unlockedRegions.includes(r) ? r : null;
}
/** Was nach einer Jagd als Nächstes am Brett ansteht, in einem Satz */
export function huntNext(p: Pick<ProfileSave, 'story'>): string {
  const has = (f: string) => !!p.story.flags[f], n = linksOf(has), left = CAPTAIN_IDS.length - n; if (has(LAST_FLAG)) return ''; if (!left) return 'Jorid hat noch einen letzten Zettel für euch.';
  const next = HUNT.tiers.find((t) => t > n); return next ? `Noch ${next - n === 1 ? 'ein Glied' : `${next - n} Glieder`}, dann zeichnet Jorid neue Gesichter.` : `Noch ${left === 1 ? 'ein Hauptmann' : `${left} Hauptleute`}.`;
}
