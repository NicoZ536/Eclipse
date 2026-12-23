/** Wahl am Jagdbrett: höchstens eine Jagd und ein Auftrag, jederzeit änderbar. */
import { CAPTAIN_IDS, type CaptainId } from '../contracts/ids';
import type { MetaAction, ProfileSave } from '../contracts/meta';
import { CAPTAINS, boardOpen, boardTier, linkFlag, linksOf, type CaptainDef } from '../data/hunts/captains';
import { JOBS, jobById, jobFlag, jobOpen, type JobDef } from '../data/hunts/jobs';
import { done, fail } from './common';

const flag = (p: ProfileSave) => (f: string) => !!p.story.flags[f];
export interface BoardList { links: number; hunts: { def: CaptainDef; /** hängt schon */ open: boolean; done: boolean; picked: boolean }[]; jobs: { def: JobDef; done: boolean; picked: boolean }[]; /** so viele Aufträge kommen noch */ later: number }
export function boardList(p: ProfileSave): BoardList {
  const has = flag(p), tier = boardTier(has), regions = p.story.unlockedRegions, b = p.story.board ?? {}, jobs = JOBS.filter((d) => jobOpen(d, has, regions));
  return { links: linksOf(has), hunts: CAPTAIN_IDS.map((id) => ({ def: CAPTAINS[id], open: CAPTAINS[id].tier <= tier && regions.includes(CAPTAINS[id].region), done: has(linkFlag(id)), picked: b.hunt === id })), jobs: jobs.map((def) => ({ def, done: has(jobFlag(def.id)), picked: b.job === def.id })), later: JOBS.length - jobs.length };
}
export const pickHunt = (id: CaptainId | null): MetaAction => (p) => {
  if (!boardOpen(flag(p))) return fail('Das Jagdbrett hängt noch nicht.'); const h = id && boardList(p).hunts.find((x) => x.def.id === id); if (id && !(h && h.open)) return fail('Diesen Hauptmann hat Jorid noch nicht gezeichnet.');
  const b = (p.story.board ??= {}); if (id) b.hunt = id; else delete b.hunt; return done(id ? `Jagd angenommen: ${CAPTAINS[id].name}` : 'Jagd abgehängt');
};
export const pickJob = (id: string | null): MetaAction => (p) => {
  if (!boardOpen(flag(p))) return fail('Das Jagdbrett hängt noch nicht.'); const d = id ? jobById(id) : null; if (id && !(d && jobOpen(d, flag(p), p.story.unlockedRegions))) return fail('Dieser Auftrag hängt noch nicht am Brett.');
  const b = (p.story.board ??= {}); if (d) b.job = d.id; else delete b.job; return done(d ? `Auftrag angenommen: ${d.title}` : 'Auftrag abgehängt');
};
