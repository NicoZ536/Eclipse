/** Ein Stand aus der Zeit vor den Kapiteln, über denselben Weg wie beim Laden: Nichts geht verloren, niemand spricht über Übersprungenes, Reesa erklärt die Aufträge. */
import { afterEach, beforeEach, expect, it } from 'vitest';
import '../src/sim/content';
import type { RegionId } from '../src/contracts/ids';
import type { ProfileSave } from '../src/contracts/meta';
import { ADOPTED, CHAPTERS, adoptedFlag, doneFlag, dueFlag } from '../src/data/chapters';
import { HUB_NPCS } from '../src/data/npcs';
import { usePace } from '../src/data/pace';
import { gateOpen } from '../src/data/story/types';
import { chapterView } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';

beforeEach(() => usePace(true)); afterEach(() => usePace());
const BOSS: Record<string, string> = { woods: 'hollow_stag', valtheris: 'fallen_guardian', sanctum: 'drowned_oracle', ashlands: 'ash_tyrant', citadel: 'eclipse_heart' };
/** Stand aus Fassung 39: Bosse besiegt, Gespräche geführt, noch kein Eintrag `chapters` */
function old(level: number, beaten: string[], open: string[]) {
  const p = newProfile(), c = newCharacter('Alt', 'arcanist'); c.level = level; c.stats.runs = 20; p.characters.push(c); p.activeCharacter = c.id; p.resources.gold = 4321; p.story.unlockedRegions = open as never; p.story.flags = { prolog_done: 1, talk_veyra_start: 1 };
  for (const r of beaten) { p.story.bosses[BOSS[r]!] = 'wanderer'; p.story.flags[`boss_${BOSS[r]}`] = 1; } const raw = JSON.parse(JSON.stringify(p)); delete raw.story.chapters; return raw;
}
const load = (raw: unknown) => { const { profile, issues } = repairProfile(raw); expect(issues).toEqual([]); return profile; };
const flags = (p: ProfileSave) => new Set(buildSetup(p, p.characters[0]!).story ?? []);
const talks = (f: Set<string>) => HUB_NPCS.flatMap((n) => n.talks).filter((t) => gateOpen(t, f, f)).map((t) => t.id);

it('zwei Bosse besiegt: beide Kapitel sind zu, das dritte steht auf der passenden Etappe', () => {
  const p = load(old(12, ['woods', 'valtheris'], ['woods', 'valtheris', 'sanctum'])), f = flags(p);
  expect(p.resources.gold).toBe(4321); expect(chapterView(p, 'woods')!.done).toBe(true); expect(chapterView(p, 'valtheris')!.done).toBe(true); expect(chapterView(p, 'sanctum')!.done).toBe(false); expect(chapterView(p, 'sanctum')!.offers.length).toBeGreaterThan(0);
  expect(f.has(ADOPTED)).toBe(true); for (const r of ['woods', 'valtheris'] as RegionId[]) { expect(f.has(adoptedFlag(r))).toBe(true); for (const s of CHAPTERS[r]!.stages) expect(f.has(doneFlag(s.story.id)), s.story.id).toBe(false); }
  const said = talks(f); expect(said).toContain('talk_veyra_requests'); for (const id of ['talk_talla_gate', 'talk_veyra_bells']) expect(said).not.toContain(id);
  expect(load(JSON.parse(JSON.stringify(p))).story.chapters).toEqual(p.story.chapters); // ein zweites Laden ändert nichts mehr
});
it('stark genug für den Boss: sein Auftrag steht sofort bereit', () => { const p = load(old(29, ['woods', 'valtheris', 'sanctum', 'ashlands'], ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'])); expect(chapterView(p, 'citadel')!.step).toMatchObject({ id: CHAPTERS.citadel!.boss.id, due: true }); expect(flags(p).has(dueFlag('cit_heart'))).toBe(true); expect(talks(flags(p))).toContain('talk_veyra_requests'); });
it('alles besiegt: keine offenen Kapitel, keine Erklärung', () => { const all = Object.keys(BOSS), p = load(old(30, all, all)), said = talks(flags(p)); for (const r of all as RegionId[]) expect(chapterView(p, r)!.done, r).toBe(true); expect(said).not.toContain('talk_veyra_requests'); expect(said.filter((t) => /_(ash|cit)_/.test(t))).toEqual([]); });
it('ein ganz neues Spiel beginnt auf Etappe 1', () => { const p = newProfile(), c = newCharacter('Neu', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; const q = load(JSON.parse(JSON.stringify(p))); expect(chapterView(q, 'woods')!.stage).toBe(0); expect(flags(q).has(ADOPTED)).toBe(false); });
